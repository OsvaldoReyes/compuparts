# Tareas — Spec 003 · Módulo 2: Usuarios y base del frontend

- **Épica de Jira:** CP-93 · **Historia:** CP-49
- **Responsable de todas las tareas:** Naomi Montserrat Barrón Martínez
- **Rama individual:** `naomi`

Cada tarea corresponde a un ticket de Jira. El contenido de cada tarea (qué se
hace, RF que cubre, dependencias, «Hecho cuando» y evidencias) se toma de su
ticket. Solo se marca `[x]` cuando el ticket cumple su «Hecho cuando» y tiene
sus evidencias adjuntas.

Orden según las fechas de entrega de Jira.

- [x] T1. Configurar frontend · base del proyecto (RF: —) · Jira: CP-18 · Entrega: mié 2-dic · Depende de: —
      Qué se hace: crear `frontend/` con React + Vite, React Router y Axios, con la estructura de plan.md §2 (`api/client.js`, `context/`, `hooks/`, `routes/`, `pages/`, `components/`) y `.env.example` con `VITE_API_URL`. `<meta charset="UTF-8">` en `index.html`.
      Hecho cuando: `npm run dev` levanta la app en el puerto 5173 con las rutas `/login` y `/` configuradas.
      Evidencias: captura de la app corriendo en el navegador; captura del árbol de carpetas de `frontend/src`; enlace al PR hacia `develop` con CP-18 en el título.
      Cerrada: 2-dic-2026 · PR #9 (documentación) y PR #10 · Evidencias adjuntas en CP-18.

- [x] T2. Componentes comunes de avisos y errores (RF-41, RF-43) · Jira: CP-56 · Entrega: jue 3-dic · Depende de: CP-18
      Qué se hace: componentes reutilizables `ConfirmDialog` (confirmaciones), `EmptyState` (listas vacías), `ErrorMessage` (errores de la API con su campo) y `FormField`. Los usan Julio y Oscar en sus pantallas. Cubre también los casos límite de listas vacías.
      Hecho cuando: los cuatro componentes están en `develop` y Julio y Oscar saben cómo usarlos.
      Evidencias: captura de cada componente renderizado (diálogo, lista vacía, mensaje de error); enlace al PR con CP-56; mensaje o comentario avisando a Julio y Oscar que ya están disponibles.
      Cerrada: 3-dic-2026 · PR #14 · Evidencias adjuntas en CP-56; aviso a Julio y Oscar en Jira.

- [x] T3. API de usuarios (RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-19, RF-20, RF-21, RF-42) · Jira: CP-54 · Entrega: lun 7-dic · Depende de: CP-26, CP-51
      Qué se hace: CRUD de `/api/users` solo para admin (plan.md §4): alta, lista, detalle, edición de nombre/rol/contraseña y eliminación. Reglas: correo duplicado → 409, contraseña < 8 o rol inválido → 400, autoeliminación o quitarse el rol → 403 `SELF_ACTION_FORBIDDEN`; nunca devolver el hash. Usa el modelo `User` y los middlewares que hace Diego Joel.
      Hecho cuando: todas las reglas responden con su código y ninguna respuesta incluye `passwordHash`.
      Evidencias: capturas de Postman: alta correcta, correo duplicado con mayúsculas (409), contraseña corta (400), autoeliminación (403); captura de la lista de usuarios sin contraseñas; enlace al PR con CP-54.
      Cerrada: 4-dic-2026 · PR #18 · Cinco evidencias de Postman adjuntas en CP-54.

- [x] T4. Pantalla de usuarios (RF-11, RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-19, RF-20, RF-21) · Jira: CP-57 · Entrega: mar 8-dic · Depende de: CP-56, CP-54
      Qué se hace: pantalla de usuarios solo para administrador: lista (nombre, correo y rol), alta, edición y eliminación con confirmación. La opción de eliminarse a sí mismo aparece desactivada. Muestra los errores de la API con `ErrorMessage`.
      Hecho cuando: el administrador hace el CRUD completo desde la pantalla contra la API real.
      Evidencias: capturas de la lista de usuarios, alta correcta, error de correo duplicado, edición y diálogo de eliminación; captura del botón de autoeliminación desactivado; enlace al PR con CP-57.
      Cerrada: 7-dic-2026 · PR #23 · Siete evidencias del CRUD adjuntas en CP-57.

- [x] T5. Pruebas de usuarios (RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-18, RF-19, RF-20, RF-21) · Jira: CP-55 · Entrega: mar 8-dic · Depende de: CP-54
      Qué se hace: pruebas con Vitest + Supertest de la API de usuarios: alta, duplicado con mayúsculas, contraseña corta, rol inválido, edición, eliminación, autoeliminación y acceso de empleado (403).
      Hecho cuando: `npm test` pasa en verde con al menos un caso por RF.
      Evidencias: captura de `npm test` en verde; enlace al PR con CP-55.
      Cerrada: 4-dic-2026 · PR #19 · 25 pruebas propias en verde (114 en todo el proyecto).

- [x] T6. Revisión en Chrome, Edge y Firefox (RF: RNF de plataforma, idioma y codificación) · Jira: CP-44 · Entrega: mié 9-dic · Depende de: CP-67
      Qué se hace: recorrer el flujo principal (login, almacenes, productos, usuarios, cerrar sesión) en las últimas versiones de Chrome, Edge y Firefox de escritorio. Revisar que los mensajes estén en español latinoamericano y que los acentos y la «ñ» se vean bien.
      Hecho cuando: el flujo funciona en los tres navegadores sin textos rotos.
      Evidencias: una captura del flujo principal en cada navegador; captura de un almacén o producto con acentos y «ñ» (por ejemplo, «Almacén Peñón»); comentario en el ticket con los problemas encontrados, si los hubo.
      Cerrada: 9-dic-2026 · Flujo correcto en Chrome, Edge y Firefox, sin errores bloqueantes; dos observaciones de estilo registradas en CP-44.

## Trazabilidad RF → tarea → Jira

| RF | Tarea | Jira |
|---|---|---|
| RF-11 | T4, T5 | CP-57, CP-55 |
| RF-12 | T5 (lo implementa CP-51) | CP-55 |
| RF-13 a RF-21 | T3, T4, T5 | CP-54, CP-57, CP-55 |
| RF-41 | T2 | CP-56 |
| RF-42 | T3 | CP-54 |
| RF-43 | T2 | CP-56 |
| RNF plataforma, idioma y codificación | T6 | CP-44 |
