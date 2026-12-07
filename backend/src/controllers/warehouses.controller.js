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

// confirmCount debe ser un entero mayor o igual a 0 (plan.md §5).
function parseConfirmCount(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  return Number(value);
}

// El número de productos cambió entre la alerta y la confirmación → 409 (RF-47).
// fields.productCount trae el número actual para que el frontend repita la alerta.
function countChangedError(productCount) {
  return new AppError(
    409,
    'WAREHOUSE_COUNT_CHANGED',
    `El número de productos del almacén cambió. Ahora tiene ${productCount}. Confirma de nuevo.`,
    { productCount }
  );
}

// DELETE /api/warehouses/:id?confirmCount=N  (RF-26, RF-28, RF-47): solo administrador.
// Borra el almacén y sus productos en una transacción: todo o nada.
export async function deleteWarehouse(req, res, next) {
  let session;
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const confirmCount = parseConfirmCount(req.query.confirmCount);
    if (confirmCount === null) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Hay datos inválidos. Corrige los campos indicados.', {
        confirmCount: 'Indica el número de productos confirmado (entero mayor o igual a 0).',
      });
    }

    let deletedProducts = 0;
    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const warehouse = await Warehouse.findById(id).session(session);
      if (!warehouse) throw notFoundError();

      const productCount = await Product.countDocuments({ warehouse: warehouse._id }).session(session);
      if (productCount !== confirmCount) throw countChangedError(productCount); // RF-47

      const result = await Product.deleteMany({ warehouse: warehouse._id }).session(session); // RF-28
      await Warehouse.deleteOne({ _id: warehouse._id }).session(session); // RF-26, RF-28
      deletedProducts = result.deletedCount;
    });

    res.json({ data: { _id: id, deletedProducts } });
  } catch (err) {
    next(err);
  } finally {
    if (session) await session.endSession();
  }
}
