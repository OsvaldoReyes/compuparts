import { useState } from 'react';
import { ConfirmDialog, EmptyState, ErrorMessage, FormField } from '../components';

// Página de demostración de los componentes comunes (CP-56).
// Solo existe en modo desarrollo (npm run dev) para verlos y tomar evidencias.

const errorValidacion = {
  response: {
    status: 400,
    data: {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Revisa los datos marcados.',
        fields: { email: 'El correo no tiene un formato válido.' },
      },
    },
  },
};

const errorServidor = {
  response: {
    status: 500,
    data: { error: { code: 'INTERNAL_ERROR', message: 'Error interno' } },
  },
};

export default function DemoComponentes() {
  const [abierto, setAbierto] = useState(false);
  const [correo, setCorreo] = useState('correo-invalido');
  const [rol, setRol] = useState('employee');

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Componentes comunes · CP-56</h1>

      <section>
        <h2>1. ConfirmDialog</h2>
        <button type="button" className="cp-btn cp-btn--danger" onClick={() => setAbierto(true)}>
          Eliminar registro
        </button>
        <ConfirmDialog
          open={abierto}
          title="¿Eliminar este registro?"
          message="Esta acción no se puede deshacer."
          confirmText="Eliminar"
          onConfirm={() => setAbierto(false)}
          onCancel={() => setAbierto(false)}
        />
      </section>

      <section>
        <h2>2. EmptyState</h2>
        <EmptyState title="No hay usuarios" message="Todavía no se ha registrado ningún usuario." />
      </section>

      <section>
        <h2>3. ErrorMessage</h2>
        <p>Error de validación (400) con su campo · RF-41:</p>
        <ErrorMessage error={errorValidacion} />
        <p>Error inesperado del servidor (500) sin detalles internos · RF-43:</p>
        <ErrorMessage error={errorServidor} />
      </section>

      <section>
        <h2>4. FormField</h2>
        <FormField
          label="Correo"
          name="email"
          type="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error="El correo no tiene un formato válido."
          required
        />
        <FormField label="Rol" name="role" as="select" value={rol} onChange={(e) => setRol(e.target.value)} required>
          <option value="admin">Administrador</option>
          <option value="employee">Empleado</option>
        </FormField>
      </section>
    </main>
  );
}
