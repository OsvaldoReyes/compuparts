# Plan técnico — Spec 001

> Basado en `docs/constitution.md` y en `spec.md` (revisada, 30-nov-2026).
> Cada sección indica qué RF cubre.

## 1. Arquitectura general

```
┌────────────────────────┐   HTTP + JSON (UTF-8)   ┌─────────────────────────┐        ┌──────────────┐
│ frontend/ (React+Vite) │ ──────────────────────▶ │ backend/ (Express API)  │ ─────▶ │ MongoDB      │
│ AuthContext + useAuth  │  Authorization: Bearer  │ verifyToken/requireRole │Mongoose│ users        │
│ token en localStorage  │ ◀────────────────────── │ controllers → models    │        │ warehouses   │
└────────────────────────┘   { data } | { error }  └─────────────────────────┘        │ products     │
                                                                                       └──────────────┘
```

- Monorepo con dos proyectos independientes: `backend/` y `frontend/`.
- El frontend **solo** se comunica con el backend mediante la API REST
  (constitución nº 3). Toda regla de negocio y de permisos se valida en el
  servidor; la interfaz solo oculta opciones (RF-09, RF-10).

## 2. Estructura de módulos

### Backend (`backend/`)
```
backend/
├── src/
│   ├── app.js                 → crea la app Express (exportada para pruebas)
│   ├── server.js              → conecta a MongoDB y levanta el puerto
│   ├── config/env.js          → lee y valida variables de entorno
│   ├── config/db.js           → conexión Mongoose
│   ├── models/User.js         → schema Usuario         (RF-12..17)
│   ├── models/Warehouse.js    → schema Almacén         (RF-22..23)
│   ├── models/Product.js      → schema Producto        (RF-30..35)
│   ├── middlewares/verifyToken.js  → firma, expiración y vigencia (RF-04..06, 44..46)
│   ├── middlewares/requireRole.js  → permisos por rol (RF-09, RF-11)
│   ├── middlewares/errorHandler.js → formato único de errores (RF-41..43)
│   ├── controllers/auth.controller.js
│   ├── controllers/users.controller.js
│   ├── controllers/warehouses.controller.js
│   ├── controllers/products.controller.js
│   └── routes/{auth,users,warehouses,products}.routes.js
├── scripts/seed-admin.js      → crea el administrador inicial (RF-12)
├── scripts/seed-products.js   → genera 500 productos de prueba (RNF rendimiento)
├── tests/                     → Vitest + Supertest, un archivo por módulo
├── .env.example
└── package.json
```

### Frontend (`frontend/`)
```
frontend/src/
├── api/client.js              → instancia de Axios + interceptores (RF-06)
├── context/AuthContext.jsx    → estado de sesión: token y usuario
├── hooks/useAuth.js           → acceso a la sesión desde cualquier componente
├── routes/ProtectedRoute.jsx  → exige sesión (RF-08)
├── routes/AdminRoute.jsx      → exige rol admin (RF-11)
├── pages/LoginPage.jsx        → RF-01, RF-02, RF-06 (mensaje de expiración)
├── pages/WarehousesPage.jsx   → RF-22..29, RF-47
├── pages/ProductsPage.jsx     → RF-30..39
├── pages/UsersPage.jsx        → RF-13..21
├── components/Navbar.jsx      → menú según rol y cerrar sesión (RF-07, RF-10, RF-11)
├── components/ConfirmDialog.jsx, EmptyState.jsx, ErrorMessage.jsx, FormField.jsx
└── main.jsx / App.jsx         → rutas con react-router-dom
```

## 3. Modelos de datos (Mongoose)

Relación: **un Almacén tiene muchos Productos; cada Producto pertenece a un
solo Almacén** (1:N por referencia). Usuario es independiente y da soporte a
la autenticación.

