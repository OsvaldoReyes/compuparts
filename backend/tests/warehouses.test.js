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

describe('Modelo Warehouse (CP-58)', () => {
  it('RF-22: crea un almacén con nombre y ubicación', async () => {
    const warehouse = await Warehouse.create({
      name: 'Almacén Norte',
      location: 'Chalco, Estado de México',
    });

    expect(warehouse._id).toBeDefined();
    expect(warehouse.name).toBe('Almacén Norte');
    expect(warehouse.location).toBe('Chalco, Estado de México');
    expect(warehouse.createdAt).toBeInstanceOf(Date);
  });

  it('RF-22: exige nombre y ubicación', async () => {
    const warehouse = new Warehouse({});
    const error = warehouse.validateSync();

    expect(error.errors.name).toBeDefined();
    expect(error.errors.location).toBeDefined();
  });

  it('RF-22: guarda acentos y ñ sin alterarlos', async () => {
    const warehouse = await Warehouse.create({
      name: 'Almacén Peñón',
      location: 'Iztapalapa',
    });

    const found = await Warehouse.findById(warehouse._id);
    expect(found.name).toBe('Almacén Peñón');
  });

  it('RF-23: quita los espacios exteriores del nombre', async () => {
    const warehouse = await Warehouse.create({
      name: '  Norte  ',
      location: 'Texcoco',
    });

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
});
