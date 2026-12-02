import { describe, it, expect, vi } from 'vitest';
import { AppError, errorHandler } from '../src/middlewares/errorHandler.js';

function fakeRes() {
  const res = { headersSent: false };
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
}

describe('errorHandler (CP-19)', () => {
  it('RF-43: un error inesperado responde 500 INTERNAL_ERROR sin detalles internos', () => {
    const res = fakeRes();
    errorHandler(new Error('clave secreta en la ruta /etc/x'), {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toContain('secreta');
    expect(JSON.stringify(body)).not.toContain('/etc/x');
  });

  it('RF-41: un error de validación de Mongoose indica los campos a corregir', () => {
    const res = fakeRes();
    const err = { name: 'ValidationError', errors: { name: { message: 'El nombre es obligatorio.' } } };
    errorHandler(err, {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.fields).toEqual({ name: 'El nombre es obligatorio.' });
  });

  it('RF-42: un identificador con formato inválido responde 404 NOT_FOUND', () => {
    const res = fakeRes();
    errorHandler({ name: 'CastError', path: '_id' }, {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json.mock.calls[0][0].error.code).toBe('NOT_FOUND');
  });

  it('respeta el estado y el código de un AppError', () => {
    const res = fakeRes();
    errorHandler(new AppError(403, 'FORBIDDEN', 'No tienes permiso.'), {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json.mock.calls[0][0]).toEqual({ error: { code: 'FORBIDDEN', message: 'No tienes permiso.' } });
  });
});
