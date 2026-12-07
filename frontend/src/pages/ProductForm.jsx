import { useEffect, useState } from 'react';
import { ErrorMessage, FormField, getApiError } from '../components';

// CP-41 · Formulario de alta y edición de productos (RF-30 a RF-35, RF-38).
// La categoría sale de una lista cerrada (RF-35, igual que backend/src/models/Product.js)
// y el almacén de GET /api/warehouses: se muestra el nombre y se envía el _id.
export const CATEGORIES = [
  'Procesador',
  'Tarjeta de video',
  'Memoria RAM',
  'Almacenamiento',
  'Tarjeta madre',
  'Fuente de poder',
  'Gabinete',
  'Periférico',
  'Otro',
];

const VACIO = { name: '', sku: '', category: '', brand: '', price: '', stock: '', warehouse: '' };

// Pasa un producto de la API a los valores del formulario.
function aFormulario(producto) {
  if (!producto) return VACIO;
  return {
    name: producto.name ?? '',
    sku: producto.sku ?? '',
    category: producto.category ?? '',
    brand: producto.brand ?? '',
    price: String(producto.price ?? ''),
    stock: String(producto.stock ?? ''),
    warehouse: producto.warehouse?._id ?? '',
  };
}

export default function ProductForm({ producto, almacenes, onGuardar, onCancelar }) {
  const [valores, setValores] = useState(() => aFormulario(producto));
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setValores(aFormulario(producto));
    setError(null);
  }, [producto]);

  const { fields } = getApiError(error) || { fields: {} };
  const editando = Boolean(producto);

  function cambiar(e) {
    setValores({ ...valores, [e.target.name]: e.target.value });
  }

  async function enviar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      // Los números se envían como número; el servidor valida las reglas (RF-32, RF-33).
      await onGuardar({
        ...valores,
        price: valores.price === '' ? undefined : Number(valores.price),
        stock: valores.stock === '' ? undefined : Number(valores.stock),
        warehouse: valores.warehouse || undefined,
        category: valores.category || undefined,
      });
    } catch (err) {
      setError(err);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={enviar} style={{ border: '1px solid #ced4da', borderRadius: 6, padding: 16, margin: '16px 0' }}>
      <h2 style={{ marginTop: 0 }}>{editando ? 'Editar producto' : 'Nuevo producto'}</h2>

      <ErrorMessage error={error} showFields={false} />

      <FormField label="Nombre" name="name" value={valores.name} onChange={cambiar} error={fields.name} required />
      <FormField label="SKU" name="sku" value={valores.sku} onChange={cambiar} error={fields.sku} required />
      <FormField label="Categoría" name="category" as="select" value={valores.category} onChange={cambiar} error={fields.category} required>
        <option value="">Selecciona una categoría</option>
        {CATEGORIES.map((categoria) => (
          <option key={categoria} value={categoria}>{categoria}</option>
        ))}
      </FormField>
      <FormField label="Marca" name="brand" value={valores.brand} onChange={cambiar} error={fields.brand} required />
      <FormField label="Precio" name="price" type="number" step="0.01" min="0.01" value={valores.price} onChange={cambiar} error={fields.price} required />
      <FormField label="Existencias" name="stock" type="number" step="1" min="0" value={valores.stock} onChange={cambiar} error={fields.stock} required />
      <FormField label="Almacén" name="warehouse" as="select" value={valores.warehouse} onChange={cambiar} error={fields.warehouse} required>
        <option value="">Selecciona un almacén</option>
        {almacenes.map((almacen) => (
          <option key={almacen._id} value={almacen._id}>{almacen.name}</option>
        ))}
      </FormField>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="cp-btn" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="cp-btn" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
