import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { setAuthToken, setCurrentUserMemory } from '../services/apiClient';
import { ToastNotification } from '../components/fitAlert';
import '../styles/login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const correoLimpio = email.trim().toLowerCase();
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: correoLimpio,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showToast(
          data.message || 'El correo o la contraseña son incorrectos.',
          'error'
        );
        return;
      }

      const token = data.token || data.accessToken || data.jwt;
      if (token) {
        setAuthToken(token);
      }

      const usuarioActivo = data.user || data.usuario || data;
      if (usuarioActivo && typeof usuarioActivo === 'object') {
        setCurrentUserMemory(usuarioActivo);
      }

      const nombreSaludo =
        usuarioActivo?.name || usuarioActivo?.nombre || correoLimpio;

      showToast(`Bienvenido/a ${nombreSaludo}.`, 'success');

      setTimeout(() => {
        navigate('/home', { state: { user: usuarioActivo } });
      }, 900);
    } catch (error) {
      console.error('Error al conectar con el backend:', error);
      showToast(
        'No se pudo conectar con el servidor. Verifica que el backend esté activo.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <main className="login-container">
        <section className="login-card">
          <div className="logo-container">
            <img src="/assets/logo.png" alt="Logo de FIT GODS" className="logo-image" />
            <h1>FIT GODS</h1>
            <p className="slogan">SUPERA TUS LÍMITES</p>
          </div>

          <div className="login-content">
            <h2>Inicia sesión</h2>
            <p className="description">Bienvenido de vuelta, estás a un paso de tu mejor versión.</p>

            <form id="loginForm" onSubmit={handleSubmit}>
              <div className="input-group">
                <label htmlFor="email">Correo electrónico</label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ingresa tu correo"
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="password">Contraseña</label>
                <div className="password-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    required
                  />
                  <button
                    type="button"
                    id="togglePassword"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              <a href="#" className="forgot-password">¿Olvidaste tu contraseña?</a>

              <button type="submit" className="login-button" disabled={loading}>
                {loading ? 'INICIANDO SESIÓN...' : 'INICIAR SESIÓN'}
              </button>
            </form>

            <p className="register-text">
              ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
};