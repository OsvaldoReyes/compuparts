# Plan técnico — Spec 003 · Módulo 2: Usuarios y base del frontend

- **Épica de Jira:** CP-93 · **Historia:** CP-49
- **Responsable:** Naomi Montserrat Barrón Martínez
- **Base:** `specs/003-frontend-base-sesion/spec.md` y el plan general `specs/001-compuparts-mvp/plan.md` (en adelante, «plan 001»).

Este plan **no agrega decisiones nuevas**: reúne lo que el plan 001 y los
tickets de Jira de este módulo ya definen. Si hay diferencias, manda el plan 001.

## 1. Qué hace este módulo y qué hacen otros

| Pieza | Responsable | Jira |
|---|---|---|
| Base de `frontend/` | **Naomi** | CP-18 |
| `ConfirmDialog`, `EmptyState`, `ErrorMessage`, `FormField` | **Naomi** | CP-56 |
| CRUD de `/api/users` | **Naomi** | CP-54 |
| Pantalla de usuarios | **Naomi** | CP-57 |
| Pruebas de la API de usuarios | **Naomi** | CP-55 |
| Revisión en Chrome, Edge y Firefox | **Naomi** | CP-44 |
| Base de `backend/` | Diego Joel | CP-19 |
| Modelo `User` y administrador inicial | Diego Joel | CP-51 |
| Middlewares `verifyToken` y `requireRole` | Diego Joel | CP-26 |
| Pantalla de login, `AuthContext`, `useAuth`, `ProtectedRoute` | Diego Joel | CP-27 |
| Menú por rol y cerrar sesión | Diego Joel | CP-22 |

## 2. Estructura de módulos

Archivos del plan 001 §2 que corresponden a este módulo:

```
frontend/src/
├── api/client.js              → instancia de Axios + interceptores
├── context/  hooks/  routes/  → carpetas de la estructura (CP-18)
├── pages/UsersPage.jsx        → RF-13..21 (CP-57)
├── components/ConfirmDialog.jsx, EmptyState.jsx, ErrorMessage.jsx, FormField.jsx  (CP-56)
└── main.jsx / App.jsx         → rutas con react-router-dom

backend/
├── src/controllers/users.controller.js
├── src/routes/users.routes.js
└── tests/                     → Vitest + Supertest, un archivo por módulo
```

Jira CP-18 agrega: `.env.example` con `VITE_API_URL` y `<meta charset="UTF-8">`
en `index.html`.

## 3. Modelo de datos `User` (plan 001 §3, lo crea CP-51)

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

## 4. Contrato de la API de usuarios (plan 001 §4, Jira CP-54)

Base: `/api`. Éxito: `{ "data": ... }`. Error:
`{ "error": { "code": "...", "message": "texto es-MX", "fields": { ... } } }`.

| Método | Ruta | Acceso | Descripción | RF |
|---|---|---|---|---|
| GET | `/users` | admin | Lista de usuarios (sin contraseñas) | 18 |
| POST | `/users` | admin | Alta de usuario | 13–17 |
| GET | `/users/:id` | admin | Detalle | 18, 42 |
| PUT | `/users/:id` | admin | Edita nombre, rol o contraseña | 19, 21 |
| DELETE | `/users/:id` | admin | Elimina usuario | 20, 21 |

Códigos de error que usa este módulo (plan 001 §4; la columna RF muestra solo los RF de este módulo):

| HTTP | `code` | Cuándo | RF |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Falta un campo o tiene formato inválido (`fields` dice cuál) | 15, 16, 41 |
| 403 | `FORBIDDEN` | Sesión válida pero el rol no tiene permiso | 11 |
| 403 | `SELF_ACTION_FORBIDDEN` | El admin intenta eliminarse o quitarse el rol | 21 |
| 404 | `NOT_FOUND` | El registro no existe o el ID es inválido | 42 |
| 409 | `DUPLICATE_EMAIL` | Correo repetido | 14 |
| 500 | `INTERNAL_ERROR` | Error inesperado; sin detalles internos | 43 |

`requireRole('admin')` se aplica en todo `/users` (plan 001 §5). Jira CP-54:
usa el modelo `User` y los middlewares que hace Diego Joel.

