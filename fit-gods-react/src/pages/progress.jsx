import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ToastNotification } from '../components/fitAlert';
import {
  authFetch,
  getAuthToken,
  getCurrentUserMemory,
  setCurrentUserMemory,
  getGoalWeightMemory,
  setGoalWeightMemory
} from '../services/apiClient';
import '../styles/progress.css';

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
  return '';
};

const guardarMetaSesion = (valor) => {
  if (valor === null || valor === undefined || valor === '') {
    setGoalWeightMemory(null);
    try {
      sessionStorage.removeItem(STORAGE_GOAL_KEY);
    } catch {
      // Ignora si sessionStorage no está disponible
    }
    return;
  }
  const num = Number(valor);
  if (!Number.isNaN(num) && num > 0) {
    setGoalWeightMemory(num);
    try {
      sessionStorage.setItem(STORAGE_GOAL_KEY, String(num));
    } catch {
      // Ignora si sessionStorage no está disponible
    }
  }
};

const normalizarRegistro = (reg) => ({
  id: reg.idProgress ?? reg.id ?? `${reg.date ?? ''}-${Date.now()}-${Math.random()}`,
  date: reg.date ?? '',
  weight: Number(reg.weight ?? 0),
  goalWeight:
    reg.goalWeight !== null && reg.goalWeight !== undefined ? Number(reg.goalWeight) : null,
  advance: Number(reg.advance ?? 0),
  notes: reg.notes ?? reg.comments ?? ''
});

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

