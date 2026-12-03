# Plan 002 — Módulo 1: Inicio y cierre de sesión (CompuParts)

- **Épica de Jira:** CP-4 · **Historias:** CP-9, CP-48
- **Responsable:** Diego Joel Pineda Amaro
- **Base:** `docs/constitution.md`, Spec 002 y `specs/001-compuparts-mvp/plan.md` (plan 001)
- **Estado:** Borrador. Pendiente de revisión del equipo.

Este plan no cambia el stack ni el contrato general del plan 001: lo concreta
para este módulo. Si algo aquí contradice al plan 001, manda el plan 001 hasta
que se actualice. Reemplaza la versión anterior del plan 002, que incluía la
API de usuarios; esa parte pasó al Módulo 2 (`specs/003-frontend-base-sesion`).

## 1. Stack y decisiones heredadas del plan 001

| Tema | Decisión | Referencia |
|---|---|---|
| Backend | Node.js + Express + MongoDB (Mongoose), ES Modules | Constitución nº 1, plan 001 D1 |
| Base de datos | MongoDB Atlas M0, base compartida de desarrollo `compuparts_dev` (acceso del equipo, CP-99) | Plan 001 D2 |
| Token | JWT HS256, 8 h, payload `{ sub, name, email, role }`, nunca la contraseña | Plan 001 §5 |
| Verificación | `jwt.verify` (nunca `jwt.decode`) y consulta del usuario en la base en cada petición | Plan 001 D5 |
| Hash | `bcryptjs`, costo 10 | Plan 001 D6 |
| Administrador inicial | `npm run seed:admin`, lee `ADMIN_*` del `.env` | Plan 001 D11 |
| Pruebas | Vitest + Supertest + `mongodb-memory-server` | Plan 001 D10 |
| Token en el navegador | `localStorage` (clave `compuparts_token`), `AuthContext`/`useAuth` y encabezado Bearer | Plan 001 D4 |
| Frontend | React + Vite, `react-router-dom`, Axios | Constitución nº 1 |

No se agregan dependencias fuera del plan 001. En el backend faltan por instalar
`bcryptjs` (CP-51) y `jsonwebtoken` (CP-25); ambas están en la lista de
dependencias del plan 001.

## 2. Arquitectura del módulo

### Backend (`backend/`)
```
backend/
├── src/
│   ├── app.js, server.js              → base (CP-19, ya en develop)
│   ├── config/env.js, config/db.js    → base (CP-19, ya en develop)
│   ├── middlewares/errorHandler.js    → base (CP-19, ya en develop)
│   ├── models/User.js                 → CP-51
│   ├── controllers/auth.controller.js → CP-25
│   ├── routes/auth.routes.js          → CP-25
│   ├── middlewares/verifyToken.js     → CP-26
│   └── middlewares/requireRole.js     → CP-26
├── scripts/seed-admin.js              → CP-51
├── tests/auth.test.js                 → CP-52
├── .env.example                       → CP-19 (ya en develop)
└── package.json
```

El `errorHandler` se hizo dentro de CP-19 (decisión P7 del plan anterior,
ahora resuelta): responde `{ error: { code, message, fields } }`, convierte
errores de Mongoose y de índice único, y nunca expone detalles internos
(RF-43).

Capas (constitución nº 3): las rutas solo enlazan URL con controlador; el
controlador valida y orquesta; el modelo guarda; los middlewares verifican
sesión y rol.

### Frontend (`frontend/src/`)
```
frontend/src/
├── api/client.js              → instancia de Axios (base de CP-18) + interceptores (CP-27)
├── context/AuthContext.jsx    → estado de sesión: token y usuario (CP-27)
├── hooks/useAuth.js           → acceso a la sesión desde cualquier componente (CP-27)
├── routes/ProtectedRoute.jsx  → exige sesión (RF-08) (CP-27)
├── routes/AdminRoute.jsx      → exige rol admin (RF-11); ver duda 3 del Spec (CP-27)
├── pages/LoginPage.jsx        → RF-01, RF-02, RF-06 (CP-27)
└── components/Navbar.jsx      → menú según rol y cerrar sesión (RF-07, RF-10, RF-11) (CP-22)
```

La estructura de carpetas y `App.jsx` con las rutas `/login` y `/` ya están en
`develop` (CP-18, Naomi).

