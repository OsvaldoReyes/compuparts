import { describe, it, expect } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const valid = { MONGODB_URI: 'mongodb://localhost/test', JWT_SECRET: 'un-secreto-de-prueba' };

describe('Variables de entorno (CP-19)', () => {
  it('detiene el arranque si falta MONGODB_URI y nombra la variable', () => {
    expect(() => loadEnv({ JWT_SECRET: 'x' })).toThrow(/MONGODB_URI/);
  });

  it('detiene el arranque si falta JWT_SECRET y nombra la variable', () => {
    expect(() => loadEnv({ MONGODB_URI: 'mongodb://localhost/test' })).toThrow(/JWT_SECRET/);
  });

  it('usa los valores por defecto del plan: puerto 4000, 8h y CORS de Vite', () => {
    const env = loadEnv(valid);
    expect(env.port).toBe(4000);
    expect(env.jwtExpiresIn).toBe('8h');
    expect(env.corsOrigin).toBe('http://localhost:5173');
  });

  it('rechaza un PORT inválido', () => {
    expect(() => loadEnv({ ...valid, PORT: 'abc' })).toThrow(/PORT/);
  });
});
