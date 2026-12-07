import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Warehouse from '../src/models/Warehouse.js';
import { Product } from '../src/models/Product.js';

// CP-60 · Eliminación en cascada (Plan 004 §5).
// Las transacciones necesitan un replica set, por eso aquí se usa MongoMemoryReplSet (D10).

const SECRET = 'secreto-de-prueba-solo-para-tests';
const app = createApp({ jwtSecret: SECRET });
let replSet;
let adminToken;
let employeeToken;

const tokenFor = (user) =>
  jwt.sign({ name: user.name, email: user.email, role: user.role }, SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: '8h',
  });

const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`);
const asEmployee = (req) => req.set('Authorization', `Bearer ${employeeToken}`);
const deleteUrl = (id, confirmCount) =>
  confirmCount === undefined
    ? `/api/warehouses/${id}`
    : `/api/warehouses/${id}?confirmCount=${confirmCount}`;

let skuCounter = 0;
const createProducts = (warehouse, count) =>
  Product.insertMany(
    Array.from({ length: count }, () => {
      skuCounter += 1;
      return {
        name: `Producto ${skuCounter}`,
        sku: `DEL-${skuCounter}`,
        category: 'Otro',
        brand: 'Genérica',
        price: 100,
        stock: 1,
        warehouse: warehouse._id,
      };
    })
  );

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all([User.init(), Warehouse.init(), Product.init()]);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Warehouse.deleteMany({}), Product.deleteMany({})]);
  const passwordHash = await User.hashPassword('Clave-Segura-1');
  const admin = await User.create({ name: 'Administrador', email: 'admin@compuparts.test', passwordHash, role: 'admin' });
  const employee = await User.create({ name: 'Ana Empleada', email: 'ana@compuparts.test', passwordHash, role: 'employee' });
  adminToken = tokenFor(admin);
  employeeToken = tokenFor(employee);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DELETE /api/warehouses/:id (CP-60)', () => {
  it('RF-26: elimina un almacén sin productos con confirmCount=0', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 0)));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ _id: String(norte._id), deletedProducts: 0 });
    expect(await Warehouse.findById(norte._id)).toBeNull();
  });

  it('RF-28: elimina el almacén y solo sus productos', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    const sur = await Warehouse.create({ name: 'Sur', location: 'Chalco' });
    await createProducts(norte, 3);
    await createProducts(sur, 2);

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 3)));

    expect(res.status).toBe(200);
    expect(res.body.data.deletedProducts).toBe(3);
    expect(await Warehouse.findById(norte._id)).toBeNull();
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(0);
    expect(await Warehouse.findById(sur._id)).not.toBeNull();
    expect(await Product.countDocuments({ warehouse: sur._id })).toBe(2);
  });

  it('RF-28: después de eliminarlo ya no aparece en la lista ni en el detalle', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 1);

    await asAdmin(request(app).delete(deleteUrl(norte._id, 1))).expect(200);

    const list = await asAdmin(request(app).get('/api/warehouses'));
    expect(list.body.data).toHaveLength(0);
    const detail = await asAdmin(request(app).get(`/api/warehouses/${norte._id}`));
    expect(detail.status).toBe(404);
  });

  it('RF-47: si se agregaron productos desde la alerta, no elimina nada y regresa el número actual', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 3);

    // La alerta mostró 2 productos, pero ahora hay 3.
    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 2)));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('WAREHOUSE_COUNT_CHANGED');
    expect(res.body.error.fields.productCount).toBe(3);
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(3);
  });

  it('RF-47: si el almacén estaba vacío en la alerta y ahora tiene productos, no elimina nada', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 1);

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 0)));

    expect(res.status).toBe(409);
    expect(res.body.error.fields.productCount).toBe(1);
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(1);
  });

  it('RF-47: si se quitaron productos desde la alerta, tampoco elimina nada', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 2);

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 5)));

    expect(res.status).toBe(409);
    expect(res.body.error.fields.productCount).toBe(2);
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(2);
  });

  it('todo o nada: si falla a mitad de la transacción, no se borra ningún producto', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 3);
    // Simula una falla justo después de borrar los productos.
    vi.spyOn(Warehouse, 'deleteOne').mockImplementationOnce(() => ({
      session: () => Promise.reject(new Error('Falla simulada')),
    }));

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, 3)));

    expect(res.status).toBe(500);
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(3);
  });

  it.each([
    ['sin confirmCount', undefined],
    ['negativo', '-1'],
    ['con decimales', '1.5'],
    ['texto', 'abc'],
  ])('responde 400 si confirmCount es inválido (%s) y no elimina nada', async (_caso, value) => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asAdmin(request(app).delete(deleteUrl(norte._id, value)));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty('confirmCount');
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
  });

  it('RF-42: responde 404 si el almacén no existe', async () => {
    const id = new mongoose.Types.ObjectId();
    const res = await asAdmin(request(app).delete(deleteUrl(id, 0)));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('RF-42: responde 404 si el id tiene un formato inválido', async () => {
    const res = await asAdmin(request(app).delete(deleteUrl('no-es-un-id', 0)));
    expect(res.status).toBe(404);
  });

  it('RF-09: el empleado no puede eliminar (403) y no se borra nada', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 1);

    const res = await asEmployee(request(app).delete(deleteUrl(norte._id, 1)));

    expect(res.status).toBe(403);
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(1);
  });

  it('sin sesión responde 401', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    const res = await request(app).delete(deleteUrl(norte._id, 0));
    expect(res.status).toBe(401);
    expect(await Warehouse.findById(norte._id)).not.toBeNull();
  });
});
