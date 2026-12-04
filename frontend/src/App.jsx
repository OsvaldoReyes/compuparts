import { Routes, Route, Navigate } from 'react-router-dom';
import DemoComponentes from './pages/DemoComponentes.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';

// Rutas base del proyecto (CP-18) con sesión (CP-27).
// /login es público. Todo lo demás va dentro de <ProtectedRoute> (RF-08);
// las pantallas solo para administrador van además dentro de <AdminRoute> (RF-11),
// que está en src/routes/AdminRoute.jsx.
// /demo-componentes solo existe en modo desarrollo (CP-56).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<h1>CompuParts · Inicio</h1>} />
      </Route>
      {import.meta.env.DEV && <Route path="/demo-componentes" element={<DemoComponentes />} />}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
