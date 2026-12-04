import { useEffect, useState } from 'react';
import client from '../api/client.js';
import { EmptyState, ErrorMessage } from '../components';

// CP-41 · Listado de productos (RF-36), conectado a GET /api/products.
// Respuesta de la API (CP-39): { data: [ { _id, name, sku, category, brand,
// price, stock, warehouse: { _id, name } } ] }.
// Mientras no exista el interceptor de sesión (CP-27), el token se lee aquí
// de localStorage con la clave del plan 002 (compuparts_token).
const TOKEN_KEY = 'compuparts_token';

const formatoPrecio = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export default function ProductsPage() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarProductos() {
      setCargando(true);
      setError(null);
      try {
        const token = localStorage.getItem(TOKEN_KEY);
        const respuesta = await client.get('/products', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (activo) setProductos(respuesta.data.data || []);
      } catch (err) {
        if (activo) setError(err);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarProductos();
    return () => {
      activo = false;
    };
  }, []);

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: 24 }}>
      <h1>Productos</h1>

      <ErrorMessage error={error} />

      {cargando && <p>Cargando productos…</p>}

      {!cargando && !error && productos.length === 0 && (
        <EmptyState title="No hay productos" message="Todavía no se ha registrado ningún producto." />
      )}

      {!cargando && productos.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={celdaEncabezado}>Nombre</th>
              <th style={celdaEncabezado}>SKU</th>
              <th style={celdaEncabezado}>Categoría</th>
              <th style={{ ...celdaEncabezado, textAlign: 'right' }}>Precio</th>
              <th style={{ ...celdaEncabezado, textAlign: 'right' }}>Existencias</th>
              <th style={celdaEncabezado}>Almacén</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => (
              <tr key={producto._id}>
                <td style={celda}>{producto.name}</td>
                <td style={celda}>{producto.sku}</td>
                <td style={celda}>{producto.category}</td>
                <td style={{ ...celda, textAlign: 'right' }}>{formatoPrecio.format(producto.price)}</td>
                <td style={{ ...celda, textAlign: 'right' }}>{producto.stock}</td>
                <td style={celda}>{producto.warehouse?.name ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

const celdaEncabezado = { textAlign: 'left', borderBottom: '2px solid #ced4da', padding: '8px 10px' };
const celda = { borderBottom: '1px solid #e9ecef', padding: '8px 10px' };