## 3. Modelo de datos: User (CP-51)

Igual que el plan 001 §3:

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | String | obligatorio, `trim`, 2 a 80 caracteres |
| `email` | String | obligatorio, `trim`, `lowercase`, formato de correo, **índice único** (RF-14) |
| `passwordHash` | String | obligatorio, `select: false`, bcrypt costo 10 (RF-17) |
| `role` | String | enum `['admin', 'employee']` (RF-16) |
| `createdAt`, `updatedAt` | fechas | automáticas |

- `toJSON` elimina `passwordHash` y `__v` (RF-17), como dice el plan 001.
  Si el equipo acuerda devolver `id` en lugar de `_id`, es un cambio de una
  línea; ver decisión P1.
- La contraseña en claro nunca se guarda ni se registra en logs.
- En la interfaz: `admin` = «Administrador», `employee` = «Empleado».
- El modelo lo usan también el Módulo 2 (CP-54, CP-55) y los middlewares.

## 4. Contrato de la API del módulo

Base `/api`. Éxito: `{ "data": ... }`. Error: `{ "error": { "code", "message", "fields" } }`
(plan 001 §4). Los textos de `message` de los errores propios de este módulo
son una propuesta para acordar con Naomi.

| Método | Ruta | Acceso | Qué hace | RF |
|---|---|---|---|---|
| POST | `/auth/login` | público | Valida credenciales y emite el token | 01, 02, 03 |
| GET | `/auth/me` | sesión | Devuelve el usuario vigente | 45, 46 |

La API de `/users` es del Módulo 2 y usa `verifyToken` y `requireRole`.

### Ejemplo

`POST /api/auth/login`, solicitud y respuesta 200:
```json
{ "email": "  Admin@CompuParts.test ", "password": "********" }
```
```json
{ "data": { "token": "<jwt>", "user": { "id": "...", "name": "Administrador", "email": "admin@compuparts.test", "role": "admin" } } }
```

### Códigos de error de este módulo

| HTTP | `code` | Cuándo | Mensaje propuesto | RF |
|---|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta el correo o la contraseña; `fields` dice cuál | «Hay datos inválidos. Corrige los campos indicados.» (ya en `errorHandler`) | 41 |
| 401 | `INVALID_CREDENTIALS` | Correo o contraseña incorrectos | «Correo o contraseña incorrectos» | 02 |
| 401 | `AUTH_REQUIRED` | No llegó token | «Inicia sesión para continuar» | 04 |
| 401 | `TOKEN_INVALID` | Firma inválida, token alterado o usuario eliminado | «Tu sesión no es válida. Inicia sesión de nuevo» | 05, 44, 45 |
| 401 | `TOKEN_EXPIRED` | Token expirado | «Tu sesión expiró» | 06 |
| 403 | `FORBIDDEN` | Sesión válida pero el rol no permite la acción | «No tienes permiso para realizar esta acción» | 09, 46 |
| 500 | `INTERNAL_ERROR` | Error inesperado, sin detalles internos | «Ocurrió un error en el servidor. Intenta de nuevo más tarde.» (ya en `errorHandler`) | 43 |

## 5. Flujos del servidor

### Inicio de sesión (RF-01 a RF-03) · CP-25
1. Se normaliza el correo (`trim` y minúsculas) y se busca con
   `.select('+passwordHash')`.
2. `bcrypt.compare`. Si el usuario no existe o la contraseña no coincide, se
   responde 401 `INVALID_CREDENTIALS` con el mismo mensaje y el mismo código en
   ambos casos (RF-02).
3. Se firma el token con `JWT_SECRET` y `expiresIn: '8h'` (RF-03).
4. Se responde `{ data: { token, user } }`, sin contraseña ni hash.

### `verifyToken` (RF-04 a RF-06, RF-44 a RF-46) · CP-26
1. Sin encabezado `Authorization: Bearer` → 401 `AUTH_REQUIRED`.
2. `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })`:
   - expirado → 401 `TOKEN_EXPIRED`;
   - firma inválida o contenido alterado → 401 `TOKEN_INVALID`.
3. `User.findById(payload.sub)`. Si no existe (o el `sub` no es un
   identificador válido) → 401 `TOKEN_INVALID` (RF-45).
4. `req.user` se llena con los datos y el **rol actuales de la base**, no los
   del token (RF-46).

