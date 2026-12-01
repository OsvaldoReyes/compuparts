# Tareas 002 · Autenticación y usuarios · CompuParts

- **Ticket de Jira:** CP-88
- **Responsable:** Diego Joel Pineda Amaro
- **Base:** Spec 002 y Plan 002

Las tareas van en orden de dependencia. Cada una tiene su tarea en Jira, los RF que cubre y su condición de terminado. Una tarea no está terminada con pruebas en rojo (constitución nº 5). Ramas y commits llevan la clave de Jira y la tarea, por ejemplo `feature/CP-25-login` y `CP-25 T4: ...`.

Hitos de Jira de este módulo: revisión de integración del 4 de diciembre (CP-69: inicio de sesión real con el administrador inicial y una operación protegida) y vencimiento de la épica CP-4 el 8 de diciembre.

## Base y modelo

- **T1: Configurar el backend.** Estructura de `backend/` según el plan 001 §2: `app.js`, `server.js`, `config/env.js`, `config/db.js`, CORS, `errorHandler` y `.env.example` sin secretos.
  - Jira: CP-19
  - RF: ninguno directo; sostiene RF-41, RF-42, RF-43 y los requisitos de seguridad.
  - Depende de: acceso a MongoDB Atlas y su `MONGODB_URI`.
  - Terminado cuando: `npm run dev` conecta a MongoDB y responde en `http://localhost:4000`; falta de `JWT_SECRET` o `MONGODB_URI` detiene el arranque con un mensaje claro; un error inesperado responde `INTERNAL_ERROR` sin detalles internos (RF-43); no hay secretos en el repositorio.

- **T2: Modelo User y script `seed:admin`.** Schema `User` del plan 002 §3 y script que crea el administrador inicial con los datos del `.env`.
  - Jira: CP-51
  - RF: RF-12, RF-14 (índice único), RF-16, RF-17.
  - Depende de: T1.
  - Terminado cuando: el modelo rechaza rol fuera de la lista y correo repetido sin importar mayúsculas ni espacios; `toJSON` no expone `passwordHash`; `npm run seed:admin` crea al administrador, no lo duplica si se ejecuta otra vez y no imprime la contraseña.

## Sesión y permisos

- **T3: Middlewares `verifyToken` y `requireRole`.** Verificación de firma, expiración y vigencia del usuario, y comprobación de rol.
  - Jira: CP-26
  - RF: RF-04, RF-05, RF-06, RF-09, RF-44, RF-45, RF-46.
  - Depende de: T2.
  - Terminado cuando: una ruta de prueba responde `AUTH_REQUIRED` sin token, `TOKEN_INVALID` con token alterado o de usuario eliminado, `TOKEN_EXPIRED` con token vencido y `FORBIDDEN` a un empleado; el rol que se usa es el de la base, no el del token; nunca se usa `jwt.decode` para autorizar.

- **T4: Inicio de sesión y `GET /auth/me`.** `POST /api/auth/login` con token de 8 horas y `GET /api/auth/me` con el usuario vigente.
  - Jira: CP-25
  - RF: RF-01, RF-02, RF-03, RF-45, RF-46.
  - Depende de: T2 y T3.
  - Terminado cuando: un correo y contraseña correctos devuelven token y usuario sin contraseña, aunque el correo venga con mayúsculas o espacios; correo inexistente y contraseña incorrecta dan exactamente la misma respuesta; el token expira a las 8 horas y no contiene la contraseña; `GET /auth/me` devuelve el rol vigente.

- **T5: Pruebas automatizadas de autenticación.** `tests/auth.test.js` con los casos del plan 002 §11.
  - Jira: CP-52
  - RF: RF-01 a RF-06, RF-44, RF-45, RF-46.
  - Depende de: T4.
  - Terminado cuando: cada RF de la lista tiene una prueba cuyo nombre lleva el RF; el token expirado se prueba firmando con `expiresIn: '-1s'`, sin tocar la duración real; `npm test` pasa en verde.

## Gestión de usuarios

- **T6: API CRUD de usuarios.** Rutas `GET`, `POST`, `PUT` y `DELETE` bajo `/api/users`, solo para el administrador, con las reglas del plan 002 §5 y §6.
  - Jira: CP-54
  - RF: RF-13 a RF-21, RF-41, RF-42.
  - Depende de: T3.
  - Terminado cuando: el administrador da de alta, consulta, edita y elimina usuarios; correo duplicado responde 409 `DUPLICATE_EMAIL`; contraseña corta, rol inválido y datos faltantes indican el campo; ninguna respuesta incluye contraseña ni hash; el administrador no puede eliminarse ni quitarse el rol (`SELF_ACTION_FORBIDDEN`); un identificador inexistente responde 404.

- **T7: Pruebas automatizadas de usuarios.** `tests/users.test.js` con los casos del plan 002 §11.
  - Jira: CP-55
  - RF: RF-09, RF-12 a RF-21, RF-41, RF-42, RF-43.
  - Depende de: T6.
  - Terminado cuando: cada RF de la lista tiene una prueba con el RF en el nombre; un empleado que llama a cada ruta de `/users` recibe 403; el alta con acentos y «ñ» se conserva intacta; `npm test` pasa en verde.

## Cobertura de requisitos

| RF | Tarea | RF | Tarea |
|---|---|---|---|
| RF-01 | T4, T5 | RF-17 | T2, T6, T7 |
| RF-02 | T4, T5 | RF-18 | T6, T7 |
| RF-03 | T4, T5 | RF-19 | T6, T7 |
| RF-04 | T3, T5 | RF-20 | T6, T7 |
| RF-05 | T3, T5 | RF-21 | T6, T7 |
| RF-06 | T3, T5 | RF-40 | CP-68 (Oscar, con apoyo de Diego Joel) |
| RF-09 | T3, T7 | RF-41 | T1, T6, T7 |
| RF-12 | T2, T7 | RF-42 | T6, T7 |
| RF-13 | T6, T7 | RF-43 | T1, T7 |
| RF-14 | T2, T6, T7 | RF-44 | T3, T5 |
| RF-15 | T6, T7 | RF-45 | T3, T4, T5 |
| RF-16 | T2, T6, T7 | RF-46 | T3, T4, T5 |

## Pendiente de confirmar con el equipo

1. Dónde se construye el `errorHandler` (se propone dentro de T1 / CP-19).
2. Las tres dudas del Spec 002 (sección 10), porque afectan a T6 y T7.
3. El formato de `id` y los mensajes de error con Naomi, antes de que conecte la interfaz (plan 002 §9, P1 y P2).
4. Que los PR vayan a `master`, como dice Jira, o a `develop`, que es la rama principal del repositorio.
