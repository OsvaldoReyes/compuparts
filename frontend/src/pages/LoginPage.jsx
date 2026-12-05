import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorMessage, FormField } from '../components';
import useAuth from '../hooks/useAuth.js';
import './LoginPage.css';

// CP-27 · RF-01 y RF-02. Pantalla de inicio de sesión.
// Credenciales incorrectas → «Correo o contraseña incorrectos» (mensaje de la API, igual
// para correo inexistente y contraseña incorrecta). Sesión expirada → «Tu sesión expiró» (RF-06).
export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  const expired = location.state?.reason === 'expired';

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <main className="login">
      <form className="login__card" onSubmit={handleSubmit} noValidate>
        <h1 className="login__title">CompuParts</h1>
        <p className="login__subtitle">Inicia sesión</p>

        {expired && !error && (
          <p className="login__notice" role="status">
            Tu sesión expiró
          </p>
        )}
        <ErrorMessage error={error} />

        <FormField
          label="Correo"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />
        <FormField
          label="Contraseña"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <button type="submit" className="cp-btn login__submit" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
