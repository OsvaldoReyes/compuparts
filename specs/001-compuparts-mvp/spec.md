# Spec 001 — MVP de CompuParts (inventario por almacén)

> Estado: **REVISADA** por el equipo en la reunión de Sprint 0 (30-nov-2026).
> Product Owner: [Nombre del profesor]. Scrum Master: Diego Osvaldo Reyes Suárez.
> Las clarificaciones 11 y 12 (RF-45 a RF-47) quedan sujetas al visto bueno del Product Owner.

## Contexto y objetivo
CompuParts vende componentes de PC y los guarda en varios almacenes. Sin un
registro central no se sabe con certeza qué productos hay, cuántas piezas
quedan ni en qué almacén están. El MVP permite al administrador registrar
almacenes y productos (cada producto asignado a un almacén) y dar acceso de
solo consulta a los empleados, con inicio de sesión obligatorio.

## Usuarios / actores
- **Administrador**: gestiona usuarios, almacenes y productos (CRUD completo).
- **Empleado**: solo consulta almacenes y productos. No puede crear, editar ni
  eliminar nada.
- No existe registro público: solo el administrador da de alta cuentas.

## Historias de usuario
- H1: Como usuario quiero iniciar sesión con mi correo y contraseña para
  acceder al sistema según mi rol.
- H2: Como usuario quiero cerrar sesión para que nadie use mi cuenta en el
  equipo.
- H3: Como administrador quiero dar de alta, consultar, editar y eliminar
  usuarios para controlar quién accede al sistema.
- H4: Como administrador quiero dar de alta, consultar, editar y eliminar
  almacenes para organizar dónde se guarda la mercancía.
- H5: Como administrador quiero dar de alta, consultar, editar y eliminar
  productos asignados a un almacén para mantener el inventario al día.
- H6: Como empleado quiero consultar almacenes y productos para saber qué hay
  y dónde está, sin riesgo de modificar datos.

## Requisitos funcionales (criterios de aceptación en EARS)

### Autenticación y sesión (H1, H2)
- RF-01: CUANDO un usuario envíe un correo registrado y su contraseña
  correcta, EL SISTEMA iniciará la sesión y mostrará la pantalla principal de
  su rol.
- RF-02: SI el correo no está registrado o la contraseña es incorrecta,
  ENTONCES EL SISTEMA rechazará el acceso con el mensaje genérico «Correo o
  contraseña incorrectos», sin indicar cuál de los dos falló.
- RF-03: EL SISTEMA hará que toda sesión expire 8 horas después de iniciada.
- RF-04: SI una operación protegida se solicita sin credencial de sesión,
  ENTONCES EL SISTEMA la rechazará como no autenticada.
- RF-05: SI una operación protegida se solicita con una credencial alterada
  o no emitida por el sistema, ENTONCES EL SISTEMA la rechazará como no
  autenticada.
- RF-06: SI una operación protegida se solicita con una credencial expirada,
  ENTONCES EL SISTEMA la rechazará y la interfaz regresará al inicio de sesión
  con el mensaje «Tu sesión expiró».
- RF-07: CUANDO el usuario cierre sesión, EL SISTEMA descartará su
  credencial y mostrará la pantalla de inicio de sesión.
- RF-08: MIENTRAS no haya una sesión activa, EL SISTEMA solo mostrará la
  pantalla de inicio de sesión.

### Autorización por rol (H3–H6)
- RF-09: SI un empleado solicita crear, editar o eliminar cualquier registro
  (incluso fuera de la interfaz), ENTONCES EL SISTEMA rechazará la operación
  como no autorizada.
- RF-10: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará
  opciones de crear, editar ni eliminar.
- RF-11: MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará la
  sección de usuarios.

### Usuarios (H3)
- RF-12: EL SISTEMA contará con una cuenta de administrador inicial creada
  durante la instalación, ya que no existe registro público.
- RF-13: CUANDO el administrador registre un usuario con nombre, correo,
  contraseña y rol válidos, EL SISTEMA creará la cuenta y lo confirmará.
- RF-14: SI el correo ya está registrado (sin distinguir mayúsculas ni
  espacios al inicio o final), ENTONCES EL SISTEMA no creará la cuenta e
  informará que el correo ya existe.
- RF-15: SI la contraseña tiene menos de 8 caracteres, ENTONCES EL SISTEMA
  rechazará el registro indicando el mínimo requerido.
- RF-16: SI el rol no es «administrador» ni «empleado», ENTONCES EL SISTEMA
  rechazará el registro.
- RF-17: EL SISTEMA guardará las contraseñas de forma irreversible y nunca
  las devolverá en ninguna respuesta.
- RF-18: CUANDO el administrador consulte los usuarios, EL SISTEMA mostrará
  la lista con nombre, correo y rol de cada uno.
