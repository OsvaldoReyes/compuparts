# Evidencia 004 · Módulo de almacenes · CompuParts

- **Ticket de Jira:** CP-62 (T5 de `tasks.md`)
- **Responsable:** Julio César López Miranda
- **Cómo correr las pruebas:** `cd backend` y `npm test`

## Matriz RF → prueba

Cada requisito del módulo tiene al menos una prueba automática en verde.
RF-27 y RF-29 son de la pantalla (CP-61): la parte del servidor se prueba aquí
y la parte visual se demuestra con las capturas de CP-61.

| RF | Qué se comprueba | Archivo de prueba | Jira |
|---|---|---|---|
| RF-22 | Se crea un almacén con nombre y ubicación; longitudes; acentos y «ñ» | `warehouses.test.js`, `warehouses.api.test.js`, `warehouses.flow.test.js` | CP-58, CP-59 |
| RF-23 | «Norte», « norte » y «NORTE» son el mismo nombre → 409 `DUPLICATE_WAREHOUSE`; índice único con collation `es` | `warehouses.test.js`, `warehouses.api.test.js`, `warehouses.flow.test.js` | CP-58, CP-59 |
| RF-24 | La lista y el detalle traen `productCount`; el empleado también consulta | `warehouses.api.test.js`, `warehouses.flow.test.js` | CP-59 |
| RF-25 | Al editar, los productos siguen asociados | `warehouses.api.test.js`, `warehouses.flow.test.js` | CP-59 |
| RF-26 | Un almacén vacío se elimina con `confirmCount=0` | `warehouses.delete.test.js`, `warehouses.flow.test.js` | CP-60 |
| RF-27 | La alerta se arma con el `productCount` del almacén (API); el texto de la alerta se ve en la pantalla | `warehouses.flow.test.js` + capturas de CP-61 | CP-61 |
| RF-28 | Se eliminan el almacén y solo sus productos, en una transacción (todo o nada) | `warehouses.delete.test.js`, `warehouses.flow.test.js` | CP-60 |
| RF-29 | Cancelar no envía petición (pantalla); un `DELETE` sin confirmación no borra nada (API) | `warehouses.delete.test.js`, `warehouses.flow.test.js` + capturas de CP-61 | CP-61 |
| RF-47 | Si el número cambió (se agregaron o quitaron productos), no se borra nada y llega el número actual | `warehouses.delete.test.js`, `warehouses.flow.test.js` | CP-60 |

## Requisitos de apoyo

| RF | Qué se comprueba | Archivo de prueba |
|---|---|---|
| RF-04 | Sin sesión → 401 | `warehouses.api.test.js`, `warehouses.delete.test.js` |
| RF-09 | El empleado no crea, edita ni elimina → 403 | `warehouses.api.test.js`, `warehouses.delete.test.js`, `warehouses.flow.test.js` |
| RF-41 | Datos inválidos → 400 con el campo | `warehouses.api.test.js`, `warehouses.delete.test.js` |
| RF-42 | Almacén inexistente o id mal formado → 404 | `warehouses.api.test.js`, `warehouses.delete.test.js` |

## Archivos de prueba del módulo

| Archivo | Pruebas | Tarea |
|---|---|---|
| `backend/tests/warehouses.test.js` | 14 | CP-58 · modelo |
| `backend/tests/warehouses.api.test.js` | 18 | CP-59 · API de consulta, alta y edición |
| `backend/tests/warehouses.delete.test.js` | 15 | CP-60 · borrado en cascada |
| `backend/tests/warehouses.flow.test.js` | 6 | CP-62 · flujos completos con productos |
| `backend/tests/performance.test.js` | 8 | CP-68 · 500 productos, tiempos y persistencia |

## CP-68 · Persistencia y rendimiento (RF-40 y RNF < 2 s)

| Qué | Cómo se comprueba |
|---|---|
| 500 productos de prueba en 5 almacenes | `npm run seed:products` (`scripts/seed-products.js`) |
| Cada operación tarda menos de 2 s | `npm run perf:products` contra la API real y `tests/performance.test.js` |
| Los datos siguen al reiniciar (RF-40) | `npm run seed:products -- --count` antes y después de reiniciar, y `tests/performance.test.js` |
| Borrar solo los datos de prueba | `npm run seed:products -- --clean` |

## Evidencia en Jira

- CP-58: capturas del modelo y del índice en Atlas.
- CP-59: capturas de Postman y de `npm test`.
- CP-60: captura de `npm test` (158 de 158) y PR #24.
- CP-61: capturas de la pantalla (crear, duplicado, editar, eliminar vacío,
  eliminar con productos y cancelar).
- CP-62: captura de `npm test` con todas las pruebas en verde.
- CP-68: tabla de tiempos, captura de Postman con 500 productos y capturas
  antes y después de reiniciar.