```
User (users)                 Warehouse (warehouses)          Product (products)
──────────────               ───────────────────────         ─────────────────────────
_id                          _id  ◀──────────────────────┐   _id
name                         name (único, sin may/min)   └── warehouse (ref, requerido)
email (único, minúsculas)    location                        name
passwordHash (select:false)  description?                    sku (único, MAYÚSCULAS)
role: admin | employee       createdAt / updatedAt           category (enum)
createdAt / updatedAt                                        brand
                                                             price (> 0)
                                                             stock (entero ≥ 0)
                                                             createdAt / updatedAt
```

### User — RF-12..17
| Campo | Tipo | Reglas |
|---|---|---|
| name | String | requerido, `trim`, 2–80 caracteres |
| email | String | requerido, `trim`, `lowercase`, formato de correo, **índice único** (RF-14) |
| passwordHash | String | requerido, `select: false`; hash bcrypt, costo 10 (RF-17) |
| role | String | enum `['admin', 'employee']` (RF-16) |
| timestamps | — | `createdAt`, `updatedAt` |

- `toJSON` elimina `passwordHash` y `__v`: ninguna respuesta lo expone (RF-17).
- La contraseña en texto plano (mín. 8 caracteres, RF-15) se valida en el
  controlador **antes** de generar el hash; nunca se guarda.
- En la interfaz: `admin` = «Administrador», `employee` = «Empleado».

### Warehouse — RF-22..25
| Campo | Tipo | Reglas |
|---|---|---|
| name | String | requerido, `trim`, 2–80; **índice único con collation `{ locale: 'es', strength: 2 }`** para ignorar mayúsculas (RF-23) |
| location | String | requerido, `trim`, 2–120 |
| description | String | opcional, máx. 300 |
| timestamps | — | — |

- El número de productos **no se guarda**: se calcula con una agregación
  (`$lookup`/`$group` sobre `products`) al listar (RF-24). Así nunca queda
  desactualizado.

### Product — RF-30..35
| Campo | Tipo | Reglas |
|---|---|---|
| name | String | requerido, `trim`, 2–120 |
| sku | String | requerido, `trim`, `uppercase`, **índice único** (RF-31) |
| category | String | enum: Procesador, Tarjeta de video, Memoria RAM, Almacenamiento, Tarjeta madre, Fuente de poder, Gabinete, Periférico, Otro (RF-35) |
| brand | String | requerido, `trim`, 1–60 |
| price | Number | requerido, validador `v > 0` (RF-32) |
| stock | Number | requerido, validador `Number.isInteger(v) && v >= 0` (RF-33) |
| warehouse | ObjectId | `ref: 'Warehouse'`, requerido, **índice** (RF-34, RF-37) |
| timestamps | — | — |

- Al crear o editar, el controlador verifica que el `warehouse` exista
  (`Warehouse.exists`) antes de guardar (RF-34).

## 4. Contrato de la API

Base: `/api`. Todas las respuestas son JSON en UTF-8.
- Éxito: `{ "data": ... }`.
- Error: `{ "error": { "code": "...", "message": "texto es-MX", "fields": { ... } } }`.

| Método | Ruta | Acceso | Descripción | RF |
|---|---|---|---|---|
| POST | `/auth/login` | público | Valida credenciales y emite el JWT | 01, 02, 03 |
| GET | `/auth/me` | sesión | Devuelve el usuario vigente (validar sesión al recargar) | 08, 45, 46 |
| GET | `/users` | admin | Lista de usuarios (sin contraseñas) | 18 |
| POST | `/users` | admin | Alta de usuario | 13–17 |
| GET | `/users/:id` | admin | Detalle | 18, 42 |
| PUT | `/users/:id` | admin | Edita nombre, rol o contraseña | 19, 21 |
| DELETE | `/users/:id` | admin | Elimina usuario | 20, 21 |
| GET | `/warehouses` | sesión | Lista con `productCount` | 24 |
| GET | `/warehouses/:id` | sesión | Detalle | 42 |
| POST | `/warehouses` | admin | Alta | 22, 23 |
| PUT | `/warehouses/:id` | admin | Edición | 25 |
| DELETE | `/warehouses/:id?confirmCount=N` | admin | Eliminación con verificación de conteo y cascada | 26–28, 47 |
| GET | `/products?warehouse=:id` | sesión | Lista (filtro opcional) con nombre del almacén | 36, 37 |
| GET | `/products/:id` | sesión | Detalle | 42 |
| POST | `/products` | admin | Alta | 30–35 |
| PUT | `/products/:id` | admin | Edición (incluye cambio de almacén) | 38 |
| DELETE | `/products/:id` | admin | Eliminación | 39 |

