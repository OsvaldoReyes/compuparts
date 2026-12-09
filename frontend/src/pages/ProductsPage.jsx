import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import { ConfirmDialog, EmptyState, ErrorMessage } from '../components';
import useAuth from '../hooks/useAuth.js';
import ProductForm from './ProductForm.jsx';

// CP-41 · Pantalla de productos (RF-30 a RF-39): listado, alta, edición
// (incluido cambiar de almacén) y eliminación con confirmación.
// CP-65 · Filtro por almacén (RF-37): el selector manda ?warehouse=<id>.
// Respuesta de la API (CP-39): { data: [ { _id, name, sku, category, brand,
// price, stock, warehouse: { _id, name } | null } ] }.
// El token lo agrega el interceptor de src/api/client.js (CP-27).
// CP-66 · RF-09, RF-10: el empleado ve la lista en solo consulta. Los botones de
// crear, editar y eliminar, el formulario y el diálogo solo existen si isAdmin.
// La API también rechaza esas operaciones si no eres administrador.

const formatoPrecio = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const [productos, setProductos] = useState([]);
  const [almacenes, setAlmacenes] = useState([]);
  const [almacenFiltro, setAlmacenFiltro] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Formulario: null = cerrado, 'nuevo' = alta, objeto = edición de ese producto.
  const [formulario, setFormulario] = useState(null);
  const [aviso, setAviso] = useState('');

  // Eliminación con confirmación (RF-39).
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [respProductos, respAlmacenes] = await Promise.all([
        client.get('/products', { params: almacenFiltro ? { warehouse: almacenFiltro } : {} }),
        client.get('/warehouses'),
      ]);
      setProductos(respProductos.data.data || []);
      setAlmacenes(respAlmacenes.data.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setCargando(false);
    }
  }, [almacenFiltro]);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  async function guardar(datos) {
    // Si falla, ProductForm muestra el error junto a cada campo (RF-41).
    if (formulario === 'nuevo') {
      await client.post('/products', datos);
      setAviso('Producto creado.');
    } else {
      await client.put(`/products/${formulario._id}`, datos);
      setAviso('Producto actualizado.');
    }
    setFormulario(null);
    await cargarProductos();
  }

  async function eliminar() {
    setEliminando(true);
    setError(null);
    try {
      await client.delete(`/products/${porEliminar._id}`);
      setAviso('Producto eliminado.');
      setPorEliminar(null);
      await cargarProductos();
    } catch (err) {
      setPorEliminar(null);
      setError(err);
    } finally {
      setEliminando(false);
    }
  }

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Productos</h1>
        {isAdmin && !formulario && (
          <button type="button" className="cp-btn" onClick={() => { setAviso(''); setFormulario('nuevo'); }}>
            + Nuevo producto
          </button>
        )}
      </div>

      {aviso && <p role="status" style={{ color: '#0f5132' }}>{aviso}</p>}
      <ErrorMessage error={error} />

      {isAdmin && formulario && (
        <ProductForm
          producto={formulario === 'nuevo' ? null : formulario}
          almacenes={almacenes}
          onGuardar={guardar}
          onCancelar={() => setFormulario(null)}
        />
      )}

      <div style={{ margin: '16px 0' }}>
        <label htmlFor="filtro-almacen">Almacén: </label>
        <select
          id="filtro-almacen"
          value={almacenFiltro}
          onChange={(e) => setAlmacenFiltro(e.target.value)}
        >
          <option value="">Todos los almacenes</option>
          {almacenes.map((a) => (
            <option key={a._id} value={a._id}>{a.name}</option>
          ))}
        </select>
      </div>

      {cargando && <p>Cargando productos…</p>}

      {!cargando && !error && productos.length === 0 && (
        <EmptyState title="No hay productos" message="No hay productos para el almacén seleccionado." />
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
              {isAdmin && <th style={celdaEncabezado}>Acciones</th>}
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
                {isAdmin && (
                  <td style={{ ...celda, whiteSpace: 'nowrap' }}>
                    <button type="button" className="cp-btn" onClick={() => { setAviso(''); setFormulario(producto); }}>
                      Editar
                    </button>{' '}
                    <button type="button" className="cp-btn cp-btn--danger" onClick={() => { setAviso(''); setPorEliminar(producto); }}>
                      Eliminar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={isAdmin && Boolean(porEliminar)}
        title="¿Eliminar este producto?"
        message={porEliminar ? `Se eliminará «${porEliminar.name}» (${porEliminar.sku}). Esta acción no se puede deshacer.` : ''}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={() => setPorEliminar(null)}
        loading={eliminando}
      />
    </main>
  );
}

const celdaEncabezado = { textAlign: 'left', borderBottom: '2px solid #ced4da', padding: '8px 10px' };
const celda = { borderBottom: '1px solid #e9ecef', padding: '8px 10px' };