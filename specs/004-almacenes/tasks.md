# Tareas 004 · Módulo de almacenes · CompuParts

- **Ticket de Jira:** CP-90
- **Responsable:** Julio César López Miranda
- **Revisión cruzada:** Oscar Yael Ruiz García

Cada tarea se trabaja en su rama `feature/CP-<n>-<descripcion>`, con commits
que mencionan la clave de Jira y la tarea (por ejemplo `CP-58 T1: ...`), y se
integra a `master` mediante un Pull Request revisado (constitución nº 6).

## Tareas

- [ ] **T1: Modelo Warehouse.** Schema con `name` único sin distinguir
  mayúsculas, `location` y `description` opcional (Plan 004, sección 3).
  - Jira: **CP-58**
  - RF: RF-22, RF-23
  - Depende de: nada (el modelo `Product` de Oscar usa esta referencia)
  - Terminado cuando: el modelo rechaza «Norte» y « norte » como duplicados y
    exige nombre y ubicación; la prueba está en verde y Oscar aprobó la
    referencia `Product.warehouse` en el PR.

- [ ] **T2: API de consulta, alta y edición.** `GET /api/warehouses` con
  `productCount`, `GET /:id`, `POST` y `PUT`, con `verifyToken` y
  `requireRole('admin')`.
  - Jira: **CP-59**
  - RF: RF-22 a RF-25, RF-09, RF-41, RF-42
  - Depende de: T1 y los middlewares de Diego Joel
  - Terminado cuando: las pruebas de crear, duplicado, listar con conteo,
    editar, ID inexistente, empleado → 403 y sin token → 401 están en verde.

- [ ] **T3: Eliminación en cascada.** `DELETE /api/warehouses/:id?confirmCount=N`
  con transacción y verificación del número de productos (Plan 004,
  sección 5).
  - Jira: **CP-60**
  - RF: RF-26, RF-28, RF-47
  - Depende de: T2 y el modelo `Product` (Oscar)
  - Terminado cuando: las pruebas de almacén vacío, almacén con productos
    (solo se borran los suyos) y conteo distinto → 409 sin borrar nada están
    en verde con `MongoMemoryReplSet`.

- [ ] **T4: Pantalla de almacenes.** `WarehousesPage.jsx` con tabla, formulario
  de alta y edición, alertas de eliminación y vista de solo lectura para el
  empleado.
  - Jira: **CP-61**
  - RF: RF-10, RF-22 a RF-29, RF-47
  - Depende de: T2, T3 y los componentes comunes de Naomi
  - Terminado cuando: con el backend real, el administrador crea, edita,
    elimina un almacén vacío y uno con productos, y cancela sin cambios; el
    empleado solo consulta; la alerta se repite con el número nuevo si
    cambió.

- [ ] **T5: Pruebas integradas y evidencia.** Matriz RF → prueba del módulo,
  persistencia tras reiniciar, acentos y «ñ», navegadores y rendimiento con
  500 productos.
  - Jira: **CP-62**
  - RF: RF-22 a RF-29, RF-47, RF-40 y RNF
  - Depende de: T1 a T4
  - Terminado cuando: cada RF del módulo tiene una prueba en verde y la
    evidencia (capturas y tiempos) está enlazada en Jira.

## Trazabilidad RF → tarea

| RF | Tarea(s) | Jira |
|---|---|---|
| RF-22 | T1, T2, T4 | CP-58, CP-59, CP-61 |
| RF-23 | T1, T2 | CP-58, CP-59 |
| RF-24 | T2, T4 | CP-59, CP-61 |
| RF-25 | T2, T4 | CP-59, CP-61 |
| RF-26 | T3, T4 | CP-60, CP-61 |
| RF-27 | T4 | CP-61 |
| RF-28 | T3, T5 | CP-60, CP-62 |
| RF-29 | T4, T5 | CP-61, CP-62 |
| RF-47 | T3, T4, T5 | CP-60, CP-61, CP-62 |

## Pendiente de confirmar

Confirmar en Jira que el contenido de CP-58 a CP-62 coincide con T1 a T5 en
ese orden. Si alguna clave no coincide, corregir esta lista antes de
integrar el PR.
