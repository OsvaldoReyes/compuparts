import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

// CP-27 · RF-11. Solo deja pasar al administrador; sin sesión va a /login y un
// empleado vuelve al inicio. Va dentro de ProtectedRoute:
// <Route element={<ProtectedRoute />}><Route element={<AdminRoute />}> ... </Route></Route>
export default function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return <p>Cargando…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
