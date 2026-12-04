import { Routes, Route, Navigate } from 'react-router-dom';
import DemoComponentes from './pages/DemoComponentes.jsx';
import ProductsPage from './pages/ProductsPage.jsx';

// Rutas base del proyecto (CP-18).
// Cada módulo reemplaza su marcador por su pantalla:
// /login → LoginPage (CP-27) · / → pantallas de cada módulo.
// /demo-componentes solo existe en modo desarrollo (CP-56).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>CompuParts · Inicio de sesión</h1>} />
      <Route path="/" element={<h1>CompuParts · Inicio</h1>} />
      <Route path="/productos" element={<ProductsPage />} />
      {import.meta.env.DEV && <Route path="/demo-componentes" element={<DemoComponentes />} />}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
