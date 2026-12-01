# CompuParts — Inventario de componentes de PC por almacén

MVP web para que **CompuParts**, una tienda de componentes de PC, controle qué
productos tiene, cuántas piezas quedan y en qué almacén están.

## El problema
CompuParts guarda su mercancía en varios almacenes. Sin un registro central no
se sabe con certeza qué productos existen, cuántas piezas quedan ni dónde
están. Este sistema centraliza ese inventario, con acceso controlado por rol.

## Usuarios del sistema
| Rol | Qué puede hacer |
|---|---|
| **Administrador** | Gestionar (alta, consulta, edición y eliminación) usuarios, almacenes y productos. |
| **Empleado** | Solo consultar almacenes y productos. No puede modificar nada. |

No hay registro público: el administrador da de alta las cuentas. El sistema
incluye un administrador inicial que se crea durante la instalación.

## Alcance del MVP
- Inicio y cierre de sesión con JWT; la sesión expira a las 8 horas.
- CRUD de usuarios (solo administrador).
- CRUD de almacenes; al eliminar un almacén con productos se muestra una alerta
  y, si se confirma, se eliminan también sus productos.
- CRUD de productos; cada producto pertenece a un solo almacén. Incluye un
  filtro por almacén.
- Interfaz en español latinoamericano (es-MX), UTF-8.

## Fuera de alcance
Ventas, carrito, clientes y pedidos; registro público y recuperación de
contraseña; un producto en varios almacenes; historial de movimientos;
imágenes; reportes y gráficas; alertas de existencias bajas; despliegue en
producción.

El detalle completo está en [`specs/001-compuparts-mvp/spec.md`](specs/001-compuparts-mvp/spec.md).

## Tecnologías
- **Backend:** Node.js + Express + MongoDB (Mongoose), JWT, bcryptjs.
- **Frontend:** React + Vite, React Router, Axios.
- **Pruebas:** Vitest + Supertest.

## Estructura del repositorio
```
compuparts/
├── AGENTS.md                      # reglas para agentes de IA
├── CLAUDE.md                      # una línea: @AGENTS.md
├── README.md
├── docs/constitution.md           # principios innegociables
├── specs/001-compuparts-mvp/
│   ├── spec.md                    # QUÉ y POR QUÉ (RF-01 a RF-47)
│   ├── plan.md                    # CÓMO (arquitectura, modelos, API, JWT)
│   └── tasks.md                   # tareas trazables a Jira
├── .claude/skills/spec-generator/ # skill de la plantilla hello-sdd
├── .github/pull_request_template.md
├── .editorconfig                  # UTF-8 y estilo común (plan.md D12)
├── backend/                       # API Node.js + Express + MongoDB
└── frontend/                      # React + Vite
```

## Equipo y roles Scrum
| Integrante | Rol |
|---|---|
| [Nombre del profesor] | Product Owner |
| Diego Osvaldo Reyes Suárez | Scrum Master (administra Jira y GitHub) |
| Diego Joel Pineda Amaro | Desarrollador: backend base, autenticación y usuarios |
| Naomi Montserrat Barrón Martínez | Desarrolladora: frontend base, sesión e interfaz de usuarios |
| Julio César López Miranda | Desarrollador: módulo de almacenes |
| Oscar Yael Ruiz García | Desarrollador: módulo de productos |

## Metodología
- **Scrum:** Sprint 0 de preparación y especificación (26 de noviembre al 1 de
  diciembre de 2026) y Sprint 1 de desarrollo (2 al 10 de diciembre de 2026).
  Seguimiento en Jira.
- **SDD:** plantilla MoureDev hello-sdd (`habits-cli/specs/001-habits-mvp`).
  Flujo: constitución → spec → clarificación → plan → tareas → implementación.
- **Git:** rama `master` protegida; ramas `feature/CP-<n>-<descripcion>`;
  commits y PR con la clave de Jira (ej. `CP-12: login con JWT`).
- Grabación de la reunión de Sprint 0: https://youtu.be/YK0GTp0F_FY

## Enlaces del proyecto
- Repositorio: https://github.com/OsvaldoReyes/compuparts
- Jira (proyecto `CP`): https://tesch-team-4951.atlassian.net/browse/CP
- Cambio de alcance (tienda → inventario por almacén, MySQL → MongoDB): ticket `CP-46`

## Flujo de trabajo en GitHub
1. Actualizar `master` y crear una rama `feature/CP-<n>-<descripcion>`.
2. Commits pequeños con la clave de Jira: `CP-25: emitir JWT con expiración de 8 h`.
3. Abrir un Pull Request hacia `master` (usa la plantilla) y pedir revisión a otro integrante.
4. Integrar solo con el PR aprobado y las pruebas en verde (Definition of Done, `CP-80`).

## Instalación y ejecución
> Se completa durante el Sprint 1 con los pasos reales.

```bash
# Backend
cd backend
cp .env.example .env          # llenar MONGODB_URI, JWT_SECRET y ADMIN_*
npm install
npm run seed:admin            # crea el administrador inicial
npm run dev                   # http://localhost:4000
npm test

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```
