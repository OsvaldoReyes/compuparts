import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Warehouse from '../src/models/Warehouse.js';
import { Product } from '../src/models/Product.js';

const SECRET = 'secreto-de-prueba-solo-para-tests';
const app = createApp({ jwtSecret: SECRET });
let mongo;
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

let skuCounter = 0;
const createProducts = (warehouse, count) =>
  Product.insertMany(
    Array.from({ length: count }, () => {
      skuCounter += 1;
      return {
        name: `Producto ${skuCounter}`,
        sku: `SKU-${skuCounter}`,
        category: 'Otro',
        brand: 'Genérica',
        price: 100,
        stock: 1,
        warehouse: warehouse._id,
      };
    })
  );

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Warehouse.init(), Product.init()]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Warehouse.deleteMany({}), Product.deleteMany({})]);
  const passwordHash = await User.hashPassword('Clave-Segura-1');
  const admin = await User.create({ name: 'Administrador', email: 'admin@compuparts.test', passwordHash, role: 'admin' });
  const employee = await User.create({ name: 'Ana Empleada', email: 'ana@compuparts.test', passwordHash, role: 'employee' });
  adminToken = tokenFor(admin);
  employeeToken = tokenFor(employee);
});

describe('GET /api/warehouses (CP-59)', () => {
  it('RF-24: lista los almacenes con nombre, ubicación y número de productos', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    const sur = await Warehouse.create({ name: 'Sur', location: 'Chalco' });
    await createProducts(norte, 3);

    const res = await asAdmin(request(app).get('/api/warehouses'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    const byName = Object.fromEntries(res.body.data.map((w) => [w.name, w]));
    expect(byName.Norte).toMatchObject({ location: 'Texcoco', productCount: 3 });
    expect(byName.Sur).toMatchObject({ location: 'Chalco', productCount: 0 });
    expect(String(byName.Sur._id)).toBe(String(sur._id));
  });

  it('RF-24: el empleado también puede consultar la lista', async () => {
    await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asEmployee(request(app).get('/api/warehouses'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('RF-24: con la lista vacía responde un arreglo vacío', async () => {
    const res = await asAdmin(request(app).get('/api/warehouses'));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('RF-04: sin token responde 401', async () => {
    const res = await request(app).get('/api/warehouses');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('GET /api/warehouses/:id (CP-59)', () => {
  it('RF-24: devuelve un almacén con su número de productos', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 2);

    const res = await asEmployee(request(app).get(`/api/warehouses/${norte._id}`));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Norte', location: 'Texcoco', productCount: 2 });
  });

  it('RF-42: un almacén que no existe responde 404', async () => {
    const res = await asAdmin(request(app).get(`/api/warehouses/${new mongoose.Types.ObjectId()}`));

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('RF-42: un identificador mal formado responde 404', async () => {
    const res = await asAdmin(request(app).get('/api/warehouses/no-es-un-id'));

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('POST /api/warehouses (CP-59)', () => {
  it('RF-22: el administrador crea un almacén y recibe 201', async () => {
    const res = await asAdmin(request(app).post('/api/warehouses'))
      .send({ name: 'Almacén Peñón', location: 'Iztapalapa', description: 'Bodega principal' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      name: 'Almacén Peñón',
      location: 'Iztapalapa',
      description: 'Bodega principal',
      productCount: 0,
    });
    expect(await Warehouse.countDocuments()).toBe(1);
  });

  it('RF-23: un nombre repetido con mayúsculas o espacios distintos responde 409 DUPLICATE_WAREHOUSE', async () => {
    await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asAdmin(request(app).post('/api/warehouses')).send({ name: '  NORTE ', location: 'Chalco' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_WAREHOUSE');
    expect(res.body.error.fields.name).toBeDefined();
    expect(await Warehouse.countDocuments()).toBe(1);
  });

  it('RF-41: sin nombre ni ubicación responde 400 indicando los campos', async () => {
    const res = await asAdmin(request(app).post('/api/warehouses')).send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty('name');
    expect(res.body.error.fields).toHaveProperty('location');
  });

  it('RF-09: un empleado no puede crear almacenes (403)', async () => {
    const res = await asEmployee(request(app).post('/api/warehouses')).send({ name: 'Norte', location: 'Texcoco' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await Warehouse.countDocuments()).toBe(0);
  });

  it('ignora campos que no son del almacén', async () => {
    const res = await asAdmin(request(app).post('/api/warehouses'))
      .send({ name: 'Norte', location: 'Texcoco', productCount: 99, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.productCount).toBe(0);
    expect(res.body.data).not.toHaveProperty('role');
  });
});

describe('PUT /api/warehouses/:id (CP-59)', () => {
  it('RF-25: el administrador edita un almacén y sus productos siguen asociados', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    await createProducts(norte, 2);

    const res = await asAdmin(request(app).put(`/api/warehouses/${norte._id}`))
      .send({ name: 'Norte Centro', location: 'Texcoco, Edomex' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Norte Centro', location: 'Texcoco, Edomex', productCount: 2 });
    expect(await Product.countDocuments({ warehouse: norte._id })).toBe(2);
  });

  it('RF-25: puede cambiar solo las mayúsculas de su propio nombre', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asAdmin(request(app).put(`/api/warehouses/${norte._id}`)).send({ name: 'NORTE' });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('NORTE');
  });

  it('RF-23: renombrar con el nombre de otro almacén responde 409', async () => {
    await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
    const sur = await Warehouse.create({ name: 'Sur', location: 'Chalco' });

    const res = await asAdmin(request(app).put(`/api/warehouses/${sur._id}`)).send({ name: 'norte' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_WAREHOUSE');
  });

  it('RF-41: datos inválidos responden 400 con el campo', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asAdmin(request(app).put(`/api/warehouses/${norte._id}`)).send({ location: 'X' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('location');
  });

  it('RF-42: editar un almacén que no existe responde 404', async () => {
    const res = await asAdmin(request(app).put(`/api/warehouses/${new mongoose.Types.ObjectId()}`))
      .send({ name: 'Norte' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('RF-09: un empleado no puede editar almacenes (403)', async () => {
    const norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    const res = await asEmployee(request(app).put(`/api/warehouses/${norte._id}`)).send({ name: 'Otro' });

    expect(res.status).toBe(403);
    expect((await Warehouse.findById(norte._id)).name).toBe('Norte');
  });
});
