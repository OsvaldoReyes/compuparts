# Plan 002 · Autenticación y usuarios · CompuParts

- **Ticket de Jira:** CP-88
- **Responsable:** Diego Joel Pineda Amaro
- **Base:** `docs/constitution.md`, Spec 002 y `specs/001-compuparts-mvp/plan.md`
- **Estado:** Borrador. Pendiente de revisión del equipo y de aprobación de las dudas del Spec 002.

Este plan no cambia el stack ni el contrato general del plan 001: lo concreta para este módulo. Si algo aquí contradice al plan 001, manda el plan 001 hasta que se actualice.

## 1. Stack y decisiones heredadas del plan 001

| Tema | Decisión | Referencia |
|---|---|---|
| Backend | Node.js + Express + MongoDB (Mongoose), ES Modules | Constitución nº 1, plan 001 D1 |
| Base de datos | MongoDB Atlas M0; cada integrante usa su base `compuparts_dev_<nombre>` | Plan 001 D2 |
| Token | JWT HS256, 8 h, payload `{ sub, name, email, role }`, nunca la contraseña | Plan 001 §5 |
| Verificación | `jwt.verify` (nunca `jwt.decode`) y consulta del usuario en la base en cada petición | Plan 001 D5 |
| Hash | `bcryptjs`, costo 10 | Plan 001 D6 |
| Administrador inicial | `npm run seed:admin`, lee `ADMIN_*` del `.env` | Plan 001 D11 |
| Pruebas | Vitest + Supertest + `mongodb-memory-server` | Plan 001 D10 |
| Token en el navegador | `localStorage` (lo implementa Naomi, Spec 003) | Plan 001 D4 |

No se agregan dependencias nuevas en este módulo.

## 2. Arquitectura del módulo

Archivos de `backend/` que son de este módulo (rutas del plan 001 §2):

```
backend/
├── src/
│   ├── app.js, server.js              → base (CP-19)
│   ├── config/env.js, config/db.js    → base (CP-19)
│   ├── models/User.js                 → CP-51
│   ├── middlewares/verifyToken.js     → CP-26
│   ├── middlewares/requireRole.js     → CP-26
│   ├── middlewares/errorHandler.js    → base, ver nota
│   ├── controllers/auth.controller.js → CP-25
│   ├── controllers/users.controller.js→ CP-54
│   └── routes/auth.routes.js, routes/users.routes.js
├── scripts/seed-admin.js              → CP-51
├── tests/auth.test.js                 → CP-52
├── tests/users.test.js                → CP-55
├── .env.example
└── package.json
```

Nota: el `errorHandler` está en el plan 001, pero ninguna subtarea de Jira lo menciona de forma explícita. Se propone hacerlo dentro de CP-19, porque el resto de los middlewares lo necesita. Confirmar con Osvaldo.

Capas (constitución nº 3): las rutas solo enlazan URL con controlador; el controlador valida y orquesta; el modelo guarda; los middlewares verifican sesión y rol.

## 3. Modelo de datos: User

Igual que el plan 001 §3:

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | String | obligatorio, `trim`, 2 a 80 caracteres |
| `email` | String | obligatorio, `trim`, `lowercase`, formato de correo, **índice único** (RF-14) |
| `passwordHash` | String | obligatorio, `select: false`, bcrypt costo 10 (RF-17) |
| `role` | String | enum `['admin', 'employee']` (RF-16) |
| `createdAt`, `updatedAt` | fechas | automáticas |

- `toJSON` elimina `passwordHash` y `__v` y devuelve `id` en lugar de `_id`, para que las respuestas de usuarios y la de login usen el mismo formato (RF-17). Esto afecta a Naomi: se confirma en el contrato (sección 9).
- La contraseña en claro se valida en el controlador (8 caracteres como mínimo, RF-15) antes de generar el hash y nunca se guarda ni se registra en logs.
- En la interfaz: `admin` = «Administrador», `employee` = «Empleado».

## 4. Contrato de la API del módulo

Base `/api`. Éxito: `{ "data": ... }`. Error: `{ "error": { "code", "message", "fields" } }` (plan 001 §4). Los textos de `message` son una propuesta para acordar con Naomi.

