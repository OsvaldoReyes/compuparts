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
let norte;
let sur;

const tokenFor = (user) =>
  jwt.sign({ name: user.name, email: user.email, role: user.role }, SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: '8h',
  });

const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`);
const asEmployee = (req) => req.set('Authorization', `Bearer ${employeeToken}`);

// Datos válidos de un producto; cada prueba cambia solo lo que necesita.
const productoValido = (cambios = {}) => ({
  name: 'Ryzen 5 5600',
  sku: 'cpu-001',
  category: 'Procesador',
  brand: 'AMD',
  price: 2500,
  stock: 10,
  warehouse: String(norte._id),
  ...cambios,
});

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
  norte = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
  sur = await Warehouse.create({ name: 'Sur', location: 'Chalco' });
});

describe('POST /api/products (CP-39)', () => {
  it('RF-30: el administrador crea un producto válido y recibe el almacén con su nombre', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido()));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      name: 'Ryzen 5 5600',
      sku: 'CPU-001',
      category: 'Procesador',
      brand: 'AMD',
      price: 2500,
      stock: 10,
    });
    expect(res.body.data.warehouse).toMatchObject({ name: 'Norte' });
  });

  it('RF-31: rechaza un SKU repetido sin distinguir mayúsculas ni espacios', async () => {
    await asAdmin(request(app).post('/api/products').send(productoValido()));

    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ sku: '  CPU-001 ' })));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_SKU');
    expect(res.body.error.fields.sku).toBeDefined();
  });

  it('RF-32: rechaza un precio de 0', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ price: 0 })));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.price).toBeDefined();
  });

  it('RF-32: rechaza un precio negativo', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ price: -100 })));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.price).toBeDefined();
  });

  it('RF-33: acepta existencias en cero', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ stock: 0 })));

    expect(res.status).toBe(201);
    expect(res.body.data.stock).toBe(0);
  });

  it('RF-33: rechaza existencias negativas', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ stock: -1 })));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.stock).toBeDefined();
  });

  it('RF-33: rechaza existencias decimales', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ stock: 1.5 })));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.stock).toBeDefined();
  });

  it('RF-34: rechaza un almacén que no existe', async () => {
    const res = await asAdmin(
      request(app)
        .post('/api/products')
        .send(productoValido({ warehouse: String(new mongoose.Types.ObjectId()) }))
    );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WAREHOUSE_NOT_FOUND');
  });

  it('RF-34: rechaza un identificador de almacén con formato inválido', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ warehouse: 'abc' })));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WAREHOUSE_NOT_FOUND');
  });

  it('RF-35: rechaza una categoría fuera de la lista', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ category: 'Laptop' })));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.category).toBeDefined();
  });

  it('name: rechaza un nombre de 1 carácter', async () => {
    const res = await asAdmin(request(app).post('/api/products').send(productoValido({ name: 'A' })));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.name).toBeDefined();
  });

  it('RF-09: el empleado no puede crear productos (403)', async () => {
    const res = await asEmployee(request(app).post('/api/products').send(productoValido()));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('RF-04: sin sesión no se puede crear (401)', async () => {
    const res = await request(app).post('/api/products').send(productoValido());

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('GET /api/products (CP-39)', () => {
  beforeEach(async () => {
    await Product.create([
      { ...productoValido({ sku: 'CPU-001' }), name: 'Ryzen 5 5600' },
      { ...productoValido({ sku: 'RAM-001', name: 'Memoria 16 GB', category: 'Memoria RAM', warehouse: sur._id }) },
    ]);
  });

  it('RF-36: el empleado ve el listado con el nombre de cada almacén', async () => {
    const res = await asEmployee(request(app).get('/api/products'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    const ram = res.body.data.find((p) => p.sku === 'RAM-001');
    expect(ram.warehouse).toMatchObject({ name: 'Sur' });
    expect(ram).toMatchObject({ name: 'Memoria 16 GB', category: 'Memoria RAM', price: 2500, stock: 10 });
  });

  it('RF-37: filtra los productos por almacén', async () => {
    const res = await asAdmin(request(app).get(`/api/products?warehouse=${sur._id}`));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].sku).toBe('RAM-001');
  });

  it('RF-37: un filtro con formato inválido responde 400', async () => {
    const res = await asAdmin(request(app).get('/api/products?warehouse=abc'));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.warehouse).toBeDefined();
  });

  it('lista vacía: responde un arreglo vacío', async () => {
    await Product.deleteMany({});

    const res = await asEmployee(request(app).get('/api/products'));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

describe('GET /api/products/:id (CP-39)', () => {
  it('RF-36: devuelve el detalle de un producto', async () => {
    const producto = await Product.create(productoValido());

    const res = await asEmployee(request(app).get(`/api/products/${producto._id}`));

    expect(res.status).toBe(200);
    expect(res.body.data.sku).toBe('CPU-001');
    expect(res.body.data.warehouse).toMatchObject({ name: 'Norte' });
  });

  it('RF-42: un identificador que no existe responde 404', async () => {
    const res = await asAdmin(request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`));

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('RF-42: un identificador con formato inválido responde 404', async () => {
    const res = await asAdmin(request(app).get('/api/products/abc'));

    expect(res.status).toBe(404);
  });
});

