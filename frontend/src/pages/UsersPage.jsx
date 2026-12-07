import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import useAuth from '../hooks/useAuth.js';
import { ConfirmDialog, EmptyState, ErrorMessage, FormField, getApiError } from '../components';
import './UsersPage.css';

// CP-57 · Pantalla de usuarios (solo administrador; la ruta va dentro de AdminRoute).
// Cubre RF-11, RF-13 a RF-21 en la interfaz contra la API real /api/users (CP-54).
// Los errores de la API se muestran con ErrorMessage y en cada campo con FormField (RF-41, RF-43).

const ROLES = { admin: 'Administrador', employee: 'Empleado' };
const FORM_VACIO = { name: '', email: '', password: '', role: 'employee' };

export default function UsersPage() {
  const { user: sesion } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState(null);
  const [aviso, setAviso] = useState('');

  // Formulario: null = cerrado; { modo: 'alta' } o { modo: 'edicion', id }.
  const [formulario, setFormulario] = useState(null);
  const [datos, setDatos] = useState(FORM_VACIO);
  const [errorForm, setErrorForm] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Eliminación con confirmación (RF-20).
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState(null);

  // RF-18: lista con nombre, correo y rol.
  const cargarUsuarios = useCallback(async () => {
    setErrorLista(null);
    try {
      const res = await client.get('/users');
      setUsuarios(res.data.data);
    } catch (err) {
      setErrorLista(err);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const esYo = (u) => sesion && String(u._id) === String(sesion._id);

  function abrirAlta() {
    setAviso('');
    setErrorForm(null);
    setDatos(FORM_VACIO);
    setFormulario({ modo: 'alta' });
  }

  function abrirEdicion(u) {
    setAviso('');
    setErrorForm(null);
    setDatos({ name: u.name, email: u.email, password: '', role: u.role });
    setFormulario({ modo: 'edicion', id: u._id, esYo: esYo(u) });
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
        // RF-13 a RF-16: la API valida correo único, contraseña mínima y rol.
        await client.post('/users', datos);
        setAviso(`Usuario «${datos.name}» creado.`);
      } else {
        // RF-19: nombre, rol y, solo si se escribe, la contraseña.
        const cambios = { name: datos.name, role: datos.role };
        if (datos.password) cambios.password = datos.password;
        await client.put(`/users/${formulario.id}`, cambios);
        setAviso(`Cambios de «${datos.name}» guardados.`);
      }
      setFormulario(null);
      await cargarUsuarios();
    } catch (err) {
      setErrorForm(err);
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    setEliminando(true);
    setErrorEliminar(null);
    try {
      await client.delete(`/users/${porEliminar._id}`);
      setAviso(`Usuario «${porEliminar.name}» eliminado.`);
      setPorEliminar(null);
      await cargarUsuarios();
    } catch (err) {
      setPorEliminar(null);
      setErrorEliminar(err);
    } finally {
      setEliminando(false);
    }
  }

  const campos = getApiError(errorForm)?.fields || {};
  const enEdicion = formulario?.modo === 'edicion';

  return (
    <section className="cp-users">
      <div className="cp-users__header">
        <h1>Usuarios</h1>
        {!formulario && (
          <button type="button" className="cp-btn cp-btn--primary" onClick={abrirAlta}>
            Nuevo usuario
          </button>
        )}
      </div>

      {aviso && (
        <p className="cp-users__aviso" role="status">
          {aviso}
        </p>
      )}
      <ErrorMessage error={errorEliminar} />

      {formulario && (
        <form className="cp-users__form" onSubmit={guardar} noValidate>
          <h2>{enEdicion ? 'Editar usuario' : 'Nuevo usuario'}</h2>
          <ErrorMessage error={errorForm} showFields={false} />

          <FormField label="Nombre" name="name" value={datos.name} onChange={cambiar} error={campos.name} required />
          <FormField
            label="Correo"
            name="email"
            type="email"
            value={datos.email}
            onChange={cambiar}
            error={campos.email}
            required={!enEdicion}
            disabled={enEdicion}
          />
          <FormField
            label={enEdicion ? 'Nueva contraseña (déjala vacía para no cambiarla)' : 'Contraseña (mínimo 8 caracteres)'}
            name="password"
            type="password"
            value={datos.password}
            onChange={cambiar}
            error={campos.password}
            required={!enEdicion}
            autoComplete="new-password"
          />
          <FormField
            label="Rol"
            name="role"
            as="select"
            value={datos.role}
            onChange={cambiar}
            error={campos.role}
            required
            disabled={formulario.esYo}
          >
            <option value="admin">Administrador</option>
            <option value="employee">Empleado</option>
          </FormField>
          {formulario.esYo && (
            <p className="cp-users__nota">No puedes quitarte el rol de administrador.</p>
          )}

          <div className="cp-users__acciones">
            <button type="button" className="cp-btn" onClick={cerrarFormulario} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="cp-btn cp-btn--primary" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {cargando && <p>Cargando usuarios…</p>}
      {!cargando && errorLista && <ErrorMessage error={errorLista} />}
      {!cargando && !errorLista && usuarios.length === 0 && (
        <EmptyState title="No hay usuarios" message="Todavía no se ha registrado ningún usuario." />
      )}

      {!cargando && !errorLista && usuarios.length > 0 && (
        <table className="cp-users__tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u._id}>
                <td>
                  {u.name}
                  {esYo(u) && <span className="cp-users__tu"> (tú)</span>}
                </td>
                <td>{u.email}</td>
                <td>{ROLES[u.role] || u.role}</td>
                <td className="cp-users__botones">
                  <button type="button" className="cp-btn" onClick={() => abrirEdicion(u)}>
                    Editar
                  </button>
                  {/* RF-21: la opción de eliminarse a sí mismo aparece desactivada. */}
                  <button
                    type="button"
                    className="cp-btn cp-btn--danger"
                    onClick={() => {
                      setAviso('');
                      setErrorEliminar(null);
                      setPorEliminar(u);
                    }}
                    disabled={esYo(u)}
                    title={esYo(u) ? 'No puedes eliminar tu propia cuenta' : undefined}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title="¿Eliminar este usuario?"
        message={porEliminar ? `Se eliminará la cuenta de «${porEliminar.name}» y ya no podrá iniciar sesión.` : ''}
        confirmText="Eliminar"
        onConfirm={eliminar}
        onCancel={() => setPorEliminar(null)}
        loading={eliminando}
      />
    </section>
  );
}