### `requireRole('admin')` (RF-09) · CP-26
Si `req.user.role !== 'admin'` → 403 `FORBIDDEN`. Se aplica a todo `/users` y a
las rutas POST, PUT y DELETE de los demás módulos.

### `GET /auth/me` (RF-45, RF-46) · CP-25
Pasa por `verifyToken` y devuelve `{ data: { user } }` con el usuario vigente.
Es lo que usa el frontend al cargar para confirmar que la sesión sigue válida.

## 6. Sesión en el frontend (plan 001 §5)

### `AuthContext` y `useAuth` · CP-27
- **Almacenamiento:** `localStorage`, clave `compuparts_token`.
- Al iniciar la aplicación, si hay token, llama a `GET /auth/me`. Si responde
  bien, deja al usuario en el contexto; si responde 401, limpia el token y manda
  a `/login` (RF-08, RF-45).
- `useAuth()` expone `user`, `isAdmin`, `login(email, password)` y `logout()`.

### Cliente Axios · CP-27
- **Envío:** un interceptor lee el token de `localStorage` en cada petición y
  agrega `Authorization: Bearer <token>`. Como lo lee en cada petición, cerrar
  sesión en otra pestaña se nota en la siguiente petición.
- **Respuestas 401:** un interceptor central:
  - `TOKEN_EXPIRED` → `logout()` y redirección a `/login` con «Tu sesión
    expiró» (RF-06);
  - `AUTH_REQUIRED` o `TOKEN_INVALID` → `logout()` y redirección a `/login`.
- **Respuestas 403:** se muestra «No tienes permiso para realizar esta acción»
  **sin** cerrar la sesión.
- El mensaje de expiración viaja en el estado de navegación de React Router
  (`navigate('/login', { state: { reason: 'expired' } })`); `LoginPage` lo lee
  y muestra «Tu sesión expiró».

### Pantalla y rutas · CP-27
- `LoginPage`: formulario de correo y contraseña. En caso de 401
  `INVALID_CREDENTIALS` muestra «Correo o contraseña incorrectos» (RF-02); con
  éxito guarda el token y entra a `/` (RF-01).
- `ProtectedRoute`: sin sesión redirige a `/login` (RF-08). `AdminRoute`: sin
  rol `admin` no deja pasar (RF-11); ver duda 3 del Spec.

### Menú por rol y cerrar sesión · CP-22
- `Navbar`: muestra el nombre del usuario y las secciones según su rol. El
  empleado no ve «Usuarios» (RF-11) ni opciones de crear, editar o eliminar
  (RF-10).
- Botón «Cerrar sesión» (RF-07): borra el token de `localStorage` y del
  contexto, y navega a `/login`. No hay endpoint, porque el JWT no guarda
  estado en el servidor.

## 7. Administrador inicial: `npm run seed:admin` (RF-12) · CP-51
- Lee `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`. La
  contraseña no queda en el código ni se imprime.
- Valida con las mismas reglas del modelo (contraseña de 8 caracteres como
  mínimo).
- Si ya existe una cuenta con ese correo, no la modifica ni la duplica: avisa
  y termina sin error. Se puede ejecutar más de una vez.
- Termina con un mensaje en español que indica si creó la cuenta o ya existía.

## 8. Variables de entorno usadas por este módulo

Ya están en `backend/.env.example`, sin valores reales (plan 001 §7):

```
PORT=4000
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>/compuparts_dev
JWT_SECRET=<cadena aleatoria larga>
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
ADMIN_NAME=Administrador
ADMIN_EMAIL=admin@compuparts.test
ADMIN_PASSWORD=<mínimo 8 caracteres>
```

El `.env` está en `.gitignore`. El servidor no arranca si falta `JWT_SECRET` o
`MONGODB_URI` (ya implementado en CP-19). En el frontend, `VITE_API_URL` está en
`frontend/.env.example` (CP-18).

## 9. Decisiones propias del módulo (por confirmar)

