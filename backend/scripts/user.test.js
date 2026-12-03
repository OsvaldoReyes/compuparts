import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User.js';
import { seedAdmin } from '../scripts/seed-admin.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init(); // crea el índice único antes de probar
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const valid = { name: 'Ana López', email: 'ana@compuparts.test', passwordHash: 'hash', role: 'employee' };

describe('Modelo User (CP-51)', () => {
  it('RF-14: guarda el correo en minúsculas y sin espacios', async () => {
    const user = await User.create({ ...valid, email: '  ANA@CompuParts.test ' });
    expect(user.email).toBe('ana@compuparts.test');
  });

  it('RF-14: rechaza un correo repetido aunque cambien las mayúsculas', async () => {
    await User.create(valid);
    await expect(User.create({ ...valid, email: 'ANA@compuparts.test' })).rejects.toMatchObject({ code: 11000 });
  });

  it('RF-16: solo acepta los roles admin y employee', async () => {
    const error = new User({ ...valid, role: 'gerente' }).validateSync();
    expect(error.errors.role).toBeDefined();
  });

  it('valida nombre, correo y contraseña obligatorios', () => {
    const error = new User({ role: 'admin' }).validateSync();
    expect(Object.keys(error.errors).sort()).toEqual(['email', 'name', 'passwordHash']);
  });

  it('RF-17: passwordHash no sale en las consultas ni en el JSON', async () => {
    await User.create(valid);
    const found = await User.findOne({ email: valid.email });
    expect(found.passwordHash).toBeUndefined();
    const json = JSON.parse(JSON.stringify(found));
    expect(json).not.toHaveProperty('passwordHash');
    expect(json).not.toHaveProperty('__v');
  });

  it('RF-17: el hash es bcrypt y la contraseña no se guarda en claro', async () => {
    const hash = await User.hashPassword('Secreta123');
    expect(hash).not.toContain('Secreta123');
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
    expect(await User.comparePassword('Secreta123', hash)).toBe(true);
    expect(await User.comparePassword('otra', hash)).toBe(false);
  });

  it('rechaza contraseñas de menos de 8 caracteres', async () => {
    await expect(User.hashPassword('corta')).rejects.toThrow(/8 caracteres/);
  });
});

describe('seed:admin (CP-51 · RF-12)', () => {
  const data = { name: 'Administrador', email: 'Admin@CompuParts.test', password: 'Clave-Segura-1' };

  it('crea al administrador con rol admin y solo guarda el hash', async () => {
    const { created } = await seedAdmin(data);
    expect(created).toBe(true);
    const saved = await User.findOne({ email: 'admin@compuparts.test' }).select('+passwordHash');
    expect(saved.role).toBe('admin');
    expect(saved.passwordHash).not.toBe(data.password);
    expect(await User.comparePassword(data.password, saved.passwordHash)).toBe(true);
  });

  it('es idempotente: ejecutarlo otra vez no duplica ni modifica la cuenta', async () => {
    await seedAdmin(data);
    const second = await seedAdmin({ ...data, password: 'Otra-Clave-99' });
    expect(second.created).toBe(false);
    expect(await User.countDocuments()).toBe(1);
    const saved = await User.findOne({}).select('+passwordHash');
    expect(await User.comparePassword(data.password, saved.passwordHash)).toBe(true);
  });

  it('rechaza una contraseña de menos de 8 caracteres', async () => {
    await expect(seedAdmin({ ...data, password: 'corta' })).rejects.toThrow(/8 caracteres/);
    expect(await User.countDocuments()).toBe(0);
  });
});
