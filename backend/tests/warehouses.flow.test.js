import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Warehouse from '../src/models/Warehouse.js';
import { Product } from '../src/models/Product.js';

// CP-62 · Pruebas integradas del módulo de almacenes (Plan 004, T5).
// Recorren los flujos completos solo con la API, como lo haría la pantalla de CP-61:
// almacenes y productos juntos, con transacciones reales (MongoMemoryReplSet).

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

const admin = (req) => req.set('Authorization', `Bearer ${adminToken}`);
const employee = (req) => req.set('Authorization', `Bearer ${employeeToken}`);

let skuCounter = 0;
const nuevoProducto = (warehouseId) => {
  skuCounter += 1;
  return {
    name: `Memoria RAM ${skuCounter}`,
    sku: `FLOW-${skuCounter}`,
    category: 'Memoria RAM',
    brand: 'Kingston',
    price: 850,
    stock: 4,
    warehouse: warehouseId,
  };
};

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
  const a = await User.create({ name: 'Administrador', email: 'admin@compuparts.test', passwordHash, role: 'admin' });
  const e = await User.create({ name: 'Ana Empleada', email: 'ana@compuparts.test', passwordHash, role: 'employee' });
  adminToken = tokenFor(a);
  employeeToken = tokenFor(e);
});

describe('Flujos completos del módulo de almacenes (CP-62)', () => {
  it('RF-22 a RF-28 y RF-47: alta, duplicado, productos, edición, alerta con cambio y borrado en cascada', async () => {
    // RF-22: el administrador registra un almacén.
    const alta = await admin(request(app).post('/api/warehouses')).send({ name: 'Norte', location: 'Texcoco' });
    expect(alta.status).toBe(201);
    const id = alta.body.data._id;

    // RF-23: el mismo nombre con otras mayúsculas y espacios se rechaza.
    const duplicado = await admin(request(app).post('/api/warehouses')).send({ name: '  NORTE ', location: 'Chalco' });
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.error.code).toBe('DUPLICATE_WAREHOUSE');

    // Se registran dos productos en el almacén con la API de productos.
    for (let i = 0; i < 2; i += 1) {
      await admin(request(app).post('/api/products')).send(nuevoProducto(id)).expect(201);
    }

    // RF-24: la lista muestra el número de productos; el empleado también la ve.
    const lista = await employee(request(app).get('/api/warehouses'));
    expect(lista.status).toBe(200);
    expect(lista.body.data).toEqual([expect.objectContaining({ name: 'Norte', productCount: 2 })]);

    // RF-25: al editar el almacén sus productos siguen asociados.
    const edicion = await admin(request(app).put(`/api/warehouses/${id}`)).send({ name: 'Norte Centro', location: 'Texcoco' });
    expect(edicion.status).toBe(200);
    expect(edicion.body.data.productCount).toBe(2);

    // RF-27: la alerta se arma con el número de productos del almacén.
    const alerta = await admin(request(app).get(`/api/warehouses/${id}`));
    expect(alerta.body.data.productCount).toBe(2);

    // Mientras la alerta está abierta, otro administrador agrega un producto.
    await admin(request(app).post('/api/products')).send(nuevoProducto(id)).expect(201);

    // RF-47: se confirma con el número viejo → no se elimina nada y llega el número actual.
    const conCambio = await admin(request(app).delete(`/api/warehouses/${id}`)).query({ confirmCount: 2 });
    expect(conCambio.status).toBe(409);
    expect(conCambio.body.error.code).toBe('WAREHOUSE_COUNT_CHANGED');
    expect(conCambio.body.error.fields.productCount).toBe(3);
    expect(await Product.countDocuments({ warehouse: id })).toBe(3);

    // RF-28: se confirma de nuevo con el número actualizado → se elimina el almacén y sus productos.
    const borrado = await admin(request(app).delete(`/api/warehouses/${id}`)).query({ confirmCount: 3 });
    expect(borrado.status).toBe(200);
    expect(borrado.body.data.deletedProducts).toBe(3);

    const almacenes = await admin(request(app).get('/api/warehouses'));
    expect(almacenes.body.data).toEqual([]);
    const productos = await admin(request(app).get('/api/products'));
    expect(productos.body.data).toEqual([]);
  });

  it('RF-26: un almacén vacío se elimina con confirmCount=0', async () => {
    const alta = await admin(request(app).post('/api/warehouses')).send({ name: 'Sur', location: 'Chalco' });
    const id = alta.body.data._id;

    const alerta = await admin(request(app).get(`/api/warehouses/${id}`));
    expect(alerta.body.data.productCount).toBe(0);

    const borrado = await admin(request(app).delete(`/api/warehouses/${id}`)).query({ confirmCount: 0 });
    expect(borrado.status).toBe(200);
    expect(borrado.body.data.deletedProducts).toBe(0);
    await admin(request(app).get(`/api/warehouses/${id}`)).expect(404);
  });

  it('RF-28: borrar un almacén no toca los productos de otros almacenes', async () => {
    const norte = (await admin(request(app).post('/api/warehouses')).send({ name: 'Norte', location: 'Texcoco' })).body.data;
    const sur = (await admin(request(app).post('/api/warehouses')).send({ name: 'Sur', location: 'Chalco' })).body.data;
    await admin(request(app).post('/api/products')).send(nuevoProducto(norte._id)).expect(201);
    const delSur = await admin(request(app).post('/api/products')).send(nuevoProducto(sur._id)).expect(201);

    await admin(request(app).delete(`/api/warehouses/${norte._id}`)).query({ confirmCount: 1 }).expect(200);

    const productoSur = await admin(request(app).get(`/api/products/${delSur.body.data._id}`));
    expect(productoSur.status).toBe(200);
    const lista = await admin(request(app).get('/api/warehouses'));
    expect(lista.body.data).toEqual([expect.objectContaining({ name: 'Sur', productCount: 1 })]);
  });

  it('RF-29: sin confirmación el servidor no elimina nada', async () => {
    const alta = await admin(request(app).post('/api/warehouses')).send({ name: 'Oriente', location: 'Chimalhuacán' });
    const id = alta.body.data._id;
    await admin(request(app).post('/api/products')).send(nuevoProducto(id)).expect(201);

    // Cancelar en la pantalla no envía petición; si llegara un DELETE sin confirmCount, se rechaza.
    const sinConfirmar = await admin(request(app).delete(`/api/warehouses/${id}`));
    expect(sinConfirmar.status).toBe(400);

    const detalle = await admin(request(app).get(`/api/warehouses/${id}`));
    expect(detalle.body.data.productCount).toBe(1);
  });

  it('casos límite: acentos y «ñ» se guardan y se muestran sin cambios', async () => {
    const datos = { name: 'Almacén Peñón', location: 'Nezahualcóyotl', description: 'Bodega de periféricos y señalización' };
    await admin(request(app).post('/api/warehouses')).send(datos).expect(201);

    const lista = await employee(request(app).get('/api/warehouses'));
    expect(lista.body.data[0]).toMatchObject(datos);
  });

  it('RF-09 y RF-10: el empleado consulta pero no puede crear, editar ni eliminar', async () => {
    const alta = await admin(request(app).post('/api/warehouses')).send({ name: 'Poniente', location: 'Naucalpan' });
    const id = alta.body.data._id;

    await employee(request(app).get('/api/warehouses')).expect(200);
    await employee(request(app).get(`/api/warehouses/${id}`)).expect(200);
    await employee(request(app).post('/api/warehouses')).send({ name: 'Otro', location: 'Texcoco' }).expect(403);
    await employee(request(app).put(`/api/warehouses/${id}`)).send({ name: 'Cambio' }).expect(403);
    await employee(request(app).delete(`/api/warehouses/${id}`)).query({ confirmCount: 0 }).expect(403);

    expect(await Warehouse.countDocuments()).toBe(1);
  });
});
