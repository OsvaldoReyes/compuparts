# Spec 002 — Módulo 1: Inicio y cierre de sesión (CompuParts)

- **Épica de Jira:** CP-4 · Módulo 1: Inicio y cierre de sesión
- **Historias de Jira:** CP-9 · H1 Iniciar sesión con correo y contraseña · CP-48 · H2 Cerrar sesión
- **Tareas de Jira:** CP-19, CP-51, CP-25, CP-26, CP-27, CP-22, CP-52, CP-53
- **Ticket de la documentación original:** CP-88
- **Responsable:** Diego Joel Pineda Amaro
- **Spec general de referencia:** `specs/001-compuparts-mvp/spec.md` (Spec 001)
- **Estado:** Borrador

Esta spec **no crea requisitos nuevos**: cada RF se copia tal como está en la
Spec 001. Debajo de cada RF se indica qué ticket de Jira lo cubre. Si hay
diferencias, manda la Spec 001.

> **Cambio del 1-dic-2026 (Jira).** El equipo se reorganizó en «un módulo
> completo por integrante». Esta spec reemplaza la versión anterior, que
> cubría el backend de autenticación y la gestión de usuarios. La gestión de
> usuarios (RF-13 a RF-21, API y pantalla) pasó al Módulo 2 (épica CP-93,
> `specs/003-frontend-base-sesion`, Naomi). El Módulo 1 conserva el servidor
> de autenticación y suma las pantallas de inicio y cierre de sesión.

## Contexto y objetivo
CompuParts solo debe ser usado por personas autorizadas, y no existe registro
público: quien necesite una cuenta se la pide al administrador. Hace falta un
módulo que identifique a cada persona al iniciar sesión, mantenga esa sesión
durante 8 horas, rechace credenciales ausentes, alteradas o expiradas, y
permita cerrar sesión desde la interfaz.

Según la épica CP-4, este módulo entrega el servidor de autenticación
(modelo de usuario, administrador inicial, inicio de sesión con JWT y
middlewares de seguridad), la interfaz de sesión (pantalla de login, contexto
de sesión, rutas protegidas, menú por rol y botón de cerrar sesión) y las
pruebas y evidencias de ambos.

## Usuarios / actores
- **Administrador**: gestiona usuarios, almacenes y productos (CRUD completo).
- **Empleado**: solo consulta almacenes y productos. No puede crear, editar ni
  eliminar nada.
- **Persona sin sesión**: solo puede ver la pantalla de inicio de sesión.
- No existe registro público: solo el administrador da de alta cuentas.

## Historias de usuario
- H1: Como usuario quiero iniciar sesión con mi correo y contraseña para
  acceder al sistema según mi rol. (Jira CP-9)
- H2: Como usuario quiero cerrar sesión para que nadie use mi cuenta en el
  equipo. (Jira CP-48)

## Requisitos funcionales (criterios de aceptación en EARS)

### Inicio de sesión y sesión (H1)
- RF-01: CUANDO un usuario envíe un correo registrado y su contraseña
  correcta, EL SISTEMA iniciará la sesión y mostrará la pantalla principal de
  su rol.
  - Jira CP-25: `POST /api/auth/login` con token de 8 horas. Jira CP-27:
    pantalla de login que guarda la sesión y entra a la pantalla principal.
- RF-02: SI el correo no está registrado o la contraseña es incorrecta,
  ENTONCES EL SISTEMA rechazará el acceso con el mensaje genérico «Correo o
  contraseña incorrectos», sin indicar cuál de los dos falló.
  - Jira CP-25: misma respuesta 401 en ambos casos. Jira CP-27: la pantalla
    muestra el mensaje.
- RF-03: EL SISTEMA hará que toda sesión expire 8 horas después de iniciada.
  - Jira CP-25: el token se firma con `expiresIn: '8h'`.
- RF-04: SI una operación protegida se solicita sin credencial de sesión,
  ENTONCES EL SISTEMA la rechazará como no autenticada.
  - Jira CP-26: `verifyToken` responde 401 `AUTH_REQUIRED`.
- RF-05: SI una operación protegida se solicita con una credencial alterada
  o no emitida por el sistema, ENTONCES EL SISTEMA la rechazará como no
  autenticada.
  - Jira CP-26: `verifyToken` responde 401 `TOKEN_INVALID`.
