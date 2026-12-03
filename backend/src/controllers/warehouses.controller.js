import mongoose from 'mongoose';
import Warehouse from '../models/Warehouse.js';
import { Product } from '../models/Product.js';
import { AppError } from '../middlewares/errorHandler.js';

// Campos que el cliente puede enviar al crear o editar (plan.md §3).
const EDITABLE_FIELDS = ['name', 'location', 'description'];

// Toma solo los campos permitidos del cuerpo de la petición.
function pickWarehouseData(body = {}) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

// Nombre repetido (índice único con collation 'es', strength 2) → 409 (RF-23).
function duplicateError() {
  return new AppError(409, 'DUPLICATE_WAREHOUSE', 'Ya existe un almacén con ese nombre.', {
    name: 'Ya existe un almacén con ese nombre.',
  });
}

function notFoundError() {
  return new AppError(404, 'NOT_FOUND', 'No se encontró el almacén.');
}

// Agregación que agrega productCount a cada almacén (RF-24).
// El número de productos se calcula siempre; nunca se guarda en el almacén.
function withProductCount(match = {}) {
  return [
    { $match: match },
    {
      $lookup: {
        from: Product.collection.name,
        localField: '_id',
        foreignField: 'warehouse',
        as: 'products',
      },
    },
    { $addFields: { productCount: { $size: '$products' } } },
    { $project: { products: 0, __v: 0 } },
  ];
}

// GET /api/warehouses  (RF-24): administrador y empleado.
export async function listWarehouses(req, res, next) {
  try {
    const warehouses = await Warehouse.aggregate(withProductCount())
      .sort({ name: 1 })
      .collation({ locale: 'es', strength: 2 });
    res.json({ data: warehouses });
  } catch (err) {
    next(err);
  }
}

// GET /api/warehouses/:id  (RF-24, RF-42)
export async function getWarehouse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const [warehouse] = await Warehouse.aggregate(
      withProductCount({ _id: new mongoose.Types.ObjectId(id) })
    );
    if (!warehouse) throw notFoundError();

    res.json({ data: warehouse });
  } catch (err) {
    next(err);
  }
}

// POST /api/warehouses  (RF-22, RF-23): solo administrador.
export async function createWarehouse(req, res, next) {
  try {
    const warehouse = await Warehouse.create(pickWarehouseData(req.body));
    res.status(201).json({ data: { ...warehouse.toJSON(), productCount: 0 } });
  } catch (err) {
    next(err?.code === 11000 ? duplicateError() : err);
  }
}

// PUT /api/warehouses/:id  (RF-25, RF-23, RF-42): solo administrador.
// Los productos guardan el _id del almacén, así que siguen asociados aunque cambie el nombre.
export async function updateWarehouse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const warehouse = await Warehouse.findById(id);
    if (!warehouse) throw notFoundError();

    warehouse.set(pickWarehouseData(req.body));
    await warehouse.save(); // save() ejecuta los validadores del modelo (RF-41)

    const productCount = await Product.countDocuments({ warehouse: warehouse._id });
    res.json({ data: { ...warehouse.toJSON(), productCount } });
  } catch (err) {
    next(err?.code === 11000 ? duplicateError() : err);
  }
}
