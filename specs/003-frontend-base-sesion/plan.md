# Plan técnico — Spec 003

> Jira: CP-89 · Responsable: Naomi Montserrat Barrón Martínez
> Basado en `docs/constitution.md`, en `specs/003-frontend-base-sesion/spec.md` y en el plan general `specs/001-compuparts-mvp/plan.md` (en adelante, «plan 001»). Este plan **no cambia** el plan 001: detalla la parte de frontend base, sesión y usuarios. Si hay diferencias, manda el plan 001.
> Lo marcado como **(Propuesta)** no está en el plan 001 ni en Jira y se confirma en la revisión del PR.

## 1. Estructura de módulos

Estructura del plan 001 §2 (frontend), con los RF de esta spec:

```
frontend/
├── .env.example                 → VITE_API_URL=http://localhost:4000/api (plan 001 §7)
└── src/
    ├── main.jsx / App.jsx       → rutas con react-router-dom
    ├── api/client.js            → instancia de Axios + interceptores (RF-06, RF-08, RF-09, RF-43)
    ├── context/AuthContext.jsx  → estado de sesión: token y usuario (RF-01, RF-07, RF-08)
    ├── hooks/useAuth.js         → expone user, isAdmin, login() y logout()
    ├── routes/ProtectedRoute.jsx → exige sesión (RF-08)
    ├── routes/AdminRoute.jsx    → exige rol admin (RF-11)
    ├── pages/LoginPage.jsx      → RF-01, RF-02, RF-06 (mensaje de expiración)
    ├── pages/UsersPage.jsx      → RF-13 a RF-21
    └── components/
        ├── Navbar.jsx           → menú según rol y cerrar sesión (RF-07, RF-10, RF-11)
        ├── ConfirmDialog.jsx    → confirmación de eliminaciones (RF-20)
        ├── EmptyState.jsx       → listas vacías (caso límite de la Spec 001)
        ├── ErrorMessage.jsx     → errores generales de la API (RF-43)
        └── FormField.jsx        → campo con su mensaje de error (RF-41)
```

`WarehousesPage.jsx` (Spec 004) y `ProductsPage.jsx` (Spec 005) reutilizan `client.js`, `useAuth`, las rutas protegidas y los componentes comunes.

## 2. Estado de sesión en el navegador

El frontend no tiene base de datos; solo guarda la sesión (plan 001 §5, decisión D4):

| Dato | Dónde | Contenido |
|---|---|---|
| token | `localStorage`, clave `compuparts_token` | JWT recibido de `POST /auth/login` |
| user | `AuthContext` (memoria) | `{ id, name, email, role }`, tal como lo devuelve la API; nunca contraseña |
| isAdmin | derivado | `user.role === 'admin'` |

- Al iniciar la aplicación, `AuthContext` carga el token y llama a `GET /auth/me` para confirmar que sigue vigente (RF-08; RF-45 en backend). Si responde con error 401, se descarta el token.
- Los permisos se deciden con el rol que devuelve la API, no con el contenido decodificado del token (Spec 001, RNF de seguridad).
- En la interfaz, `admin` se muestra como «Administrador» y `employee` como «Empleado» (plan 001 §3).

## 3. Flujo de sesión (RF-01, RF-02, RF-06, RF-07, RF-08)

1. **Inicio de sesión:** `LoginPage` valida que correo y contraseña no estén vacíos (RF-41) → `login()` envía `POST /auth/login { email, password }` → la API responde `{ data: { token, user } }` → se guardan el token y el usuario → se navega a la pantalla principal del rol (ver Dudas abiertas de la spec).
2. **Credenciales incorrectas:** 401 `INVALID_CREDENTIALS` → se muestra «Correo o contraseña incorrectos» (RF-02). **(Propuesta)** Se limpia solo el campo contraseña.
3. **Solicitudes protegidas:** el interceptor de solicitud agrega `Authorization: Bearer <token>`.
4. **401 `TOKEN_EXPIRED`:** `logout()`, redirección a `/login` y mensaje «Tu sesión expiró» (RF-06).
5. **401 `AUTH_REQUIRED` o `TOKEN_INVALID`:** `logout()` y redirección a `/login` (RF-08; RF-05, RF-44, RF-45 en backend).
6. **403 (`FORBIDDEN`, `SELF_ACTION_FORBIDDEN`):** se muestra «No tienes permiso para realizar esta acción» (o el mensaje de la API en el caso de RF-21) **sin** cerrar la sesión (RF-09, RF-21; RF-46 en backend).
7. **Cerrar sesión:** borra el token de `localStorage` y del contexto, y navega a `/login` (RF-07). **(Propuesta)** La navegación usa `replace` para que «atrás» no regrese a una pantalla protegida (Jira CP-53).