El cierre de sesión (RF-07) es del lado del cliente: el token se borra de
`localStorage` y del contexto. No hay endpoint porque el JWT no guarda estado.

### Códigos de error
| HTTP | `code` | Cuándo | RF |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta un campo o tiene formato inválido (`fields` dice cuál) | 15, 16, 32, 33, 35, 41 |
| 400 | `WAREHOUSE_NOT_FOUND` | El producto apunta a un almacén inexistente | 34 |
| 401 | `INVALID_CREDENTIALS` | Correo o contraseña incorrectos (mensaje genérico) | 02 |
| 401 | `AUTH_REQUIRED` | No se envió token | 04 |
| 401 | `TOKEN_INVALID` | Firma inválida, token alterado o usuario eliminado | 05, 44, 45 |
| 401 | `TOKEN_EXPIRED` | Token expirado | 06 |
| 403 | `FORBIDDEN` | Sesión válida pero el rol no tiene permiso | 09, 11, 46 |
| 403 | `SELF_ACTION_FORBIDDEN` | El admin intenta eliminarse o quitarse el rol | 21 |
| 404 | `NOT_FOUND` | El registro no existe o el ID es inválido | 42 |
| 409 | `DUPLICATE_EMAIL` / `DUPLICATE_SKU` / `DUPLICATE_WAREHOUSE` | Valor único repetido | 14, 23, 31 |
| 409 | `WAREHOUSE_COUNT_CHANGED` | El número de productos cambió antes de confirmar (`data.productCount` trae el actual) | 47 |
| 500 | `INTERNAL_ERROR` | Error inesperado; sin detalles internos | 43 |

## 5. Flujo de autenticación JWT

### Inicio de sesión (RF-01..03)
1. `POST /auth/login { email, password }`.
2. Se normaliza el correo (`trim` + `toLowerCase`) y se busca con
   `.select('+passwordHash')`.
3. `bcrypt.compare(password, passwordHash)`. Si el usuario no existe **o** la
   contraseña no coincide → 401 `INVALID_CREDENTIALS` con el mismo mensaje
   en ambos casos (RF-02).
4. Se firma el token:
   ```js
   jwt.sign(
     { sub: user.id, name: user.name, email: user.email, role: user.role },
     process.env.JWT_SECRET,
     { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN } // '8h'
   )
   ```
   El payload **nunca** incluye la contraseña ni su hash. `iat` y `exp` los
   agrega la librería.
5. Respuesta: `{ data: { token, user: { id, name, email, role } } }`.

### Middleware `verifyToken` (RF-04..06, RF-44..46)
1. Lee `Authorization: Bearer <token>`. Si no viene → 401 `AUTH_REQUIRED`.
2. `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })` valida la
   **firma y la expiración**. Nunca se usa `jwt.decode` para autorizar.
   - `TokenExpiredError` → 401 `TOKEN_EXPIRED`.
   - `JsonWebTokenError` (firma inválida o contenido alterado) → 401 `TOKEN_INVALID`.
3. Consulta `User.findById(payload.sub)`. Si ya no existe → 401
   `TOKEN_INVALID` (RF-45).
4. Guarda en `req.user` el **rol actual de la base de datos**, no el del
   token (RF-46).

### Middleware `requireRole('admin')` (RF-09, RF-11, RF-46)
- Si `req.user.role !== 'admin'` → 403 `FORBIDDEN`.
- Se aplica en todas las rutas POST, PUT y DELETE, y en todo `/users`.

