import { Routes, Route, Navigate } from 'react-router-dom';
import DemoComponentes from './pages/DemoComponentes.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import UsersPage from './pages/UsersPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import WarehousesPage from './pages/WarehousesPage.jsx';

// Rutas base del proyecto (CP-18) con sesión (CP-27) y menú por rol (CP-22).
// /login es público. Todo lo demás va dentro de <ProtectedRoute> (RF-08) y de
// <AppLayout>, que pone el menú arriba. Las pantallas solo para administrador van
// además dentro de <AdminRoute> (RF-11), en src/routes/AdminRoute.jsx.
// /demo-componentes solo existe en modo desarrollo (CP-56).
// /productos (CP-41) y /almacenes (CP-61) requieren sesión y usan el menú de AppLayout.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<h1>CompuParts · Inicio</h1>} />
          <Route path="/almacenes" element={<WarehousesPage />} />
          <Route path="/productos" element={<ProductsPage />} />
          {/* CP-57 · RF-11: solo el administrador entra a /usuarios. */}
          <Route element={<AdminRoute />}>
            <Route path="/usuarios" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>
      {import.meta.env.DEV && <Route path="/demo-componentes" element={<DemoComponentes />} />}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}