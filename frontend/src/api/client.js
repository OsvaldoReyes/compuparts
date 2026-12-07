import axios from 'axios';

// Cliente único de la API (plan 001 §2 y §5) con los interceptores de sesión (CP-27).
export const TOKEN_KEY = 'compuparts_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Envío: el token se lee de localStorage en CADA petición, así cerrar sesión en
// otra pestaña se nota en la siguiente petición (plan 002 §6).
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AuthContext registra aquí qué hacer cuando la sesión termina (limpiar y volver a /login).
let onSessionEnd = null;
export function setSessionEndHandler(handler) {
  onSessionEnd = handler;
}

const CODIGOS_DE_SESION = ['TOKEN_EXPIRED', 'TOKEN_INVALID', 'AUTH_REQUIRED'];

// Respuestas 401 (plan 002 §6): la sesión se cierra y se vuelve a /login.
// El 401 del propio login (INVALID_CREDENTIALS) NO cierra nada: lo muestra LoginPage.
// Los 403 no cierran la sesión: el mensaje «No tienes permiso…» lo muestra quien llamó.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.error?.code;
    if (status === 401 && CODIGOS_DE_SESION.includes(code) && onSessionEnd) {
      onSessionEnd(code === 'TOKEN_EXPIRED' ? 'expired' : 'invalid');
    }
    return Promise.reject(error);
  },
);

export default client;
