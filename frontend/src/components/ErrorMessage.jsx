import './components.css';

// CP-56 · RF-41 y RF-43.
// Muestra los errores de la API con el formato del plan 001 §4:
// { error: { code, message, fields } }.
// Un error 500 (INTERNAL_ERROR) o sin respuesta del servidor se muestra con un
// mensaje comprensible, sin exponer detalles internos (RF-43).

const MENSAJE_INESPERADO = 'Ocurrió un error inesperado. Intenta de nuevo más tarde.';
const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

// Convierte un error de axios (o un objeto { code, message, fields }) en
// { code, message, fields } listo para mostrar.
export function getApiError(err) {
  if (!err) return null;
  if (err.response) {
    const apiError = err.response.data?.error;
    if (!apiError || err.response.status >= 500 || apiError.code === 'INTERNAL_ERROR') {
      return { code: 'INTERNAL_ERROR', message: MENSAJE_INESPERADO, fields: {} };
    }
    return { code: apiError.code, message: apiError.message, fields: apiError.fields || {} };
  }
  if (err.request) {
    return { code: 'NETWORK_ERROR', message: MENSAJE_SIN_CONEXION, fields: {} };
  }
  if (err.code && err.message && !(err instanceof Error)) {
    return { code: err.code, message: err.message, fields: err.fields || {} };
  }
  return { code: 'INTERNAL_ERROR', message: MENSAJE_INESPERADO, fields: {} };
}

export default function ErrorMessage({ error, showFields = true }) {
  const info = getApiError(error);
  if (!info) return null;
  const campos = Object.entries(info.fields || {});

  return (
    <div className="cp-error" role="alert">
      <p className="cp-error__message">{info.message}</p>
      {showFields && campos.length > 0 && (
        <ul className="cp-error__fields">
          {campos.map(([campo, mensaje]) => (
            <li key={campo}>
              <strong>{campo}:</strong> {mensaje}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
