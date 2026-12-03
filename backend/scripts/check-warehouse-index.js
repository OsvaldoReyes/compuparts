// CP-58 · Verificación y migración del índice de almacenes en MongoDB (RF-23).
// Uso: npm run check:warehouse   (requiere MONGODB_URI en backend/.env)
//
// 1. Migración: sincroniza los índices de la colección con el modelo.
//    Si existe un índice sobre `name` sin la collation correcta, se reemplaza.
// 2. Verificación: confirma que el índice de `name` sea único y tenga
//    { locale: 'es', strength: 2 }. Si no, termina con código de error 1.
// 3. Prueba segura: crea un almacén con un nombre temporal único, intenta
//    crearlo de nuevo en MAYÚSCULAS y borra exactamente lo que creó.
//    No depende de los datos existentes ni deja registros.
import 'dotenv/config';
import dns from 'node:dns';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import Warehouse from '../src/models/Warehouse.js';

// En algunas redes de Windows el DNS local no responde las consultas SRV que
// usa mongodb+srv:// (error querySrv ECONNREFUSED). Usamos DNS públicos.
dns.setServers(['8.8.8.8', '1.1.1.1']);

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Falta MONGODB_URI en backend/.env (ver .env.example).');
  process.exit(1);
}

const isCorrectNameIndex = (index) =>
  index.key?.name === 1 &&
  Object.keys(index.key).length === 1 &&
  index.unique === true &&
  index.collation?.locale === 'es' &&
  index.collation?.strength === 2;

const createdIds = [];
let ok = false;

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Base de datos: ${mongoose.connection.name}`);

  // 1. Migración
  const dropped = await Warehouse.syncIndexes();
  if (dropped.length > 0) {
    console.log(`Migración: se reemplazaron índices incorrectos: ${dropped.join(', ')}`);
  } else {
    console.log('Migración: los índices ya coincidían con el modelo.');
  }

  // 2. Verificación
  const indexes = await Warehouse.collection.indexes();
  const nameIndex = indexes.find((index) => index.key?.name === 1);
  console.log('Índice de name en MongoDB:');
  console.log(JSON.stringify(nameIndex ?? null, null, 2));

  if (!nameIndex || !isCorrectNameIndex(nameIndex)) {
    throw new Error('El índice de name no es único con { locale: "es", strength: 2 }.');
  }
  console.log('\nRF-23: el índice es único y tiene collation { locale: "es", strength: 2 }.');

  // 3. Prueba segura con nombre temporal
  const tempName = `Prueba CP-58 ${randomUUID().slice(0, 8)}`;
  const created = await Warehouse.create({ name: tempName, location: 'Prueba temporal' });
  createdIds.push(created._id);
  console.log(`RF-22: se creó «${tempName}».`);

  try {
    const duplicate = await Warehouse.create({
      name: tempName.toUpperCase(),
      location: 'Prueba temporal',
    });
    createdIds.push(duplicate._id);
    throw new Error(`Se permitió «${tempName.toUpperCase()}» y no debería.`);
  } catch (error) {
    if (error.code !== 11000) throw error;
    console.log(`RF-23: MongoDB rechazó «${tempName.toUpperCase()}» (E11000 duplicate key).`);
  }

  ok = true;
} catch (error) {
  console.error(`\nERROR: ${error.message}`);
} finally {
  // Limpieza: borra solo los documentos que creó este script.
  if (createdIds.length > 0 && mongoose.connection.readyState === 1) {
    const { deletedCount } = await Warehouse.deleteMany({ _id: { $in: createdIds } });
    console.log(`Limpieza: se borraron ${deletedCount} documento(s) temporales.`);
  }
  await mongoose.disconnect();
}

console.log(ok ? '\nVerificación completada: OK' : '\nVerificación con errores');
process.exitCode = ok ? 0 : 1;
