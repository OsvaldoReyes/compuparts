import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import Warehouse from '../models/Warehouse.js';
import { AppError } from '../middlewares/errorHandler.js';

// Campos que el cliente puede enviar al crear o editar (plan 005 §3).
const EDITABLE_FIELDS = ['name', 'sku', 'category', 'brand', 'price', 'stock', 'warehouse'];

// Toma solo los campos permitidos del cuerpo de la petición.
function pickProductData(body = {}) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

function notFoundError() {
  return new AppError(404, 'NOT_FOUND', 'No se encontró el producto.');
}

// RF-34: el almacén indicado no existe → 400.
function warehouseNotFoundError() {
  return new AppError(400, 'WAREHOUSE_NOT_FOUND', 'El almacén indicado no existe.', {
    warehouse: 'El almacén indicado no existe.',
  });
}

// RF-31: SKU repetido (índice único sin distinguir mayúsculas) → 409.
function duplicateSkuError() {
  return new AppError(409, 'DUPLICATE_SKU', 'Ya existe un producto con ese SKU.', {
    sku: 'Ya existe un producto con ese SKU.',
  });
}

// Traduce el error de índice único de SKU; cualquier otro error sigue igual.
function translateError(err) {
  if (err?.code === 11000 && err.keyPattern?.sku) return duplicateSkuError();
  return err;
}

// RF-34: comprueba que el almacén exista antes de guardar el producto.
async function assertWarehouseExists(warehouseId) {
  if (!mongoose.isValidObjectId(warehouseId)) throw warehouseNotFoundError();
  const exists = await Warehouse.exists({ _id: warehouseId });
  if (!exists) throw warehouseNotFoundError();
}

// RF-36: el producto muestra el nombre de su almacén (no se guarda como texto).
const WAREHOUSE_FIELDS = 'name';

// GET /api/products  (RF-36, RF-37): administrador y empleado.
export async function listProducts(req, res, next) {
  try {
    const filter = {};
    const { warehouse } = req.query;

    if (warehouse !== undefined) {
      if (!mongoose.isValidObjectId(warehouse)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Hay datos inválidos. Corrige los campos indicados.', {
          warehouse: 'Formato inválido.',
        });
      }
      filter.warehouse = warehouse;
    }

    const products = await Product.find(filter)
      .select('-__v')
      .populate('warehouse', WAREHOUSE_FIELDS)
      .sort({ name: 1 });

    res.json({ data: products });
  } catch (err) {
    next(err);
  }
}

// GET /api/products/:id  (RF-36, RF-42): administrador y empleado.
export async function getProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const product = await Product.findById(id)
      .select('-__v')
      .populate('warehouse', WAREHOUSE_FIELDS);
    if (!product) throw notFoundError();

    res.json({ data: product });
  } catch (err) {
    next(err);
  }
}

// POST /api/products  (RF-30 a RF-35): solo administrador.
export async function createProduct(req, res, next) {
  try {
    const data = pickProductData(req.body);
    // Si falta el almacén, el modelo responde con el error de campo requerido.
    if (data.warehouse !== undefined) await assertWarehouseExists(data.warehouse);

    const product = await Product.create(data);
    await product.populate('warehouse', WAREHOUSE_FIELDS);

    res.status(201).json({ data: product });
  } catch (err) {
    next(translateError(err));
  }
}

// PUT /api/products/:id  (RF-38): solo administrador. Permite cambiar de almacén.
export async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const product = await Product.findById(id);
    if (!product) throw notFoundError();

    const data = pickProductData(req.body);
    if (data.warehouse !== undefined) await assertWarehouseExists(data.warehouse);

    product.set(data);
    await product.save(); // save() ejecuta los validadores del modelo (RF-41)
    await product.populate('warehouse', WAREHOUSE_FIELDS);

    res.json({ data: product });
  } catch (err) {
    next(translateError(err));
  }
}

// DELETE /api/products/:id  (RF-39): solo administrador.
export async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw notFoundError();

    const product = await Product.findByIdAndDelete(id);
    if (!product) throw notFoundError();

    res.json({ data: { id: String(product._id) } });
  } catch (err) {
    next(err);
  }
}
