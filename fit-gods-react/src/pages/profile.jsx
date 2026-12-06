import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  authFetch,
  getAuthToken,
  clearAuthToken,
  getCurrentUserMemory,
  setCurrentUserMemory
} from '../services/apiClient';
import { ConfirmModal, ToastNotification } from '../components/fitAlert';
import '../styles/profile.css';

const STORAGE_GOAL_KEY = 'fitGodsSessionGoalWeight';

const datosIniciales = {
  id: null,
  name: '',
  surname: '',
  email: '',
  password: '',
  dateOfBirth: '',
  weight: '',
  height: '',
  objective: 'Ganar masa muscular'
};

const extraerEmailDeJwt = (token) => {
  try {
    if (!token) return null;
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return null;
    const base64Normal = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64Normal));
    return payload?.sub ? String(payload.sub).trim().toLowerCase() : null;
  } catch {
    return null;
  }
};

const normalizarUsuario = (raw = {}) => ({
  ...datosIniciales,
  ...raw,
  id: raw.id ?? datosIniciales.id,
  name: raw.name ?? raw.nombre ?? '',
  surname: raw.surname ?? raw.apellido ?? '',
  email: raw.email ?? raw.correo ?? '',
  password: raw.password ?? '',
  dateOfBirth: raw.dateOfBirth ? String(raw.dateOfBirth).split('T')[0] : '',
  weight: raw.weight ?? '',
  height: raw.height ?? '',
  objective: raw.objective ?? raw.objetive ?? raw.objetivo ?? datosIniciales.objective
});

