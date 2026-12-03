import axios from 'axios';

// Cliente único de la API (plan 001 §2 y §5).
// Los interceptores de sesión se agregan en CP-27.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

export default client;
