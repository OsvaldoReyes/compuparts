# Spec 005 · Módulo de productos y consulta del empleado · CompuParts

- **Ticket de Jira:** CP-91
- **Responsable:** Oscar Yael Ruiz García
- **Spec general de referencia:** Spec 001, MVP de CompuParts (inventario por almacén)
- **Estado:** Borrador, pendiente de aprobación del Product Owner

## 1. Problema y objetivo

CompuParts guarda componentes de PC en varios almacenes. Hace falta registrar cada producto en su almacén, con un SKU único y existencias válidas, y que el administrador pueda mantenerlo al día. Los empleados solo deben consultar, y poder filtrar por almacén.

Este módulo cubre la parte de productos del MVP: backend y frontend. Los números de requisito son los del Spec 001, para mantener la trazabilidad.

## 2. Usuarios

- **Administrador:** crea, consulta, edita y elimina productos.
- **Empleado:** consulta productos y los filtra por almacén. No puede modificar nada.

## 3. Historias de usuario

- **H5:** Como administrador quiero dar de alta, consultar, editar y eliminar productos asignados a un almacén para mantener el inventario al día.
- **H6 (parte de productos):** Como empleado quiero consultar los productos y filtrarlos por almacén para saber qué hay y dónde está, sin riesgo de modificar datos.

## 4. Requisitos funcionales de este módulo

Los criterios completos están en el Spec 001. Aquí se listan los que cubre este módulo.

- **RF-09:** SI un empleado solicita crear, editar o eliminar cualquier registro (incluso fuera de la interfaz), ENTONCES EL SISTEMA rechazará la operación como no autorizada.
- **RF-10:** MIENTRAS la sesión sea de un empleado, EL SISTEMA no mostrará opciones de crear, editar ni eliminar.
- **RF-30:** CUANDO el administrador registre un producto con nombre, SKU, categoría, marca, precio, existencias y almacén válidos, EL SISTEMA lo creará y lo confirmará.
- **RF-31:** SI el SKU ya existe (sin distinguir mayúsculas ni espacios exteriores), ENTONCES EL SISTEMA no creará el producto e informará del conflicto.
- **RF-32:** SI el precio no es mayor que 0, ENTONCES EL SISTEMA rechazará el producto indicando el campo inválido.
- **RF-33:** SI las existencias no son un número entero mayor o igual a 0, ENTONCES EL SISTEMA rechazará el producto indicando el campo inválido.
- **RF-34:** SI el almacén indicado no existe, ENTONCES EL SISTEMA rechazará el producto.
- **RF-35:** SI la categoría no pertenece a la lista permitida (Procesador, Tarjeta de video, Memoria RAM, Almacenamiento, Tarjeta madre, Fuente de poder, Gabinete, Periférico, Otro), ENTONCES EL SISTEMA rechazará el producto.
- **RF-36:** CUANDO cualquier usuario con sesión consulte los productos, EL SISTEMA mostrará cada uno con nombre, SKU, categoría, precio, existencias y nombre de su almacén.
- **RF-37:** CUANDO un usuario con sesión filtre los productos por almacén, EL SISTEMA mostrará solo los productos de ese almacén.
- **RF-38:** CUANDO el administrador edite un producto con datos válidos (incluido cambiarlo de almacén), EL SISTEMA guardará los cambios y los confirmará.
- **RF-39:** CUANDO el administrador confirme la eliminación de un producto, EL SISTEMA lo eliminará.

## 5. Reglas de negocio

- Cada producto pertenece a un solo almacén.
- El SKU es un identificador comercial único. No es el identificador interno de la base de datos.
- Un producto con cero existencias es válido: sigue en el catálogo.
- El nombre del almacén se obtiene de la relación con el almacén; no se guarda como texto en el producto.
- Los nombres de campo del modelo son `name`, `sku`, `category`, `brand`, `price`, `stock` y `warehouse`, igual que en el Spec 001. El texto de los requisitos se mantiene en español; los nombres técnicos van en inglés (ver plan 005, sección 3).

## 6. Requisitos no funcionales aplicables

- **Rendimiento:** cada operación responde en menos de 2 s con hasta 500 productos.
- **Codificación:** UTF-8; acentos y «ñ» se guardan y muestran sin alteración.
- **Idioma:** mensajes en español latinoamericano (es-MX).
- **Seguridad:** toda operación protegida pasa por la verificación de sesión y de rol definida en el Spec 001 (RF-04, RF-05, RF-06, RF-09).

## 7. Casos límite

- SKU duplicado con mayúsculas o espacios distintos → RF-31.
- Precio 0 o negativo, existencias negativas o decimales → RF-32, RF-33.
- Producto con almacén inexistente → RF-34.
- Empleado que llama a la API para crear, editar o eliminar → RF-09.
- Eliminar un almacén con productos elimina también sus productos → RF-28 (dependencia con el módulo de almacenes).
- Lista vacía de productos → el administrador ve un mensaje para registrar el primero; el empleado ve que no hay datos.

## 8. Fuera de alcance de este módulo

- Historial de movimientos o transferencias entre almacenes.
- Imágenes de productos.
- Alertas de existencias bajas.
- Un mismo producto en varios almacenes.

## 9. Dudas abiertas

1. **Edición con SKU duplicado.** RF-31 solo cubre la creación. Falta definir que al editar un producto no se pueda usar un SKU que ya existe.
2. **Formato de imagen.** Pendiente de definir, aunque las imágenes están fuera de alcance del MVP.
3. **Lista de categorías.** Confirmar con Joel que la lista del Spec 001 es la definitiva.
