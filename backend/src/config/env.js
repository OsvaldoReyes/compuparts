// Lee y valida las variables de entorno. No carga el archivo .env:
// eso lo hace server.js con dotenv, para que las pruebas puedan pasar su propio objeto.

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET'];

export function loadEnv(source = process.env) {
  const missing = REQUIRED.filter((name) => !source[name] || !source[name].trim());
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias: ${missing.join(', ')}. ` +
        'Copia .env.example a .env y completa los valores.'
    );
  }

  const port = Number(source.PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('La variable PORT debe ser un número entero entre 1 y 65535.');
  }

  return Object.freeze({
    port,
    mongodbUri: source.MONGODB_URI.trim(),
    jwtSecret: source.JWT_SECRET,
    jwtExpiresIn: source.JWT_EXPIRES_IN || '8h',
    corsOrigin: source.CORS_ORIGIN || 'http://localhost:5173',
  });
}
