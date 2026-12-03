import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { verifyToken } from '../src/middlewares/verifyToken.js';
import { requireRole } from '../src/middlewares/requireRole.js';
import User from '../src/models/User.js';

const SECRET = 'secreto-de-prueba-solo-para-tests';
const PASSWORD = 'Clave-Segura-1';
let mongo;
let admin;
let employee;

// App mínima con una ruta solo para administradores, para probar requireRole.
function adminApp() {
  const app = express();
  app.locals.jwtSecret = SECRET;
  app.get('/solo-admin', verifyToken, requireRole('admin'), (req, res) => res.json({ data: 'ok' }));
  app.use(errorHandler);
  return app;
}

const tokenFor = (user, options = {}) =>
  jwt.sign({ name: user.name, email: user.email, role: user.role }, SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: '8h',
    ...options,
  });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  const passwordHash = await User.hashPassword(PASSWORD);
  admin = await User.create({ name: 'Administrador', email: 'admin@compuparts.test', passwordHash, role: 'admin' });
  employee = await User.create({ name: 'Ana Empleada', email: 'ana@compuparts.test', passwordHash, role: 'employee' });
});

describe('POST /api/auth/login (CP-25)', () => {
  const app = createApp({ jwtSecret: SECRET });

  it('RF-01, RF-03: un login correcto devuelve token y usuario sin contraseña', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@compuparts.test', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ email: 'admin@compuparts.test', role: 'admin' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    const payload = jwt.verify(res.body.data.token, SECRET);
    expect(payload).toMatchObject({ sub: String(admin._id), name: 'Administrador', email: 'admin@compuparts.test', role: 'admin' });
  });

  it('RF-03: el token dura 8 horas', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@compuparts.test', password: PASSWORD });
    const { exp, iat } = jwt.verify(res.body.data.token, SECRET);
    expect(exp - iat).toBe(8 * 60 * 60);
  });

  it('RF-01: acepta el correo con mayúsculas y espacios', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: '  ADMIN@CompuParts.test ', password: PASSWORD });
    expect(res.status).toBe(200);
  });

  it('RF-02: correo inexistente y contraseña incorrecta dan exactamente la misma respuesta', async () => {
    const noUser = await request(app).post('/api/auth/login').send({ email: 'nadie@compuparts.test', password: PASSWORD });
    const badPass = await request(app).post('/api/auth/login').send({ email: 'admin@compuparts.test', password: 'incorrecta-123' });
    expect(noUser.status).toBe(401);
    expect(badPass.status).toBe(401);
    expect(noUser.body).toEqual(badPass.body);
    expect(noUser.body.error).toEqual({ code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña incorrectos' });
  });

  it('RF-41: sin correo o sin contraseña responde 400 e indica el campo', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'password']);
  });

  it('un correo enviado como objeto no se usa como filtro de Mongo', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: '' }, password: PASSWORD });
    expect(res.status).toBe(400);
  });
});

describe('verifyToken y GET /api/auth/me (CP-26, CP-25)', () => {
  const app = createApp({ jwtSecret: SECRET });
  const me = (token) => {
    const req = request(app).get('/api/auth/me');
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  it('RF-45, RF-46: /auth/me devuelve el usuario vigente', async () => {
    const res = await me(tokenFor(admin));
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ email: 'admin@compuparts.test', role: 'admin' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('RF-04: sin token responde 401 AUTH_REQUIRED', async () => {
    const res = await me();
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('RF-05, RF-44: un token firmado con otro secreto responde 401 TOKEN_INVALID', async () => {
    const forged = jwt.sign({ role: 'admin' }, 'otro-secreto', { subject: String(admin._id), expiresIn: '8h' });
    const res = await me(forged);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
  });

  it('RF-44: un token con el contenido alterado responde 401 TOKEN_INVALID', async () => {
    const [header, , signature] = tokenFor(employee).split('.');
    const payload = Buffer.from(JSON.stringify({ sub: String(employee._id), role: 'admin' })).toString('base64url');
    const res = await me(`${header}.${payload}.${signature}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
  });

  it('RF-06: un token expirado responde 401 TOKEN_EXPIRED', async () => {
    const res = await me(tokenFor(admin, { expiresIn: '-1s' }));
    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: 'TOKEN_EXPIRED', message: 'Tu sesión expiró' });
  });

  it('RF-45: el token de un usuario eliminado responde 401 TOKEN_INVALID', async () => {
    const token = tokenFor(employee);
    await User.deleteOne({ _id: employee._id });
    const res = await me(token);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
  });

  it('un sub con formato inválido responde 401 TOKEN_INVALID (no 404)', async () => {
    const res = await me(jwt.sign({ role: 'admin' }, SECRET, { subject: 'no-es-un-id', expiresIn: '8h' }));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
  });
});

describe('requireRole (CP-26)', () => {
  const app = adminApp();
  const get = (token) => request(app).get('/solo-admin').set('Authorization', `Bearer ${token}`);

  it('RF-09: un administrador entra a una ruta de administrador', async () => {
    const res = await get(tokenFor(admin));
    expect(res.status).toBe(200);
  });

  it('RF-09: un empleado recibe 403 FORBIDDEN', async () => {
    const res = await get(tokenFor(employee));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('RF-46: si el rol cambia después de emitir el token, aplica el rol actual de la base', async () => {
    const token = tokenFor(admin); // el token dice "admin"
    await User.updateOne({ _id: admin._id }, { role: 'employee' });
    const res = await get(token);
    expect(res.status).toBe(403);
  });

  it('RF-46: un empleado ascendido a admin entra aunque su token diga employee', async () => {
    const token = tokenFor(employee);
    await User.updateOne({ _id: employee._id }, { role: 'admin' });
    const res = await get(token);
    expect(res.status).toBe(200);
  });
});
