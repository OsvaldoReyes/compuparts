# Tareas — Spec 001 · MVP de CompuParts

> Índice general de tareas del proyecto. Se generó a partir de `spec.md` y
> `plan.md` aprobados y del Sprint Backlog en Jira (proyecto **CP**).
> El detalle de cada tarea de desarrollo (criterio de terminado, dependencias,
> pruebas) vive en el `tasks.md` de su módulo; aquí se listan todas con su
> clave de Jira, responsable, requisitos que cubre y estado.

- **Scrum Master:** Diego Osvaldo Reyes Suárez
- **Sprint 0:** Preparación y especificación (26-nov al 1-dic-2026)
- **Sprint 1:** Desarrollo del MVP (2-dic al 10-dic-2026)
- **Sprint Goal:** entregar un MVP integrado en el que el administrador inicia
  sesión y gestiona usuarios, almacenes y productos y el empleado solo los
  consulta, comprobado con la demo de principio a fin y con las pruebas de
  RF-01 a RF-47 en verde.

Reglas (constitución nº 5 y 6): cada tarea tiene su clave de Jira; la rama y
los commits la mencionan; se integra a `develop` mediante Pull Request
revisado, y no está terminada con pruebas en rojo.

---

## Fase 0 · Preparación y especificación (Sprint 0)

| Tarea | Jira | Responsable | Estado |
| --- | --- | --- | --- |
| Analizar la guía de trabajo y evaluación | CP-71 | Osvaldo | [x] |
| Redactar constitution.md, AGENTS.md y CLAUDE.md | CP-73 | Osvaldo | [x] |
| Redactar spec.md del MVP (H1–H6, RF-01 a RF-47) | CP-74 | Osvaldo | [x] |
| Clarificación de requisitos: dudas 1 a 10 | CP-75 | Osvaldo | [x] |
| Reunión de Sprint 0: revisión de la spec con el equipo | CP-76 | Osvaldo | [x] |
| Clarificación del Sprint 0: RF-45, RF-46 y RF-47 | CP-77 | Osvaldo | [x] |
| Redactar plan.md (plan técnico) | CP-78 | Osvaldo | [x] |
| Definition of Done del equipo | CP-80 | Osvaldo | [x] |
| Crear repositorio GitHub y subir estructura SDD | CP-81 | Osvaldo | [x] |
| Base de datos de desarrollo en MongoDB Atlas | CP-99 | Osvaldo | [x] |
| Sprint Planning del Sprint 1 | CP-94 | Osvaldo | [x] |

## Fase 1 · SDD por módulo

| Módulo | Carpeta | Jira | Responsable | Estado |
| --- | --- | --- | --- | --- |
| Autenticación y usuarios | `specs/002-autenticacion-usuarios` | CP-88 | Diego Joel | [x] |
| Frontend base y usuarios | `specs/003-frontend-base-sesion` | CP-89 | Naomi | [x] |
| Almacenes | `specs/004-almacenes` | CP-90 | Julio César (con Ángel) | [x] |
| Productos | `specs/005-productos` | CP-91 | Oscar (con Mildred) | [x] |

## Fase 2 · Desarrollo (Sprint 1)

### Base del proyecto
- [x] **Backend base** · CP-19 · Diego Joel
- [x] **Frontend base** · CP-18 · Naomi

### H1 Iniciar sesión · CP-9 — detalle en `specs/002-autenticacion-usuarios/tasks.md`
- [x] Modelo User y admin inicial · CP-51 · RF-12, RF-17
- [x] Login con JWT · CP-25 · RF-01 a RF-03
- [x] Middlewares de seguridad · CP-26 · RF-04 a RF-06, RF-44 a RF-46
- [x] Pantalla de login · CP-27 · RF-01, RF-02, RF-06, RF-08
- [x] Pruebas de login · CP-52 · RF-01 a RF-06, RF-44 a RF-46

### H2 Cerrar sesión · CP-48 — detalle en `specs/002-autenticacion-usuarios/tasks.md`
- [x] Menú por rol y cerrar sesión · CP-22 · RF-07, RF-10, RF-11
- [x] Evidencia de cierre de sesión · CP-53 · RF-07, RF-08

### H3 Gestionar usuarios · CP-49 — detalle en `specs/003-frontend-base-sesion/tasks.md`
- [x] API de usuarios · CP-54 · RF-13 a RF-21, RF-42
- [x] Pruebas de usuarios · CP-55 · RF-11 a RF-21
- [x] Componentes comunes de avisos y errores · CP-56 · RF-41, RF-43
- [x] Pantalla de usuarios · CP-57 · RF-11, RF-13 a RF-21

### H4 Gestionar almacenes · CP-50 — detalle en `specs/004-almacenes/tasks.md`
- [x] Modelo Warehouse · CP-58 · RF-22, RF-23
- [x] API de almacenes · CP-59 · RF-22 a RF-25, RF-42
- [x] Borrado en cascada · CP-60 · RF-26 a RF-28, RF-47
- [x] Pantalla de almacenes · CP-61 · RF-24 a RF-29, RF-47
- [x] Pruebas de almacenes · CP-62 · RF-22 a RF-29, RF-47

### H5 Gestionar productos · CP-16 — detalle en `specs/005-productos/tasks.md`
- [x] Modelo Product · CP-63 · RF-30 a RF-35
- [x] API de productos · CP-39 · RF-30 a RF-39, RF-42
- [x] Pantalla de productos · CP-41 · RF-30 a RF-39
- [x] Pruebas de productos · CP-64 · RF-30 a RF-39
- [x] Filtro por almacén · CP-65 · RF-37

### H6 Consultar inventario (empleado) · CP-12 — detalle en `specs/005-productos/tasks.md`
- [x] Vista de solo consulta del empleado · CP-66 · RF-09, RF-10
- [x] Evidencia con ambos roles · CP-67 · RF-09, RF-10, RF-24, RF-36, RF-37

## Fase 3 · Integración, pruebas y cierre

- [x] Persistencia y prueba con 500 productos · CP-68 · RF-40 · Julio César
- [x] Revisión en Chrome, Edge y Firefox · CP-44 · RNF · Naomi
- [ ] Revisión de integración 1 · login real y operación protegida · CP-69 · Osvaldo
- [ ] Revisión de integración 2 · flujo completo · CP-70 · Osvaldo
- [ ] Casos límite y matriz de pruebas · CP-43 · RF-01 a RF-47 · Osvaldo
- [ ] README final · CP-45 · Osvaldo
- [ ] Integrar `develop` en `master` y Sprint Review

## Fuera de alcance (backlog para siguientes versiones)

CP-83 Recuperación de contraseña · CP-84 Alertas de existencias bajas ·
CP-85 Historial de movimientos · CP-86 Imágenes de productos ·
CP-87 Reportes de inventario.