- RF-06: SI una operación protegida se solicita con una credencial expirada,
  ENTONCES EL SISTEMA la rechazará y la interfaz regresará al inicio de sesión
  con el mensaje «Tu sesión expiró».
  - Jira CP-26: 401 `TOKEN_EXPIRED`. Jira CP-27: el interceptor de Axios
    regresa a `/login` con el mensaje.

### Cierre de sesión y pantalla sin sesión (H2)
- RF-07: CUANDO el usuario cierre sesión, EL SISTEMA descartará su
  credencial y mostrará la pantalla de inicio de sesión.
  - Jira CP-22: botón de cerrar sesión. Jira CP-53: evidencia con GIF y
    capturas.
- RF-08: MIENTRAS no haya una sesión activa, EL SISTEMA solo mostrará la
  pantalla de inicio de sesión.
  - Jira CP-27: `ProtectedRoute`.

### Verificación de la credencial en cada operación
- RF-44: SI se modifica el contenido del token de sesión (por ejemplo, el
  rol), ENTONCES EL SISTEMA lo rechazará como no autenticado.
  - Jira CP-26: `verifyToken` verifica la firma; nunca usa `jwt.decode` para
    autorizar.
- RF-45: SI un usuario eliminado usa una credencial de sesión emitida antes
  de su eliminación, ENTONCES EL SISTEMA la rechazará como no autenticada.
  - Jira CP-26: `verifyToken` consulta al usuario en la base. Jira CP-25:
    `GET /api/auth/me` devuelve el usuario vigente.
- RF-46: SI el rol de un usuario cambió después de emitirse su credencial
  de sesión, ENTONCES EL SISTEMA aplicará los permisos de su rol actual.
  - Jira CP-26: se usa el rol de la base, no el del token.

### Requisitos de apoyo que este módulo entrega o comparte
Cuentan para otros módulos; su pantalla o su API completa es de quien se
indica.

- RF-09: SI un empleado solicita crear, editar o eliminar cualquier registro
  (incluso fuera de la interfaz), ENTONCES EL SISTEMA rechazará la operación
  como no autorizada.
  - Jira CP-26: `requireRole('admin')`. Lo reutilizan los Módulos 2, 3 y 4.
- RF-10: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará
  opciones de crear, editar ni eliminar.
  - Compartido con los Módulos 2, 3 y 4; este módulo aporta el rol en
    `useAuth` (`isAdmin`).
- RF-11: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará la
  sección de usuarios.
  - Jira CP-22: el menú por rol no muestra «Usuarios» al empleado. La
    pantalla de usuarios es del Módulo 2 (CP-57).
- RF-12: EL SISTEMA contará con una cuenta de administrador inicial creada
  durante la instalación, ya que no existe registro público.
  - Jira CP-51: `npm run seed:admin`.
- RF-17: EL SISTEMA guardará las contraseñas de forma irreversible y nunca
  las devolverá en ninguna respuesta.
  - Jira CP-51: `passwordHash` con `select: false` y `toJSON` sin el hash.

## Requisitos no funcionales
De la Spec 001, aplicables a este módulo:

- Seguridad (autenticación): la sesión se representa con un token JWT firmado
  por el servidor, emitido al iniciar sesión, con los datos de identificación
  y el rol del usuario, que expira a las 8 horas (RF-03).
- Seguridad (verificación): toda operación protegida pasa antes por una
  verificación en el servidor (middleware) que valida la firma y la
  expiración del token y la vigencia del usuario (RF-04 a RF-06, RF-44 a
  RF-46); decodificar el token no cuenta como verificarlo.
- Seguridad (permisos): la misma verificación comprueba el rol del usuario
  antes de crear, editar o eliminar (RF-09).
- Seguridad (datos): el token nunca contiene la contraseña ni otros datos
  sensibles; las contraseñas se guardan con hash irreversible; ningún secreto
  está dentro del repositorio.
- Rendimiento: cada operación responde en menos de 2 s.
- Plataforma: últimas versiones de Chrome, Edge y Firefox en escritorio.
- Idioma: interfaz, mensajes y documentación en español latinoamericano
  (es-MX), claros y accionables.
- Codificación: UTF-8, de modo que acentos y «ñ» (por ejemplo, en el nombre
  que muestra el menú) se vean correctamente.

## Casos límite
De la Spec 001 y de los tickets de Jira de este módulo:

- Correo con mayúsculas o espacios distintos al registrado → inicia sesión
  igual (RF-01; el correo se guarda en minúsculas y sin espacios, RF-14).
