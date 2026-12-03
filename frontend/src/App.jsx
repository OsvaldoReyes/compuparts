import { Routes, Route, Navigate } from 'react-router-dom';

// Rutas base del proyecto (CP-18).
// Cada módulo reemplaza su marcador por su pantalla:
// /login → LoginPage (CP-27) · / → pantallas de cada módulo.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>CompuParts · Inicio de sesión</h1>} />
      <Route path="/" element={<h1>CompuParts · Inicio</h1>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
