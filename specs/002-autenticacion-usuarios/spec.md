# Spec 002 · Autenticación y usuarios · CompuParts

- **Ticket de Jira:** CP-88
- **Responsable:** Diego Joel Pineda Amaro
- **Spec general de referencia:** Spec 001, MVP de CompuParts (inventario por almacén)
- **Estado:** Borrador, pendiente de aprobación del Product Owner

## 1. Problema y objetivo

CompuParts solo debe ser usado por personas autorizadas, y no existe registro público: quien necesite una cuenta se la pide al administrador. Hace falta un módulo que identifique a cada persona al iniciar sesión, mantenga esa sesión durante 8 horas, decida qué puede hacer cada rol y permita al administrador gestionar las cuentas.

Este módulo cubre la parte de servidor (backend) de autenticación, autorización por rol y gestión de usuarios. Los números de requisito son los del Spec 001, para mantener la trazabilidad. La pantalla de inicio de sesión, el cierre de sesión, la navegación por rol y la pantalla de usuarios son de la interfaz y se especifican en el Spec 003.

## 2. Usuarios

- **Administrador:** gestiona las cuentas (alta, consulta, edición y eliminación) y puede crear, editar y eliminar registros en el resto del sistema.
- **Empleado:** inicia sesión y consulta. No puede modificar nada ni gestionar usuarios.
- **Persona sin sesión:** solo puede iniciar sesión.

## 3. Historias de usuario

- **H1:** Como usuario quiero iniciar sesión con mi correo y contraseña para acceder al sistema según mi rol.
- **H3:** Como administrador quiero dar de alta, consultar, editar y eliminar usuarios para controlar quién accede al sistema.

La historia H2 (cerrar sesión) pertenece a la interfaz: el servidor no guarda estado de sesión, así que cerrar sesión solo descarta la credencial en el navegador (Spec 003, RF-07 y RF-08).

## 4. Requisitos funcionales de este módulo

Los criterios completos están en el Spec 001. Aquí se listan los que cubre este módulo y la parte que le toca al servidor.

### Inicio de sesión y sesión (H1)

- **RF-01 (servidor):** CUANDO un usuario envíe un correo registrado y su contraseña correcta, EL SISTEMA iniciará la sesión e indicará su identificación, nombre, correo y rol. La pantalla principal de su rol se cubre en el Spec 003.
- **RF-02:** SI el correo no está registrado o la contraseña es incorrecta, ENTONCES EL SISTEMA rechazará el acceso con el mensaje genérico «Correo o contraseña incorrectos», sin indicar cuál de los dos falló.
- **RF-03:** EL SISTEMA hará que toda sesión expire 8 horas después de iniciada.
- **RF-04:** SI una operación protegida se solicita sin credencial de sesión, ENTONCES EL SISTEMA la rechazará como no autenticada.
- **RF-05:** SI una operación protegida se solicita con una credencial alterada o no emitida por el sistema, ENTONCES EL SISTEMA la rechazará como no autenticada.
- **RF-06 (servidor):** SI una operación protegida se solicita con una credencial expirada, ENTONCES EL SISTEMA la rechazará indicando que la sesión expiró. El regreso al inicio de sesión con el mensaje «Tu sesión expiró» se cubre en el Spec 003.
- **RF-44:** SI se modifica el contenido de la credencial de sesión (por ejemplo, el rol), ENTONCES EL SISTEMA la rechazará como no autenticada.
- **RF-45:** SI un usuario eliminado usa una credencial de sesión emitida antes de su eliminación, ENTONCES EL SISTEMA la rechazará como no autenticada.
- **RF-46:** SI el rol de un usuario cambió después de emitirse su credencial de sesión, ENTONCES EL SISTEMA aplicará los permisos de su rol actual.

### Permisos por rol

- **RF-09:** SI un empleado solicita crear, editar o eliminar cualquier registro (incluso fuera de la interfaz), ENTONCES EL SISTEMA rechazará la operación como no autorizada. En este módulo aplica también a toda la gestión de usuarios, que es solo del administrador.

### Gestión de usuarios (H3)

- **RF-12:** EL SISTEMA contará con una cuenta de administrador inicial creada durante la instalación, ya que no existe registro público.
- **RF-13:** CUANDO el administrador registre un usuario con nombre, correo, contraseña y rol válidos, EL SISTEMA creará la cuenta y lo confirmará.
- **RF-14:** SI el correo ya está registrado (sin distinguir mayúsculas ni espacios al inicio o final), ENTONCES EL SISTEMA no creará la cuenta e informará que el correo ya existe.
- **RF-15:** SI la contraseña tiene menos de 8 caracteres, ENTONCES EL SISTEMA rechazará el registro indicando el mínimo requerido.
- **RF-16:** SI el rol no es «administrador» ni «empleado», ENTONCES EL SISTEMA rechazará el registro.
- **RF-17:** EL SISTEMA guardará las contraseñas de forma irreversible y nunca las devolverá en ninguna respuesta.
- **RF-18:** CUANDO el administrador consulte los usuarios, EL SISTEMA mostrará la lista con nombre, correo y rol de cada uno.
- **RF-19:** CUANDO el administrador edite el nombre, el rol o la contraseña de un usuario con datos válidos, EL SISTEMA guardará los cambios y los confirmará.
- **RF-20:** CUANDO el administrador confirme la eliminación de un usuario, EL SISTEMA eliminará la cuenta, que ya no podrá iniciar sesión. La ventana de confirmación se cubre en el Spec 003.
- **RF-21:** SI el administrador intenta eliminar su propia cuenta o quitarse el rol de administrador, ENTONCES EL SISTEMA rechazará la operación.