describe('PUT /api/products/:id (CP-39)', () => {
  it('RF-38: el administrador edita el producto y lo cambia de almacén', async () => {
    const producto = await Product.create(productoValido());

    const res = await asAdmin(
      request(app).put(`/api/products/${producto._id}`).send({ price: 2300, warehouse: String(sur._id) })
    );

    expect(res.status).toBe(200);
    expect(res.body.data.price).toBe(2300);
    expect(res.body.data.warehouse).toMatchObject({ name: 'Sur' });
  });

  it('RF-31: no permite usar el SKU de otro producto', async () => {
    await Product.create(productoValido({ sku: 'CPU-001' }));
    const otro = await Product.create(productoValido({ sku: 'RAM-001', name: 'Memoria 16 GB' }));

    const res = await asAdmin(request(app).put(`/api/products/${otro._id}`).send({ sku: 'cpu-001' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_SKU');
  });

  it('RF-34: no permite cambiar a un almacén inexistente', async () => {
    const producto = await Product.create(productoValido());

    const res = await asAdmin(
      request(app).put(`/api/products/${producto._id}`).send({ warehouse: String(new mongoose.Types.ObjectId()) })
    );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WAREHOUSE_NOT_FOUND');
  });

  it('RF-33: rechaza existencias negativas al editar', async () => {
    const producto = await Product.create(productoValido());

    const res = await asAdmin(request(app).put(`/api/products/${producto._id}`).send({ stock: -3 }));

    expect(res.status).toBe(400);
    expect(res.body.error.fields.stock).toBeDefined();
  });

  it('RF-09: el empleado no puede editar (403)', async () => {
    const producto = await Product.create(productoValido());

    const res = await asEmployee(request(app).put(`/api/products/${producto._id}`).send({ price: 1 }));

    expect(res.status).toBe(403);
  });

  it('RF-42: editar un producto que no existe responde 404', async () => {
    const res = await asAdmin(
      request(app).put(`/api/products/${new mongoose.Types.ObjectId()}`).send({ price: 1 })
    );

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/products/:id (CP-39)', () => {
  it('RF-39: el administrador elimina el producto y deja de aparecer en el listado', async () => {
    const producto = await Product.create(productoValido());

    const res = await asAdmin(request(app).delete(`/api/products/${producto._id}`));
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(String(producto._id));

    const lista = await asEmployee(request(app).get('/api/products'));
    expect(lista.body.data).toEqual([]);
  });

  it('RF-09: el empleado no puede eliminar (403) y el producto sigue existiendo', async () => {
    const producto = await Product.create(productoValido());

    const res = await asEmployee(request(app).delete(`/api/products/${producto._id}`));

    expect(res.status).toBe(403);
    expect(await Product.findById(producto._id)).not.toBeNull();
  });

  it('RF-42: eliminar un producto que no existe responde 404', async () => {
    const res = await asAdmin(request(app).delete(`/api/products/${new mongoose.Types.ObjectId()}`));

    expect(res.status).toBe(404);
  });
});
