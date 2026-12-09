import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import Warehouse from '../src/models/Warehouse.js';
import { Product, CATEGORIES } from '../src/models/Product.js';
import { connectDb, disconnectDb } from '../src/config/db.js';

// CP-68 · RF-40 y RNF de rendimiento (plan 001 §10).
// Crea productos de prueba repartidos en varios almacenes para medir la API con 500 productos.
// Todo lo que crea queda marcado para poder borrarlo sin tocar los datos reales:
//   - productos con SKU que empieza con «SEED-»;
//   - almacenes llamados «Almacén Semilla N» con la descripción «Datos de prueba CP-68».
//
// Uso (desde backend/):
//   npm run seed:products            → crea los que falten hasta llegar a 500
//   npm run seed:products -- --count → solo cuenta lo que hay (sirve antes y después de reiniciar)
//   npm run seed:products -- --clean → borra solo los datos de prueba

export const SKU_PREFIX = 'SEED-';
export const SEED_DESCRIPTION = 'Datos de prueba CP-68';
export const DEFAULT_TOTAL = 500;
export const DEFAULT_WAREHOUSES = 5;

const BRANDS = ['AMD', 'Intel', 'NVIDIA', 'Kingston', 'Corsair', 'ASUS', 'Gigabyte', 'Logitech', 'Samsung', 'Seagate'];

const sku = (n) => `${SKU_PREFIX}${String(n).padStart(4, '0')}`;
const seedFilter = { sku: { $regex: `^${SKU_PREFIX}` } };

// Crea (o reutiliza) los almacenes de prueba.
async function ensureWarehouses(count) {
  const warehouses = [];
  for (let i = 1; i <= count; i += 1) {
    const name = `Almacén Semilla ${i}`;
    const warehouse = await Warehouse.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, location: `Zona de pruebas ${i}`, description: SEED_DESCRIPTION } },
      { new: true, upsert: true, collation: { locale: 'es', strength: 2 } }
    );
    warehouses.push(warehouse);
  }
  return warehouses;
}

// Crea los productos que falten hasta llegar a `total`. Es idempotente: no duplica SKU.
export async function seedProducts({ total = DEFAULT_TOTAL, warehouseCount = DEFAULT_WAREHOUSES } = {}) {
  await Promise.all([Warehouse.init(), Product.init()]);
  const warehouses = await ensureWarehouses(warehouseCount);

  const existing = new Set((await Product.find(seedFilter).select('sku').lean()).map((p) => p.sku));
  const docs = [];
  for (let n = 1; n <= total; n += 1) {
    if (existing.has(sku(n))) continue;
    docs.push({
      name: `Producto de prueba ${n}`,
      sku: sku(n),
      category: CATEGORIES[n % CATEGORIES.length],
      brand: BRANDS[n % BRANDS.length],
      price: 100 + (n % 50) * 25,
      stock: n % 30,
      warehouse: warehouses[n % warehouses.length]._id,
    });
  }
  if (docs.length > 0) await Product.insertMany(docs, { ordered: false });

  return { created: docs.length, ...(await countSeed()) };
}

// Cuenta los datos de prueba y el total de productos.
export async function countSeed() {
  const [seedProducts, totalProducts, seedWarehouses] = await Promise.all([
    Product.countDocuments(seedFilter),
    Product.countDocuments(),
    Warehouse.countDocuments({ description: SEED_DESCRIPTION }),
  ]);
  return { seedProducts, totalProducts, seedWarehouses };
}

// Borra solo los productos «SEED-» y los almacenes de prueba que quedaron vacíos.
export async function cleanSeed() {
  const { deletedCount: products } = await Product.deleteMany(seedFilter);
  const candidates = await Warehouse.find({ description: SEED_DESCRIPTION }).select('_id').lean();
  let warehouses = 0;
  for (const { _id } of candidates) {
    if (!(await Product.exists({ warehouse: _id }))) {
      await Warehouse.deleteOne({ _id });
      warehouses += 1;
    }
  }
  return { products, warehouses };
}

async function main() {
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI || !MONGODB_URI.trim()) {
    console.error('Falta MONGODB_URI en el .env.');
    process.exit(1);
  }
  const mode = process.argv.includes('--clean') ? 'clean' : process.argv.includes('--count') ? 'count' : 'seed';

  try {
    await connectDb(MONGODB_URI.trim());
    if (mode === 'clean') {
      const r = await cleanSeed();
      console.log(`Datos de prueba borrados: ${r.products} productos y ${r.warehouses} almacenes.`);
    } else if (mode === 'count') {
      const r = await countSeed();
      console.log(`Productos de prueba: ${r.seedProducts} · Productos en total: ${r.totalProducts} · Almacenes de prueba: ${r.seedWarehouses}`);
    } else {
      const inicio = Date.now();
      const r = await seedProducts();
      console.log(`Productos creados ahora: ${r.created} (${Date.now() - inicio} ms)`);
      console.log(`Productos de prueba: ${r.seedProducts} · Productos en total: ${r.totalProducts} · Almacenes de prueba: ${r.seedWarehouses}`);
    }
  } catch (err) {
    console.error(`No se pudo completar: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
}

// Solo corre main() con `npm run seed:products`, no al importarlo en pruebas.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
