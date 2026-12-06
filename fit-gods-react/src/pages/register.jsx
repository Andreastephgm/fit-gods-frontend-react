import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { setAuthToken } from '../services/apiClient';
import { ToastNotification } from '../components/fitAlert';
import '../styles/register.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: '',
    password: '',
    dateOfBirth: '',
    weight: '',
    height: '',
    objetive: ''
  });

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const correoLimpio = formData.email.trim().toLowerCase();
    setLoading(true);

    const payload = {
      name: formData.name.trim(),
      surname: formData.surname.trim(),
      email: correoLimpio,
      password: formData.password,
      dateOfBirth: formData.dateOfBirth,
      weight: formData.weight === '' ? null : Number(formData.weight),
      height: formData.height === '' ? null : Number(formData.height),
      objetive: formData.objetive
    };

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showToast(
          data.message || 'No se pudo crear la cuenta. Revisa los datos ingresados.',
          'error'
        );
        return;
      }

      const token = data.token || data.accessToken || data.jwt;
      if (token) {
        setAuthToken(token);
      }

      showToast('Cuenta creada correctamente.', 'success');
      setTimeout(() => {
        navigate('/login');
      }, 900);
    } catch (error) {
      console.error('Error al registrar usuario:', error);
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

      <main className="register-container">
        <section className="register-card">
          <div className="logo-container">
            <img src="/assets/logo.png" alt="Logo de FIT GODS" className="logo-image" />
            <h1>FIT GODS</h1>
            <p className="slogan">SUPERA TUS LÍMITES</p>
          </div>

          <div className="register-content">
            <h2>Crear cuenta</h2>
            <p className="description">Regístrate y comienza a trabajar en tus objetivos.</p>

            <form id="registerForm" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="input-group">
                  <label htmlFor="name">Nombre</label>
                  <input type="text" id="name" value={formData.name} onChange={handleChange} placeholder="Tu nombre" required />
                </div>
                <div className="input-group">
                  <label htmlFor="surname">Apellido</label>
                  <input type="text" id="surname" value={formData.surname} onChange={handleChange} placeholder="Tu apellido" required />
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="email">Correo electrónico</label>
                <input type="email" id="email" value={formData.email} onChange={handleChange} placeholder="Ingresa tu correo" required />
              </div>

              <div className="input-group">
                <label htmlFor="password">Contraseña</label>
                <input type="password" id="password" value={formData.password} onChange={handleChange} placeholder="Crea una contraseña" minLength="6" required />
              </div>

              <div className="input-group">
                <label htmlFor="dateOfBirth">Fecha de nacimiento</label>
                <input type="date" id="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} required />
              </div>

              <div className="form-row">
                <div className="input-group">
                  <label htmlFor="weight">Peso (kg)</label>
                  <input type="number" id="weight" value={formData.weight} onChange={handleChange} placeholder="Ej. 60" min="1" max="300" step="0.1" required />
                </div>
                <div className="input-group">
                  <label htmlFor="height">Estatura (m)</label>
                  <input type="number" id="height" value={formData.height} onChange={handleChange} placeholder="Ej. 1.70" min="0.5" max="2.5" step="0.01" required />
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="objetive">Objetivo</label>
                <select id="objetive" value={formData.objetive} onChange={handleChange} required>
                  <option value="" disabled>Selecciona tu objetivo</option>
                  <option value="perder-peso">Perder peso</option>
                  <option value="ganar-musculo">Ganar masa muscular</option>
                  <option value="mantener">Mantenerme en forma</option>
                  <option value="resistencia">Mejorar resistencia</option>
                </select>
              </div>

              <button type="submit" className="register-button" disabled={loading}>
                {loading ? 'CREANDO CUENTA...' : 'CREAR CUENTA'}
              </button>
            </form>

            <p className="login-text">
              ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
};