- Correo inexistente y contraseña incorrecta dan el mismo mensaje → RF-02.
- Credencial ausente, alterada o expirada → RF-04, RF-05, RF-06.
- Token con el rol modificado a mano (p. ej. en jwt.io) → RF-44.
- Usuario eliminado o con rol cambiado que conserva un token vigente →
  RF-45, RF-46.
- La sesión expira con la pantalla abierta → la siguiente petición responde
  `TOKEN_EXPIRED` y la interfaz regresa a `/login` con «Tu sesión expiró»
  (RF-06).
- Persona sin sesión que escribe la dirección de una pantalla protegida →
  se muestra el inicio de sesión (RF-08).
- El usuario cierra sesión y usa el botón «atrás» del navegador → no ve
  pantallas protegidas (RF-07, RF-08).
- Se cierra sesión en una pestaña y se sigue usando otra → la siguiente
  petición responde `AUTH_REQUIRED` y la interfaz regresa a `/login`
  (RF-04, RF-07).
- Se recarga la página con una sesión vigente → la sesión se conserva y se
  confirma con `GET /api/auth/me` (RF-08, RF-45).
- Instalación sin ningún usuario → el administrador inicial se crea con el
  script de instalación (RF-12).
- Nombre con acentos y «ñ» (por ejemplo «Ñandú Pérez») → se muestra sin
  alteración.

## Fuera de alcance
Registro público de cuentas; recuperación o restablecimiento de contraseña;
bloqueo de cuenta por intentos fallidos, autenticación en dos pasos o inicio
de sesión con terceros; «recordar sesión» y renovación del token; invalidar
en el servidor un token al cerrar sesión (el servidor no guarda estado de
sesión); historial o auditoría de inicios de sesión (Spec 001).

Tampoco son de este módulo la gestión de usuarios, API y pantalla (Módulo 2,
`specs/003-frontend-base-sesion`), ni las pantallas de almacenes y productos
(Módulos 3 y 4).

## Criterios de finalización
Tomados del «Hecho cuando» de los tickets y de los criterios de la Spec 001:

- CP-19: `npm run dev` arranca en el puerto 4000 y registra la conexión
  exitosa a MongoDB. **Cumplido** (PR #7 integrado a `develop`).
- CP-51: el seed crea al administrador y en la base de datos la contraseña
  aparece solo como hash.
- CP-25 y CP-26: login válido e inválido, `GET /api/auth/me` y rechazo de
  token ausente, alterado y expirado con su código.
- CP-27 y CP-22: iniciar sesión desde la pantalla, menú según el rol, cerrar
  sesión y no poder ver pantallas protegidas sin sesión.
- CP-52: `npm test` pasa en verde con al menos un caso por RF de la sección
  «Inicio de sesión y sesión» y «Verificación de la credencial».
- CP-53: evidencia con GIF y capturas del cierre de sesión (RF-07, RF-08).
- Demo de la revisión de integración del 4-dic (CP-69): inicio de sesión real
  desde la pantalla con el administrador inicial y una operación protegida.

## Dudas abiertas
1. **[NECESITA ACLARACIÓN] Cambio de contraseña y sesiones abiertas.** RF-45
   y RF-46 cubren usuarios eliminados y cambios de rol, pero no dicen qué
   pasa con un token emitido antes de que se cambie la contraseña de esa
   cuenta (edición de usuarios, Módulo 2). Propuesta: no invalidarlo; vence a
   las 8 horas.
2. **[NECESITA ACLARACIÓN] Pantalla principal de cada rol (RF-01).** La Spec
   001 no dice cuál es. Propuesta: ambos roles entran a `/` y el menú muestra
   las secciones que cada rol puede usar.
3. **[NECESITA ACLARACIÓN] Quién construye `AdminRoute`.** El plan 001 lo
   lista (RF-11) y ninguna tarea lo menciona. Propuesta: lo hace CP-27 junto
   con `ProtectedRoute`, y CP-57 (Naomi) solo lo usa.
4. **[NECESITA ACLARACIÓN] Orden de CP-25 y CP-26.** `GET /api/auth/me` (en
   CP-25) necesita `verifyToken` (CP-26). Propuesta: el login se entrega
   primero y `/auth/me` se conecta en cuanto `verifyToken` está listo, el
   mismo día (3-dic).
5. **[NECESITA ACLARACIÓN] Credenciales del administrador inicial.** La base
   `compuparts_dev` es compartida: quien ejecute `seed:admin` primero define
   el correo y la contraseña, y la revisión del 4-dic (CP-69) inicia sesión
   con esa cuenta. Acordar con Osvaldo qué datos usar.
