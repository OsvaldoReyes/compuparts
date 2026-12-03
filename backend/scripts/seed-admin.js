import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import User from '../src/models/User.js';
import { connectDb, disconnectDb } from '../src/config/db.js';

// Crea el administrador inicial (RF-12). Es idempotente: si el correo ya existe,
// no modifica ni duplica la cuenta. Nunca imprime la contraseña.
export async function seedAdmin({ name, email, password }) {
  const passwordHash = await User.hashPassword(password); // valida el largo mínimo
  await User.init(); // asegura el índice único antes de insertar

  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) return { created: false, user: existing };

  try {
    const user = await User.create({ name, email: normalizedEmail, passwordHash, role: 'admin' });
    return { created: true, user };
  } catch (err) {
    if (err?.code === 11000) {
      // Otra ejecución la creó al mismo tiempo.
      return { created: false, user: await User.findOne({ email: normalizedEmail }) };
    }
    throw err;
  }
}

async function main() {
  const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const missing = Object.entries({ MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD })
    .filter(([, value]) => !value || !value.trim())
    .map(([key]) => key);
  if (missing.length > 0) {
    console.error(`Faltan variables en el .env: ${missing.join(', ')}.`);
    process.exit(1);
  }

  try {
    await connectDb(MONGODB_URI.trim());
    const { created, user } = await seedAdmin({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    console.log(
      created
        ? `Administrador creado: ${user.email}`
        : `Ya existe una cuenta con el correo ${user.email}. No se modificó nada.`
    );
  } catch (err) {
    console.error(`No se pudo crear el administrador: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
}

// Solo corre main() cuando se ejecuta con `npm run seed:admin`, no al importarlo en pruebas.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
