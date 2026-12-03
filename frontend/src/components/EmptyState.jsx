import './components.css';

// CP-56 · Caso límite de listas vacías.
// Se muestra en lugar de una tabla o lista cuando no hay registros.
// `children` es opcional (por ejemplo, un botón para agregar el primero).
export default function EmptyState({
  title = 'No hay registros',
  message = 'Todavía no hay información para mostrar.',
  children,
}) {
  return (
    <div className="cp-empty" role="status">
      <p className="cp-empty__title">{title}</p>
      <p className="cp-empty__message">{message}</p>
      {children && <div className="cp-empty__actions">{children}</div>}
    </div>
  );
}
