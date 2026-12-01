# Plan 004 · Módulo de almacenes · CompuParts

- **Ticket de Jira:** CP-90
- **Responsable:** Julio César López Miranda
- **Base:** `docs/constitution.md`, `specs/001-compuparts-mvp/plan.md` y
  `specs/004-almacenes/spec.md`
- **Estado:** Borrador. Sigue el stack, el contrato de la API y las decisiones
  D2, D3, D7 y D8 del Plan 001.

## 1. Arquitectura del módulo

```
WarehousesPage.jsx ──▶ api/client.js ──▶ /api/warehouses ──▶ verifyToken ──▶ requireRole('admin')* ──▶ warehouses.controller ──▶ Warehouse / Product
 (React + Vite)        (Axios + Bearer)    (Express)                              * solo POST, PUT y DELETE                        (Mongoose, MongoDB Atlas)
```

- **Backend:** rutas REST bajo `/api/warehouses`. La sesión y el rol los
  verifican los middlewares de Diego Joel (`verifyToken`, `requireRole`); los
  errores pasan por el `errorHandler` común.
- **Frontend:** una sola página (`WarehousesPage.jsx`) que muestra u oculta
  las acciones según el rol, y usa los componentes comunes de Naomi
  (`ConfirmDialog`, `EmptyState`, `ErrorMessage`, `FormField`).

## 2. Archivos del módulo

| Archivo | Contenido | RF |
|---|---|---|
| `backend/src/models/Warehouse.js` | Schema de almacén | 22, 23 |
| `backend/src/controllers/warehouses.controller.js` | Listar, detalle, crear, editar y eliminar en cascada | 22–28, 47 |
| `backend/src/routes/warehouses.routes.js` | Rutas con `verifyToken` y `requireRole('admin')` | 09, 24 |
| `backend/tests/warehouses.test.js` | Pruebas Vitest + Supertest | 22–29, 47, 09, 40–42 |
| `frontend/src/pages/WarehousesPage.jsx` | Tabla, formulario, alertas de eliminación | 10, 22–29, 47 |
| `frontend/src/api/warehouses.js` | Llamadas a la API con el cliente común | — |

## 3. Modelo de datos: Warehouse (colección `warehouses`)

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | String | obligatorio, `trim`, 2–80 caracteres; **índice único con collation `{ locale: 'es', strength: 2 }`** para no distinguir mayúsculas (RF-23) |
| `location` | String | obligatorio, `trim`, 2–120 caracteres |
| `description` | String | opcional, máximo 300 caracteres |
| `createdAt` / `updatedAt` | Date | `timestamps: true` |

- `trim` elimina los espacios exteriores antes de guardar, y el índice único
  compara sin mayúsculas. Así lo garantiza la base de datos incluso con dos
  peticiones al mismo tiempo (D8 del Plan 001).
- **Relación con Product (Spec 005):** `Product.warehouse` es un `ObjectId`
  con `ref: 'Warehouse'`, obligatorio e indexado (D3 del Plan 001).
- **`productCount` no es un campo:** se calcula al consultar con una
  agregación `$lookup` + `$size` sobre `products` (RF-24).

## 4. Endpoints

Todas las rutas requieren `Authorization: Bearer <token>`. Formato común:
éxito `{ "data": ... }`; error `{ "error": { "code", "message", "fields" } }`.

| Método | Ruta | Acceso | Respuesta correcta | Errores | RF |
|---|---|---|---|---|---|
| GET | `/api/warehouses` | sesión | 200 `[{ _id, name, location, description, productCount }]` | 401 | 24 |
| GET | `/api/warehouses/:id` | sesión | 200 `{ _id, name, location, description, productCount }` | 401, 404 | 24, 42 |
| POST | `/api/warehouses` | admin | 201 almacén creado | 400, 401, 403, 409 | 22, 23, 41 |
| PUT | `/api/warehouses/:id` | admin | 200 almacén actualizado | 400, 401, 403, 404, 409 | 25, 23, 42 |
| DELETE | `/api/warehouses/:id?confirmCount=N` | admin | 200 `{ deletedProducts }` | 400, 401, 403, 404, 409 | 26–28, 47 |

Códigos de error del módulo (tabla del Plan 001):

| HTTP | `code` | Cuándo | RF |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta `name` o `location`, longitud inválida, o falta `confirmCount` en DELETE (`fields` indica cuál) | 41 |
| 403 | `FORBIDDEN` | Un empleado intenta crear, editar o eliminar | 09 |
| 404 | `NOT_FOUND` | El almacén no existe o el `:id` no es un ObjectId válido | 42 |
| 409 | `DUPLICATE_WAREHOUSE` | El nombre ya existe (al crear o al editar) | 23 |
| 409 | `WAREHOUSE_COUNT_CHANGED` | El número de productos cambió antes de confirmar; `data.productCount` trae el actual | 47 |

## 5. Eliminación en cascada (RF-26 a RF-29, RF-47)

Sigue la sección 6 y la decisión D7 del Plan 001.

**Frontend**
1. La tabla ya trae `productCount` de cada almacén (RF-24).
2. Al pulsar «Eliminar», `ConfirmDialog` muestra:
   - con 0 productos: «¿Eliminar el almacén {nombre}?» (RF-26);
   - con N > 0: «El almacén {nombre} todavía tiene N productos. Si continúas,
     se eliminarán también. ¿Deseas eliminarlo?» (RF-27).
