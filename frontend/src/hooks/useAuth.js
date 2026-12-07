import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

// CP-27. Expone { user, isAdmin, loading, login(email, password), logout() }.
export default function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  return ctx;
}