## 5. Frontend base (Jira CP-18)

Crear `frontend/` con React + Vite, React Router y Axios, con la estructura
del plan 001 §2 y `.env.example` con `VITE_API_URL`:

```
VITE_API_URL=http://localhost:4000/api
```

`.env` está en `.gitignore`; solo se versiona `.env.example` (plan 001 §7,
constitución nº 4). En `index.html` va `<meta charset="UTF-8">` (plan 001 D12).

## 6. Componentes comunes (Jira CP-56)

| Componente | Para qué (Jira CP-56) |
|---|---|
| `ConfirmDialog` | Confirmaciones |
| `EmptyState` | Listas vacías |
| `ErrorMessage` | Errores de la API con su campo |
| `FormField` | (Jira CP-56 no detalla más) |

Los usan Julio y Oscar en sus pantallas. Cubre RF-41, RF-43 y el caso límite
de listas vacías.

## 7. Pantalla de usuarios (Jira CP-57)

Solo para administrador: lista (nombre, correo y rol), alta, edición y
eliminación con confirmación. La opción de eliminarse a sí mismo aparece
desactivada. Muestra los errores de la API con `ErrorMessage`.

## 8. Decisiones técnicas del plan 001 que aplican

| # | Decisión (plan 001 §8, resumida) |
|---|---|
| D4 | Token en `localStorage` + `AuthContext`/`useAuth` y header Bearer |
| D6 | `bcryptjs` (costo 10) |
| D8 | Unicidad sin mayúsculas: correo en minúsculas |
| D9 | Validación con validadores de Mongoose + revisiones en el controlador; `errorHandler` traduce los errores a `fields` |
| D10 | Vitest + Supertest + `mongodb-memory-server` |
| D11 | Administrador inicial con `npm run seed:admin` |
| D12 | UTF-8 en todo: `<meta charset="UTF-8">`, JSON en UTF-8, `.editorconfig` |

## 9. Dependencias

- **Paquetes (plan 001 §11).** Backend: `express`, `mongoose`, `jsonwebtoken`,
  `bcryptjs`, `cors`, `dotenv`; desarrollo: `vitest`, `supertest`,
  `mongodb-memory-server`, `nodemon`. Frontend: `react`, `react-dom`,
  `react-router-dom`, `axios`.
- **Entre tickets (Jira):** CP-56 depende de CP-18; CP-54 depende de CP-26 y
  CP-51; CP-57 depende de CP-56 y CP-54; CP-55 depende de CP-54; CP-44 depende
  de CP-67.

## 10. Riesgos del plan 001 que tocan este módulo

| # | Riesgo (plan 001 §9) | Mitigación | Responsable |
|---|---|---|---|
| R1 | Robo del token por XSS (está en `localStorage`) | React escapa el contenido por defecto; prohibido `dangerouslySetInnerHTML`; expiración de 8 h; RF-45 permite cortar el acceso eliminando al usuario | Naomi |
| R3 | Retraso en autenticación que bloquea los módulos | El contrato de la API (sección 4) se fija el 1-dic; el frontend puede avanzar con respuestas simuladas | Joel |
| R5 | Integración tardía | Revisiones de integración el 4-dic y el 8-dic | Osvaldo |

## 11. Estrategia de pruebas

- **Automatizadas (Jira CP-55, plan 001 §10):** Vitest + Supertest con base en
  memoria, en `users.test.js`. Cada prueba lleva el RF en su nombre, por
  ejemplo `it('RF-14: rechaza correo duplicado con mayúsculas')`. Casos que
  pide CP-55: alta, duplicado con mayúsculas, contraseña corta, rol inválido,
  edición, eliminación, autoeliminación y acceso de empleado (403).
- **API con Postman (Jira CP-54):** alta correcta, correo duplicado con
  mayúsculas (409), contraseña corta (400), autoeliminación (403) y lista de
  usuarios sin contraseñas.
- **Pantallas (Jira CP-56, CP-57, plan 001 §10):** manual con evidencia
  (capturas), ejecutada en Chrome, Edge y Firefox.
- **Navegadores (Jira CP-44):** flujo principal en cada navegador y un almacén
  o producto con acentos y «ñ».
