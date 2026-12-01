# Spec 004 · Módulo de almacenes · CompuParts

- **Ticket de Jira:** CP-90
- **Tareas de Jira:** CP-58 a CP-62
- **Responsable:** Julio César López Miranda
- **Revisión cruzada:** Oscar Yael Ruiz García (módulo de productos, Spec 005)
- **Spec general de referencia:** Spec 001, MVP de CompuParts (inventario por almacén)
- **Estado:** Borrador, pendiente de aprobación del Product Owner

## 1. Problema y objetivo

CompuParts guarda sus componentes de PC en varios almacenes. Para saber dónde
está cada producto, primero hay que registrar los almacenes y mantenerlos al
día. Un almacén es un **lugar físico** (nombre y ubicación), no una categoría
de producto.

Este módulo cubre la parte de almacenes del MVP en backend y frontend: alta,
consulta con el número de productos, edición y eliminación, incluida la
**eliminación en cascada** de los productos del almacén. Los números de
requisito son los del Spec 001, para mantener la trazabilidad.

## 2. Usuarios

- **Administrador:** crea, consulta, edita y elimina almacenes.
- **Empleado:** solo consulta los almacenes y su número de productos. No
  puede modificar nada.

## 3. Historias de usuario

- **H4:** Como administrador quiero registrar, consultar, editar y eliminar
  almacenes para saber en qué lugar está guardado el inventario.
- **H6 (parte de almacenes):** Como empleado quiero consultar los almacenes y
  cuántos productos tiene cada uno para saber dónde buscar un componente, sin
  riesgo de modificar datos.

## 4. Requisitos funcionales de este módulo

Los criterios completos están en el Spec 001. Aquí se listan los que cubre
este módulo.

- **RF-22:** CUANDO el administrador registre un almacén con nombre y
  ubicación, EL SISTEMA lo creará y lo confirmará.
- **RF-23:** SI ya existe un almacén con el mismo nombre (sin distinguir
  mayúsculas ni espacios exteriores), ENTONCES EL SISTEMA no lo creará e
  informará del conflicto.
- **RF-24:** CUANDO cualquier usuario con sesión consulte los almacenes, EL
  SISTEMA mostrará cada uno con su nombre, ubicación y número de productos.
- **RF-25:** CUANDO el administrador edite un almacén con datos válidos, EL
  SISTEMA guardará los cambios y los confirmará.
- **RF-26:** CUANDO el administrador solicite eliminar un almacén sin
  productos, EL SISTEMA pedirá confirmación y, si se confirma, lo eliminará.
- **RF-27:** CUANDO el administrador solicite eliminar un almacén que todavía
  tiene productos, EL SISTEMA mostrará una alerta de confirmación que indique
  cuántos productos contiene.
- **RF-28:** CUANDO el administrador confirme la alerta de RF-27, EL SISTEMA
  eliminará el almacén junto con todos sus productos (eliminación en
  cascada).
- **RF-29:** SI el administrador cancela una confirmación de eliminación,
  ENTONCES EL SISTEMA no modificará ningún dato.
- **RF-47:** SI el número de productos del almacén cambió entre la alerta de
  RF-27 y la confirmación, ENTONCES EL SISTEMA no eliminará nada y mostrará
  de nuevo la alerta con el número actualizado.

Reglas generales del Spec 001 que también aplican a este módulo:

- **RF-09:** un empleado que intente crear, editar o eliminar un almacén,
  incluso llamando a la API directamente, recibe un rechazo como no
  autorizado.
- **RF-10:** el empleado no ve opciones de crear, editar ni eliminar.
- **RF-40:** los almacenes se conservan después de reiniciar el backend.
- **RF-41:** si falta el nombre o la ubicación, o tienen un formato inválido,
  se indica qué campo corregir.
- **RF-42:** consultar, editar o eliminar un almacén que no existe responde
  que no se encontró.

## 5. Reglas de negocio

- Un almacén puede tener muchos productos; cada producto pertenece a un solo
  almacén (clarificación 1 del Spec 001).
- El producto guarda la **referencia al identificador interno** del almacén,
  nunca su nombre. Si el almacén cambia de nombre, sus productos siguen
  asociados (acordado con Oscar en el Sprint 0).
- El número de productos **no se guarda** en el almacén: se calcula a partir
  de los productos en cada consulta, para que nunca quede desactualizado.
- Eliminar un almacén con productos **está permitido**, pero solo después de
  la alerta de RF-27 y su confirmación. Al confirmar se eliminan también sus
  productos (clarificación 10 del Spec 001).
- La eliminación es **todo o nada**: nunca queda un almacén eliminado con
  productos huérfanos, ni productos eliminados con el almacén intacto.

## 6. Requisitos no funcionales aplicables

- **Rendimiento:** cada operación responde en menos de 2 s con hasta 500
  productos, incluido el cálculo del número de productos por almacén.
- **Codificación:** UTF-8; nombres y ubicaciones con acentos y «ñ» (por
  ejemplo, «Almacén Peñón») se guardan y muestran sin alteración.
- **Idioma:** mensajes en español latinoamericano (es-MX).
- **Seguridad:** toda operación pasa por la verificación de sesión definida
  en el Spec 001 (RF-04 a RF-06), y las de crear, editar y eliminar, además,
  por la de rol (RF-09).

## 7. Casos límite

- Nombre repetido con mayúsculas o espacios exteriores distintos
  («Norte» / « norte ») → RF-23.
- Renombrar un almacén con el nombre de otro que ya existe → RF-23.
- Almacén sin productos → se pide confirmación igualmente (RF-26).
- Cancelar cualquiera de las dos confirmaciones → no cambia nada (RF-29).
- Alguien agrega, mueve o elimina productos mientras la alerta está abierta
  → no se elimina nada y se muestra la alerta con el número nuevo (RF-47).
- Eliminar un almacén con productos no afecta a los productos de los demás
  almacenes → RF-28.
- Almacén inexistente o con un identificador mal formado → RF-42.
- Empleado que llama a la API para crear, editar o eliminar → RF-09.
- Lista vacía de almacenes → el administrador ve un mensaje para registrar el
  primero; el empleado ve que no hay datos.

## 8. Fuera de alcance de este módulo

- Historial de movimientos o transferencias entre almacenes.
- Un mismo producto repartido en varios almacenes.
- Capacidad máxima, mapas o geolocalización del almacén.
- Eliminación lógica o papelera de reciclaje.

## 9. Dudas abiertas

- Ninguna propia del módulo. Las dudas de almacenes se resolvieron en la
  clarificación del Spec 001: la 5 (alerta al eliminar con productos), la 10
  (eliminación en cascada) y la 12 (cambio del número de productos durante la
  alerta, RF-47).
- Pendiente común del equipo: la aprobación del Product Owner de las
  clarificaciones 11 y 12 (RF-45 a RF-47).