3. Si se cancela, **no se envía ninguna petición** (RF-29).
4. Si se confirma, se envía `DELETE /api/warehouses/:id?confirmCount=N`.
5. Si la respuesta es 409 `WAREHOUSE_COUNT_CHANGED`, se vuelve a mostrar la
   alerta con el número que trae la respuesta (RF-47).

**Backend** (`warehouses.controller.js`)
```js
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    const warehouse = await Warehouse.findById(id).session(session);
    if (!warehouse) throw notFound();                       // RF-42
    const count = await Product.countDocuments({ warehouse: id }).session(session);
    if (count !== confirmCount) throw countChanged(count);  // RF-47 → 409
    await Product.deleteMany({ warehouse: id }).session(session);   // RF-28
    await Warehouse.deleteOne({ _id: id }).session(session);        // RF-26, RF-28
  });
} finally {
  await session.endSession();
}
```
- La transacción hace la operación **todo o nada**: si algo falla, no se borra
  ni el almacén ni ningún producto.
- Requiere un *replica set*: MongoDB Atlas en desarrollo (D2) y
  `MongoMemoryReplSet` en las pruebas (D10). Riesgo R2 del Plan 001.

## 6. Frontend: `WarehousesPage.jsx`

- **Tabla:** nombre, ubicación y número de productos (RF-24).
- **Administrador:** botones «Nuevo almacén», «Editar» y «Eliminar».
- **Empleado:** la misma tabla sin esos botones (RF-10). Si llama a la API
  por fuera, el backend lo rechaza (RF-09).
- **Formulario (crear y editar):** campos nombre, ubicación y descripción
  opcional, con `FormField`. Los errores de la API se muestran junto al campo
  que indica `fields` (RF-41); el 409 `DUPLICATE_WAREHOUSE` se muestra en el
  campo nombre (RF-23).
- **Lista vacía:** `EmptyState` con «Registra tu primer almacén» para el
  administrador y «No hay almacenes registrados» para el empleado.
- **Errores 401 y 403:** los maneja el interceptor común de `api/client.js`
  (sesión expirada → login; sin permiso → mensaje sin cerrar sesión).

## 7. Decisiones del módulo

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| A1 | Cascada en el controlador, dentro de una transacción | Hook `pre('deleteOne')` de Mongoose | Es explícita, se puede probar y se explica fácil en la revisión (D7 del Plan 001). |
| A2 | Volver a contar los productos dentro de la transacción y compararlo con `confirmCount` | Confiar en el número que mostró la alerta | Cumple RF-47 sin bloquear a otros usuarios. |
| A3 | `productCount` calculado con agregación | Contador guardado en el almacén | Nunca se desincroniza cuando se crean, mueven o eliminan productos. |
| A4 | Unicidad por índice con collation | Buscar duplicados con regex antes de guardar | Evita duplicados con peticiones simultáneas (D8). |
| A5 | La collation ignora mayúsculas, pero **no** acentos («Almacén» ≠ «Almacen») | `strength: 1` | La spec solo pide ignorar mayúsculas y espacios exteriores. |

## 8. Dependencias con otros módulos

- **Autenticación y roles (Diego Joel):** `verifyToken`, `requireRole` y
  `errorHandler`.
- **Productos (Oscar):** el modelo `Product` con `warehouse` referenciado e
  indexado; lo usan el conteo (RF-24) y la cascada (RF-28).
- **Interfaz común (Naomi):** `api/client.js`, `ConfirmDialog`, `EmptyState`,
  `ErrorMessage` y `FormField`.

## 9. Pruebas previstas

En `backend/tests/warehouses.test.js`, con el RF en el nombre de cada prueba
(estrategia del Plan 001):

- `RF-22`: crear un almacén válido → 201.
- `RF-23`: «Norte» y luego « norte » → 409 `DUPLICATE_WAREHOUSE`; renombrar a
  un nombre existente → 409.
- `RF-24`: listar con 0 y con 3 productos → `productCount` correcto.
- `RF-25`: editar nombre y ubicación → 200 y los productos siguen asociados.
- `RF-26`: eliminar almacén vacío con `confirmCount=0` → 200.
- `RF-28`: almacén A con 3 productos y B con 2; eliminar A → A y sus 3
  productos desaparecen; B y sus 2 productos siguen.
- `RF-47`: eliminar con `confirmCount=2` cuando hay 3 → 409
  `WAREHOUSE_COUNT_CHANGED`, `productCount: 3`, y no se borra nada.
- `RF-09`: un empleado hace POST, PUT y DELETE → 403.
- `RF-41` y `RF-42`: sin nombre → 400 con `fields.name`; ID inexistente o mal
  formado → 404.
- `RF-40`: crear, reiniciar el backend y volver a consultar (prueba manual).
- **Frontend (manual con evidencia):** RF-10, RF-26, RF-27, RF-29 y RF-47 en
  Chrome, Edge y Firefox, con nombres con acentos y «ñ».
- **Rendimiento:** con `seed-products.js` (500 productos), `GET
  /api/warehouses` y `DELETE` responden en menos de 2 s.

## 10. Riesgos

| Riesgo | Mitigación |
|---|---|
| Las transacciones no funcionan sin *replica set* | Usar Atlas (D2) y `MongoMemoryReplSet` en pruebas |
| Cambios en el modelo `Product` | Revisión cruzada con Oscar en cada PR que toque `warehouse` |
| El conteo con agregación se vuelve lento | Índice en `Product.warehouse`; medición con 500 productos |
