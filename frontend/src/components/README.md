# Componentes comunes (CP-56)

Componentes reutilizables para avisos y errores. Cubren RF-41, RF-43 y el caso
límite de listas vacías (`specs/003-frontend-base-sesion`). Para verlos
funcionando: `npm run dev` y abrir `http://localhost:5173/demo-componentes`.

```jsx
import { ConfirmDialog, EmptyState, ErrorMessage, FormField } from '../components';
```

## ErrorMessage · RF-41, RF-43

Recibe el error de axios tal cual (`catch (err)`) y muestra el `message` de la
API y, si vienen, los campos de `fields`. Un 500 o una falla de conexión se
muestran con un mensaje comprensible, sin detalles internos.

```jsx
const [error, setError] = useState(null);
try {
  await client.post('/warehouses', datos);
} catch (err) {
  setError(err);
}
return <ErrorMessage error={error} />;
```

`getApiError(err)` devuelve `{ code, message, fields }` por si necesitas
poner el error de cada campo en su `FormField`.

## FormField · RF-41

```jsx
const { fields } = getApiError(error) || { fields: {} };
<FormField label="Nombre" name="name" value={nombre}
  onChange={(e) => setNombre(e.target.value)} error={fields.name} required />

<FormField label="Rol" name="role" as="select" value={rol}
  onChange={(e) => setRol(e.target.value)}>
  <option value="admin">Administrador</option>
  <option value="employee">Empleado</option>
</FormField>
```

## ConfirmDialog

```jsx
<ConfirmDialog
  open={abierto}
  title="¿Eliminar este almacén?"
  message="Esta acción no se puede deshacer."
  confirmText="Eliminar"
  onConfirm={eliminar}
  onCancel={() => setAbierto(false)}
  loading={eliminando}
/>
```

## EmptyState

```jsx
{lista.length === 0
  ? <EmptyState title="No hay productos" message="Este almacén aún no tiene productos." />
  : <Tabla datos={lista} />}
```
