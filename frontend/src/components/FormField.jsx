import './components.css';

// CP-56 · RF-41.
// Campo de formulario con etiqueta y mensaje de error debajo.
// Si `error` tiene texto, el campo se marca como inválido para que el usuario
// sepa qué corregir. Con `as="select"` se usa una lista desplegable y las
// opciones se pasan como hijos.
export default function FormField({
  label,
  name,
  type = 'text',
  as = 'input',
  value,
  onChange,
  error,
  required = false,
  children,
  ...rest
}) {
  const id = rest.id || `campo-${name}`;
  const errorId = `${id}-error`;
  const props = {
    id,
    name,
    value,
    onChange,
    required,
    className: `cp-field__input${error ? ' cp-field__input--error' : ''}`,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': error ? errorId : undefined,
    ...rest,
  };

  return (
    <div className="cp-field">
      <label htmlFor={id} className="cp-field__label">
        {label}
        {required && <span className="cp-field__required"> *</span>}
      </label>
      {as === 'select' ? (
        <select {...props}>{children}</select>
      ) : (
        <input type={type} {...props} />
      )}
      {error && (
        <p id={errorId} className="cp-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
