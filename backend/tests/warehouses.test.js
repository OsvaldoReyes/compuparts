import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Warehouse from '../src/models/Warehouse.js';

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Warehouse.init(); // crea el índice único antes de probar
});

afterEach(async () => {
  await Warehouse.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

// Devuelve los campos con error de validación (sin tocar la base de datos).
const invalidFields = (data) => {
  const error = new Warehouse(data).validateSync();
  return error ? Object.keys(error.errors) : [];
};

const valid = { name: 'Almacén Norte', location: 'Chalco, Estado de México' };

describe('Modelo Warehouse (CP-58)', () => {
  it('RF-22: crea un almacén con nombre y ubicación', async () => {
    const warehouse = await Warehouse.create(valid);

    expect(warehouse._id).toBeDefined();
    expect(warehouse.name).toBe('Almacén Norte');
    expect(warehouse.location).toBe('Chalco, Estado de México');
    expect(warehouse.createdAt).toBeInstanceOf(Date);
  });

  it('RF-22: exige nombre y ubicación', () => {
    expect(invalidFields({})).toEqual(expect.arrayContaining(['name', 'location']));
  });

  it('RF-22: guarda acentos y ñ sin alterarlos', async () => {
    const warehouse = await Warehouse.create({ name: 'Almacén Peñón', location: 'Iztapalapa' });

    const found = await Warehouse.findById(warehouse._id);
    expect(found.name).toBe('Almacén Peñón');
  });

  it('RF-23: quita los espacios exteriores del nombre', async () => {
    const warehouse = await Warehouse.create({ name: '  Norte  ', location: 'Texcoco' });

    expect(warehouse.name).toBe('Norte');
  });

  it('RF-23: rechaza un nombre repetido con mayúsculas o espacios distintos', async () => {
    await Warehouse.create({ name: 'Norte', location: 'Texcoco' });

    await expect(
      Warehouse.create({ name: ' norte ', location: 'Chalco' })
    ).rejects.toMatchObject({ code: 11000 });

    await expect(
      Warehouse.create({ name: 'NORTE', location: 'Chalco' })
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('RF-23: el índice real de MongoDB es único con collation { locale: "es", strength: 2 }', async () => {
    const indexes = await Warehouse.collection.indexes();
    const nameIndex = indexes.find((index) => index.key?.name === 1);

    expect(nameIndex).toBeDefined();
    expect(nameIndex.unique).toBe(true);
    expect(nameIndex.collation).toMatchObject({ locale: 'es', strength: 2 });
  });
});

describe('Modelo Warehouse · longitudes (plan.md §3)', () => {
  it('RF-22: rechaza un nombre de menos de 2 caracteres', () => {
    expect(invalidFields({ ...valid, name: 'A' })).toContain('name');
  });

  it('RF-22: rechaza un nombre de más de 80 caracteres', () => {
    expect(invalidFields({ ...valid, name: 'N'.repeat(81) })).toContain('name');
  });

  it('RF-22: acepta un nombre de 2 y de 80 caracteres', () => {
    expect(invalidFields({ ...valid, name: 'AB' })).toEqual([]);
    expect(invalidFields({ ...valid, name: 'N'.repeat(80) })).toEqual([]);
  });

  it('RF-22: rechaza una ubicación de menos de 2 caracteres', () => {
    expect(invalidFields({ ...valid, location: 'X' })).toContain('location');
  });

  it('RF-22: rechaza una ubicación de más de 120 caracteres', () => {
    expect(invalidFields({ ...valid, location: 'U'.repeat(121) })).toContain('location');
  });

  it('RF-22: acepta una ubicación de 2 y de 120 caracteres', () => {
    expect(invalidFields({ ...valid, location: 'CD' })).toEqual([]);
    expect(invalidFields({ ...valid, location: 'U'.repeat(120) })).toEqual([]);
  });

  it('RF-22: rechaza una descripción de más de 300 caracteres', () => {
    expect(invalidFields({ ...valid, description: 'D'.repeat(301) })).toContain('description');
  });

  it('RF-22: acepta una descripción de 300 caracteres o sin descripción', () => {
    expect(invalidFields({ ...valid, description: 'D'.repeat(300) })).toEqual([]);
    expect(invalidFields(valid)).toEqual([]);
  });
});
