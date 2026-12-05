import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

// CP-22. Marco de las pantallas con sesión: menú arriba y la pantalla debajo.
// Va dentro de <ProtectedRoute>, así el menú solo aparece con sesión iniciada.
export default function AppLayout() {
  return (
    <>
      <Navbar />
      <main style={{ padding: '16px 20px' }}>
        <Outlet />
      </main>
    </>
  );
}
