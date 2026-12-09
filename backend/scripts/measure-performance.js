import 'dotenv/config';

// CP-68 · RNF de rendimiento: cada operación debe responder en menos de 2 s con 500 productos.
// Mide la API real que está corriendo (npm run dev) e imprime la tabla para Jira.
//
// Uso (desde backend/, con el backend encendido y la semilla cargada):
//   npm run perf:products
//
// Usa ADMIN_EMAIL y ADMIN_PASSWORD del .env para iniciar sesión. Nunca imprime la contraseña ni el token.
// Las operaciones de crear, editar y eliminar usan un producto temporal con SKU «PERF-…» que se borra al final.

const LIMIT_MS = 2000;
// Se usa 127.0.0.1 y no «localhost»: en Windows, Node a veces resuelve localhost a ::1 y falla la conexión.
const API = (process.env.API_URL || `http://127.0.0.1:${process.env.PORT || 4000}/api`).replace(/\/$/, '');

async function call(method, path, { token, body } = {}) {
  const inicio = performance.now();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  const ms = Math.round(performance.now() - inicio);
  if (!res.ok) {
    throw new Error(`${method} ${path} respondió ${res.status}: ${data?.error?.message || 'sin mensaje'}`);
  }
  return { ms, data: data.data };
}

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Faltan ADMIN_EMAIL o ADMIN_PASSWORD en el .env.');
    process.exit(1);
  }

  const filas = [];
  const medir = async (operacion, fn) => {
    const r = await fn();
    filas.push({ operacion, ms: r.ms, extra: r.extra || '' });
    return r;
  };

  let token;
  let tempId;
  try {
    await medir('Iniciar sesión (POST /auth/login)', async () => {
      const r = await call('POST', '/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
      token = r.data.token;
      return { ms: r.ms };
    });

    const lista = await medir('Listar productos (GET /products)', async () => {
      const r = await call('GET', '/products', { token });
      return { ms: r.ms, data: r.data, extra: `${r.data.length} productos` };
    });

    const almacenes = await medir('Listar almacenes (GET /warehouses)', async () => {
      const r = await call('GET', '/warehouses', { token });
      return { ms: r.ms, data: r.data, extra: `${r.data.length} almacenes` };
    });

    const conMas = [...almacenes.data].sort((a, b) => b.productCount - a.productCount)[0];
    if (!conMas) throw new Error('No hay almacenes. Corre primero: npm run seed:products');

    await medir('Filtrar por almacén (GET /products?warehouse=)', async () => {
      const r = await call('GET', `/products?warehouse=${conMas._id}`, { token });
      return { ms: r.ms, extra: `${r.data.length} productos de «${conMas.name}»` };
    });

    await medir('Crear producto (POST /products)', async () => {
      const r = await call('POST', '/products', {
        token,
        body: {
          name: 'Producto temporal de medición',
          sku: `PERF-${Date.now()}`,
          category: 'Otro',
          brand: 'Prueba',
          price: 100,
          stock: 1,
          warehouse: conMas._id,
        },
      });
      tempId = r.data._id;
      return { ms: r.ms };
    });

    await medir('Editar producto (PUT /products/:id)', async () => {
      const r = await call('PUT', `/products/${tempId}`, { token, body: { stock: 2 } });
      return { ms: r.ms };
    });

    await medir('Eliminar producto (DELETE /products/:id)', async () => {
      const r = await call('DELETE', `/products/${tempId}`, { token });
      tempId = null;
      return { ms: r.ms };
    });

    console.log(`\nMedición con ${lista.data.length} productos en ${API} (límite: ${LIMIT_MS} ms)\n`);
    console.log('| Operación | Tiempo (ms) | ¿Cumple < 2 s? | Detalle |');
    console.log('|---|---|---|---|');
    for (const f of filas) {
      console.log(`| ${f.operacion} | ${f.ms} | ${f.ms < LIMIT_MS ? 'Sí' : 'No'} | ${f.extra} |`);
    }
    const fallan = filas.filter((f) => f.ms >= LIMIT_MS);
    console.log(fallan.length === 0 ? '\nTodas las operaciones cumplen.' : `\n${fallan.length} operación(es) no cumplen.`);
    if (fallan.length > 0) process.exitCode = 1;
  } catch (err) {
    const causa = err.cause?.code || err.cause?.errors?.[0]?.code || err.cause?.message;
    if (err.message === 'fetch failed') {
      console.error(`No se pudo conectar con ${API} (${causa || 'sin detalle'}). ¿Está encendido el backend (npm run dev)?`);
    } else {
      console.error(`No se pudo completar la medición: ${err.message}`);
    }
    process.exitCode = 1;
  } finally {
    // Si algo falló a la mitad, no deja el producto temporal en la base.
    if (tempId && token) await call('DELETE', `/products/${tempId}`, { token }).catch(() => {});
  }
}

main();