El interceptor de respuesta es **uno solo** para toda la aplicación, como acordó el equipo (plan 001 §5), para no repetir el manejo de sesión en cada módulo.

## 4. Contrato con la API (consumido por este módulo)

Tomado del plan 001 §4. Éxito: `{ "data": ... }`. Error: `{ "error": { "code", "message", "fields" } }`.

| Uso en la interfaz | Método y ruta | RF |
|---|---|---|
| Iniciar sesión | `POST /auth/login` | 01, 02 |
| Validar la sesión al recargar | `GET /auth/me` | 08 |
| Lista de usuarios | `GET /users` | 18 |
| Alta de usuario | `POST /users` | 13–17 |
| Edición de nombre, rol o contraseña | `PUT /users/:id` | 19, 21 |
| Eliminación | `DELETE /users/:id` | 20, 21 |

Cómo reacciona la interfaz a cada código (plan 001 §4, «Códigos de error»):

| HTTP / `code` | Comportamiento en la interfaz | RF |
|---|---|---|
| 400 `VALIDATION_ERROR` | mensaje junto a cada campo indicado en `fields` (`FormField`) | 15, 16, 41 |
| 401 `INVALID_CREDENTIALS` | «Correo o contraseña incorrectos» | 02 |
| 401 `TOKEN_EXPIRED` | cerrar sesión, `/login`, «Tu sesión expiró» | 06 |
| 401 `AUTH_REQUIRED` / `TOKEN_INVALID` | cerrar sesión e ir a `/login` | 08 |
| 403 `FORBIDDEN` | «No tienes permiso para realizar esta acción»; la sesión sigue | 09, 11 |
| 403 `SELF_ACTION_FORBIDDEN` | mensaje de la API; la sesión sigue | 21 |
| 404 `NOT_FOUND` | mensaje de la API y recarga de la lista | 42 (dependencia) |
| 409 `DUPLICATE_EMAIL` | mensaje junto al campo correo | 14 |
| 500 `INTERNAL_ERROR` | mensaje de la API en `ErrorMessage`, sin detalles internos | 43 |
| Sin respuesta (servidor apagado o sin red) | **(Propuesta)** «No se pudo conectar con el servidor. Intenta de nuevo.» | 43 |

## 5. Pantalla de usuarios (RF-11, RF-13 a RF-21)

- Acceso solo mediante `AdminRoute` (RF-11).
- **Lista:** tabla con nombre, correo y rol (RF-18); nunca hay columna de contraseña (RF-17). Si la lista falla, se usa `ErrorMessage`.
- **Alta:** nombre, correo, contraseña (mínimo 8 caracteres, validado antes de enviar) y selector de rol con solo «Administrador» y «Empleado» (RF-13, RF-15, RF-16). El 409 `DUPLICATE_EMAIL` se muestra junto al campo correo (RF-14).
- **Edición:** nombre, rol y contraseña; el correo se muestra sin poder editarlo (RF-19). En la fila del propio administrador, el selector de rol no permite quitarse el rol de administrador (RF-21).
- **Eliminación:** «Eliminar» → `ConfirmDialog` → `DELETE /users/:id` solo si se confirma (RF-20). En la fila del propio administrador el botón está desactivado (RF-21); si la API responde 403 `SELF_ACTION_FORBIDDEN`, se muestra su mensaje.

## 6. Navegación por rol (RF-08, RF-10, RF-11)

| Ruta | Protección | Administrador | Empleado |
|---|---|---|---|
| `/login` | pública | sí | sí |
| pantallas de almacenes y productos | `ProtectedRoute` | con opciones de crear, editar y eliminar | solo consulta (RF-10) |
| pantalla de usuarios | `ProtectedRoute` + `AdminRoute` | sí | no aparece en `Navbar` ni se muestra al escribir la URL (RF-11) |

Los nombres exactos de las rutas de almacenes y productos los definen las Specs 004 y 005.

## 7. Decisiones técnicas

