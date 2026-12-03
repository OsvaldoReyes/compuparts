# Tareas 005 · Módulo de productos · CompuParts

- **Ticket de Jira:** CP-91
- **Responsable:** Oscar Yael Ruiz García

Cada tarea tiene su condición de terminado. Las referencias a Jira están marcadas como pendientes hasta confirmar qué ticket corresponde a cada una.

## Tareas de backend

- **T-01: Modelo Product.** Crear `backend/src/models/Product.js` con los campos de la sección 3 del plan.
  - Jira: pendiente
  - Terminado cuando: el modelo rechaza un SKU repetido sin importar mayúsculas ni espacios, precio 0, existencias negativas o decimales, y una categoría no permitida (RF-31 a RF-33, RF-35).

- **T-02: Alta de producto.** Ruta POST con validación de campos y referencia a almacén existente.
  - Jira: pendiente
  - Terminado cuando: un administrador crea un producto válido y recibe confirmación (RF-30); un almacén inexistente se rechaza (RF-34).

- **T-03: Listado y filtro.** Ruta GET con filtro opcional por almacén.
  - Jira: pendiente
  - Terminado cuando: el listado muestra nombre, SKU, categoría, precio, existencias y nombre del almacén (RF-36); con `?almacen=` solo devuelve los de ese almacén (RF-37).

- **T-04: Edición de producto.** Ruta PUT que permite cambiar de almacén.
  - Jira: pendiente
  - Terminado cuando: un cambio válido se guarda (RF-38); un SKU que ya existe en otro producto se rechaza.

- **T-05: Eliminación de producto.** Ruta DELETE.
  - Jira: pendiente
  - Terminado cuando: al confirmar, el producto deja de aparecer en el listado (RF-39).

- **T-06: Permisos en rutas de productos.** Aplicar la verificación de rol a POST, PUT y DELETE, usando el middleware de Diego Joel.
  - Jira: pendiente
  - Terminado cuando: una solicitud de empleado a estas rutas responde como no autorizada (RF-09).

## Tareas de frontend

- **T-07: Listado de productos para empleado.** Pantalla de consulta con filtro por almacén, sin botones de creación, edición ni eliminación.
  - Jira: pendiente
  - Terminado cuando: el empleado ve el listado y el filtro, y no ve opciones de modificar (RF-10, RF-36, RF-37).

- **T-08: Pantalla de administración de productos.** Alta, edición y eliminación con confirmación.
  - Jira: pendiente
  - Terminado cuando: el administrador puede crear, editar y eliminar desde la interfaz, y los errores de la API se muestran con el campo que falla (RF-41).

## Pruebas

- **T-09: Pruebas de alta y validaciones.** Cubrir RF-30 a RF-35 en `backend/tests/products.test.js`.
  - Jira: pendiente
  - Terminado cuando: cada caso de rechazo está probado y en verde.

- **T-10: Pruebas de consulta y filtro.** Cubrir RF-36 y RF-37, y el caso de lista vacía.
  - Jira: pendiente
  - Terminado cuando: las pruebas pasan para administrador y empleado.

- **T-11: Pruebas de edición, eliminación y permisos.** Cubrir RF-38, RF-39, RF-09 y RF-10.
  - Jira: pendiente
  - Terminado cuando: un empleado que llama a la API directamente recibe rechazo, y las pruebas de edición y eliminación pasan.

- **T-12: Prueba de rendimiento.** Medir operaciones con 500 productos.
  - Jira: pendiente
  - Terminado cuando: cada operación responde en menos de 2 s.

## Pendiente de confirmar con el equipo

Las referencias de Jira de la tarea CP-91 son CP-39, CP-41, CP-63, CP-64, CP-65, CP-67 y CP-68. Hay que confirmar qué corresponde a cada tarea de esta lista antes de completar la columna de Jira.
