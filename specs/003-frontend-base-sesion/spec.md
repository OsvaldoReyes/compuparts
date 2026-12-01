# Spec 003 — Frontend base y sesión (CompuParts)

- **Ticket de Jira:** CP-89
- **Tareas de Jira:** CP-18, CP-22, CP-27, CP-53, CP-56, CP-57, CP-66
- **Responsable:** Naomi Montserrat Barrón Martínez
- **Spec general de referencia:** `specs/001-compuparts-mvp/spec.md` (Spec 001, RF-01 a RF-47)
- **Estado:** Borrador, pendiente de revisión en el PR

Esta spec **no crea requisitos nuevos**: cada RF se copia tal como está en la
Spec 001 y debajo se indica cómo se cumple y se verifica en la interfaz. Si
hay diferencias, manda la Spec 001.

## Contexto y objetivo
La Spec 001 define el MVP de CompuParts: un registro central de almacenes y
productos con inicio de sesión obligatorio, donde el administrador gestiona
todo y el empleado solo consulta. Esta spec cubre la parte común del frontend
de la que dependen los demás módulos:

- la estructura base de la aplicación React + Vite;
- el inicio y cierre de sesión, y el manejo de la sesión (incluida la expirada);
- la navegación y las opciones visibles según el rol;
- la pantalla de gestión de usuarios (solo administrador).

**Objetivo:** que solo se pueda usar el sistema con una sesión válida, que cada
usuario vea únicamente lo que su rol permite y que el administrador gestione
usuarios desde la interfaz, con mensajes claros cuando algo falla.

La seguridad efectiva (firma y expiración del token, permisos, hash de
contraseñas) la aplica el backend (Spec 002, Jira CP-88). Ocultar opciones en
la interfaz **no sustituye** esas validaciones.

## Usuarios / actores
- **Administrador**: inicia y cierra sesión, ve todas las secciones y gestiona usuarios.
- **Empleado**: inicia y cierra sesión y consulta almacenes y productos. No ve
  la sección de usuarios ni opciones para crear, editar o eliminar.
- **Persona sin sesión**: solo ve la pantalla de inicio de sesión. No existe
  registro público.

## Historias de usuario
Historias de la Spec 001 en las que participa este módulo (parte de interfaz):

- H1 (Jira CP-9): Como usuario quiero iniciar sesión con mi correo y contraseña
  para acceder al sistema según mi rol.
- H2 (Jira CP-48): Como usuario quiero cerrar sesión para que nadie use mi
  cuenta en el equipo.
- H3 (Jira CP-49): Como administrador quiero dar de alta, consultar, editar y
  eliminar usuarios para controlar quién accede al sistema.
- H6 (Jira CP-12), solo la vista de solo lectura: Como empleado quiero
  consultar almacenes y productos para saber qué hay y dónde está, sin riesgo
  de modificar datos.

## Requisitos funcionales (criterios de aceptación en EARS)
Texto de la Spec 001 sin cambios. La línea **Interfaz** precisa lo que este
módulo debe hacer y comprobar.

### Autenticación y sesión (H1, H2)
- RF-01: CUANDO un usuario envíe un correo registrado y su contraseña
  correcta, EL SISTEMA iniciará la sesión y mostrará la pantalla principal de
  su rol.
  - Interfaz: el formulario de inicio de sesión envía las credenciales a la
    API, guarda la sesión y navega a la pantalla principal del rol devuelto
    por la API.
- RF-02: SI el correo no está registrado o la contraseña es incorrecta,
  ENTONCES EL SISTEMA rechazará el acceso con el mensaje genérico «Correo o
  contraseña incorrectos», sin indicar cuál de los dos falló.
  - Interfaz: muestra exactamente ese texto y permanece en la pantalla de
    inicio de sesión.
- RF-06: SI una operación protegida se solicita con una credencial expirada,
  ENTONCES EL SISTEMA la rechazará y la interfaz regresará al inicio de sesión
  con el mensaje «Tu sesión expiró».
  - Interfaz: un mecanismo común (no cada pantalla) detecta el rechazo por
    expiración, descarta la credencial, regresa al inicio de sesión y muestra
    ese texto.
- RF-07: CUANDO el usuario cierre sesión, EL SISTEMA descartará su
  credencial y mostrará la pantalla de inicio de sesión.
  - Interfaz: después de cerrar sesión, ni el botón «atrás» del navegador ni
    escribir la dirección permiten volver a una pantalla protegida (Jira CP-53).
