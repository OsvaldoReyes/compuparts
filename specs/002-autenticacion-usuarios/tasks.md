# Tareas 002 — Módulo 1: Inicio y cierre de sesión (CompuParts)

- **Épica de Jira:** CP-4 · **Historias:** CP-9, CP-48
- **Responsable:** Diego Joel Pineda Amaro
- **Base:** Spec 002 y Plan 002 de esta carpeta
- **Estado:** Borrador. Pendiente de revisión del equipo.

Reglas de trabajo (AGENTS.md y constitución): una tarea a la vez, una rama y un
PR por tarea hacia `develop`, la clave de Jira en la rama, en los commits y en
el título del PR, y las pruebas pasan antes de pedir revisión. **Ante cualquier
diferencia con el ticket de Jira, manda el ticket.**

Orden de entrega (la revisión de integración 1 del 4-dic, CP-69, depende de
CP-26 y CP-27):

- 2-dic: CP-19 y CP-51
- 3-dic: CP-25 y CP-26
- 4-dic: CP-27, CP-22 y CP-52
- 7-dic: CP-53

## T1 · CP-19 — Configurar el backend (Express, MongoDB y variables de entorno)
- [x] **Hecha** (2-dic, PR #7 fusionado en `develop`)
- **Qué se hace:** base del servidor: `createApp`, `loadEnv` (detiene el arranque
  si falta `MONGODB_URI` o `JWT_SECRET`), conexión a MongoDB, `errorHandler`
  con `{ error: { code, message, fields } }`, `.env.example` y pruebas.
- **Hecho cuando:** el servidor arranca, `/api/health` responde y las 11
  pruebas pasan.
- **Evidencias:** capturas en el PR y en Jira.
- **Cubre:** RF-41, RF-42, RF-43 (base).
- **Depende de:** nada.

## T2 · CP-51 — Modelo User y administrador inicial
- [ ] Pendiente (2-dic)
- **Qué se hace:**
  - `backend/src/models/User.js` con el esquema del Plan §3: `email` único en
    minúsculas, `passwordHash` con `select: false`, `role` `admin` o `employee`,
    `toJSON` sin hash.
  - Instalar `bcryptjs` (costo 10).
  - `backend/scripts/seed-admin.js` y el script `npm run seed:admin` con las
    variables `ADMIN_*`, idempotente y sin imprimir la contraseña.
- **Hecho cuando:** el seed crea al administrador y en la base solo queda el
  hash; ejecutarlo de nuevo no lo duplica.
- **Evidencias:** captura de la terminal con el seed; captura del documento del
  administrador en Atlas con `passwordHash`; enlace al PR con `CP-51`.
- **Cubre:** RF-12, RF-17 (y apoya RF-14 y RF-16).
- **Depende de:** T1.

## T3 · CP-25 — Inicio de sesión y `GET /auth/me`
- [ ] Pendiente (3-dic)
- **Qué se hace:** instalar `jsonwebtoken`; `auth.controller.js` y
  `auth.routes.js` con `POST /api/auth/login` (correo normalizado, mismo 401
  `INVALID_CREDENTIALS` para correo inexistente y contraseña incorrecta, token
  HS256 de 8 h con `{ sub, name, email, role }`) y `GET /api/auth/me`.
  `/auth/me` se conecta cuando `verifyToken` (T4) está listo.
- **Hecho cuando:** un login válido devuelve token y usuario sin contraseña;
  uno inválido devuelve el mensaje único.
- **Evidencias:** capturas de la petición correcta y la incorrecta (Postman o
  Thunder Client); enlace al PR con `CP-25`.
- **Cubre:** RF-01, RF-02, RF-03 (y RF-45, RF-46 con `/auth/me`).
- **Depende de:** T2.

## T4 · CP-26 — Middlewares `verifyToken` y `requireRole`
- [ ] Pendiente (3-dic)
- **Qué se hace:** `verifyToken.js` (`jwt.verify` con HS256, consulta del
  usuario en la base, `req.user` con el rol actual de la base, errores
  `AUTH_REQUIRED`, `TOKEN_INVALID` y `TOKEN_EXPIRED`) y `requireRole.js`
  (403 `FORBIDDEN`). Deja disponible `/auth/me`.
- **Hecho cuando:** sin token, con token alterado, expirado o de un usuario
  eliminado se responde 401 con su código; un empleado recibe 403 en una ruta
  de administrador.
- **Evidencias:** capturas de cada caso; enlace al PR con `CP-26`.
- **Cubre:** RF-04, RF-05, RF-06, RF-09, RF-44, RF-45, RF-46.
- **Depende de:** T3. Lo reutilizan Naomi, Julio y Oscar.

## T5 · CP-27 — Pantalla de login y sesión en el frontend
- [ ] Pendiente (4-dic)
- **Qué se hace:** `AuthContext`, `useAuth`, interceptores de Axios (envío del
  Bearer leído de `localStorage` en cada petición; 401 y 403 según el Plan §6),
  `LoginPage`, `ProtectedRoute` y `AdminRoute`, conectados en `App.jsx`.
- **Hecho cuando:** el login correcto entra a `/`, el incorrecto muestra
  «Correo o contraseña incorrectos», sin sesión se redirige a `/login` y una
  sesión expirada muestra «Tu sesión expiró».
- **Evidencias:** capturas o GIF del flujo; enlace al PR con `CP-27`.
- **Cubre:** RF-01, RF-02, RF-06, RF-08, RF-11 (guarda de ruta).
- **Depende de:** CP-18 (hecha, Naomi) y T3.

## T6 · CP-22 — Menú por rol y cierre de sesión
- [ ] Pendiente (4-dic)
- **Qué se hace:** `Navbar.jsx` con el nombre del usuario, secciones según el
  rol y botón «Cerrar sesión» que borra el token y navega a `/login`.
- **Hecho cuando:** el empleado no ve «Usuarios» ni opciones de crear, editar o
  eliminar; cerrar sesión limpia la sesión y vuelve a `/login`.
- **Evidencias:** capturas del menú como administrador y como empleado;
  captura tras cerrar sesión; enlace al PR con `CP-22`.
- **Cubre:** RF-07, RF-10, RF-11.
- **Depende de:** T5.

## T7 · CP-52 — Pruebas automatizadas de autenticación
- [ ] Pendiente (4-dic)
- **Qué se hace:** `backend/tests/auth.test.js` (y la prueba del seed) con
  Vitest, Supertest y `mongodb-memory-server`, con los casos del Plan §11. El
  nombre de cada prueba lleva su RF.
- **Hecho cuando:** `npm test` pasa completo, incluidas las pruebas de CP-19.
- **Evidencias:** captura de `npm test` en verde; enlace al PR con `CP-52`.
- **Cubre:** RF-01 a RF-06, RF-09, RF-12, RF-17, RF-44 a RF-46.
- **Depende de:** T4.

## T8 · CP-53 — Verificación manual del frontend con evidencia
- [ ] Pendiente (7-dic)
- **Qué se hace:** ejecutar la lista de verificación del Plan §11 en Chrome,
  Edge y Firefox y guardar las evidencias.
- **Hecho cuando:** todos los casos pasan o los fallos tienen ticket.
- **Evidencias:** capturas o GIF por caso; enlace al PR o comentario en Jira.
- **Cubre:** RF-01, RF-02, RF-06, RF-07, RF-08, RF-10, RF-11.
- **Depende de:** T6.

## Matriz de trazabilidad

| RF | Tarea | Jira |
|---|---|---|
| RF-01 | T3, T5 | CP-25, CP-27 |
| RF-02 | T3, T5 | CP-25, CP-27 |
| RF-03 | T3 | CP-25 |
| RF-04 | T4 | CP-26 |
| RF-05 | T4 | CP-26 |
| RF-06 | T4, T5 | CP-26, CP-27 |
| RF-07 | T6 | CP-22 |
| RF-08 | T5 | CP-27 |
| RF-09 | T4 | CP-26 |
| RF-10 | T6 | CP-22 |
| RF-11 | T5, T6 | CP-27, CP-22 |
| RF-12 | T2 | CP-51 |
| RF-17 | T2 | CP-51 |
| RF-44 | T4 | CP-26 |
| RF-45 | T3, T4 | CP-25, CP-26 |
| RF-46 | T3, T4 | CP-25, CP-26 |

Las pruebas (T7, T8) verifican todos los RF anteriores; la base del servidor
(T1) cubre RF-41 a RF-43 para todo el proyecto.
