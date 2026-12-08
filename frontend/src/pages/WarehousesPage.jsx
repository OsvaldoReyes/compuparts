import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import useAuth from '../hooks/useAuth.js';
import { ConfirmDialog, EmptyState, ErrorMessage, FormField, getApiError } from '../components';
import './WarehousesPage.css';

// CP-61 · Pantalla de almacenes (Plan 004 §5 y §6).
// Cubre RF-22 a RF-29 y RF-47 en la interfaz contra la API real /api/warehouses (CP-59 y CP-60).
// El administrador ve «Nuevo almacén», «Editar» y «Eliminar»; el empleado solo la tabla (RF-10).
// Los errores de la API se muestran con ErrorMessage y en cada campo con FormField (RF-41, RF-43).

const FORM_VACIO = { name: '', location: '', description: '' };

const productos = (n) => (n === 1 ? '1 producto' : `${n} productos`);

// Mensaje de la alerta antes de eliminar (RF-26 y RF-27).
function mensajeEliminar({ name, productCount }) {
  if (productCount === 0) return `¿Eliminar el almacén «${name}»?`;
  return (
    `El almacén «${name}» todavía tiene ${productos(productCount)}. ` +
    'Si continúas, se eliminarán también. ¿Deseas eliminarlo?'
  );
}

