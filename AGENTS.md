# AGENTS.md — CompuParts

## Proyecto
Sistema web de inventario para CompuParts, tienda de componentes de PC.
Gestiona usuarios (administrador y empleado), almacenes y los productos
asignados a cada almacén. MVP con CRUD y autenticación JWT.
- `backend/`  → API REST con Node.js + Express + MongoDB (Mongoose).
- `frontend/` → aplicación React creada con Vite que consume la API.

## Comandos
- Backend: `cd backend && npm install && npm run dev`
- Administrador inicial: `cd backend && npm run seed:admin`
- Pruebas backend (Vitest + Supertest): `cd backend && npm test`
- Frontend: `cd frontend && npm install && npm run dev`

## Estilo
- JavaScript moderno (ES Modules), `async/await`, sin callbacks anidados.
- Identificadores en inglés; mensajes al usuario en español.
- Respuestas de la API en JSON con códigos HTTP correctos (400, 401, 403,
  404, 409, 500).

## Reglas
- Lee `docs/constitution.md` y la spec activa en `specs/` antes de tocar código.
- No añadas dependencias ni cambies los modelos de datos sin actualizar
  antes `plan.md`.
- No modifiques archivos dentro de `specs/` salvo petición explícita.
- Nunca escribas secretos reales en el código ni en archivos versionados;
  usa variables de entorno y documenta la variable en `.env.example`.
- Implementa una sola tarea de `tasks.md` a la vez y detente al terminarla.

## Al terminar cualquier tarea
- Ejecuta `npm test` en `backend/` y confirma en tu respuesta que todo pasa.
- Marca la tarea en `tasks.md` e indica qué RF cubre.
