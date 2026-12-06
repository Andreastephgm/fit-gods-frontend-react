import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  authFetch,
  getAuthToken,
  clearAuthToken,
  getCurrentUserMemory,
  setCurrentUserMemory,
  getGoalWeightMemory,
  setGoalWeightMemory
} from '../services/apiClient';
import { ConfirmModal } from '../components/fitAlert';
import '../styles/home.css';

const STORAGE_GOAL_KEY = 'fitGodsSessionGoalWeight';

const leerMetaSesion = () => {
  const memoria = getGoalWeightMemory();
  if (memoria !== null && memoria !== undefined && Number(memoria) > 0) {
    return Number(memoria);
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_GOAL_KEY);
    const num = Number(raw);
    if (raw !== null && !Number.isNaN(num) && num > 0) {
      setGoalWeightMemory(num);
      return num;
    }
  } catch {
    // Ignora si sessionStorage no está disponible
  }
  return null;
};

const calcularPorcentajeMeta = (pesoInicial, pesoActual, pesoMeta) => {
  const actual = Number(pesoActual);
  const meta = Number(pesoMeta);

  if (!meta || meta <= 0 || !actual || actual <= 0) {
    return { porcentaje: 0, alcanzada: false };
  }

  const inicio = pesoInicial && Number(pesoInicial) > 0 ? Number(pesoInicial) : actual;
  const distanciaTotal = Math.abs(meta - inicio);

  if (distanciaTotal === 0) {
    const alcanzada = actual === meta;
    return { porcentaje: alcanzada ? 100 : 0, alcanzada };
  }

  const esBajarPeso = meta < inicio;
  const alcanzada = esBajarPeso ? actual <= meta : actual >= meta;

  if (alcanzada) {
    return { porcentaje: 100, alcanzada: true };
  }

  const avanzado = esBajarPeso
    ? Math.max(0, inicio - actual)
    : Math.max(0, actual - inicio);

  const porcentaje = Math.min(99, Math.max(0, Math.round((avanzado / distanciaTotal) * 100)));
  return { porcentaje, alcanzada: false };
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

export const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const usuarioInicial = location.state?.user || getCurrentUserMemory() || null;
  const [usuario, setUsuario] = useState(usuarioInicial);
  const [userName, setUserName] = useState(
    usuarioInicial?.name || usuarioInicial?.nombre
      ? `Hola, ${usuarioInicial.name || usuarioInicial.nombre}`
      : 'Hola'
  );
  const [progreso, setProgreso] = useState(0);
  const [cargandoProgreso, setCargandoProgreso] = useState(true);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      navigate('/login');
      return;
    }

    const cargarDatos = async () => {
      try {
        let userActual = location.state?.user || getCurrentUserMemory() || null;

        if (!userActual?.id) {
          const emailToken = extraerEmailDeJwt(token);
          try {
            const resUsers = await authFetch('/api/users/all');
            if (resUsers.ok) {
              const listaUsers = await resUsers.json().catch(() => []);
              const usuariosArray = Array.isArray(listaUsers)
                ? listaUsers
                : (listaUsers?.content || listaUsers?.users || listaUsers?.data || []);

              const encontrado = emailToken
                ? usuariosArray.find(
                    (u) => u?.email && String(u.email).trim().toLowerCase() === emailToken
                  )
                : usuariosArray[0];

              if (encontrado) {
                userActual = encontrado;
                setCurrentUserMemory(encontrado);
              }
            }
          } catch (error) {
            console.error('Error al obtener usuario en Home:', error);
          }
        }

        if (userActual) {
          setUsuario(userActual);
          const nombre = userActual.name || userActual.nombre || userActual.email;
          if (nombre) {
            setUserName(`Hola, ${nombre}`);
          }
        }

        const idUsuario = userActual?.id;
        const endpointProgreso = idUsuario ? `/api/progress/user/${idUsuario}` : '/api/progress';

        const resProgreso = await authFetch(endpointProgreso);
        if (!resProgreso.ok) return;

        const data = await resProgreso.json().catch(() => null);
        const lista = Array.isArray(data)
          ? data
          : (data?.content || data?.registros || data?.progress || []);

        if (lista.length > 0) {
          const primer = lista[0];
          const ultimo = lista[lista.length - 1];

          const ultimoConMeta = [...lista]
            .reverse()
            .find((r) => Number(r.goalWeight) > 0);

          const metaBD = ultimoConMeta ? Number(ultimoConMeta.goalWeight) : null;
          if (metaBD) {
            setGoalWeightMemory(metaBD);
            try {
              sessionStorage.setItem(STORAGE_GOAL_KEY, String(metaBD));
            } catch {
              // Ignora si sessionStorage no está disponible
            }
          }

          const metaActiva = metaBD || leerMetaSesion();

          if (metaActiva) {
            const { porcentaje } = calcularPorcentajeMeta(
              primer?.weight,
              ultimo?.weight,
              metaActiva
            );
            setProgreso(porcentaje);
          } else {
            const valorAvance =
              typeof ultimo.advance === 'number'
                ? ultimo.advance
                : (typeof ultimo.avance === 'number' ? ultimo.avance : 0);
            setProgreso(valorAvance);
          }
        } else {
          setProgreso(0);
        }
      } catch {
        // Mantiene el valor actual si aún no hay datos o el endpoint está en ajuste
      } finally {
        setCargandoProgreso(false);
      }
    };

    cargarDatos();
  }, [location.state, navigate]);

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

  return (
    <>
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
        <div className="brand">
          <img src="/assets/logo.png" alt="Logo de FIT GODS" className="logo-image" />
          <span>FIT GODS</span>
        </div>
        <button
          id="logoutButton"
          type="button"
          className="logout-button"
          onClick={() => setConfirmLogoutOpen(true)}
        >
          Cerrar sesión
        </button>
      </header>

      <main className="home-container">
        <section className="welcome-section">
          <p className="welcome-small">BIENVENIDO DE NUEVO</p>
          <h1 id="userName">{userName}</h1>
          <p>Sigue trabajando para alcanzar tus objetivos.</p>
        </section>

        <section className="progress-summary">
          <div className="section-title">
            <h2>Tu progreso</h2>
            <Link to="/progress" state={{ user: usuario }}>Ver más</Link>
          </div>
          <div className="progress-card">
            <div className="progress-info">
              <span>Progreso semanal</span>
              <strong id="progressValue">{cargandoProgreso ? '...' : `${progreso}%`}</strong>
            </div>
            <div className="progress-bar">
              {!cargandoProgreso && (
                <div
                  id="progressBar"
                  className="progress-fill"
                  style={{ width: `${progreso}%` }}
                ></div>
              )}
            </div>
            <p>Continúa con tus entrenamientos para mejorar.</p>
          </div>
        </section>

        <section className="routines-section">
          <div className="section-title">
            <h2>Rutinas</h2>
            <Link to="/routines">Ver todas</Link>
          </div>
          <div className="routine-grid">
            <article className="routine-card">
              <div className="routine-image">
                <img src="/assets/piernas.png" alt="Entrenamiento de piernas" />
              </div>
              <div className="routine-content">
                <span className="routine-level">INTERMEDIO</span>
                <h3>Piernas y glúteos</h3>
                <p>Entrenamiento enfocado en tren inferior.</p>
                <Link to="/routines" className="routine-button">Ver rutina</Link>
              </div>
            </article>

            <article className="routine-card">
              <div className="routine-image">
                <img src="/assets/pecho.png" alt="Entrenamiento de pecho" />
              </div>
              <div className="routine-content">
                <span className="routine-level">PRINCIPIANTE</span>
                <h3>Tren superior</h3>
                <p>Rutina para trabajar el tren superior.</p>
                <Link to="/routines" className="routine-button">Ver rutina</Link>
              </div>
            </article>
          </div>
        </section>

        <section className="quick-actions">
          <h2>Accesos rápidos</h2>
          <div className="actions-grid">
            <Link to="/routines" className="action-card">
              <span className="action-icon">🏋️</span>
              <span>Mis rutinas</span>
            </Link>
            <Link to="/progress" state={{ user: usuario }} className="action-card">
              <span className="action-icon">📈</span>
              <span>Mi progreso</span>
            </Link>
            <Link to="/profile" state={{ user: usuario }} className="action-card">
              <span className="action-icon">👤</span>
              <span>Mi perfil</span>
            </Link>
          </div>
        </section>
      </main>

      <nav className="bottom-nav">
        <Link to="/home" className="nav-item active"><span>⌂</span><small>Inicio</small></Link>
        <Link to="/routines" className="nav-item"><span>🏋</span><small>Rutinas</small></Link>
        <Link to="/progress" className="nav-item"><span>📊</span><small>Progreso</small></Link>
        <Link to="/profile" className="nav-item"><span>👤</span><small>Perfil</small></Link>
      </nav>
    </>
  );
};