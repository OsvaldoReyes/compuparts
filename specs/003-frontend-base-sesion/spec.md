# Spec 003 — Módulo 2: Usuarios y base del frontend (CompuParts)

- **Épica de Jira:** CP-93 · Módulo 2: Usuarios
- **Historia de Jira:** CP-49 · H3 Gestionar usuarios (administrador)
- **Tareas de Jira:** CP-18, CP-56, CP-54, CP-57, CP-55, CP-44
- **Ticket de la documentación original:** CP-89
- **Responsable:** Naomi Montserrat Barrón Martínez
- **Spec general de referencia:** `specs/001-compuparts-mvp/spec.md` (Spec 001)
- **Estado:** Implementada y cerrada (9-dic-2026)

Esta spec **no crea requisitos nuevos**: cada RF se copia tal como está en la
Spec 001. Debajo de cada RF se indica qué ticket de Jira lo cubre y lo que ese
ticket o el plan 001 piden. Si hay diferencias, manda la Spec 001.

> **Cambio del 1-dic-2026 (Jira).** El equipo se reorganizó en «un módulo
> completo por integrante» (épica CP-93). El inicio y cierre de sesión quedaron
> en el Módulo 1 (CP-22, CP-27, CP-53) y la vista del empleado en el Módulo 4
> (CP-66). Este módulo tiene la gestión de usuarios (API y pantalla), la base
> del frontend, los componentes comunes y la revisión en navegadores.

## Contexto y objetivo
CompuParts vende componentes de PC y los guarda en varios almacenes. El MVP
permite al administrador registrar almacenes y productos y dar acceso de solo
consulta a los empleados, con inicio de sesión obligatorio. No existe registro
público: solo el administrador da de alta cuentas (Spec 001).

Según la épica CP-93, este módulo hace la API y la pantalla de gestión de
usuarios para el administrador (historia H3), y además prepara la base del
frontend y los componentes comunes que usan todos.

## Usuarios / actores
- **Administrador**: gestiona usuarios, almacenes y productos (CRUD completo).
- **Empleado**: solo consulta almacenes y productos. No puede crear, editar ni
  eliminar nada.
- No existe registro público: solo el administrador da de alta cuentas.

## Historias de usuario
- H3: Como administrador quiero dar de alta, consultar, editar y eliminar
  usuarios para controlar quién accede al sistema. (Jira CP-49)

## Requisitos funcionales (criterios de aceptación en EARS)

### Autorización por rol
- RF-11: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará la
  sección de usuarios.
  - Jira CP-57: pantalla de usuarios solo para administrador.
  - Jira CP-55: prueba de acceso de empleado (403).

### Usuarios (H3)
- RF-13: CUANDO el administrador registre un usuario con nombre, correo,
  contraseña y rol válidos, EL SISTEMA creará la cuenta y lo confirmará.
  - Jira CP-54: alta en `POST /api/users`. Jira CP-57: alta desde la pantalla.
- RF-14: SI el correo ya está registrado (sin distinguir mayúsculas ni
  espacios al inicio o final), ENTONCES EL SISTEMA no creará la cuenta e
  informará que el correo ya existe.
  - Jira CP-54: correo duplicado → 409.
- RF-15: SI la contraseña tiene menos de 8 caracteres, ENTONCES EL SISTEMA
  rechazará el registro indicando el mínimo requerido.
  - Jira CP-54: contraseña < 8 → 400.
- RF-16: SI el rol no es «administrador» ni «empleado», ENTONCES EL SISTEMA
  rechazará el registro.
  - Jira CP-54: rol inválido → 400.
- RF-17: EL SISTEMA guardará las contraseñas de forma irreversible y nunca
  las devolverá en ninguna respuesta.
  - Jira CP-54: nunca devolver el hash; ninguna respuesta incluye `passwordHash`.
- RF-18: CUANDO el administrador consulte los usuarios, EL SISTEMA mostrará
  la lista con nombre, correo y rol de cada uno.
  - Jira CP-54: lista y detalle. Jira CP-57: lista con nombre, correo y rol.
- RF-19: CUANDO el administrador edite el nombre, el rol o la contraseña de
  un usuario con datos válidos, EL SISTEMA guardará los cambios y los
  confirmará.
  - Jira CP-54: edición de nombre, rol y contraseña. Jira CP-57: edición desde
    la pantalla.
- RF-20: CUANDO el administrador confirme la eliminación de un usuario, EL
  SISTEMA eliminará la cuenta, que ya no podrá iniciar sesión.
  - Jira CP-54: eliminación. Jira CP-57: eliminación con confirmación.
- RF-21: SI el administrador intenta eliminar su propia cuenta o quitarse el
  rol de administrador, ENTONCES EL SISTEMA rechazará la operación.
  - Jira CP-54: autoeliminación o quitarse el rol → 403 `SELF_ACTION_FORBIDDEN`.
  - Jira CP-57: la opción de eliminarse a sí mismo aparece desactivada.

