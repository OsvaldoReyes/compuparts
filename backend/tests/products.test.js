import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { Product } from '../src/models/Product.js';

const valido = {
  name: 'Ryzen 5 5600',
  sku: 'cpu-001',
  category: 'Procesador',
  brand: 'AMD',
  price: 2500,
  stock: 10,
  warehouse: new mongoose.Types.ObjectId(),
};

// Devuelve el error de validación del modelo, o undefined si el producto es válido.
const validar = (cambios = {}) => new Product({ ...valido, ...cambios }).validateSync();

describe('Product (modelo)', () => {
  it('RF-30: acepta un producto con todos los campos válidos', () => {
    expect(validar()).toBeUndefined();
  });

  it('RF-31: guarda el SKU en mayúsculas y sin espacios exteriores', () => {
    const producto = new Product({ ...valido, sku: '  cpu-001 ' });
    expect(producto.sku).toBe('CPU-001');
  });

  it('RF-31: declara el SKU como único', () => {
    expect(Product.schema.path('sku').options.unique).toBe(true);
  });

  it('RF-32: rechaza un precio de 0', () => {
    expect(validar({ price: 0 }).errors.price).toBeDefined();
  });

  it('RF-32: rechaza un precio negativo', () => {
    expect(validar({ price: -5 }).errors.price).toBeDefined();
  });

  it('RF-33: acepta existencias en 0', () => {
    expect(validar({ stock: 0 })).toBeUndefined();
  });

  it('RF-33: rechaza existencias negativas', () => {
    expect(validar({ stock: -1 }).errors.stock).toBeDefined();
  });

  it('RF-33: rechaza existencias decimales', () => {
    expect(validar({ stock: 1.5 }).errors.stock).toBeDefined();
  });

  it('RF-34: exige el almacén', () => {
    expect(validar({ warehouse: undefined }).errors.warehouse).toBeDefined();
  });

  it('RF-34: el campo warehouse referencia el modelo Warehouse', () => {
    expect(Product.schema.path('warehouse').options.ref).toBe('Warehouse');
  });

  it('RF-34 y RF-37: warehouse tiene índice', () => {
    expect(Product.schema.path('warehouse').options.index).toBe(true);
  });

  it('RF-35: acepta una categoría de la lista permitida', () => {
    expect(validar({ category: 'Otro' })).toBeUndefined();
  });

  it('RF-35: rechaza una categoría fuera de la lista', () => {
    expect(validar({ category: 'Laptop' }).errors.category).toBeDefined();
  });

  it('name: rechaza un nombre de 1 carácter', () => {
    expect(validar({ name: 'A' }).errors.name).toBeDefined();
  });

  it('name: acepta un nombre de 2 caracteres', () => {
    expect(validar({ name: 'AB' })).toBeUndefined();
  });

  it('name: acepta un nombre de 120 caracteres', () => {
    expect(validar({ name: 'A'.repeat(120) })).toBeUndefined();
  });

  it('name: rechaza un nombre de 121 caracteres', () => {
    expect(validar({ name: 'A'.repeat(121) }).errors.name).toBeDefined();
  });

  it('brand: rechaza una marca vacía', () => {
    expect(validar({ brand: '' }).errors.brand).toBeDefined();
  });

  it('brand: rechaza una marca de más de 60 caracteres', () => {
    expect(validar({ brand: 'A'.repeat(61) }).errors.brand).toBeDefined();
  });
});