export const Progress = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState(null);
  const usuarioInicial = location.state?.user || getCurrentUserMemory() || null;

  const [usuario, setUsuario] = useState(usuarioInicial);
  const [userId, setUserId] = useState(usuarioInicial?.id ?? null);
  const [registros, setRegistros] = useState([]);
  const [goalWeight, setGoalWeight] = useState(() => leerMetaSesion());
  const [goalInput, setGoalInput] = useState('');
  const [newGoalInput, setNewGoalInput] = useState('');

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  const resolverUsuarioActual = async () => {
    const enMemoria = getCurrentUserMemory();
    if (enMemoria?.id) {
      setUsuario(enMemoria);
      setUserId(enMemoria.id);
      return enMemoria;
    }

    if (usuario?.id) {
      return usuario;
    }

    const token = getAuthToken();
    if (!token) return null;

    const emailToken = extraerEmailDeJwt(token);

    try {
      const res = await authFetch('/api/users/all');
      if (!res.ok) return null;

      const listaUsuarios = await res.json().catch(() => []);
      if (!Array.isArray(listaUsuarios)) return null;

      const encontrado = emailToken
        ? listaUsuarios.find(
            (u) => u?.email && String(u.email).trim().toLowerCase() === emailToken
          )
        : listaUsuarios[0];

      if (encontrado?.id) {
        setUsuario(encontrado);
        setUserId(encontrado.id);
        setCurrentUserMemory(encontrado);
        return encontrado;
      }
    } catch (error) {
      showToast(
          data.message || 'Error al cargar datos del usuario:',
          'error'
        );
    }

    return null;
  };

  const cargarProgreso = async (idResuelto) => {
    if (!idResuelto) return;

    try {
      const res = await authFetch(`/api/progress/user/${idResuelto}`);
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        console.error('Error al obtener el progreso:', data);
        return;
      }

      const lista = Array.isArray(data)
        ? data
        : (data?.content || data?.registros || data?.progress || []);

      const normalizados = lista.map(normalizarRegistro);
      setRegistros(normalizados);

      const ultimoConMeta = [...normalizados]
        .reverse()
        .find((r) => Number(r.goalWeight) > 0);
      if (ultimoConMeta) {
        const metaBD = Number(ultimoConMeta.goalWeight);
        setGoalWeight(metaBD);
        guardarMetaSesion(metaBD);
      }
    } catch (error) {
      console.error('Error de red al cargar progreso:', error);
    }
  };

  useEffect(() => {
    const inicializarDatos = async () => {
      const token = getAuthToken();
      if (!token) {
        navigate('/login');
        return;
      }

      const metaGuardada = leerMetaSesion();
      if (metaGuardada !== '') {
        setGoalWeight(metaGuardada);
      }

      const userResuelto = await resolverUsuarioActual();
      const idFinal = userResuelto?.id ?? userId;
      if (idFinal) {
        await cargarProgreso(idFinal);
      }
    };

    inicializarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const handleGuardarMeta = (e) => {
    e.preventDefault();
    const valor = Number(goalInput);
    if (!valor || valor <= 0 || valor > 300) {
      showToast(
          data.message || 'Ingresa una meta de peso válida (kg).',
          'error'
        );
      return;
    }
    setGoalWeight(valor);
    guardarMetaSesion(valor);
    setGoalInput('');
  };

  const handleEstablecerNuevaMeta = (e) => {
    e.preventDefault();
    const valor = Number(newGoalInput);
    if (!valor || valor <= 0 || valor > 300) {
      showToast(
          data.message || 'Ingresa una nueva meta de peso válida (kg).',
          'error'
        );
      return;
    }
    setGoalWeight(valor);
    guardarMetaSesion(valor);
    setNewGoalInput('');
  };

  const primerRegistro = registros[0] || null;
  const ultimoRegistro = registros[registros.length - 1] || { weight: 0, advance: 0 };

  const metaActiva = Number(goalWeight) > 0;
  const { porcentaje: avanceCalculado, alcanzada: metaAlcanzada } = metaActiva
    ? calcularPorcentajeMeta(primerRegistro?.weight, ultimoRegistro.weight, goalWeight)
    : { porcentaje: ultimoRegistro.advance || 0, alcanzada: false };

  const registrosConAvance = registros.map((reg) => {
    if (!metaActiva) return reg;
    const { porcentaje } = calcularPorcentajeMeta(primerRegistro?.weight, reg.weight, goalWeight);
    return { ...reg, advance: porcentaje };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (date === '' || weight === '') {
      showToast('Completa la fecha y el peso.', 'error');
      return;
    }

    const pesoNum = Number(weight);
    if (pesoNum <= 0 || pesoNum > 300) {
      showToast('Ingresa un peso válido.', 'error');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      showToast('Inicia sesión para guardar tu progreso.', 'error');
      navigate('/login');
      return;
    }

    const userResuelto = await resolverUsuarioActual();
    const idUsuarioFinal = userResuelto?.id ?? userId;
    if (!idUsuarioFinal) {
      showToast('No se pudo obtener el ID del usuario actual.', 'error');
      return;
    }

    const pesoInicialRef = primerRegistro?.weight || pesoNum;
    const { porcentaje: advanceCalculado } = metaActiva
      ? calcularPorcentajeMeta(pesoInicialRef, pesoNum, goalWeight)
      : { porcentaje: 0 };

    const nuevoRegistro = {
      date,
      weight: pesoNum,
      goalWeight: metaActiva ? Number(goalWeight) : null,
      advance: advanceCalculado,
      notes: notes.trim(),
      user: { id: Number(idUsuarioFinal) }
    };

    setLoading(true);
    try {
      const res = await authFetch('/api/progress/new', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoRegistro),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        console.error('Error al guardar progreso:', data);
        showToast(data.message || data.error || 'No se pudo guardar el registro en el servidor.', 'error');
        return;
      }

      await cargarProgreso(idUsuarioFinal);

      const usuarioActual = getCurrentUserMemory() || usuario;
      if (usuarioActual) {
        const usuarioConPeso = { ...usuarioActual, weight: pesoNum };
        setUsuario(usuarioConPeso);
        setCurrentUserMemory(usuarioConPeso);
      }

      setWeight('');
      setNotes('');
      setDate(new Date().toISOString().split('T')[0]);

      showToast('Registro guardado correctamente.', 'success');
    } catch (error) {
      console.error('Error al guardar progreso:', error);
      showToast('No se pudo conectar con el servidor para guardar el registro.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const nombreUsuario = usuario?.name || usuario?.nombre || 'Usuario';

  return (
    <>
      <header className="top-header">
        <Link to="/home" className="brand">
          <img src="/assets/logo.png" alt="Logo FIT GODS" className="header-logo" />
          <span>FIT GODS</span>
        </Link>
      </header>

      <main className="progress-container">
        <section className="page-intro">
          <span className="section-label">SEGUIMIENTO · {nombreUsuario}</span>
          <h1>Mi progreso</h1>
          <p>Define tu meta de peso, registra tus avances y mide tu porcentaje.</p>
        </section>

        <section className="goal-section">
          <h2>Meta de peso</h2>
          {!metaActiva ? (
            <form onSubmit={handleGuardarMeta} className="goal-form">
              <div className="input-group">
                <label htmlFor="goalWeight">Peso meta (kg)</label>
                <input
                  type="number"
                  id="goalWeight"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="Ej. 62"
                  min="1"
                  max="300"
                  step="0.1"
                  required
                />
              </div>
              <button type="submit" className="save-button">
                GUARDAR META
              </button>
            </form>
          ) : (
            <div className="goal-summary">
              <p>
                Meta actual: <strong>{goalWeight} kg</strong> · Peso registrado:{' '}
                <strong>{ultimoRegistro.weight} kg</strong>
              </p>

              {metaAlcanzada && (
                <div className="goal-achieved-box">
                  <h3>¡Meta alcanzada!</h3>
                  <p>Llegaste a tu objetivo de {goalWeight} kg. Establece una meta nueva:</p>
                  <form onSubmit={handleEstablecerNuevaMeta} className="goal-form">
                    <div className="input-group">
                      <label htmlFor="newGoalWeight">Nueva meta de peso (kg)</label>
                      <input
                        type="number"
                        id="newGoalWeight"
                        value={newGoalInput}
                        onChange={(e) => setNewGoalInput(e.target.value)}
                        placeholder="Ej. 60"
                        min="1"
                        max="300"
                        step="0.1"
                        required
                      />
                    </div>
                    <button type="submit" className="save-button">
                      ESTABLECER META NUEVA
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="summary-grid">
          <article className="summary-card">
            <span className="summary-label">PESO ACTUAL</span>
            <strong id="currentWeight">{ultimoRegistro.weight} kg</strong>
          </article>
          <article className="summary-card">
            <span className="summary-label">AVANCE</span>
            <strong id="currentProgress">{avanceCalculado}%</strong>
          </article>
          <article className="summary-card">
            <span className="summary-label">META</span>
            <strong id="goalWeightDisplay">{metaActiva ? `${goalWeight} kg` : 'Sin definir'}</strong>
          </article>
        </section>

        <section className="progress-section">
          <div className="section-title">
            <h2>Avance hacia la meta</h2>
            <span id="progressPercentage">{avanceCalculado}%</span>
          </div>
          <div className="progress-bar">
            <div
              id="progressFill"
              className="progress-fill"
              style={{ width: `${avanceCalculado}%` }}
            ></div>
          </div>
        </section>

        <section className="register-progress">
          <h2>Registrar peso</h2>
          <form id="progressForm" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="input-group">
                <label htmlFor="date">Fecha</label>
                <input
                  type="date"
                  id="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="weight">Peso (kg)</label>
                <input
                  type="number"
                  id="weight"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Ej. 62"
                  min="1"
                  max="300"
                  step="0.1"
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="notes">Observaciones</label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                placeholder="Escribe cómo te fue..."
              ></textarea>
            </div>

            <button type="submit" className="save-button" disabled={loading}>
              {loading ? 'GUARDANDO...' : 'GUARDAR REGISTRO'}
            </button>
          </form>
        </section>

        <section className="history-section">
          <h2>Historial</h2>
          <div id="historyContainer">
            {registrosConAvance.length === 0 ? (
              <div className="empty-history">Todavía no tienes registros de progreso.</div>
            ) : (
              [...registrosConAvance].reverse().map((reg) => (
                <article className="history-item" key={reg.id}>
                  <div className="history-date">{reg.date}</div>
                  <div className="history-info">
                    <h3>Avance registrado: {reg.advance}%</h3>
                    <p>{reg.notes || 'Sin observaciones'}</p>
                  </div>
                  <div className="history-weight">{reg.weight} kg</div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      <nav className="bottom-nav">
        <Link to="/home" className="nav-item"><span>⌂</span><small>Inicio</small></Link>
        <Link to="/routines" className="nav-item"><span>🏋</span><small>Rutinas</small></Link>
        <Link to="/progress" className="nav-item active"><span>📊</span><small>Progreso</small></Link>
        <Link to="/profile" className="nav-item"><span>👤</span><small>Perfil</small></Link>
      </nav>
    </>
  );
};

  