### Reglas transversales
- RF-41: SI falta un dato obligatorio o tiene un formato inválido, ENTONCES
  EL SISTEMA rechazará la operación indicando qué campo corregir.
  - Jira CP-56: componentes `FormField` y `ErrorMessage` (errores de la API con
    su campo).
- RF-42: SI se consulta, edita o elimina un registro que no existe, ENTONCES
  EL SISTEMA responderá que no se encontró.
  - Jira CP-54 (cubre RF-42); plan 001 §4: 404 `NOT_FOUND`.
- RF-43: SI ocurre un error inesperado del servidor, ENTONCES la interfaz
  mostrará un mensaje de error comprensible sin exponer detalles internos.
  - Jira CP-56: componente `ErrorMessage`.

### Requisitos de otros módulos de los que depende esta spec
- RF-12 (administrador inicial) y el modelo `User`: Jira CP-51, Diego Joel.
  La historia CP-49 y las pruebas de CP-55 (RF-11 a RF-21) lo incluyen.
- RF-09 (`requireRole`) y RF-45, RF-46 (`verifyToken`): Jira CP-26, Diego Joel.
  CP-54 usa estos middlewares.
- RF-01 a RF-08 (inicio y cierre de sesión): Módulo 1, Diego Joel.
- RF-10 (empleado sin opciones de modificar): Módulos 1 y 4.

## Requisitos no funcionales
De la Spec 001, aplicables a este módulo:

- Seguridad (datos): el token nunca contendrá la contraseña ni otros datos
  sensibles; las contraseñas se guardarán con hash irreversible; ningún
  secreto estará dentro del repositorio.
- Seguridad (permisos): la verificación comprobará el rol del usuario antes de
  crear, editar o eliminar.
- Rendimiento: cada operación responde en menos de 2 s con hasta 500
  productos registrados.
- Plataforma: últimas versiones de Chrome, Edge y Firefox en escritorio
  (Jira CP-44).
- Idioma: interfaz, mensajes y documentación en español latinoamericano
  (es-MX), claros y accionables (Jira CP-44).
- Codificación: UTF-8, de modo que acentos y «ñ» se muestren correctamente
  (Jira CP-18: `<meta charset="UTF-8">`; Jira CP-44).

## Casos límite
De la Spec 001 y de los tickets de Jira de este módulo:

- Correo duplicado con mayúsculas o espacios distintos → RF-14.
- Administrador que intenta eliminarse o degradarse → RF-21.
- Registro inexistente (ID que no existe) → RF-42.
- Nombres con acentos y «ñ» → se guardan y muestran sin alteración (RNF de
  codificación).
- Listas vacías (sin almacenes o sin productos) → se muestra un mensaje que
  invita a registrar el primero (administrador) o indica que no hay datos
  (empleado). Lo cubre el componente `EmptyState` (Jira CP-56).
- Empleado que intenta usar la gestión de usuarios → RF-11 (Jira CP-55: 403).

## Fuera de alcance (MVP)
Ventas, carrito, clientes y pedidos; registro público y recuperación de
contraseña; un mismo producto en varios almacenes; historial de movimientos
o transferencias; imágenes de productos; reportes y gráficas; alertas de
existencias bajas; despliegue en producción (Spec 001).

Tampoco son de este módulo el inicio y cierre de sesión (Módulo 1) ni las
pantallas de almacenes y productos (Módulos 3 y 4).

## Criterios de finalización
Tomados del «Hecho cuando» de cada ticket:

- CP-18: `npm run dev` levanta la app en el puerto 5173 con las rutas `/login`
  y `/` configuradas.
- CP-56: los cuatro componentes están en `develop` y Julio y Oscar saben cómo
  usarlos.
- CP-54: todas las reglas responden con su código y ninguna respuesta incluye
  `passwordHash`.
- CP-57: el administrador hace el CRUD completo desde la pantalla contra la API
  real.
- CP-55: `npm test` pasa en verde con al menos un caso por RF.
- CP-44: el flujo funciona en los tres navegadores sin textos rotos.

## Dudas resueltas
1. RF-19 permite editar la contraseña, pero ni la Spec 001 ni el plan 001
   indicaban qué pasa si al editar se deja vacía.
   **Resuelta:** si no se envía una contraseña nueva, se conserva la anterior.
   Implementado en CP-54 y comprobado en CP-55 con la prueba «RF-19: si no se
   envía contraseña, la anterior se conserva».
2. La spec 002 (Diego Joel) listaba CP-54 y CP-55 como suyas; tras la
   reorganización del 1-dic son de este módulo.
   **Resuelta:** la spec 002 ya no incluye CP-54 ni CP-55; ambas tareas se
   desarrollaron y cerraron en este módulo.