- RF-08: MIENTRAS no haya una sesión activa, EL SISTEMA solo mostrará la
  pantalla de inicio de sesión.
  - Interfaz: cualquier dirección protegida escrita sin sesión redirige al
    inicio de sesión.

### Autorización por rol (H3–H6)
- RF-09: SI un empleado solicita crear, editar o eliminar cualquier registro
  (incluso fuera de la interfaz), ENTONCES EL SISTEMA rechazará la operación
  como no autorizada.
  - Interfaz: el rechazo lo hace el backend. Si llega una respuesta de «no
    autorizado», la interfaz muestra «No tienes permiso para realizar esta
    acción» (plan 001 §5), no cambia los datos mostrados y **no** cierra la
    sesión.
- RF-10: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará
  opciones de crear, editar ni eliminar.
  - Interfaz: aplica a las pantallas de almacenes y productos (Jira CP-66) y a
    la navegación (Jira CP-22).
- RF-11: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará la
  sección de usuarios.
  - Interfaz: no aparece en la navegación y, si el empleado escribe su
    dirección, no se muestra su contenido.

### Usuarios (H3)
- RF-13: CUANDO el administrador registre un usuario con nombre, correo,
  contraseña y rol válidos, EL SISTEMA creará la cuenta y lo confirmará.
  - Interfaz: formulario de alta; al responder la API, muestra la
    confirmación y el usuario aparece en la lista.
- RF-14: SI el correo ya está registrado (sin distinguir mayúsculas ni
  espacios al inicio o final), ENTONCES EL SISTEMA no creará la cuenta e
  informará que el correo ya existe.
  - Interfaz: el mensaje aparece junto al campo correo.
- RF-15: SI la contraseña tiene menos de 8 caracteres, ENTONCES EL SISTEMA
  rechazará el registro indicando el mínimo requerido.
  - Interfaz: valida el mínimo antes de enviar y muestra el mensaje junto al
    campo contraseña; el backend vuelve a validarlo.
- RF-16: SI el rol no es «administrador» ni «empleado», ENTONCES EL SISTEMA
  rechazará el registro.
  - Interfaz: el campo rol solo ofrece esas dos opciones.
- RF-17: EL SISTEMA guardará las contraseñas de forma irreversible y nunca
  las devolverá en ninguna respuesta.
  - Interfaz: nunca muestra contraseñas ni hashes, y el campo contraseña no se
    rellena con datos guardados.
- RF-18: CUANDO el administrador consulte los usuarios, EL SISTEMA mostrará
  la lista con nombre, correo y rol de cada uno.
  - Interfaz: tabla con esas tres columnas.
- RF-19: CUANDO el administrador edite el nombre, el rol o la contraseña de
  un usuario con datos válidos, EL SISTEMA guardará los cambios y los
  confirmará.
  - Interfaz: el formulario de edición permite cambiar solo esos tres datos;
    el correo se muestra sin poder editarlo.
- RF-20: CUANDO el administrador confirme la eliminación de un usuario, EL
  SISTEMA eliminará la cuenta, que ya no podrá iniciar sesión.
  - Interfaz: pide confirmación antes de llamar a la API; si se cancela, no
    cambia nada.
- RF-21: SI el administrador intenta eliminar su propia cuenta o quitarse el
  rol de administrador, ENTONCES EL SISTEMA rechazará la operación.
  - Interfaz: en la fila del propio administrador, eliminar y cambiar su rol
    están desactivados (Jira CP-57); si el backend rechaza un intento, se
    muestra el motivo.

### Reglas transversales
- RF-41: SI falta un dato obligatorio o tiene un formato inválido, ENTONCES
  EL SISTEMA rechazará la operación indicando qué campo corregir.
  - Interfaz: cada campo inválido muestra su mensaje junto al campo, tanto en
    la validación del formulario como cuando la API indica el campo (Jira CP-56).
- RF-43: SI ocurre un error inesperado del servidor, ENTONCES la interfaz
  mostrará un mensaje de error comprensible sin exponer detalles internos.
  - Interfaz: el mismo criterio aplica si no hay conexión con el servidor.

### Requisitos de otros módulos de los que depende esta spec
No son responsabilidad de este módulo; la interfaz solo reacciona a ellos.

- RF-03, RF-04, RF-05 y RF-44 (expiración a las 8 h y rechazo de credencial
  ausente, alterada o modificada): backend, Spec 002.