export default function WarehousesPage() {
  const { isAdmin } = useAuth();

  const [almacenes, setAlmacenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState(null);
  const [aviso, setAviso] = useState('');

  // Formulario: null = cerrado; { modo: 'alta' } o { modo: 'edicion', id }.
  const [formulario, setFormulario] = useState(null);
  const [datos, setDatos] = useState(FORM_VACIO);
  const [errorForm, setErrorForm] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Eliminación: porEliminar = { _id, name, productCount, cambio } mientras la alerta está abierta.
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState(null);

  // RF-24: lista con nombre, ubicación y número de productos.
  const cargarAlmacenes = useCallback(async () => {
    setErrorLista(null);
    try {
      const res = await client.get('/warehouses');
      setAlmacenes(res.data.data);
    } catch (err) {
      setErrorLista(err);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarAlmacenes();
  }, [cargarAlmacenes]);

  function abrirAlta() {
    setAviso('');
    setErrorForm(null);
    setDatos(FORM_VACIO);
    setFormulario({ modo: 'alta' });
  }

  function abrirEdicion(a) {
    setAviso('');
    setErrorForm(null);
    setDatos({ name: a.name, location: a.location, description: a.description || '' });
    setFormulario({ modo: 'edicion', id: a._id });
  }

  function cerrarFormulario() {
    setFormulario(null);
    setErrorForm(null);
  }

  const cambiar = (e) => setDatos((d) => ({ ...d, [e.target.name]: e.target.value }));

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setErrorForm(null);
    try {
      if (formulario.modo === 'alta') {
        // RF-22 y RF-23: la API valida los campos y el nombre único.
        await client.post('/warehouses', datos);
        setAviso(`Almacén «${datos.name.trim()}» creado.`);
      } else {
        // RF-25: los productos siguen asociados aunque cambie el nombre.
        await client.put(`/warehouses/${formulario.id}`, datos);
        setAviso(`Cambios de «${datos.name.trim()}» guardados.`);
      }
      setFormulario(null);
      await cargarAlmacenes();
    } catch (err) {
      // El 409 DUPLICATE_WAREHOUSE trae fields.name y se muestra en el campo nombre (RF-23).
      setErrorForm(err);
    } finally {
      setGuardando(false);
    }
  }

  function pedirEliminar(a) {
    setAviso('');
    setErrorEliminar(null);
    setPorEliminar({ _id: a._id, name: a.name, productCount: a.productCount, cambio: false });
  }

  // RF-29: cancelar solo cierra la alerta; no se envía ninguna petición.
  const cancelarEliminar = useCallback(() => setPorEliminar(null), []);

  // RF-26 y RF-28: se envía el número que vio el administrador en la alerta.
  async function eliminar() {
    const { _id, name, productCount } = porEliminar;
    setEliminando(true);
    setErrorEliminar(null);
    try {
      const res = await client.delete(`/warehouses/${_id}`, { params: { confirmCount: productCount } });
      const borrados = res.data.data.deletedProducts;
      setAviso(
        borrados > 0
          ? `Almacén «${name}» eliminado junto con ${productos(borrados)}.`
          : `Almacén «${name}» eliminado.`
      );
      setPorEliminar(null);
      await cargarAlmacenes();
    } catch (err) {
      const info = getApiError(err);
      if (info?.code === 'WAREHOUSE_COUNT_CHANGED') {
        // RF-47: no se eliminó nada; la alerta se repite con el número actualizado.
        setPorEliminar({ _id, name, productCount: info.fields.productCount, cambio: true });
        await cargarAlmacenes();
      } else {
        setPorEliminar(null);
        setErrorEliminar(err);
        if (info?.code === 'NOT_FOUND') await cargarAlmacenes();
      }
    } finally {
      setEliminando(false);
    }
  }

  const campos = getApiError(errorForm)?.fields || {};
  const enEdicion = formulario?.modo === 'edicion';

  return (
    <section className="cp-warehouses">
      <div className="cp-warehouses__header">
        <h1>Almacenes</h1>
        {isAdmin && !formulario && (
          <button type="button" className="cp-btn cp-btn--primary" onClick={abrirAlta}>
            Nuevo almacén
          </button>
        )}
      </div>

      {aviso && (
        <p className="cp-warehouses__aviso" role="status">
          {aviso}
        </p>
      )}
      <ErrorMessage error={errorEliminar} />

      {isAdmin && formulario && (
        <form className="cp-warehouses__form" onSubmit={guardar} noValidate>
          <h2>{enEdicion ? 'Editar almacén' : 'Nuevo almacén'}</h2>
          <ErrorMessage error={errorForm} showFields={false} />

          <FormField
            label="Nombre"
            name="name"
            value={datos.name}
            onChange={cambiar}
            error={campos.name}
            required
            maxLength={80}
          />
          <FormField
            label="Ubicación"
            name="location"
            value={datos.location}
            onChange={cambiar}
            error={campos.location}
            required
            maxLength={120}
          />
          <FormField
            label="Descripción (opcional)"
            name="description"
            value={datos.description}
            onChange={cambiar}
            error={campos.description}
            maxLength={300}
          />

          <div className="cp-warehouses__acciones">
            <button type="button" className="cp-btn" onClick={cerrarFormulario} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="cp-btn cp-btn--primary" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {cargando && <p>Cargando almacenes…</p>}
      {!cargando && errorLista && <ErrorMessage error={errorLista} />}
      {!cargando && !errorLista && almacenes.length === 0 && (
        <EmptyState
          title="No hay almacenes registrados"
          message={isAdmin ? 'Registra tu primer almacén.' : 'Todavía no se ha registrado ningún almacén.'}
        >
          {isAdmin && !formulario && (
            <button type="button" className="cp-btn cp-btn--primary" onClick={abrirAlta}>
              Nuevo almacén
            </button>
          )}
        </EmptyState>
      )}

      {!cargando && !errorLista && almacenes.length > 0 && (
        <table className="cp-warehouses__tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Ubicación</th>
              <th className="cp-warehouses__num">Productos</th>
              {isAdmin && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {almacenes.map((a) => (
              <tr key={a._id}>
                <td>
                  {a.name}
                  {a.description && <span className="cp-warehouses__desc">{a.description}</span>}
                </td>
                <td>{a.location}</td>
                <td className="cp-warehouses__num">{a.productCount}</td>
                {isAdmin && (
                  <td className="cp-warehouses__botones">
                    <button type="button" className="cp-btn" onClick={() => abrirEdicion(a)}>
                      Editar
                    </button>
                    <button type="button" className="cp-btn cp-btn--danger" onClick={() => pedirEliminar(a)}>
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
        open={Boolean(porEliminar)}
        title={porEliminar?.cambio ? 'El número de productos cambió' : '¿Eliminar este almacén?'}
        message={
          porEliminar
            ? (porEliminar.cambio ? 'No se eliminó nada. ' : '') + mensajeEliminar(porEliminar)
            : ''
        }
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={cancelarEliminar}
        loading={eliminando}
      />
    </section>
  );
}