```
Petición ─▶ verifyToken ─▶ requireRole (si aplica) ─▶ controlador ─▶ modelo
             │401              │403                     │400/404/409
             └──────────────────┴────────────────────────┴──▶ errorHandler ─▶ { error }
```

### Sesión en el frontend
- **Almacenamiento:** `localStorage` (clave `compuparts_token`). `AuthContext`
  carga el token al iniciar y llama a `GET /auth/me` para confirmar que sigue
  vigente (RF-08, RF-45). El hook `useAuth()` expone `user`, `isAdmin`,
  `login()` y `logout()`.
- **Envío:** un interceptor de Axios agrega `Authorization: Bearer <token>` a
  cada petición.
- **Respuestas 401:** un interceptor central (para no repetirlo en cada
  módulo, como acordó el equipo):
  - `TOKEN_EXPIRED` → `logout()` y redirección a `/login` con «Tu sesión
    expiró» (RF-06).
  - `AUTH_REQUIRED` / `TOKEN_INVALID` → `logout()` y redirección a `/login`.
- **Respuestas 403:** se muestra «No tienes permiso para realizar esta acción»
  **sin** cerrar la sesión.
- **Cerrar sesión (RF-07):** borra el token de `localStorage` y del contexto,
  y navega a `/login`.

## 6. Eliminación de almacén en cascada (RF-26..29, RF-47)
1. La lista de almacenes ya trae `productCount` (RF-24).
2. Al pulsar «Eliminar», `ConfirmDialog` muestra:
   - con 0 productos: «¿Eliminar el almacén X?» (RF-26);
   - con N > 0: «El almacén X todavía tiene N productos. Si continúas, se
     eliminarán también. ¿Deseas eliminarlo?» (RF-27).
3. Si se cancela, no se envía ninguna petición (RF-29).
4. Si se confirma: `DELETE /warehouses/:id?confirmCount=N`.
5. En el servidor, **dentro de una transacción de MongoDB**:
   - se cuenta `Product.countDocuments({ warehouse: id })`;
   - si es distinto de `confirmCount` → se aborta y se responde 409
     `WAREHOUSE_COUNT_CHANGED` con el número actual. El frontend vuelve a
     mostrar la alerta con ese número (RF-47);
   - si coincide → `Product.deleteMany({ warehouse: id })` y
     `Warehouse.deleteOne({ _id: id })`, y se confirma la transacción (RF-28).
6. La transacción garantiza que nunca quede un almacén eliminado con
   productos huérfanos, ni productos eliminados con el almacén intacto.

## 7. Variables de entorno
`backend/.env.example`:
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
`frontend/.env.example`:
```
VITE_API_URL=http://localhost:4000/api
```
`.env` está en `.gitignore`; solo se versiona `.env.example` (constitución nº 4).

