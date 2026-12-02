// Evidencia de CP-58 (RF-23) contra MongoDB Atlas.
// Uso: npm run check:warehouse   (requiere MONGODB_URI en backend/.env)
import 'dotenv/config';
import dns from 'node:dns';

// En algunas redes de Windows el DNS local no responde las consultas SRV que
// usa mongodb+srv:// (error querySrv ECONNREFUSED). Usamos DNS públicos.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import Warehouse from '../src/models/Warehouse.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Falta MONGODB_URI en backend/.env (ver .env.example).');
  process.exit(1);
}

await mongoose.connect(uri);
await Warehouse.init(); // crea en Atlas el índice único con collation

const indexes = await Warehouse.collection.indexes();
console.log('Índices de la colección warehouses:');
console.log(JSON.stringify(indexes, null, 2));

let creado;
try {
  creado = await Warehouse.create({ name: 'Norte', location: 'Texcoco' });
  console.log('\nRF-22: se creó «Norte».');

  await Warehouse.create({ name: 'norte', location: 'Chalco' });
  console.log('ERROR: se permitió «norte» y no debería.');
} catch (error) {
  if (error.code === 11000) {
    console.log('\nRF-23: MongoDB rechazó «norte» porque ya existe «Norte».');
    console.log(`Código: ${error.code} · ${error.message}`);
  } else {
    console.error('Error inesperado:', error.message);
  }
} finally {
  if (creado) await Warehouse.deleteOne({ _id: creado._id }); // deja la BD limpia
  await mongoose.disconnect();
}