- RF-19: CUANDO el administrador edite el nombre, el rol o la contraseña de
  un usuario con datos válidos, EL SISTEMA guardará los cambios y los
  confirmará.
- RF-20: CUANDO el administrador confirme la eliminación de un usuario, EL
  SISTEMA eliminará la cuenta, que ya no podrá iniciar sesión.
- RF-21: SI el administrador intenta eliminar su propia cuenta o quitarse el
  rol de administrador, ENTONCES EL SISTEMA rechazará la operación.

### Almacenes (H4, H6)
- RF-22: CUANDO el administrador registre un almacén con nombre y ubicación,
  EL SISTEMA lo creará y lo confirmará.
- RF-23: SI ya existe un almacén con el mismo nombre (sin distinguir
  mayúsculas ni espacios exteriores), ENTONCES EL SISTEMA no lo creará e
  informará del conflicto.
- RF-24: CUANDO cualquier usuario con sesión consulte los almacenes, EL
  SISTEMA mostrará cada uno con su nombre, ubicación y número de productos.
- RF-25: CUANDO el administrador edite un almacén con datos válidos, EL
  SISTEMA guardará los cambios y los confirmará.
- RF-26: CUANDO el administrador solicite eliminar un almacén sin productos,
  EL SISTEMA pedirá confirmación y, si se confirma, lo eliminará.
- RF-27: CUANDO el administrador solicite eliminar un almacén que todavía
  tiene productos, EL SISTEMA mostrará una alerta de confirmación que indique
  cuántos productos contiene.
- RF-28: CUANDO el administrador confirme la alerta de RF-27, EL SISTEMA
  eliminará el almacén junto con todos sus productos (eliminación en
  cascada).
- RF-29: SI el administrador cancela una confirmación de eliminación,
  ENTONCES EL SISTEMA no modificará ningún dato.
- RF-47: SI el número de productos del almacén cambió entre la alerta de
  RF-27 y la confirmación, ENTONCES EL SISTEMA no eliminará nada y mostrará
  de nuevo la alerta con el número actualizado.

### Productos (H5, H6)
- RF-30: CUANDO el administrador registre un producto con nombre, SKU,
  categoría, marca, precio, existencias y almacén válidos, EL SISTEMA lo creará
  y lo confirmará.
- RF-31: SI el SKU ya existe (sin distinguir mayúsculas ni espacios
  exteriores), ENTONCES EL SISTEMA no creará el producto e informará del
  conflicto.
- RF-32: SI el precio no es mayor que 0, ENTONCES EL SISTEMA rechazará el
  producto indicando el campo inválido.
- RF-33: SI las existencias no son un número entero mayor o igual a 0,
  ENTONCES EL SISTEMA rechazará el producto indicando el campo inválido.
- RF-34: SI el almacén indicado no existe, ENTONCES EL SISTEMA rechazará el
  producto.
- RF-35: SI la categoría no pertenece a la lista permitida (Procesador,
  Tarjeta de video, Memoria RAM, Almacenamiento, Tarjeta madre, Fuente de
  poder, Gabinete, Periférico, Otro), ENTONCES EL SISTEMA rechazará el
  producto.
- RF-36: CUANDO cualquier usuario con sesión consulte los productos, EL
  SISTEMA mostrará cada uno con nombre, SKU, categoría, precio, existencias y
  nombre de su almacén.
- RF-37: CUANDO un usuario con sesión filtre los productos por almacén, EL
  SISTEMA mostrará solo los productos de ese almacén.
- RF-38: CUANDO el administrador edite un producto con datos válidos
  (incluido cambiarlo de almacén), EL SISTEMA guardará los cambios y los
  confirmará.
- RF-39: CUANDO el administrador confirme la eliminación de un producto, EL
  SISTEMA lo eliminará.

### Reglas transversales
- RF-40: EL SISTEMA conservará todos los datos después de reiniciarse.
- RF-41: SI falta un dato obligatorio o tiene un formato inválido, ENTONCES
  EL SISTEMA rechazará la operación indicando qué campo corregir.
- RF-42: SI se consulta, edita o elimina un registro que no existe, ENTONCES
  EL SISTEMA responderá que no se encontró.
- RF-43: SI ocurre un error inesperado del servidor, ENTONCES la interfaz
  mostrará un mensaje de error comprensible sin exponer detalles internos.
- RF-44: SI se modifica el contenido del token de sesión (por ejemplo, el
  rol), ENTONCES EL SISTEMA lo rechazará como no autenticado.
- RF-45: SI un usuario eliminado usa una credencial de sesión emitida antes
  de su eliminación, ENTONCES EL SISTEMA la rechazará como no autenticada.
- RF-46: SI el rol de un usuario cambió después de emitirse su credencial
  de sesión, ENTONCES EL SISTEMA aplicará los permisos de su rol actual.

