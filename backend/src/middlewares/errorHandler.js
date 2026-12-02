// Formato único de errores: { error: { code, message, fields? } }  (RF-41, RF-42, RF-43)

export class AppError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function send(res, status, code, message, fields) {
  const error = { code, message };
  if (fields) error.fields = fields;
  return res.status(status).json({ error });
}

// Rutas que no existen.
export function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'No se encontró el recurso solicitado.'));
}

// Debe declararse con 4 parámetros para que Express lo reconozca como manejador de errores.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return send(res, err.status, err.code, err.message, err.fields);
  }

  // Cuerpo de la petición que no es JSON válido.
  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'VALIDATION_ERROR', 'El cuerpo de la petición no es un JSON válido.');
  }

  // Validadores de Mongoose: se traducen a { campo: mensaje }.
  if (err.name === 'ValidationError' && err.errors) {
    const fields = {};
    for (const [path, detail] of Object.entries(err.errors)) {
      fields[path] = detail.message;
    }
    return send(res, 400, 'VALIDATION_ERROR', 'Hay datos inválidos. Corrige los campos indicados.', fields);
  }

  // Identificador con formato inválido: se trata como "no encontrado" (RF-42).
  if (err.name === 'CastError') {
    if (err.path === '_id') {
      return send(res, 404, 'NOT_FOUND', 'No se encontró el recurso solicitado.');
    }
    return send(res, 400, 'VALIDATION_ERROR', 'Hay datos inválidos. Corrige los campos indicados.', {
      [err.path]: 'Formato inválido.',
    });
  }

  // Índice único violado (por ejemplo, correo repetido).
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    if (field === 'email') {
      return send(res, 409, 'DUPLICATE_EMAIL', 'El correo ya está registrado.', { email: 'El correo ya está registrado.' });
    }
    return send(res, 409, 'DUPLICATE_KEY', 'Ya existe un registro con ese valor.');
  }

  // Error inesperado: el detalle va solo a la consola del servidor, nunca a la respuesta (RF-43).
  if (process.env.NODE_ENV !== 'test') console.error(err);
  return send(res, 500, 'INTERNAL_ERROR', 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.');
}
