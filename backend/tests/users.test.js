import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { seedAdmin } from '../scripts/seed-admin.js';

// Pruebas de la API de usuarios (CP-55 · specs/003 · tarea T5).
// Cubren RF-11 a RF-21 y RF-42 contra /api/users (CP-54). Usan una base en memoria,
// nunca la base compartida de Atlas.

const SECRET = 'secreto-de-prueba-solo-para-tests';
const PASSWORD = 'Clave-Segura-1';
const app = createApp({ jwtSecret: SECRET });

let mongo;
let admin;
let employee;

const tokenFor = (user) =>
  jwt.sign({ name: user.name, email: user.email, role: user.role }, SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: '8h',
  });

// Petición autenticada: api(user).get('/api/users')
const api = (user) => {
  const auth = (req) => (user ? req.set('Authorization', `Bearer ${tokenFor(user)}`) : req);
  return {
    get: (url) => auth(request(app).get(url)),
    post: (url, body) => auth(request(app).post(url)).send(body),
    put: (url, body) => auth(request(app).put(url)).send(body),
    delete: (url) => auth(request(app).delete(url)),
  };
};

const nuevo = (extra = {}) => ({
  name: 'Usuario Prueba',
  email: 'nuevo@compuparts.test',
  password: 'Prueba1234',
  role: 'employee',
  ...extra,
});

const ID_INEXISTENTE = new mongoose.Types.ObjectId().toString();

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