export const Profile = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const usuarioInicial = location.state?.user || getCurrentUserMemory() || null;
  const [usuario, setUsuario] = useState(() =>
    usuarioInicial ? normalizarUsuario(usuarioInicial) : datosIniciales
  );
  const [saving, setSaving] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      navigate('/login');
      return;
    }

    const cargarPerfilYUltimoPeso = async () => {
      let actual = location.state?.user || getCurrentUserMemory() || null;

      if (actual) {
        const normalizado = normalizarUsuario(actual);
        setUsuario(normalizado);
        setCurrentUserMemory(normalizado);
      }

      const emailToken = extraerEmailDeJwt(token);

      try {
        const res = await authFetch('/api/users/all');
        if (res.ok) {
          const data = await res.json().catch(() => null);
          const lista = Array.isArray(data)
            ? data
            : (data?.content || data?.users || data?.data || []);

          const encontrado = actual?.id
            ? lista.find((u) => Number(u?.id) === Number(actual.id))
            : emailToken
              ? lista.find((u) => u?.email && String(u.email).trim().toLowerCase() === emailToken)
              : lista[0];

          if (encontrado) {
            actual = normalizarUsuario({ ...actual, ...encontrado });
            setUsuario(actual);
            setCurrentUserMemory(actual);
          }
        }

        const idUsuario = actual?.id;
        if (idUsuario) {
          const resProg = await authFetch(`/api/progress/user/${idUsuario}`);
          if (resProg.ok) {
            const progData = await resProg.json().catch(() => null);
            const registros = Array.isArray(progData)
              ? progData
              : (progData?.content || progData?.registros || progData?.progress || []);

            if (registros.length > 0) {
              const ultimo = registros[registros.length - 1];
              if (ultimo?.weight !== undefined && ultimo?.weight !== null && ultimo.weight !== '') {
                const conPesoActual = normalizarUsuario({
                  ...actual,
                  weight: Number(ultimo.weight)
                });
                setUsuario(conPesoActual);
                setCurrentUserMemory(conPesoActual);
              }
            }
          }
        }
      } catch (error) {
        if (error.message !== 'Sesión expirada o no autorizada.') {
          console.error('Error al cargar el perfil desde el backend:', error);
        }
      }
    };

    cargarPerfilYUltimoPeso();
  }, [location.state, navigate]);

  const handleChange = (e) => {
    const campo = e.target.id;
    if (!['name', 'surname', 'dateOfBirth', 'height', 'objective'].includes(campo)) {
      return;
    }

    setUsuario((prev) => ({
      ...prev,
      [campo]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailLimpio = (usuario.email || '').trim().toLowerCase();
    if (!usuario.name.trim() || !usuario.surname.trim() || !emailLimpio) {
      showToast('Completa los campos obligatorios.', 'warning');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      showToast('Inicia sesión para guardar cambios en tu cuenta.', 'error');
      navigate('/login');
      return;
    }

    const idUsuario = usuario.id;
    if (!idUsuario) {
      showToast('No se encontró el ID del usuario para actualizar el perfil.', 'error');
      return;
    }

    const payload = {
      id: Number(idUsuario),
      name: usuario.name.trim(),
      surname: usuario.surname.trim(),
      email: emailLimpio,
      password: usuario.password || null,
      dateOfBirth: usuario.dateOfBirth || null,
      weight: usuario.weight === '' ? null : Number(usuario.weight),
      height: usuario.height === '' ? null : Number(usuario.height),
      objective: usuario.objective
    };

    setSaving(true);
    try {
      const res = await authFetch(`/api/users/update/${idUsuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(
          data.message || data.error || 'No se pudieron guardar los cambios en el servidor.',
          'error'
        );
        return;
      }

      const actualizado = normalizarUsuario({
        ...usuario,
        ...payload,
        ...(data && typeof data === 'object' ? data : {}),
        weight: usuario.weight
      });

      setUsuario(actualizado);
      setCurrentUserMemory(actualizado);
      showToast('Los datos se actualizaron correctamente.', 'success');
    } catch (error) {
      if (error.message !== 'Sesión expirada o no autorizada.') {
        console.error('Error al sincronizar perfil:', error);
        showToast('No se pudo conectar con el servidor para guardar los cambios.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setConfirmLogoutOpen(true);
  };

  const confirmarCerrarSesion = () => {
    setConfirmLogoutOpen(false);
    clearAuthToken();
    try {
      sessionStorage.removeItem(STORAGE_GOAL_KEY);
    } catch {
      // Ignora si sessionStorage no está disponible
    }
    navigate('/login');
  };

  const nombreCompleto = `${usuario.name || ''} ${usuario.surname || ''}`.trim() || 'Usuario';

  return (
    <>
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <ConfirmModal
        open={confirmLogoutOpen}
        title="Cerrar sesión"
        message="¿Quieres cerrar sesión en FIT GODS?"
        confirmText="Cerrar sesión"
        cancelText="Cancelar"
        variant="primary"
        onConfirm={confirmarCerrarSesion}
        onCancel={() => setConfirmLogoutOpen(false)}
      />

      <header className="top-header">
        <Link to="/home" className="brand">
          <img src="/assets/logo.png" alt="Logo FIT GODS" className="header-logo" />
          <span>FIT GODS</span>
        </Link>
      </header>

      <main className="profile-container">
        <section className="page-intro">
          <span className="section-label">MI CUENTA</span>
          <h1>Mi perfil</h1>
          <p>Actualiza tu nombre, apellido, fecha de nacimiento, objetivo o estatura. El peso viene de tu progreso.</p>
        </section>

        <section className="profile-card">
          <div className="profile-avatar">👤</div>
          <div className="profile-main-info">
            <h2 id="profileName">{nombreCompleto}</h2>
            <p id="profileEmail">{usuario.email || 'Sin correo registrado'}</p>
          </div>
        </section>

        <section className="profile-section">
          <div className="section-heading">
            <h2>Información personal</h2>
            <span>Datos de tu cuenta</span>
          </div>

          <form id="profileForm" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="input-group">
                <label htmlFor="name">Nombre</label>
                <input type="text" id="name" value={usuario.name} onChange={handleChange} required />
              </div>
              <div className="input-group">
                <label htmlFor="surname">Apellido</label>
                <input type="text" id="surname" value={usuario.surname} onChange={handleChange} required />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="email">Correo electrónico (no editable)</label>
              <input
                type="email"
                id="email"
                value={usuario.email}
                readOnly
                disabled
              />
            </div>

            <div className="input-group">
              <label htmlFor="dateOfBirth">Fecha de nacimiento</label>
              <input type="date" id="dateOfBirth" value={usuario.dateOfBirth} onChange={handleChange} />
            </div>

            <div className="form-row">
              <div className="input-group">
                <label htmlFor="weight">Peso (kg) - desde Progreso</label>
                <input
                  type="number"
                  id="weight"
                  value={usuario.weight}
                  readOnly
                  disabled
                  step="0.1"
                />
              </div>
              <div className="input-group">
                <label htmlFor="height">Estatura (m)</label>
                <input type="number" id="height" value={usuario.height} onChange={handleChange} step="0.01" />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="objective">Objetivo</label>
              <select id="objective" value={usuario.objective} onChange={handleChange}>
                <option value="Perder peso">Perder peso</option>
                <option value="Ganar masa muscular">Ganar masa muscular</option>
                <option value="Mejorar condición física">Mejorar condición física</option>
                <option value="Mantener peso">Mantener peso</option>
              </select>
            </div>

            <button type="submit" className="save-button" disabled={saving}>
              {saving ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
            </button>
          </form>
        </section>

        <section className="options-section">
          <h2>Opciones</h2>
          <button id="logoutButton" type="button" className="option-button" onClick={handleLogout}>
            <span>↪</span>
            <div>
              <strong>Cerrar sesión</strong>
              <small>Salir de tu cuenta</small>
            </div>
          </button>
        </section>
      </main>

      <nav className="bottom-nav">
        <Link to="/home" className="nav-item"><span>⌂</span><small>Inicio</small></Link>
        <Link to="/routines" className="nav-item"><span>🏋</span><small>Rutinas</small></Link>
        <Link to="/progress" className="nav-item"><span>📊</span><small>Progreso</small></Link>
        <Link to="/profile" className="nav-item active"><span>👤</span><small>Perfil</small></Link>
      </nav>
    </>
  );
};