## Requisitos no funcionales
- Seguridad (autenticación): la sesión se representará con un token JWT
  firmado por el servidor, emitido al iniciar sesión, que contendrá los datos
  de identificación y el rol del usuario, y que expirará a las 8 horas (RF-03).
- Seguridad (verificación): toda operación protegida pasará antes por una
  verificación en el servidor (middleware) que valide la firma y la
  expiración del token y la vigencia del usuario (RF-04 a RF-06, RF-44 a
  RF-46); decodificar el token no
  cuenta como verificarlo.
- Seguridad (permisos): la misma verificación comprobará el rol del usuario
  antes de crear, editar o eliminar (RF-09).
- Seguridad (datos): el token nunca contendrá la contraseña ni otros datos
  sensibles; las contraseñas se guardarán con hash irreversible; ningún
  secreto estará dentro del repositorio.
- Rendimiento: cada operación responde en menos de 2 s con hasta 500
  productos registrados.
- Plataforma: últimas versiones de Chrome, Edge y Firefox en escritorio.
- Idioma: interfaz, mensajes y documentación en español latinoamericano
  (es-MX), claros y accionables.
- Codificación: todos los archivos del proyecto, las respuestas de la API y
  los datos almacenados usarán UTF-8, de modo que acentos y «ñ» se muestren
  correctamente.

## Casos límite
- Correo o SKU duplicado con mayúsculas o espacios distintos → RF-14, RF-31.
- Credencial ausente, alterada o expirada → RF-04, RF-05, RF-06.
- Token con el rol modificado a mano (p. ej. en jwt.io) → RF-44.
- Nombres o ubicaciones con acentos y «ñ» → se guardan y muestran sin
  alteración (RNF de codificación).
- Empleado que llama a la API directamente para modificar → RF-09.
- Administrador que intenta eliminarse o degradarse → RF-21.
- Usuario eliminado o con rol cambiado que conserva un token vigente →
  RF-45, RF-46.
- Eliminar un almacén con productos → RF-27, RF-28.
- Se agregan o quitan productos mientras la alerta está abierta → RF-47.
- Producto con almacén inexistente o eliminado → RF-34.
- Precio 0 o negativo, existencias negativas o decimales → RF-32, RF-33.
- Registro inexistente (ID que no existe) → RF-42.
- Listas vacías (sin almacenes o sin productos) → se muestra un mensaje que
  invita a registrar el primero (administrador) o indica que no hay datos
  (empleado).

## Fuera de alcance (MVP)
Ventas, carrito, clientes y pedidos; registro público y recuperación de
contraseña; un mismo producto en varios almacenes; historial de movimientos
o transferencias; imágenes de productos; reportes y gráficas; alertas de
existencias bajas; despliegue en producción.

## Criterios de finalización
- Todos los RF tienen al menos una prueba asociada y en verde.
- Demo manual: login de administrador → alta de almacén → alta de producto →
  edición → eliminación; login de empleado → solo consulta; intentos con
  token ausente, inválido y expirado rechazados.
- Los datos persisten en la base de datos tras reiniciar el backend.

## Dudas abiertas
- Ninguna. (Las 12 dudas se resolvieron en la clarificación.)

### Resueltas en la clarificación (26 al 30-nov-2026, equipo CompuParts)
1. Relación producto–almacén → cada producto pertenece a un solo almacén.
2. Roles → administrador (CRUD completo) y empleado.
3. Alta de usuarios → solo el administrador; no hay registro público
   (RF-12, RF-13).
4. Permisos del empleado → solo consulta (RF-09, RF-10, RF-11).
5. Eliminar un almacén con productos → alerta de confirmación que muestra
   que aún tiene productos (RF-27).
6. Dominio → CompuParts, inventario de componentes de PC.
7. Duración de la sesión → expira a las 8 horas de iniciada (RF-03).
8. Idioma y codificación → español latinoamericano (es-MX) y UTF-8 (RNF).
9. Sesión → token JWT firmado con identificación y rol (sin contraseña),
   verificado por un middleware en cada operación protegida (RNF, RF-44).
   El almacenamiento del token en el navegador se define en `plan.md`.
10. Productos de un almacén eliminado → se eliminan en cascada al confirmar
    la alerta (RF-28).
11. Sesiones de usuarios eliminados o con rol cambiado (detectada por Julio
    César en el Sprint 0, 30-nov) → el sistema aplica el estado actual del
    usuario: rechaza si fue eliminado y usa su rol vigente (RF-45, RF-46).
12. Cambio en el número de productos durante la alerta de eliminación
    (detectada por Naomi en el Sprint 0, 30-nov) → no se elimina nada y se
    vuelve a pedir confirmación con el número actualizado (RF-47).