describe('Acceso a /api/users (RF-11)', () => {
  it('RF-11: un empleado no puede consultar usuarios (403 FORBIDDEN)', async () => {
    const res = await api(employee).get('/api/users');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('RF-11: un empleado no puede crear, editar ni eliminar usuarios', async () => {
    const crear = await api(employee).post('/api/users', nuevo());
    const editar = await api(employee).put(`/api/users/${admin._id}`, { name: 'Otro' });
    const eliminar = await api(employee).delete(`/api/users/${admin._id}`);
    expect([crear.status, editar.status, eliminar.status]).toEqual([403, 403, 403]);
    expect(await User.countDocuments()).toBe(2);
  });

  it('sin sesión responde 401 AUTH_REQUIRED', async () => {
    const res = await api().get('/api/users');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('Administrador inicial (RF-12)', () => {
  it('RF-12: el administrador creado con seed:admin puede gestionar usuarios', async () => {
    const { user } = await seedAdmin({ name: 'Admin Inicial', email: 'inicial@compuparts.test', password: PASSWORD });
    const res = await api(user).get('/api/users');
    expect(res.status).toBe(200);
  });
});

describe('POST /api/users (RF-13 a RF-17)', () => {
  it('RF-13: crea la cuenta con datos válidos y la confirma (201)', async () => {
    const res = await api(admin).post('/api/users', nuevo());
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Usuario Prueba', email: 'nuevo@compuparts.test', role: 'employee' });
    expect(await User.countDocuments({ email: 'nuevo@compuparts.test' })).toBe(1);
  });

  it('RF-14: rechaza un correo repetido aunque cambien mayúsculas y espacios (409)', async () => {
    await api(admin).post('/api/users', nuevo());
    const res = await api(admin).post('/api/users', nuevo({ name: 'Duplicado', email: '  NUEVO@CompuParts.test ' }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
    expect(res.body.error.fields).toHaveProperty('email');
    expect(await User.countDocuments({ email: 'nuevo@compuparts.test' })).toBe(1);
  });

  it('RF-15: rechaza una contraseña de menos de 8 caracteres indicando el mínimo (400)', async () => {
    const res = await api(admin).post('/api/users', nuevo({ password: '1234567' }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.password).toMatch(/8 caracteres/);
    expect(await User.countDocuments({ email: 'nuevo@compuparts.test' })).toBe(0);
  });

  it('RF-15: acepta una contraseña de exactamente 8 caracteres', async () => {
    const res = await api(admin).post('/api/users', nuevo({ password: '12345678' }));
    expect(res.status).toBe(201);
  });

  it('RF-16: rechaza un rol que no es admin ni employee (400)', async () => {
    const res = await api(admin).post('/api/users', nuevo({ role: 'gerente' }));
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('role');
  });

  it('RF-41: sin datos indica todos los campos a corregir (400)', async () => {
    const res = await api(admin).post('/api/users', {});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'name', 'password', 'role']);
  });

  it('RF-17: guarda solo el hash y nunca devuelve la contraseña', async () => {
    const res = await api(admin).post('/api/users', nuevo());
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain('Prueba1234');

    const guardado = await User.findOne({ email: 'nuevo@compuparts.test' }).select('+passwordHash');
    expect(guardado.passwordHash).not.toBe('Prueba1234');
    expect(await User.comparePassword('Prueba1234', guardado.passwordHash)).toBe(true);
  });
});

describe('GET /api/users (RF-18, RF-42)', () => {
  it('RF-18: lista nombre, correo y rol de cada usuario, sin contraseñas', async () => {
    const res = await api(admin).get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    for (const u of res.body.data) {
      expect(u).toHaveProperty('name');
      expect(u).toHaveProperty('email');
      expect(u).toHaveProperty('role');
      expect(u).not.toHaveProperty('passwordHash');
    }
  });

  it('RF-18: consulta el detalle de un usuario', async () => {
    const res = await api(admin).get(`/api/users/${employee._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: 'ana@compuparts.test', role: 'employee' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
  });

  it('RF-42: un usuario que no existe o un ID inválido responde 404', async () => {
    const noExiste = await api(admin).get(`/api/users/${ID_INEXISTENTE}`);
    const invalido = await api(admin).get('/api/users/no-es-un-id');
    expect(noExiste.status).toBe(404);
    expect(invalido.status).toBe(404);
    expect(noExiste.body.error.code).toBe('NOT_FOUND');
  });
});

describe('PUT /api/users/:id (RF-19, RF-21, RF-42)', () => {
  it('RF-19: edita nombre y rol y lo confirma (200)', async () => {
    const res = await api(admin).put(`/api/users/${employee._id}`, { name: 'Ana López', role: 'admin' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Ana López', role: 'admin' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
  });

  it('RF-19: cambia la contraseña y la nueva sirve para iniciar sesión', async () => {
    const res = await api(admin).put(`/api/users/${employee._id}`, { password: 'Nueva-Clave-9' });
    expect(res.status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'ana@compuparts.test', password: 'Nueva-Clave-9' });
    expect(login.status).toBe(200);
  });

  it('RF-19: si no se envía contraseña, la anterior se conserva', async () => {
    await api(admin).put(`/api/users/${employee._id}`, { name: 'Ana Editada' });
    const login = await request(app).post('/api/auth/login').send({ email: 'ana@compuparts.test', password: PASSWORD });
    expect(login.status).toBe(200);
  });

  it('RF-15, RF-16: al editar rechaza contraseña corta o rol inválido (400)', async () => {
    const corta = await api(admin).put(`/api/users/${employee._id}`, { password: 'corta' });
    const rol = await api(admin).put(`/api/users/${employee._id}`, { role: 'gerente' });
    expect(corta.status).toBe(400);
    expect(corta.body.error.fields).toHaveProperty('password');
    expect(rol.status).toBe(400);
    expect(rol.body.error.fields).toHaveProperty('role');
  });

  it('RF-21: el administrador no puede quitarse su propio rol (403)', async () => {
    const res = await api(admin).put(`/api/users/${admin._id}`, { role: 'employee' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SELF_ACTION_FORBIDDEN');
    expect((await User.findById(admin._id)).role).toBe('admin');
  });

  it('RF-21: el administrador sí puede editar su propio nombre', async () => {
    const res = await api(admin).put(`/api/users/${admin._id}`, { name: 'Admin Principal', role: 'admin' });
    expect(res.status).toBe(200);
  });

  it('RF-42: editar un usuario que no existe responde 404', async () => {
    const res = await api(admin).put(`/api/users/${ID_INEXISTENTE}`, { name: 'Nadie' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/users/:id (RF-20, RF-21, RF-42)', () => {
  it('RF-20: elimina la cuenta y ya no puede iniciar sesión', async () => {
    const res = await api(admin).delete(`/api/users/${employee._id}`);
    expect(res.status).toBe(200);
    expect(await User.findById(employee._id)).toBeNull();

    const login = await request(app).post('/api/auth/login').send({ email: 'ana@compuparts.test', password: PASSWORD });
    expect(login.status).toBe(401);
  });

  it('RF-20: el token del usuario eliminado deja de servir', async () => {
    const token = tokenFor(employee);
    await api(admin).delete(`/api/users/${employee._id}`);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('RF-21: el administrador no puede eliminar su propia cuenta (403)', async () => {
    const res = await api(admin).delete(`/api/users/${admin._id}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SELF_ACTION_FORBIDDEN');
    expect(await User.findById(admin._id)).not.toBeNull();
  });

  it('RF-42: eliminar un usuario que no existe responde 404', async () => {
    const res = await api(admin).delete(`/api/users/${ID_INEXISTENTE}`);
    expect(res.status).toBe(404);
  });
});
