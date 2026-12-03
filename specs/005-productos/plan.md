# Plan 005 · Módulo de productos · CompuParts

- **Ticket de Jira:** CP-91
- **Responsable:** Oscar Yael Ruiz García
- **Estado:** Borrador. El stack ya está confirmado; faltan las decisiones de la tabla siguiente.

## 1. Decisiones del equipo

| Tema | Decisión | Responsable |
|---|---|---|
| Stack general | Confirmado: backend en Node.js + Express + MongoDB con Mongoose; frontend en React + Vite. Confirmado por Osvaldo Reyes el 2 de diciembre de 2026. | Osvaldo Reyes |
| Almacenamiento del token en el navegador | Por definir en este plan | Diego Joel |
| Identificador de almacén en el producto | Referencia al identificador interno del almacén (acordado con Julio) | Julio y Oscar |

Este plan se completa cuando el stack esté confirmado.

## 2. Arquitectura del módulo

- **Backend:** rutas REST bajo `/api/productos`, con validación en el servidor y middleware de sesión y rol aplicado por Diego Joel.
- **Frontend:** pantallas de listado, formulario de alta y edición, y confirmación de eliminación. El empleado ve solo el listado y el filtro.
- **Contrato de respuestas:** acordado con Diego Joel antes de implementar. Los errores de validación indican el campo que falla (RF-41).

## 3. Modelo de datos: Product

Archivo: `backend/src/models/Product.js`. Los nombres de campo son los del Spec 001 (plan 001, sección de modelos).

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | texto | obligatorio, `trim`, entre 2 y 120 caracteres |
| `sku` | texto | obligatorio, único, `trim` y `uppercase` (RF-31) |
| `category` | enumeración | una de las nueve categorías permitidas (RF-35) |
| `brand` | texto | obligatorio, `trim`, entre 1 y 60 caracteres |
| `price` | número | mayor que 0 (RF-32) |
| `stock` | entero | mayor o igual a 0 (RF-33) |
| `warehouse` | referencia `ObjectId` a `'Warehouse'` | obligatorio, con índice; que exista se valida en el controlador (RF-34) |

Relación: cada producto pertenece a un solo almacén. Al eliminar un almacén, sus productos se eliminan en cascada (RF-28, módulo de almacenes de Julio).

## 4. Endpoints

| Método | Ruta | Acceso | Requisitos |
|---|---|---|---|
| GET | `/api/productos` | Administrador y empleado | RF-36; filtro opcional `?almacen=<id>` (RF-37) |
| POST | `/api/productos` | Solo administrador | RF-30 a RF-35 |
| PUT | `/api/productos/:id` | Solo administrador | RF-38 |
| DELETE | `/api/productos/:id` | Solo administrador | RF-39 |

Cualquier ruta protegida que reciba una solicitud de empleado para crear, editar o eliminar debe responder como no autorizada (RF-09).

## 5. Dependencias con otros módulos

- **Autenticación y roles (Diego Joel):** la verificación de sesión y rol que usan estas rutas.
- **Almacenes (Julio):** el identificador de almacén y la eliminación en cascada.
- **Interfaz común (Naomi):** formularios, mensajes y componentes compartidos.

## 6. Pruebas previstas

- Crear un producto válido y confirmar que aparece en el listado.
- Intentar crear con SKU repetido, precio 0, existencias negativas o decimales, categoría no permitida y almacén inexistente.
- Editar un producto y cambiarlo de almacén.
- Eliminar un producto y confirmar que ya no aparece.
- Iniciar sesión como empleado: listar y filtrar sí, crear o editar no.
- Llamar a la API directamente como empleado para crear: rechazado.
- Medir que cada operación responda en menos de 2 s con 500 productos.

## 7. Riesgos

- Si el stack cambia después de escribir este plan, habrá que actualizar la sección 2 y la 4.
- Si el contrato de la API cambia, afecta a Naomi y a Diego Joel.