| # | Decisión | Origen | Alternativa descartada | Motivo |
|---|---|---|---|---|
| F1 | Token en `localStorage` (`compuparts_token`) + `AuthContext`/`useAuth` | Plan 001 D4 | Cookie `httpOnly` | Coincide con la guía y es simple de demostrar. |
| F2 | Un solo cliente Axios con interceptores (`api/client.js`) | Plan 001 §5 | Manejar errores en cada pantalla | Un único lugar para el token y la sesión expirada. |
| F3 | Distinguir `TOKEN_EXPIRED`, otros 401 y 403 | Plan 001 §5 | Tratar todo como sesión expirada | RF-06 exige su mensaje y RF-09 no debe cerrar la sesión. |
| F4 | `ProtectedRoute` y `AdminRoute` con React Router | Plan 001 §2 | Revisar el rol en cada página | Reglas de acceso en un solo lugar (RF-08, RF-11). |
| F5 | Ocultar (no desactivar) las opciones por rol con `isAdmin` | Propuesta | Mostrarlas desactivadas | RF-10 y RF-11 piden no mostrarlas. La protección real es del backend. |
| F6 | Validar en el formulario además del backend | Propuesta | Solo validación del backend | Respuesta inmediata (RF-15, RF-41); el backend sigue siendo la referencia. |
| F7 | Prohibido `dangerouslySetInnerHTML` | Plan 001 R1 | — | Mitiga el robo del token por XSS al estar en `localStorage`. |

## 8. Dependencias

- **Paquetes** (plan 001 §11): `react`, `react-dom`, `react-router-dom`, `axios`. Esta spec no agrega dependencias.
- **Backend (Spec 002, Diego Joel):** `POST /auth/login` y `GET /auth/me` (CP-25), `verifyToken` y `requireRole` (CP-26), CRUD `/users` (CP-54).
- **Módulos que consumen esta base:** almacenes (CP-61, Julio César) y productos (CP-41, Oscar Yael).

## 9. Riesgos

| # | Riesgo | Mitigación | Responsable |
|---|---|---|---|
| R1 | Robo del token por XSS | Sin `dangerouslySetInnerHTML`; expiración de 8 h (plan 001 R1) | Naomi |
| R2 | La API de autenticación no está lista para la revisión del 4-dic (CP-69) | Avanzar con respuestas simuladas identificadas como tales y sustituirlas por la API real antes de cerrar CP-27 (plan 001 R3) | Naomi y Diego Joel |
| R3 | Las pantallas de almacenes y productos no usan los componentes comunes | Entregar CP-56 pronto y revisar sus PR | Naomi, Julio César y Oscar Yael |
| R4 | Confundir ocultar botones con seguridad | Los rechazos se prueban directo contra la API en la Spec 002 | Diego Joel |

## 10. Estrategia de pruebas

Frontend: **manual con evidencia** (plan 001 §10), en Chrome, Edge y Firefox, contra el backend real. Cada caso lleva su RF y una captura en Jira.

| Prueba | RF | Jira |
|---|---|---|
| Login válido como administrador y como empleado | RF-01 | CP-27 |
| Login con correo inexistente y con contraseña incorrecta | RF-02 | CP-27 |
| Token expirado (token de prueba, sin cambiar las 8 h reales) | RF-06 | CP-27 |
| Escribir la URL de una pantalla protegida sin sesión | RF-08 | CP-53 |
| Cerrar sesión y pulsar «atrás» | RF-07 | CP-53 |
| Empleado: sin sección de usuarios ni botones de modificar; URL de usuarios bloqueada | RF-10, RF-11 | CP-22, CP-57, CP-66 |
| Respuesta 403 muestra el mensaje sin cerrar sesión | RF-09 | CP-66 |
| Alta válida, correo duplicado, contraseña de 7 y de 8 caracteres | RF-13 a RF-16 | CP-57 |
| Lista sin contraseñas; edición; eliminar y cancelar | RF-17 a RF-20 | CP-57 |
| Administrador intenta eliminarse o quitarse el rol | RF-21 | CP-57 |
| Formulario vacío y servidor apagado | RF-41, RF-43 | CP-56 |
| Lista vacía en almacenes o productos | caso límite | CP-56 |

Otro integrante repite al menos el flujo principal (login → navegación por rol → cerrar sesión) en su computadora (Definition of Done, CP-80).