| # | Decisión | Alternativa | Motivo | Con quién confirmar |
|---|---|---|---|---|
| P1 | `toJSON` quita `passwordHash` y `__v` y deja `_id` | Devolver `id` en lugar de `_id` | Es lo que dice el plan 001; `id` solo si el equipo lo acuerda | Naomi |
| P2 | Textos de error de la sección 4 | Textos libres por pantalla | Mensajes únicos y reutilizables (RF-41) | Naomi |
| P3 | `GET /auth/me` se conecta cuando `verifyToken` está listo (mismo día) | Entregarlo antes con otra verificación | Evita duplicar la lógica de verificación | Osvaldo |
| P4 | Este módulo es dueño de las rutas de sesión en `App.jsx` (`/login`, `ProtectedRoute`, `AdminRoute`); cada módulo agrega su propia ruta | Que cada módulo edite `App.jsx` libremente | Evitar conflictos al integrar | Naomi |
| P5 | Cambiar la contraseña no invalida tokens ya emitidos | Invalidarlos | No está en la Spec 001; vencen a las 8 h (duda 1 del Spec) | Product Owner |
| P6 | Ambos roles entran a `/` y el menú cambia según el rol | Una pantalla distinta por rol | La Spec 001 no define pantallas separadas (duda 2 del Spec) | Equipo |

Opcional, no exigido por la Spec: al iniciar sesión con un correo inexistente,
ejecutar igualmente una comparación de hash para que la respuesta tarde parecido
a la de una contraseña incorrecta. Solo se implementa si sobra tiempo.

## 10. Dependencias con otros módulos

- **Naomi (Módulo 2, `specs/003-frontend-base-sesion`):** CP-18 (base del
  frontend) ya está en `develop` y CP-27 se apoya en ella. Su API de usuarios
  (CP-54) usa el modelo `User` (CP-51) y los middlewares (CP-26); su pantalla
  de usuarios (CP-57) usa `useAuth` y `AdminRoute`. El contrato de la sección 4
  debe quedar fijado antes de que ella conecte la interfaz.
- **Julio (almacenes) y Oscar (productos):** reutilizan `verifyToken` y
  `requireRole`. Deben estar disponibles lo antes posible para que no queden
  bloqueados.
- **Osvaldo:** revisión de PR, la base de datos compartida (CP-99) y acordar
  las credenciales del administrador inicial.
- **Revisión de integración 1 (4-dic, CP-69):** depende de CP-26 y CP-27.

## 11. Pruebas previstas

**Backend, automatizadas (CP-52).** Vitest + Supertest sobre `app.js` con base
en memoria (`mongodb-memory-server`, ya instalado en `develop`). El nombre de
cada prueba lleva su RF.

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
| | Empleado recibe 403 en una ruta protegida por `requireRole` | 09 |
| | El script crea al administrador inicial y no lo duplica | 12 |

**Frontend, manual con evidencia (CP-53).** Lista de verificación con capturas
o GIF, en Chrome, Edge y Firefox:

| RF | Qué se comprueba |
|---|---|
| RF-01, RF-02 | Login correcto entra a `/`; login incorrecto muestra «Correo o contraseña incorrectos» |
| RF-06 | Con un token expirado, la siguiente petición regresa a `/login` con «Tu sesión expiró» |
| RF-07 | Cerrar sesión borra el token y muestra `/login` |
| RF-08 | Sin sesión, cualquier dirección protegida muestra `/login`; el botón «atrás» tras cerrar sesión no muestra pantallas protegidas |
| RF-10, RF-11 | El empleado no ve «Usuarios» ni opciones de crear, editar o eliminar |

Pruebas manuales adicionales con evidencia: token alterado en jwt.io (RF-44).

## 12. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | La autenticación se retrasa y bloquea a los demás módulos | Entregar primero `seed:admin`, login y los middlewares (revisión del 4-dic, CP-69) |
| R2 | `JWT_SECRET`, contraseñas o la `MONGODB_URI` subidos al repositorio | `.env` ignorado, `.env.example` sin valores y revisión en cada PR |
| R3 | Robo del token por XSS (está en `localStorage`) | React escapa el contenido; prohibido `dangerouslySetInnerHTML`; expiración de 8 h; RF-45 corta el acceso eliminando al usuario |
| R4 | Cambios del contrato que rompan la interfaz | Avisar a Naomi antes de integrar cualquier cambio |
| R5 | Conflictos en `App.jsx` por varios módulos | Decisión P4: este módulo define las rutas de sesión y cada módulo agrega la suya |
| R6 | Las credenciales del administrador inicial no coinciden entre integrantes | Acordarlas con Osvaldo antes de ejecutar `seed:admin` en la base compartida |
