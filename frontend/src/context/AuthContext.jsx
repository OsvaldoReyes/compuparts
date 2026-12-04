import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client, { TOKEN_KEY, setSessionEndHandler } from '../api/client.js';

// CP-27 · RF-01, RF-06, RF-08.
// Guarda la sesión (token en localStorage y usuario en memoria).
// Al abrir la aplicación, si hay token, pregunta quién es con GET /auth/me:
// si responde bien deja al usuario; si responde 401 limpia el token (RF-08, RF-45).
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  // Mientras se comprueba el token guardado no se decide si hay sesión o no.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Cerrar sesión (la pantalla y el botón son de CP-22; aquí vive la lógica).
  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  // Cuando una respuesta 401 indica sesión terminada (RF-06).
  useEffect(() => {
    setSessionEndHandler((reason) => {
      clearSession();
      navigate('/login', {
        replace: true,
        state: reason === 'expired' ? { reason: 'expired' } : undefined,
      });
    });
    return () => setSessionEndHandler(null);
  }, [clearSession, navigate]);

  // Restaurar la sesión al abrir o recargar la aplicación.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    client
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) setUser(res.data.data.user);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // RF-01: correo y contraseña correctos → guarda el token y el usuario.
  // Si falla, el error de axios llega a quien llamó (LoginPage lo muestra).
  const login = useCallback(async (email, password) => {
    const res = await client.post('/auth/login', { email, password });
    const { token, user: loggedUser } = res.data.data;
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', loading, login, logout }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
