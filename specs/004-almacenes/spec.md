# Spec 004 · Módulo de almacenes · CompuParts

- **Ticket de Jira:** CP-90
- **Tareas de Jira:** CP-58 a CP-62
- **Responsable:** Julio César López Miranda
- **Spec general de referencia:** Spec 001, MVP de CompuParts (inventario por almacén)
- **Estado:** Borrador, pendiente de aprobación del Product Owner

## 1. Problema y objetivo

CompuParts vende componentes de PC y los guarda en varios almacenes. Sin un
registro central no se sabe con certeza qué productos hay, cuántas piezas
quedan ni en qué almacén están.

Este módulo cubre la parte de almacenes del MVP, en backend y frontend: el
administrador registra, consulta, edita y elimina almacenes (incluida la
eliminación en cascada de sus productos), y cualquier usuario con sesión
consulta los almacenes. Los números de requisito son los del Spec 001, para
mantener la trazabilidad.

## 2. Usuarios

- **Administrador:** da de alta, consulta, edita y elimina almacenes.
- **Empleado:** solo consulta los almacenes. No puede crear, editar ni
  eliminar nada.

## 3. Historias de usuario

- **H4:** Como administrador quiero dar de alta, consultar, editar y eliminar
  almacenes para organizar dónde se guarda la mercancía.
- **H6 (parte de almacenes):** Como empleado quiero consultar almacenes y
  productos para saber qué hay y dónde está, sin riesgo de modificar datos.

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

## 5. Reglas de negocio

- Cada producto pertenece a un solo almacén (clarificación 1 del Spec 001).
- Al eliminar un almacén con productos se muestra una alerta de confirmación
  con el número de productos que contiene (clarificación 5).
- Si se confirma la alerta, los productos del almacén se eliminan en cascada
  junto con él (clarificación 10).
- Si el número de productos cambió antes de confirmar, no se elimina nada y se
  vuelve a pedir confirmación con el número actualizado (clarificación 12).

## 6. Requisitos no funcionales aplicables

- **Rendimiento:** cada operación responde en menos de 2 s con hasta 500
  productos registrados.
- **Codificación:** UTF-8; nombres y ubicaciones con acentos y «ñ» se guardan
  y muestran sin alteración.
- **Idioma:** interfaz y mensajes en español latinoamericano (es-MX).
- **Plataforma:** últimas versiones de Chrome, Edge y Firefox en escritorio.

## 7. Casos límite

- Nombre de almacén repetido con mayúsculas o espacios exteriores distintos
  → RF-23.
- Eliminar un almacén con productos → RF-27, RF-28.
- Se agregan o quitan productos mientras la alerta está abierta → RF-47.
- Cancelar la confirmación de eliminación → RF-29.
- Nombres o ubicaciones con acentos y «ñ» → se guardan y muestran sin
  alteración (RNF de codificación).
- Lista vacía de almacenes → el administrador ve un mensaje que lo invita a
  registrar el primero; el empleado ve que no hay datos.

## 8. Fuera de alcance de este módulo

Según el Spec 001: un mismo producto en varios almacenes, e historial de
movimientos o transferencias.

## 9. Dudas abiertas

- Ninguna. Las dudas de almacenes se resolvieron en la clarificación del
  Spec 001 (clarificaciones 5, 10 y 12).
