# Tareas — Spec 003

- **Ticket de Jira:** CP-89
- **Responsable de todas las tareas:** Naomi Montserrat Barrón Martínez

Cada tarea indica los RF que cubre su ticket en Jira (campo «Cubre») y su
condición de terminación. Cada tarea se trabaja en su rama
`feature/CP-<n>-<descripcion>`, con commits que mencionan la clave de Jira y
la tarea (por ejemplo `CP-27 T5: interceptor de sesión expirada`), y se integra
a `master` mediante un Pull Request revisado (constitución nº 6). Solo se marca
`[x]` cuando la tarea cumple su condición y está integrada en `master`.

Orden sugerido: T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10 → T11 → T12 → T13 → T14.

## CP-18 — [H1] Configurar frontend: React + Vite, React Router y cliente Axios

- [ ] T1. Crear `frontend/` con React + Vite y React Router, y la estructura `src/api`, `context/`, `hooks/`, `routes/`, `pages/`, `components/` (RF: —) · Jira: CP-18
      Hecho cuando: `npm run dev` levanta la aplicación en http://localhost:5173 con React Router configurado.
- [ ] T2. Crear `api/client.js` (Axios) con la URL base desde `VITE_API_URL` y `.env.example` sin secretos (RF: —) · Jira: CP-18 · Depende de: T1
      Hecho cuando: una llamada a la API real usa la URL de `VITE_API_URL` y `.env` no está en el repositorio.

## CP-27 — [H1] Pantalla de login, AuthContext, useAuth y ProtectedRoute

- [ ] T3. Crear `AuthContext` y el hook `useAuth()` (`user`, `isAdmin`, `login()`, `logout()`), con el token en `localStorage` (`compuparts_token`) y validación con `GET /auth/me` al recargar (RF-01, RF-08) · Jira: CP-27 · Depende de: T2, CP-25 (backend)
      Hecho cuando: al recargar con sesión activa se conserva el usuario; con un token inválido o sin token se muestra `/login`.
- [ ] T4. Pantalla de inicio de sesión con el mensaje «Correo o contraseña incorrectos» (RF-01, RF-02) · Jira: CP-27 · Depende de: T3
      Hecho cuando: contra la API real, un administrador y un empleado entran a la pantalla principal de su rol, y con credenciales incorrectas aparece el mensaje exacto de RF-02.
- [ ] T5. Interceptores de Axios: enviar `Authorization: Bearer <token>`; 401 `TOKEN_EXPIRED` → «Tu sesión expiró»; 401 `AUTH_REQUIRED`/`TOKEN_INVALID` → `/login`; 403 → mensaje sin cerrar sesión (RF-06, RF-08) · Jira: CP-27 · Depende de: T3, CP-26 (backend)
      Hecho cuando: contra la API real, con un token expirado de prueba se regresa a `/login` con «Tu sesión expiró».
- [ ] T6. `ProtectedRoute` y `AdminRoute` aplicados a las rutas (RF-08) · Jira: CP-27 · Depende de: T3
      Hecho cuando: sin sesión, cualquier dirección protegida lleva a `/login`.

## CP-22 — [H2] Navbar según rol y botón de cerrar sesión

- [ ] T7. Navbar que muestra opciones según el rol y botón «Cerrar sesión» que borra el token y navega a `/login` (RF-07, RF-10, RF-11) · Jira: CP-22 · Depende de: T3, T6
      Hecho cuando: con sesión de empleado no aparecen la sección de usuarios ni botones de modificar, y al cerrar sesión se borra el token y se muestra `/login`.

## CP-56 — Componentes comunes: ConfirmDialog, EmptyState, ErrorMessage, FormField

- [ ] T8. Componentes reutilizables para mostrar errores de la API por campo (`fields`), errores generales y listas vacías (RF-41, RF-43) · Jira: CP-56 · Depende de: T1
      Hecho cuando: un formulario enviado vacío marca cada campo con su mensaje, un error del servidor muestra un mensaje comprensible sin detalles internos, una lista vacía muestra su aviso, y los componentes están disponibles para usuarios, almacenes y productos.

## CP-57 — Pantalla de usuarios (lista, formulario y eliminación)

- [ ] T9. Pantalla de usuarios solo para administrador con la lista de nombre, correo y rol (RF-11, RF-17, RF-18) · Jira: CP-57 · Depende de: T6, T8, CP-54 (backend)
      Hecho cuando: el administrador ve la lista real sin contraseñas ni hashes, y un empleado no puede ver la pantalla.
- [ ] T10. Formulario de alta: nombre, correo, contraseña (mínimo 8) y rol administrador/empleado; error de correo duplicado (RF-13, RF-14, RF-15, RF-16) · Jira: CP-57 · Depende de: T9
      Hecho cuando: un alta válida aparece en la lista; un correo duplicado con mayúsculas o espacios distintos y una contraseña de 7 caracteres se rechazan con su mensaje.
- [ ] T11. Edición de nombre, rol y contraseña; el administrador no puede quitarse su propio rol (RF-19, RF-21) · Jira: CP-57 · Depende de: T10
      Hecho cuando: los cambios se ven en la lista tras guardar y la fila del propio administrador no permite cambiar su rol.
- [ ] T12. Eliminación con confirmación; la autoeliminación está desactivada en la interfaz (RF-20, RF-21) · Jira: CP-57 · Depende de: T8, T9
      Hecho cuando: confirmar elimina al usuario (que ya no puede iniciar sesión), cancelar no cambia nada y el administrador no puede eliminarse.

## CP-66 — Vista de solo lectura para empleado

- [ ] T13. Con sesión de empleado, las pantallas de almacenes y productos ocultan crear, editar y eliminar, y la sección de usuarios no aparece (RF-09, RF-10) · Jira: CP-66 · Depende de: T3, CP-61 (almacenes) y CP-41 (productos)
      Hecho cuando: con sesión de empleado no aparece ninguna opción de modificar en almacenes ni productos, y un intento rechazado por la API muestra el mensaje de no autorizado.

## CP-53 — Verificar cierre de sesión y rutas protegidas (evidencia)

- [ ] T14. Prueba manual con capturas: al cerrar sesión se borra el token y no se puede volver a pantallas protegidas con «atrás» ni escribiendo la URL (RF-07, RF-08) · Jira: CP-53 · Depende de: T6, T7
      Hecho cuando: las capturas están adjuntas en CP-53.

## Trazabilidad RF → tarea → Jira

| RF | Tareas | Jira |
|---|---|---|
| RF-01 | T3, T4 | CP-27 |
| RF-02 | T4 | CP-27 |
| RF-06 | T5 | CP-27 |
| RF-07 | T7, T14 | CP-22, CP-53 |
| RF-08 | T3, T5, T6, T14 | CP-27, CP-53 |
| RF-09 | T13 | CP-66 |
| RF-10 | T7, T13 | CP-22, CP-66 |
| RF-11 | T7, T9 | CP-22, CP-57 |
| RF-13 | T10 | CP-57 |
| RF-14 | T10 | CP-57 |
| RF-15 | T10 | CP-57 |
| RF-16 | T10 | CP-57 |
| RF-17 | T9 | CP-57 |
| RF-18 | T9 | CP-57 |
| RF-19 | T11 | CP-57 |
| RF-20 | T12 | CP-57 |
| RF-21 | T11, T12 | CP-57 |
| RF-41 | T8 | CP-56 |
| RF-43 | T8 | CP-56 |