## 8. Decisiones técnicas
| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| D1 | MongoDB + Mongoose | MySQL (propuesta del Sprint 0 inicial) | Lo exige la guía de trabajo. |
| D2 | MongoDB Atlas M0 (gratis) para desarrollo; cada integrante usa su propia base `compuparts_dev_<nombre>` | MongoDB local en cada equipo | Atlas es *replica set* y permite transacciones (D7); evita diferencias de instalación entre Windows y Linux. |
| D3 | Producto **referencia** al almacén (`ObjectId` + `ref`) | Productos embebidos dentro del almacén | Los productos se listan, filtran y editan solos, y pueden cambiar de almacén (RF-37, RF-38). |
| D4 | Token en `localStorage` + `AuthContext`/`useAuth` y header Bearer | Cookie `httpOnly` | Coincide con el ejemplo de la guía y es más simple de demostrar. Riesgo de XSS mitigado en R1. |
| D5 | `verifyToken` consulta al usuario en la BD en cada petición | JWT completamente sin estado | Cumple RF-45 y RF-46 con una consulta por `_id` indexado; su costo es despreciable. |
| D6 | `bcryptjs` (costo 10) | `bcrypt` nativo, argon2 | Mismo algoritmo, sin compilación nativa: evita errores de instalación en Windows. |
| D7 | Cascada con transacción + `confirmCount` | Borrar sin verificar / `pre('deleteOne')` hook | Consistencia de datos y cumplimiento de RF-47. |
| D8 | Unicidad sin mayúsculas: correo en minúsculas, SKU en mayúsculas, nombre de almacén con collation `strength: 2` | Comparaciones con regex en cada alta | Lo garantiza la base de datos incluso con peticiones simultáneas (RF-14, RF-23, RF-31). |
| D9 | Validación con validadores de Mongoose + revisiones en el controlador | Joi / Zod | Menos dependencias (constitución nº 1); `errorHandler` traduce los errores a `fields`. |
| D10 | Vitest + Supertest + `mongodb-memory-server` (modo replica set) | Jest | Vitest soporta ES Modules sin configuración extra; la BD en memoria permite probar transacciones sin tocar Atlas. |
| D11 | Administrador inicial con `npm run seed:admin` (lee `ADMIN_*` del `.env`) | Endpoint público de registro | No hay registro público (RF-12); la contraseña no queda en el código. |
| D12 | UTF-8 en todo: `<meta charset="UTF-8">`, Express envía JSON en UTF-8, `.editorconfig` con `charset = utf-8` | — | RNF de codificación (acentos y «ñ»). |

## 9. Riesgos
| # | Riesgo | Mitigación | Responsable |
|---|---|---|---|
| R1 | Robo del token por XSS (está en `localStorage`) | React escapa el contenido por defecto; prohibido `dangerouslySetInnerHTML`; expiración de 8 h; RF-45 permite cortar el acceso eliminando al usuario | Naomi |
| R2 | Las transacciones no funcionan con MongoDB local sin replica set | Usar Atlas (D2); las pruebas usan `MongoMemoryReplSet` | Julio |
| R3 | Retraso en autenticación que bloquea los módulos | El contrato de la API (sección 4) se fija el 1-dic; el frontend puede avanzar con respuestas simuladas | Joel |
| R4 | Subir secretos a GitHub | `.gitignore` con `.env`; revisión en cada PR | Osvaldo |
| R5 | Integración tardía | Revisiones de integración el 4-dic y el 8-dic | Osvaldo |
| R6 | Rendimiento con 500 productos (> 2 s) | Índices en `sku` y `warehouse`; medición con `seed-products.js` | Oscar |

## 10. Estrategia de pruebas
- **Backend (automatizadas):** Vitest + Supertest contra `app.js`, con BD en
  memoria. Un archivo por módulo: `auth.test.js`, `users.test.js`,
  `warehouses.test.js`, `products.test.js`. Cada prueba lleva el RF en su
  nombre, por ejemplo `it('RF-14: rechaza correo duplicado con mayúsculas')`.
- **Token expirado (RF-06):** en la prueba se firma un token con
  `expiresIn: '-1s'`. No se cambia la configuración real de 8 h.
- **Token alterado (RF-44):** se modifica el payload (rol → admin) sin volver
  a firmar y se espera 401 `TOKEN_INVALID`. También se demuestra en vivo con
  jwt.io.
- **Frontend (manual con evidencia):** una lista de verificación por RF
  visible (RF-06, RF-07, RF-08, RF-10, RF-11, RF-27, RF-47…) con capturas,
  ejecutada en Chrome, Edge y Firefox.
- **Persistencia (RF-40):** crear datos, reiniciar el backend y volver a
  consultarlos.
- **Rendimiento (RNF):** `seed-products.js` crea 500 productos; se mide el
  tiempo de `GET /products` y de cada operación (objetivo < 2 s).
- La **matriz RF → prueba → resultado** se documenta al validar (punto 8 de
  la guía).

## 11. Dependencias
- Backend: `express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`.
  Desarrollo: `vitest`, `supertest`, `mongodb-memory-server`, `nodemon`.
- Frontend: `react`, `react-dom`, `react-router-dom`, `axios` (plantilla de Vite).
