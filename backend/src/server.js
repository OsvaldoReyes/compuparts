import 'dotenv/config';
import { loadEnv } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';

async function main() {
  let env;
  try {
    env = loadEnv();
  } catch (err) {
    console.error(`Configuración inválida: ${err.message}`);
    process.exit(1);
  }

  try {
    await connectDb(env.mongodbUri);
  } catch (err) {
    console.error(`No se pudo conectar a MongoDB: ${err.message}`);
    process.exit(1);
  }

  const app = createApp({
    corsOrigin: env.corsOrigin,
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn,
  });
  app.listen(env.port, () => {
    console.log(`Servidor escuchando en http://localhost:${env.port}`);
  });
}

main();