### Reglas transversales aplicadas a usuarios

- **RF-40:** EL SISTEMA conservará las cuentas después de reiniciarse.
- **RF-41:** SI falta un dato obligatorio o tiene un formato inválido, ENTONCES EL SISTEMA rechazará la operación indicando qué campo corregir.
- **RF-42:** SI se consulta, edita o elimina un usuario que no existe, ENTONCES EL SISTEMA responderá que no se encontró.
- **RF-43:** SI ocurre un error inesperado del servidor, ENTONCES EL SISTEMA responderá con un mensaje comprensible sin exponer detalles internos.

### Requisitos que NO cubre este módulo (son de la interfaz, Spec 003)

RF-07, RF-08, RF-10 y RF-11, y la parte visual de RF-01, RF-06, RF-13 a RF-21.

## 5. Reglas de negocio

- El correo se compara sin distinguir mayúsculas ni espacios al inicio o al final, tanto al iniciar sesión como al registrar una cuenta.
- Hay dos roles: administrador y empleado. No existen más.
- El correo de una cuenta no se edita: RF-19 permite cambiar solo nombre, rol y contraseña.
- La contraseña tiene al menos 8 caracteres, nunca se guarda en claro y nunca viaja en una respuesta ni dentro de la credencial de sesión.
- Cuando la credencial dice una cosa y el estado actual del usuario dice otra, manda el estado actual: si el usuario ya no existe se rechaza (RF-45) y se usa su rol vigente (RF-46).
- El administrador no puede eliminarse ni quitarse su propio rol (RF-21). Consecuencia: siempre queda al menos un administrador.
- El servidor valida datos y permisos aunque la interfaz ya lo haga.

## 6. Requisitos no funcionales aplicables

- **Seguridad:** la sesión se representa con un token JWT firmado por el servidor, con identificación y rol (sin contraseña), que expira a las 8 horas. Toda operación protegida pasa por una verificación que valida firma, expiración y vigencia del usuario; decodificar el token no cuenta como verificarlo (Spec 001).
- **Seguridad de datos:** contraseñas con hash irreversible; ningún secreto dentro del repositorio.
- **Rendimiento:** cada operación responde en menos de 2 s.
- **Codificación:** UTF-8; acentos y «ñ» en los nombres se guardan y devuelven sin alteración.
- **Idioma:** mensajes en español latinoamericano (es-MX).

## 7. Casos límite

- Correo con mayúsculas o espacios distintos al registrado → inicia sesión igual (RF-01) y no se puede duplicar (RF-14).
- Correo inexistente y contraseña incorrecta dan el mismo mensaje → RF-02.
- Credencial ausente, alterada, de otro sistema o expirada → RF-04, RF-05, RF-06.
- Token con el rol cambiado a mano (por ejemplo en jwt.io) → RF-44.
- Usuario eliminado o con rol cambiado que conserva un token vigente → RF-45, RF-46.
- Empleado que llama a la API directamente para gestionar usuarios → RF-09.
- Administrador que intenta eliminarse o degradarse → RF-21.
- Contraseña con 7 caracteres → RF-15; con exactamente 8 → válida.
- Rol fuera de la lista → RF-16.
- Identificador de usuario que no existe o tiene formato inválido → RF-42.
- Nombre con acentos y «ñ» (por ejemplo «Ñandú Pérez») → se guarda y se muestra sin alteración.
- Dos altas simultáneas con el mismo correo → solo se crea una cuenta (RF-14).
- Instalación sin ningún usuario → el administrador inicial se crea con el script de instalación (RF-12).

## 8. Fuera de alcance de este módulo

- Registro público de cuentas.
- Recuperación o restablecimiento de contraseña.
- Bloqueo de cuenta por intentos fallidos, autenticación en dos pasos o inicio de sesión con terceros.
- Edición del correo de una cuenta.
- Historial o auditoría de inicios de sesión.
- Pantallas de inicio de sesión y de usuarios (Spec 003).

## 9. Criterios de finalización

- Todos los RF de este módulo tienen al menos una prueba asociada y en verde.
- Demo: iniciar sesión con el administrador inicial; crear, editar y eliminar un empleado; el empleado inicia sesión y recibe rechazo al intentar gestionar usuarios llamando a la API directamente; token ausente, alterado y expirado rechazados.
- Las cuentas persisten después de reiniciar el backend.

## 10. Dudas abiertas

1. **[NECESITA ACLARACIÓN] Cambio de contraseña y sesiones abiertas.** RF-45 y RF-46 cubren usuarios eliminados y cambios de rol, pero no dicen qué pasa con una credencial emitida antes de que el administrador cambie la contraseña de esa cuenta. Propuesta: no invalidarla, porque no está en el Spec; se vencería a las 8 horas.
2. **[NECESITA ACLARACIÓN] Longitud máxima de contraseña.** El Spec fija el mínimo (8) pero no el máximo. Propuesta técnica: poner un máximo de 72 caracteres, que es el límite práctico del algoritmo de hash. Si se acepta, hay que agregarlo al Spec.
3. **[NECESITA ACLARACIÓN] Intento de editar el correo.** RF-19 no incluye el correo. Propuesta: si la solicitud trae un correo, se rechaza indicando el campo, en lugar de ignorarlo en silencio.