| Método | Ruta | Acceso | Qué hace | RF |
|---|---|---|---|---|
| POST | `/auth/login` | público | Valida credenciales y emite el token | 01, 02, 03 |
| GET | `/auth/me` | sesión | Devuelve el usuario vigente | 45, 46 |
| GET | `/users` | admin | Lista de usuarios | 18 |
| GET | `/users/:id` | admin | Detalle de un usuario | 18, 42 |
| POST | `/users` | admin | Alta | 13 a 17 |
| PUT | `/users/:id` | admin | Edita nombre, rol o contraseña | 19, 21 |
| DELETE | `/users/:id` | admin | Elimina la cuenta | 20, 21 |

### Ejemplos

`POST /api/auth/login`, solicitud y respuesta 200:
```json
{ "email": "  Admin@CompuParts.test ", "password": "********" }
```
```json
{ "data": { "token": "<jwt>", "user": { "id": "...", "name": "Administrador", "email": "admin@compuparts.test", "role": "admin" } } }
```

`POST /api/users`, solicitud y respuesta 201:
```json
{ "name": "Ñandú Pérez", "email": "nandu@compuparts.test", "password": "********", "role": "employee" }
```
```json
{ "data": { "id": "...", "name": "Ñandú Pérez", "email": "nandu@compuparts.test", "role": "employee" } }
```

`PUT /api/users/:id`: acepta cualquier subconjunto de `name`, `role` y `password`; debe venir al menos uno. Respuesta 200 con el usuario actualizado.

