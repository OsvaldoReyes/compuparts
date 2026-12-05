import { NavLink } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import './Navbar.css';

// CP-22 · RF-07, RF-10 y RF-11.
// Muestra el nombre del usuario, las secciones que su rol puede usar y el botón
// «Cerrar sesión». El empleado NO ve «Usuarios» (RF-11). Las opciones de crear,
// editar y eliminar de cada pantalla las oculta cada página con `isAdmin` de
// useAuth() (RF-10); aquí solo se decide el menú.
const SECCIONES = [
  { to: '/almacenes', texto: 'Almacenes', soloAdmin: false },
  { to: '/productos', texto: 'Productos', soloAdmin: false },
  { to: '/usuarios', texto: 'Usuarios', soloAdmin: true },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  if (!user) return null;

  const visibles = SECCIONES.filter((seccion) => isAdmin || !seccion.soloAdmin);

  return (
    <header className="cp-navbar">
      <nav className="cp-navbar__nav" aria-label="Principal">
        <NavLink to="/" end className="cp-navbar__brand">
          CompuParts
        </NavLink>
        <ul className="cp-navbar__list">
          {visibles.map((seccion) => (
            <li key={seccion.to}>
              <NavLink
                to={seccion.to}
                className={({ isActive }) =>
                  `cp-navbar__link${isActive ? ' cp-navbar__link--active' : ''}`
                }
              >
                {seccion.texto}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="cp-navbar__user">
        <span className="cp-navbar__name">{user.name}</span>
        <span className="cp-navbar__role">{isAdmin ? 'Administrador' : 'Empleado'}</span>
        {/* RF-07: logout() borra el token de localStorage y del contexto y navega a /login. */}
        <button type="button" className="cp-btn" onClick={logout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
