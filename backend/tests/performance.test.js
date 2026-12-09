import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Warehouse from '../src/models/Warehouse.js';
import { Product } from '../src/models/Product.js';
import { seedProducts, countSeed, cleanSeed, SKU_PREFIX } from '../scripts/seed-products.js';

// CP-68 · RF-40 (persistencia) y RNF de rendimiento (< 2 s con 500 productos).
// La medición contra Atlas se hace con `npm run perf:products`; aquí se comprueba lo mismo
// de forma automática con una base en memoria.

const SECRET = 'secreto-de-prueba-solo-para-tests';
const LIMIT_MS = 2000;
const app = createApp({ jwtSecret: SECRET });
let mongo;
let token;

async function timed(req) {
  const inicio = performance.now();
  const res = await req;
  return { res, ms: performance.now() - inicio };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Warehouse.init(), Product.init()]);
  const passwordHash = await User.hashPassword('Clave-Segura-1');
  const admin = await User.create({ name: 'Administrador', email: 'admin@compuparts.test', passwordHash, role: 'admin' });
  token = jwt.sign({ name: admin.name, email: admin.email, role: admin.role }, SECRET, {
    algorithm: 'HS256',
    subject: String(admin._id),
    expiresIn: '8h',
  });
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Semilla de 500 productos (CP-68)', () => {
  it('crea 500 productos repartidos en 5 almacenes de prueba', async () => {
    const r = await seedProducts();
    expect(r.created).toBe(500);
    expect(r.seedProducts).toBe(500);
    expect(r.seedWarehouses).toBe(5);

    const porAlmacen = await Product.aggregate([{ $group: { _id: '$warehouse', n: { $sum: 1 } } }]);
    expect(porAlmacen).toHaveLength(5);
    porAlmacen.forEach(({ n }) => expect(n).toBe(100));
  }, 30000);

  it('es idempotente: correrla otra vez no duplica nada', async () => {
    const r = await seedProducts();
    expect(r.created).toBe(0);
    expect(r.seedProducts).toBe(500);
    expect(await Warehouse.countDocuments()).toBe(5);
  });
});

describe('Rendimiento con 500 productos (RNF < 2 s)', () => {
  const auth = (req) => req.set('Authorization', `Bearer ${token}`);
  let almacenId;
  let productoId;

  it('listar productos responde en menos de 2 s', async () => {
    const { res, ms } = await timed(auth(request(app).get('/api/products')));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(500);
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('listar almacenes con su número de productos responde en menos de 2 s', async () => {
    const { res, ms } = await timed(auth(request(app).get('/api/warehouses')));
    expect(res.status).toBe(200);
    expect(res.body.data.reduce((s, w) => s + w.productCount, 0)).toBe(500);
    almacenId = res.body.data[0]._id;
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('filtrar por almacén responde en menos de 2 s', async () => {
    const { res, ms } = await timed(auth(request(app).get('/api/products')).query({ warehouse: almacenId }));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(100);
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('crear, editar y eliminar un producto responden en menos de 2 s', async () => {
    const crear = await timed(
      auth(request(app).post('/api/products')).send({
        name: 'Producto temporal',
        sku: 'PERF-TEST-1',
        category: 'Otro',
        brand: 'Prueba',
        price: 100,
        stock: 1,
        warehouse: almacenId,
      })
    );
    expect(crear.res.status).toBe(201);
    expect(crear.ms).toBeLessThan(LIMIT_MS);
    productoId = crear.res.body.data._id;

    const editar = await timed(auth(request(app).put(`/api/products/${productoId}`)).send({ stock: 2 }));
    expect(editar.res.status).toBe(200);
    expect(editar.ms).toBeLessThan(LIMIT_MS);

    const eliminar = await timed(auth(request(app).delete(`/api/products/${productoId}`)));
    expect(eliminar.res.status).toBe(200);
    expect(eliminar.ms).toBeLessThan(LIMIT_MS);
  });
});

describe('Persistencia al reiniciar (RF-40)', () => {
  it('los datos siguen ahí después de cerrar y volver a abrir la conexión', async () => {
    const antes = await countSeed();
    const uri = mongo.getUri();

    // Simula el reinicio del backend: se cierra la conexión y se vuelve a abrir.
    await mongoose.disconnect();
    await mongoose.connect(uri);

    const despues = await countSeed();
    expect(despues).toEqual(antes);
    expect(despues.seedProducts).toBe(500);
    const res = await request(app).get('/api/products').set('Authorization', `Bearer ${token}`);
    expect(res.body.data).toHaveLength(500);
  });
});

describe('Limpieza de los datos de prueba', () => {
  it('--clean borra solo los productos SEED- y sus almacenes vacíos', async () => {
    const real = await Warehouse.create({ name: 'Almacén real', location: 'Texcoco' });
    await Product.create({ name: 'Producto real', sku: 'REAL-1', category: 'Otro', brand: 'X', price: 10, stock: 1, warehouse: real._id });

    const r = await cleanSeed();
    expect(r).toEqual({ products: 500, warehouses: 5 });
    expect(await Product.countDocuments({ sku: { $regex: `^${SKU_PREFIX}` } })).toBe(0);
    expect(await Product.countDocuments()).toBe(1);
    expect(await Warehouse.countDocuments()).toBe(1);
  });
});