- RF-12 (administrador inicial): backend; se necesita para probar RF-01.
- RF-42 (registro inexistente): la interfaz muestra que no se encontró.
- RF-45 y RF-46 (credencial de un usuario eliminado o con rol cambiado,
  clarificación 11): backend. La interfaz los trata como RF-08 (regreso al
  inicio de sesión) o RF-09 (no autorizado), según la respuesta.

## Requisitos no funcionales
Aplicables a este módulo, tomados de la Spec 001:

- Seguridad: la interfaz envía el token JWT en cada operación protegida y no
  lo usa para conceder permisos; decodificar el token no cuenta como
  verificarlo. El almacenamiento del token en el navegador se define en
  `plan.md` (clarificación 9 de la Spec 001; plan 001, decisión D4).
- Seguridad (datos): ningún secreto dentro del repositorio; la dirección de la
  API se configura con variable de entorno.
- Rendimiento: cada operación responde en menos de 2 s con hasta 500 productos
  registrados.
- Plataforma: últimas versiones de Chrome, Edge y Firefox en escritorio.
- Idioma: interfaz y mensajes en español latinoamericano (es-MX), claros y
  accionables.
- Codificación: UTF-8, de modo que acentos y «ñ» se muestren correctamente.

## Casos límite
- Dirección de una pantalla protegida escrita sin sesión → RF-08.
- Botón «atrás» después de cerrar sesión → RF-07.
- La sesión expira mientras el usuario está en cualquier pantalla (usuarios,
  almacenes o productos) → RF-06, con un solo mecanismo común.
- Empleado que escribe la dirección de la sección de usuarios → RF-11.
- Empleado que llama a la API directamente para modificar → RF-09 (rechazo en
  backend; mensaje en la interfaz sin cerrar sesión).
- Correo duplicado con mayúsculas o espacios distintos → RF-14.
- Contraseña de 7 caracteres → RF-15; de exactamente 8 → válida.
- Administrador que intenta eliminarse o degradarse → RF-21.
- Cancelar la confirmación de eliminar un usuario → RF-20 (sin cambios).
- Error inesperado del servidor o sin conexión → RF-43.
- Formulario enviado con campos vacíos → RF-41.
- Nombres con acentos y «ñ» → se muestran sin alteración (RNF de codificación).
- Listas vacías (sin almacenes o sin productos) → se muestra un mensaje que
  invita a registrar el primero (administrador) o indica que no hay datos
  (empleado). El componente común lo aporta este módulo (Jira CP-56).

## Fuera de alcance (MVP)
Lo excluido por la Spec 001 (ventas, carrito, clientes y pedidos; registro
público y recuperación de contraseña; un mismo producto en varios almacenes;
historial de movimientos o transferencias; imágenes; reportes y gráficas;
alertas de existencias bajas; despliegue en producción) y, además, para este
módulo:

- Edición del correo de un usuario (RF-19 solo permite nombre, rol y contraseña).
- Pantallas y reglas de almacenes y productos (Specs 004 y 005); aquí solo se
  aporta la estructura, los componentes comunes y la vista de solo lectura.
- Verificación efectiva del token y de los permisos (Spec 002).

## Criterios de finalización
- Cada RF de esta spec tiene al menos una tarea en `tasks.md` con su clave de
  Jira y una condición verificable.
- Inicio de sesión, sesión expirada y cierre de sesión funcionan contra la API
  real, no con datos simulados.
- Con sesión de empleado no aparecen la sección de usuarios ni las opciones de
  crear, editar o eliminar.
- La pantalla de usuarios cumple RF-13 a RF-21 desde la interfaz.
- Las pruebas manuales tienen evidencia (capturas) enlazada en Jira.

## Dudas abiertas
Pendientes de confirmar con el equipo; no cambian reglas de la Spec 001:

1. Pantalla principal de cada rol (RF-01): ni la Spec 001 ni su plan indican
   cuál es. Confirmar con el equipo.
2. Contraseña al editar (RF-19): si se deja vacía, ¿se conserva la anterior?
   Confirmar con el contrato de `PUT /users/:id` (Spec 002, Jira CP-54).
3. Mensaje cuando no hay conexión con el servidor (RF-43): el plan 001 fija el
   mensaje de 403, pero no el de falta de conexión. Hay una propuesta en
   `plan.md` §4.