Error de validación 400:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Revisa los datos enviados", "fields": { "password": "La contraseña debe tener al menos 8 caracteres" } } }
```

### Códigos de error de este módulo

| HTTP | `code` | Cuándo | Mensaje propuesto | RF |
|---|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta un dato o tiene formato inválido; `fields` dice cuál | «Revisa los datos enviados» | 15, 16, 41 |
| 401 | `INVALID_CREDENTIALS` | Correo o contraseña incorrectos | «Correo o contraseña incorrectos» | 02 |
| 401 | `AUTH_REQUIRED` | No llegó token | «Inicia sesión para continuar» | 04 |
| 401 | `TOKEN_INVALID` | Firma inválida, token alterado o usuario eliminado | «Tu sesión no es válida. Inicia sesión de nuevo» | 05, 44, 45 |
| 401 | `TOKEN_EXPIRED` | Token expirado | «Tu sesión expiró» | 06 |
| 403 | `FORBIDDEN` | Sesión válida pero el rol no permite la acción | «No tienes permiso para realizar esta acción» | 09, 46 |
| 403 | `SELF_ACTION_FORBIDDEN` | El administrador intenta eliminarse o quitarse su rol | «No puedes eliminar tu cuenta ni quitarte el rol de administrador» | 21 |
| 404 | `NOT_FOUND` | El usuario no existe o el identificador es inválido | «No se encontró el usuario» | 42 |
| 409 | `DUPLICATE_EMAIL` | El correo ya está registrado | «Ya existe un usuario con ese correo» | 14 |
| 500 | `INTERNAL_ERROR` | Error inesperado, sin detalles internos | «Ocurrió un error inesperado. Intenta de nuevo» | 43 |

## 5. Flujos del servidor

### Inicio de sesión (RF-01 a RF-03)
1. Se normaliza el correo (`trim` y minúsculas) y se busca con `.select('+passwordHash')`.
2. `bcrypt.compare`. Si el usuario no existe o la contraseña no coincide, se responde 401 `INVALID_CREDENTIALS` con el mismo mensaje y el mismo código en ambos casos (RF-02).
3. Se firma el token con `JWT_SECRET` y `expiresIn: '8h'` (RF-03).
4. Se responde `{ data: { token, user } }`.

### `verifyToken` (RF-04 a RF-06, RF-44 a RF-46)
1. Sin encabezado `Authorization: Bearer` → 401 `AUTH_REQUIRED`.
2. `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })`:
   - expirado → 401 `TOKEN_EXPIRED`;
   - firma inválida o contenido alterado → 401 `TOKEN_INVALID`.
3. `User.findById(payload.sub)`. Si no existe (o el `sub` no es un identificador válido) → 401 `TOKEN_INVALID` (RF-45).
4. `req.user` se llena con los datos y el **rol actuales de la base**, no los del token (RF-46).

### `requireRole('admin')` (RF-09)
Si `req.user.role !== 'admin'` → 403 `FORBIDDEN`. Se aplica a todo `/users` y a las rutas POST, PUT y DELETE del resto de módulos.

### Orden de las comprobaciones en `/users`
`verifyToken` → `requireRole('admin')` → existencia del usuario (404) → validación de datos (400) → regla de no autoacción (403) → escritura. Así un empleado siempre recibe 403 antes que cualquier mensaje sobre los datos, y no se revela si un usuario existe.

### Reglas de `PUT /users/:id` y `DELETE /users/:id` (RF-21)
- `DELETE` con `:id` igual al `id` de la sesión → 403 `SELF_ACTION_FORBIDDEN`.
- `PUT` con `:id` igual al de la sesión y `role` distinto de `admin` → 403 `SELF_ACTION_FORBIDDEN`. Cambiar su propio nombre o contraseña sí se permite (RF-19).
- Si cambia la contraseña, se vuelve a generar el hash; la anterior deja de servir.

## 6. Validaciones del servidor para usuarios

| Campo | Regla | Error |
|---|---|---|
| `name` | texto, sin espacios exteriores, 2 a 80 caracteres | `fields.name` |
| `email` | formato de correo, normalizado; único | `fields.email` o 409 |
| `password` | texto de 8 caracteres como mínimo (RF-15); máximo 72 si se aprueba la duda 2 del Spec | `fields.password` |
| `role` | exactamente `admin` o `employee` (RF-16) | `fields.role` |
| `email` en `PUT` | no se acepta; se rechaza indicando el campo (duda 3 del Spec) | `fields.email` |

La unicidad del correo la garantiza el índice único de la base, de modo que dos altas simultáneas no crean dos cuentas; el error de duplicado de la base se traduce a 409 `DUPLICATE_EMAIL`.

## 7. Administrador inicial: `npm run seed:admin` (RF-12)

- Lee `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`. La contraseña no queda en el código ni se imprime.
- Valida con las mismas reglas que el alta de usuarios.
- Si ya existe una cuenta con ese correo, no la modifica ni la duplica: avisa y termina sin error. Se puede ejecutar más de una vez.
- Termina con un mensaje en español que indica si creó la cuenta o ya existía.

## 8. Variables de entorno usadas por este módulo

En `backend/.env.example`, sin valores reales (plan 001 §7):

```
PORT=4000
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>/compuparts_dev_<nombre>
JWT_SECRET=<cadena aleatoria larga>
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
ADMIN_NAME=Administrador
ADMIN_EMAIL=admin@compuparts.test
ADMIN_PASSWORD=<mínimo 8 caracteres>
```

El `.env` está en `.gitignore`. El servidor no arranca si falta `JWT_SECRET` o `MONGODB_URI`.

## 9. Decisiones propias del módulo (por confirmar)

| # | Decisión | Alternativa | Motivo | Con quién confirmar |
|---|---|---|---|---|
| P1 | `toJSON` devuelve `id` y no `_id` | Dejar `_id` | Mismo formato en login, `/auth/me` y `/users` | Naomi |
| P2 | Textos de error de la sección 4 | Textos libres por pantalla | Mensajes únicos y reutilizables (RF-41) | Naomi |
| P3 | El orden de comprobaciones de la sección 5 | Validar datos antes de comprobar existencia | No filtrar información a quien no tiene permiso | Equipo |
| P4 | `PUT` con correo se rechaza con 400 | Ignorarlo en silencio | El usuario sabe que el correo no cambió | Product Owner (duda 3) |
| P5 | Cambiar la contraseña no invalida tokens ya emitidos | Invalidarlos | No está en el Spec; vencen a las 8 h | Product Owner (duda 1) |
| P6 | Contraseña de 72 caracteres como máximo | Sin máximo | Límite práctico de bcrypt | Product Owner (duda 2) |
| P7 | `errorHandler` se construye dentro de CP-19 | Tarea aparte | Lo necesitan todos los middlewares | Osvaldo |

Opcional, no exigido por el Spec: al iniciar sesión con un correo inexistente, ejecutar igualmente una comparación de hash para que la respuesta tarde parecido a la de una contraseña incorrecta. Solo se implementa si sobra tiempo.

## 10. Dependencias con otros módulos

- **Frontend base y sesión (Naomi, Spec 003):** usa `POST /auth/login`, `GET /auth/me` y los códigos 401 y 403. El contrato de la sección 4 debe quedar fijado antes de que ella conecte la interfaz; mientras tanto puede usar respuestas simuladas, identificadas como tales (riesgo R3 del plan 001).
- **Almacenes (Julio) y productos (Oscar):** reutilizan `verifyToken` y `requireRole`. Deben estar disponibles lo antes posible para que ellos no queden bloqueados.
- **Osvaldo:** repositorio, revisión de PR y el script `seed-products.js` (Oscar) que comparte la base de datos.
- **Base de datos:** se necesita una base en Atlas y su `MONGODB_URI` para empezar (CP-19).

## 11. Pruebas previstas

Vitest + Supertest sobre `app.js` con base en memoria (modo replica set). El nombre de cada prueba lleva su RF.

| Archivo | Casos | RF |
|---|---|---|
| `auth.test.js` | Login válido devuelve token y usuario sin contraseña | 01, 17 |
| | Login con mayúsculas y espacios distintos en el correo | 01 |
| | Correo inexistente y contraseña incorrecta dan la misma respuesta | 02 |
| | El token expira a las 8 h (se lee `exp - iat`) | 03 |
| | Operación protegida sin token | 04 |
| | Token con firma ajena y token con payload alterado | 05, 44 |
| | Token expirado (se firma con `expiresIn: '-1s'`; la duración real no cambia) | 06 |
| | Token de usuario eliminado | 45 |
| | Rol cambiado después de emitir el token: aplica el rol actual | 46 |
| | `GET /auth/me` devuelve el usuario vigente | 45, 46 |
| `users.test.js` | Empleado recibe 403 en cada ruta de `/users` | 09 |
| | Alta válida, con acentos y «ñ» | 13 |
| | Correo duplicado con variaciones; dos altas simultáneas | 14 |
| | Contraseña de 7 y de 8 caracteres | 15 |
| | Rol fuera de la lista | 16 |
| | Ninguna respuesta incluye contraseña ni hash | 17 |
| | Listado con nombre, correo y rol | 18 |
| | Edición de nombre, rol y contraseña; el correo se rechaza | 19 |
| | Eliminación; la cuenta ya no inicia sesión | 20 |
| | Administrador no puede eliminarse ni quitarse el rol | 21 |
| | Campos ausentes indican cuál corregir | 41 |
| | Identificador inexistente o inválido | 42 |
| | Error inesperado sin detalles internos | 43 |
| | Administrador inicial: el script crea la cuenta y no la duplica | 12 |

Persistencia (RF-40): la comprueba Oscar en CP-68 reiniciando el backend, con apoyo de Diego Joel.

Pruebas manuales con evidencia (capturas o Postman): token alterado en jwt.io (RF-44) y empleado llamando a `/users` directamente (RF-09).

## 12. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | La autenticación se retrasa y bloquea a los demás módulos | Fijar el contrato el 1-dic y entregar primero `seed:admin`, login y `GET /auth/me` (revisión del 4-dic, CP-69) |
| R2 | Sin acceso a Atlas no se puede empezar | Conseguir el `MONGODB_URI` en el arranque; las pruebas usan base en memoria |
| R3 | `JWT_SECRET` o contraseñas subidos al repositorio | `.env` ignorado, `.env.example` sin valores y revisión en cada PR |
| R4 | Cambios del contrato que rompan la interfaz | Avisar a Naomi antes de integrar cualquier cambio |
| R5 | Las dudas del Spec 002 siguen sin respuesta | Se implementan las propuestas P4 a P6 y se actualiza el Spec si el Product Owner decide otra cosa |
