import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

// CP-27 · RF-08. Sin sesión redirige a /login.
// Uso en App.jsx: <Route element={<ProtectedRoute />}> ...rutas privadas... </Route>
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p>Cargando…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
