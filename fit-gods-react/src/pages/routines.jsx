import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  authFetch,
  getAuthToken,
  getCurrentUserMemory,
  setCurrentUserMemory
} from '../services/apiClient';
import { ConfirmModal, ToastNotification } from '../components/fitAlert';
import '../styles/routines.css';

const normalizarNumeroReps = (valor, defecto = 12) => {
  if (typeof valor === 'number' && !Number.isNaN(valor)) {
    return Math.max(1, Math.round(valor));
  }
  const match = String(valor ?? '').match(/\d+/);
  if (match) {
    const num = Number(match[0]);
    if (!Number.isNaN(num) && num > 0) return num;
  }
  return defecto;
};

const normalizarSegundosDescanso = (valor, defecto = 60) => {
  if (typeof valor === 'number' && !Number.isNaN(valor)) {
    return Math.max(0, Math.round(valor));
  }
  const match = String(valor ?? '').match(/\d+/);
  if (match) {
    const num = Number(match[0]);
    if (!Number.isNaN(num) && num >= 0) return num;
  }
  return defecto;
};

const CATALOGO_EJERCICIOS = [
  { id: 'glu-1', name: 'Hip Thrust con barra', muscleGroup: 'Glúteos', series: 4, repetitions: 10, rest: 90 },
  { id: 'glu-2', name: 'Hip Thrust vertical en máquina', muscleGroup: 'Glúteos', series: 3, repetitions: 12, rest: 75 },
  { id: 'glu-3', name: 'Patada en polea', muscleGroup: 'Glúteos', series: 3, repetitions: 15, rest: 60 },
  { id: 'glu-4', name: 'Abducción en máquina', muscleGroup: 'Glúteos', series: 4, repetitions: 15, rest: 60 },
  { id: 'glu-5', name: 'Sentadilla búlgara', muscleGroup: 'Glúteos', series: 3, repetitions: 10, rest: 75 },

  { id: 'cua-1', name: 'Prensa 45°', muscleGroup: 'Piernas / Cuádriceps', series: 4, repetitions: 10, rest: 90 },
  { id: 'cua-2', name: 'Prensa horizontal', muscleGroup: 'Piernas / Cuádriceps', series: 3, repetitions: 12, rest: 75 },
  { id: 'cua-3', name: 'Sentadilla hack', muscleGroup: 'Piernas / Cuádriceps', series: 3, repetitions: 10, rest: 90 },
  { id: 'cua-4', name: 'Step-up en cajón', muscleGroup: 'Piernas / Cuádriceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'cua-5', name: 'Extensión de cuádriceps en máquina', muscleGroup: 'Piernas / Cuádriceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'cua-6', name: 'Sentadilla goblet', muscleGroup: 'Piernas / Cuádriceps', series: 3, repetitions: 12, rest: 60 },

  { id: 'isq-1', name: 'Peso muerto rumano', muscleGroup: 'Isquiotibiales', series: 4, repetitions: 10, rest: 90 },
  { id: 'isq-2', name: 'Curl femoral tumbado', muscleGroup: 'Isquiotibiales', series: 3, repetitions: 12, rest: 60 },
  { id: 'isq-3', name: 'Curl femoral sentado', muscleGroup: 'Isquiotibiales', series: 3, repetitions: 12, rest: 60 },
  { id: 'isq-4', name: 'Buenos días con barra', muscleGroup: 'Isquiotibiales', series: 3, repetitions: 10, rest: 75 },

  { id: 'pan-1', name: 'Elevación de talones sentado', muscleGroup: 'Pantorrillas', series: 4, repetitions: 15, rest: 45 },
  { id: 'pan-2', name: 'Elevación de talones de pie en máquina', muscleGroup: 'Pantorrillas', series: 4, repetitions: 15, rest: 45 },

  { id: 'esp-1', name: 'Jalón al pecho en polea', muscleGroup: 'Espalda', series: 4, repetitions: 12, rest: 75 },
  { id: 'esp-2', name: 'Remo en máquina', muscleGroup: 'Espalda', series: 3, repetitions: 12, rest: 75 },
  { id: 'esp-3', name: 'Remo con barra', muscleGroup: 'Espalda', series: 3, repetitions: 10, rest: 90 },
  { id: 'esp-4', name: 'Remo con mancuerna', muscleGroup: 'Espalda', series: 3, repetitions: 12, rest: 60 },
  { id: 'esp-5', name: 'Face pull en polea', muscleGroup: 'Espalda', series: 3, repetitions: 15, rest: 45 },
  { id: 'esp-6', name: 'Hiperextensiones lumbares', muscleGroup: 'Espalda', series: 3, repetitions: 15, rest: 60 },

  { id: 'pec-1', name: 'Press de pecho en máquina', muscleGroup: 'Pecho', series: 3, repetitions: 12, rest: 75 },
  { id: 'pec-2', name: 'Press de banca con mancuernas', muscleGroup: 'Pecho', series: 3, repetitions: 10, rest: 75 },
  { id: 'pec-3', name: 'Press inclinado con mancuernas', muscleGroup: 'Pecho', series: 3, repetitions: 12, rest: 75 },
  { id: 'pec-4', name: 'Aperturas en máquina / polea', muscleGroup: 'Pecho', series: 3, repetitions: 15, rest: 60 },
  { id: 'pec-5', name: 'Fondos', muscleGroup: 'Pecho', series: 3, repetitions: 10, rest: 75 },

  { id: 'hom-1', name: 'Press militar con mancuernas', muscleGroup: 'Hombros', series: 3, repetitions: 10, rest: 75 },
  { id: 'hom-2', name: 'Elevaciones laterales con mancuernas', muscleGroup: 'Hombros', series: 4, repetitions: 15, rest: 45 },
  { id: 'hom-3', name: 'Elevaciones frontales', muscleGroup: 'Hombros', series: 3, repetitions: 12, rest: 45 },
  { id: 'hom-4', name: 'Pájaros / posterior en máquina', muscleGroup: 'Hombros', series: 3, repetitions: 15, rest: 45 },

  { id: 'bic-1', name: 'Curl de bíceps con mancuernas', muscleGroup: 'Bíceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'bic-2', name: 'Curl martillo', muscleGroup: 'Bíceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'bic-3', name: 'Curl en polea', muscleGroup: 'Bíceps', series: 3, repetitions: 15, rest: 60 },

  { id: 'tri-1', name: 'Extensión de tríceps en polea', muscleGroup: 'Tríceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'tri-2', name: 'Extensión unilateral con mancuerna', muscleGroup: 'Tríceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'tri-3', name: 'Press francés', muscleGroup: 'Tríceps', series: 3, repetitions: 12, rest: 60 },
  { id: 'tri-4', name: 'Fondos entre bancos', muscleGroup: 'Tríceps', series: 3, repetitions: 12, rest: 60 },

  { id: 'cor-1', name: 'Plancha abdominal', muscleGroup: 'Core / Abdomen', series: 3, repetitions: 45, rest: 45 },
  { id: 'cor-2', name: 'Dead bug', muscleGroup: 'Core / Abdomen', series: 3, repetitions: 12, rest: 45 },
  { id: 'cor-3', name: 'Elevación de piernas', muscleGroup: 'Core / Abdomen', series: 3, repetitions: 12, rest: 45 },
  { id: 'cor-4', name: 'Crunch en polea', muscleGroup: 'Core / Abdomen', series: 3, repetitions: 15, rest: 45 },
  { id: 'cor-5', name: 'Rueda abdominal', muscleGroup: 'Core / Abdomen', series: 3, repetitions: 10, rest: 60 },

  { id: 'car-1', name: 'Caminata inclinada en caminadora', muscleGroup: 'Cardio / Movilidad', series: 1, repetitions: 25, rest: 0 },
  { id: 'car-2', name: 'Estiramientos y movilidad articular', muscleGroup: 'Cardio / Movilidad', series: 1, repetitions: 15, rest: 0 }
];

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

const extraerLista = (data, clavesAlternas = []) => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const clave of ['content', 'data', ...clavesAlternas]) {
    if (Array.isArray(data[clave])) return data[clave];
  }
  return [];
};

const inferirGrupoMuscular = (nombre = '') => {
  const n = String(nombre).toLowerCase();
  const match = CATALOGO_EJERCICIOS.find((e) => e.name.toLowerCase() === n);
  if (match) return match.muscleGroup;
  if (n.includes('thrust') || n.includes('patada') || n.includes('abducción') || n.includes('búlgara')) return 'Glúteos';
  if (n.includes('prensa') || n.includes('hack') || n.includes('step-up') || n.includes('cuádriceps') || n.includes('goblet')) return 'Piernas / Cuádriceps';
  if (n.includes('rumano') || n.includes('femoral') || n.includes('buenos días')) return 'Isquiotibiales';
  if (n.includes('talones')) return 'Pantorrillas';
  if (n.includes('jalón') || n.includes('remo') || n.includes('face pull') || n.includes('lumbares')) return 'Espalda';
  if (n.includes('pecho') || n.includes('banca') || n.includes('inclinado') || n.includes('aperturas') || n.includes('fondos')) return 'Pecho';
  if (n.includes('militar') || n.includes('laterales') || n.includes('frontales') || n.includes('pájaros')) return 'Hombros';
  if (n.includes('bíceps') || n.includes('martillo') || n.includes('curl')) return 'Bíceps';
  if (n.includes('tríceps') || n.includes('francés')) return 'Tríceps';
  if (n.includes('plancha') || n.includes('dead bug') || n.includes('piernas') || n.includes('crunch') || n.includes('rueda')) return 'Core / Abdomen';
  if (n.includes('caminata') || n.includes('estiramientos') || n.includes('movilidad')) return 'Cardio / Movilidad';
  return 'General';
};

const normalizarCatalogoItem = (item = {}, idx = 0) => {
  const nombre = String(item.exerciseName ?? item.name ?? item.nombre ?? '').trim();
  const base = CATALOGO_EJERCICIOS.find((e) => e.name.toLowerCase() === nombre.toLowerCase());
  return {
    key: String(item.idRoutineExercise ?? item.id ?? base?.id ?? `ej-${idx}-${nombre.toLowerCase().replace(/\s+/g, '-')}`),
    name: nombre || base?.name || `Ejercicio ${idx + 1}`,
    muscleGroup: String(
      item.muscleGroup ?? item.grupoMuscular ?? base?.muscleGroup ?? inferirGrupoMuscular(nombre)
    ).trim(),
    series: Math.max(1, Number(item.series ?? item.sets ?? base?.series ?? 3) || 3),
    repetitions: normalizarNumeroReps(item.repetitions ?? item.reps ?? base?.repetitions ?? 12, 12),
    rest: normalizarSegundosDescanso(item.rest ?? item.descanso ?? base?.rest ?? 60, 60)
  };
};

const deduplicarCatalogo = (items = []) => {
  const vistos = new Set();
  const resultado = [];
  for (let i = 0; i < items.length; i++) {
    const norm = normalizarCatalogoItem(items[i], i);
    const claveNombre = norm.name.toLowerCase();
    if (!claveNombre || vistos.has(claveNombre)) continue;
    vistos.add(claveNombre);
    resultado.push(norm);
  }
  return resultado;
};

const normalizarRoutineExercise = (re = {}) => {
  const nombre = String(re.exerciseName ?? re.name ?? '').trim();
  const base = CATALOGO_EJERCICIOS.find((e) => e.name.toLowerCase() === nombre.toLowerCase());
  return {
    id: re.idRoutineExercise ?? re.id ?? null,
    exerciseName: nombre,
    muscleGroup: base?.muscleGroup || inferirGrupoMuscular(nombre),
    series: Math.max(1, Number(re.series ?? base?.series ?? 3) || 3),
    repetitions: normalizarNumeroReps(re.repetitions ?? base?.repetitions ?? 12, 12),
    rest: normalizarSegundosDescanso(re.rest ?? base?.rest ?? 60, 60)
  };
};

export const Routines = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const usuarioInicial = location.state?.user || getCurrentUserMemory() || null;
  const [userId, setUserId] = useState(usuarioInicial?.id ?? null);

  const [catalogoEjercicios, setCatalogoEjercicios] = useState(() =>
    deduplicarCatalogo(CATALOGO_EJERCICIOS)
  );
  const [rutinas, setRutinas] = useState([]);
  const [filtroMusculo, setFiltroMusculo] = useState('Todos');
  const [ejercicioSeleccionadoNombre, setEjercicioSeleccionadoNombre] = useState('');

  const [editingRoutine, setEditingRoutine] = useState(null);
  const [routineName, setRoutineName] = useState('');
  const [routineObjective, setRoutineObjective] = useState('');
  const [ejerciciosSeleccionados, setEjerciciosSeleccionados] = useState([]);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [toast, setToast] = useState(null);
  const [rutinaAEliminar, setRutinaAEliminar] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  const resolverUsuario = useCallback(async () => {
    const enMemoria = getCurrentUserMemory();
    if (enMemoria?.id) {
      setUserId(enMemoria.id);
      return enMemoria;
    }

    if (location.state?.user?.id) {
      setUserId(location.state.user.id);
      setCurrentUserMemory(location.state.user);
      return location.state.user;
    }

    const token = getAuthToken();
    if (!token) return null;

    const emailToken = extraerEmailDeJwt(token);

    try {
      const res = await authFetch('/api/users/all');
      if (!res.ok) return null;

      const data = await res.json().catch(() => []);
      const lista = extraerLista(data, ['users']);

      const encontrado = emailToken
        ? lista.find((u) => u?.email && String(u.email).trim().toLowerCase() === emailToken)
        : lista[0];

      if (encontrado?.id) {
        setUserId(encontrado.id);
        setCurrentUserMemory(encontrado);
        return encontrado;
      }
    } catch (error) {
      console.error('Error al resolver usuario en Rutinas:', error);
    }

    return null;
  }, [location.state?.user]);

  const cargarCatalogoEjercicios = useCallback(async () => {
    const endpoints = ['/api/routine-exercises/all', '/api/exercises/all', '/api/exercises'];
    for (const ep of endpoints) {
      try {
        const res = await authFetch(ep);
        if (res.ok) {
          const data = await res.json().catch(() => []);
          const listaBD = extraerLista(data, ['routineExercises', 'exercises', 'ejercicios']);
          const combinados = deduplicarCatalogo([...listaBD, ...CATALOGO_EJERCICIOS]);
          setCatalogoEjercicios(combinados);
          return combinados;
        }
      } catch {
        // Continúa al siguiente endpoint o respaldo
      }
    }
    const respaldo = deduplicarCatalogo(CATALOGO_EJERCICIOS);
    setCatalogoEjercicios(respaldo);
    return respaldo;
  }, []);

  const cargarEjerciciosDeRutina = useCallback(async (idRutina) => {
    if (!idRutina) return [];
    try {
      const res = await authFetch(`/api/routine-exercises/routine/${idRutina}`);
      if (!res.ok) return [];
      const data = await res.json().catch(() => []);
      const lista = extraerLista(data, ['routineExercises', 'exercises']);
      const vistos = new Set();
      const unicos = [];
      for (const item of lista) {
        const norm = normalizarRoutineExercise(item);
        const clave = norm.exerciseName.toLowerCase();
        if (!clave || vistos.has(clave)) continue;
        vistos.add(clave);
        unicos.push(norm);
      }
      return unicos;
    } catch {
      return [];
    }
  }, []);

  const cargarRutinasYEjercicios = useCallback(
    async (idUsuarioActual) => {
      if (!idUsuarioActual) {
        setRutinas([]);
        return [];
      }

      try {
        const res = await authFetch(`/api/routines/user/${idUsuarioActual}`);
        if (!res.ok) {
          setRutinas([]);
          return [];
        }

        const data = await res.json().catch(() => []);
        const lista = extraerLista(data, ['routines', 'rutinas']);

        const rutinasConEjercicios = await Promise.all(
          lista.map(async (rut) => {
            const idRut = rut.idRoutine ?? rut.id ?? null;
            const fetchedExercises = idRut ? await cargarEjerciciosDeRutina(idRut) : [];
            const inlineExercises = Array.isArray(rut.routineExercises)
              ? rut.routineExercises.map(normalizarRoutineExercise)
              : [];
            const ejerciciosFinales = fetchedExercises.length > 0 ? fetchedExercises : inlineExercises;

            return {
              id: idRut,
              name: rut.name ?? rut.nombre ?? 'Rutina personalizada',
              objective: rut.objective ?? rut.objetivo ?? '',
              userId: rut.user?.id ?? idUsuarioActual,
              exercises: ejerciciosFinales
            };
          })
        );

        setRutinas(rutinasConEjercicios);
        return rutinasConEjercicios;
      } catch (error) {
        console.error('Error al cargar rutinas:', error);
        setRutinas([]);
        return [];
      }
    },
    [cargarEjerciciosDeRutina]
  );

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      navigate('/login');
      return;
    }

    const inicializar = async () => {
      setLoading(true);
      try {
        const userResuelto = await resolverUsuario();
        const idFinal = userResuelto?.id ?? usuarioInicial?.id ?? null;
        await cargarCatalogoEjercicios();
        if (idFinal) {
          await cargarRutinasYEjercicios(idFinal);
        }
      } finally {
        setLoading(false);
      }
    };

    inicializar();
  }, [navigate, resolverUsuario, cargarCatalogoEjercicios, cargarRutinasYEjercicios, usuarioInicial?.id]);

  const handleAgregarEjercicio = () => {
    if (!ejercicioSeleccionadoNombre) return;
    const encontrado = catalogoEjercicios.find(
      (e) => e.name.toLowerCase() === ejercicioSeleccionadoNombre.toLowerCase()
    );
    if (!encontrado) return;

    const yaExiste = ejerciciosSeleccionados.some(
      (e) => e.exerciseName.toLowerCase() === encontrado.name.toLowerCase()
    );
    if (yaExiste) return;

    setEjerciciosSeleccionados((prev) => [
      ...prev,
      {
        id: null,
        exerciseName: encontrado.name,
        muscleGroup: encontrado.muscleGroup,
        series: Math.max(1, Number(encontrado.series) || 3),
        repetitions: normalizarNumeroReps(encontrado.repetitions, 12),
        rest: normalizarSegundosDescanso(encontrado.rest, 60)
      }
    ]);
    setEjercicioSeleccionadoNombre('');
  };

  const handleCambiarDetalleEjercicio = (nombreEjercicio, campo, valor) => {
    setEjerciciosSeleccionados((prev) =>
      prev.map((item) => {
        if (item.exerciseName.toLowerCase() !== nombreEjercicio.toLowerCase()) return item;
        if (campo === 'series') {
          return { ...item, series: Math.max(1, Number(valor) || 1) };
        }
        if (campo === 'repetitions') {
          return { ...item, repetitions: normalizarNumeroReps(valor, 1) };
        }
        if (campo === 'rest') {
          return { ...item, rest: normalizarSegundosDescanso(valor, 0) };
        }
        return { ...item, [campo]: valor };
      })
    );
  };

  const handleQuitarEjercicio = (nombreEjercicio) => {
    setEjerciciosSeleccionados((prev) =>
      prev.filter((item) => item.exerciseName.toLowerCase() !== nombreEjercicio.toLowerCase())
    );
  };

  const limpiarFormulario = () => {
    setEditingRoutine(null);
    setRoutineName('');
    setRoutineObjective('');
    setEjercicioSeleccionadoNombre('');
    setEjerciciosSeleccionados([]);
    setStatusMsg('');
  };

  const handlePrepararEdicion = (rutina) => {
    setEditingRoutine(rutina);
    setRoutineName(rutina.name || '');
    setRoutineObjective(rutina.objective || '');
    setEjercicioSeleccionadoNombre('');
    const copiaEjercicios = (rutina.exercises || []).map((ej) => ({
      id: ej.id ?? null,
      exerciseName: ej.exerciseName,
      muscleGroup: ej.muscleGroup || inferirGrupoMuscular(ej.exerciseName),
      series: Math.max(1, Number(ej.series) || 3),
      repetitions: normalizarNumeroReps(ej.repetitions, 12),
      rest: normalizarSegundosDescanso(ej.rest, 60)
    }));
    setEjerciciosSeleccionados(copiaEjercicios);
    setStatusMsg(`Editando "${rutina.name}"`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSolicitarEliminarRutina = (rutina) => {
    if (!rutina?.id) return;
    setRutinaAEliminar(rutina);
  };

  const confirmarEliminarRutina = async () => {
    const rutina = rutinaAEliminar;
    setRutinaAEliminar(null);
    if (!rutina?.id) return;

    const userResuelto = await resolverUsuario();
    const idUsuarioFinal = Number(userResuelto?.id ?? userId);

    setLoading(true);
    setStatusMsg('');

    try {
      const res = await authFetch(`/api/routines/${rutina.id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || err.error || 'No se pudo eliminar la rutina.');
      }

      if (editingRoutine?.id === rutina.id) {
        limpiarFormulario();
      }

      if (idUsuarioFinal) {
        await cargarRutinasYEjercicios(idUsuarioFinal);
      } else {
        setRutinas((prev) => prev.filter((item) => item.id !== rutina.id));
      }

      showToast('Rutina eliminada correctamente.', 'success');
    } catch (error) {
      console.error('Error al eliminar rutina:', error);
      showToast(error.message || 'Ocurrió un error al eliminar la rutina.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const guardarRoutineExerciseEnBackend = async (idRutina, ejercicio) => {
    const payload = {
      exerciseName: ejercicio.exerciseName,
      series: Math.max(1, Number(ejercicio.series) || 3),
      repetitions: normalizarNumeroReps(ejercicio.repetitions, 12),
      rest: normalizarSegundosDescanso(ejercicio.rest, 60),
      routine: { idRoutine: Number(idRutina) }
    };

    const res = await authFetch('/api/routine-exercises/new', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err.message || err.error || `No se pudo agregar el ejercicio "${ejercicio.exerciseName}".`
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nombreLimpio = routineName.trim();
    if (!nombreLimpio) {
      showToast('Escribe un nombre para la rutina.', 'warning');
      return;
    }

    if (ejerciciosSeleccionados.length === 0) {
      showToast('Selecciona al menos un ejercicio desde el desplegable.', 'warning');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      showToast('Inicia sesión para guardar tu rutina.', 'error');
      navigate('/login');
      return;
    }

    const userResuelto = await resolverUsuario();
    const idUsuarioFinal = Number(userResuelto?.id ?? userId);
    if (!idUsuarioFinal || Number.isNaN(idUsuarioFinal)) {
      showToast('No se pudo obtener el ID del usuario actual. Vuelve a iniciar sesión.', 'error');
      return;
    }

    setLoading(true);
    setStatusMsg('');

    try {
      if (editingRoutine?.id) {
        const resUpdate = await authFetch(`/api/routines/update/${editingRoutine.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idRoutine: Number(editingRoutine.id),
            name: nombreLimpio,
            objective: routineObjective.trim() || 'Rutina personalizada',
            user: {
              id: idUsuarioFinal
            }
          })
        });

        if (!resUpdate.ok) {
          const err = await resUpdate.json().catch(() => ({}));
          throw new Error(err.message || err.error || 'No se pudo actualizar la rutina.');
        }

        const originales = editingRoutine.exercises || [];
        const nombresActualesSet = new Set(
          ejerciciosSeleccionados.map((item) => item.exerciseName.toLowerCase())
        );
        const nombresOriginalesSet = new Set(
          originales.map((item) => item.exerciseName.toLowerCase())
        );

        for (const orig of originales) {
          if (orig.id && !nombresActualesSet.has(orig.exerciseName.toLowerCase())) {
            await authFetch(`/api/routine-exercises/${orig.id}`, {
              method: 'DELETE'
            });
          }
        }

        for (const actual of ejerciciosSeleccionados) {
          const origMatch = originales.find(
            (o) => o.exerciseName.toLowerCase() === actual.exerciseName.toLowerCase()
          );

          if (origMatch?.id) {
            await authFetch(`/api/routine-exercises/update/${origMatch.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                idRoutineExercise: Number(origMatch.id),
                exerciseName: actual.exerciseName,
                series: Math.max(1, Number(actual.series) || 3),
                repetitions: normalizarNumeroReps(actual.repetitions, 12),
                rest: normalizarSegundosDescanso(actual.rest, 60),
                routine: { idRoutine: Number(editingRoutine.id) }
              })
            });
          } else if (!nombresOriginalesSet.has(actual.exerciseName.toLowerCase())) {
            await guardarRoutineExerciseEnBackend(editingRoutine.id, actual);
          }
        }

        showToast('Rutina actualizada correctamente.', 'success');
      } else {
        const resCreate = await authFetch('/api/routines/new', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: nombreLimpio,
            objective: routineObjective.trim() || 'Rutina personalizada',
            user: {
              id: idUsuarioFinal
            }
          })
        });

        const rutinaCreada = await resCreate.json().catch(() => ({}));
        if (!resCreate.ok) {
          throw new Error(
            rutinaCreada.message || rutinaCreada.error || 'No se pudo crear la rutina.'
          );
        }

        const idNuevaRutina = rutinaCreada.idRoutine ?? rutinaCreada.id;
        if (idNuevaRutina) {
          for (const ej of ejerciciosSeleccionados) {
            await guardarRoutineExerciseEnBackend(idNuevaRutina, ej);
          }
        }

        showToast('Rutina personalizada creada correctamente.', 'success');
      }

      limpiarFormulario();
      await cargarRutinasYEjercicios(idUsuarioFinal);
    } catch (error) {
      console.error('Error al guardar rutina:', error);
      showToast(error.message || 'Ocurrió un error al comunicarse con el servidor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const gruposMusculares = [
    'Todos',
    ...Array.from(new Set(catalogoEjercicios.map((e) => e.muscleGroup).filter(Boolean)))
  ];

  const opcionesDesplegable = catalogoEjercicios.filter((ej) => {
    const coincideGrupo = filtroMusculo === 'Todos' || ej.muscleGroup === filtroMusculo;
    const yaAgregado = ejerciciosSeleccionados.some(
      (sel) => sel.exerciseName.toLowerCase() === ej.name.toLowerCase()
    );
    return coincideGrupo && !yaAgregado;
  });

  return (
    <>
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <ConfirmModal
        open={Boolean(rutinaAEliminar)}
        title="Eliminar rutina"
        message={
          rutinaAEliminar
            ? `¿Seguro que deseas eliminar "${rutinaAEliminar.name}"? Esta acción no se puede deshacer.`
            : ''
        }
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="primary"
        onConfirm={confirmarEliminarRutina}
        onCancel={() => setRutinaAEliminar(null)}
      />

      <header className="top-header">
        <Link to="/home" className="brand">
          <img src="/assets/logo.png" alt="Logo FIT GODS" className="header-logo" />
          <span>FIT GODS</span>
        </Link>
      </header>

      <main className="routines-container">
        <section className="page-intro">
          <span className="section-label">ENTRENAMIENTO PERSONALIZADO</span>
          <h1>Mis rutinas</h1>
          <p>
            Crea una rutina personalizada, selecciona ejercicios desde el desplegable sin duplicados y actualízala cuando quieras.
          </p>
          {statusMsg && <p className="status-note">{statusMsg}</p>}
        </section>

        <section className="routine-builder-section">
          <h2>{editingRoutine ? 'Actualizar rutina' : 'Crear rutina personalizada'}</h2>

          <form id="routineForm" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="input-group">
                <label htmlFor="routineName">Nombre de la rutina</label>
                <input
                  type="text"
                  id="routineName"
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  placeholder="Ej. Tren inferior fuerza"
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="routineObjective">Objetivo de la rutina</label>
                <input
                  type="text"
                  id="routineObjective"
                  value={routineObjective}
                  onChange={(e) => setRoutineObjective(e.target.value)}
                  placeholder="Ej. Ganar fuerza y glúteo"
                />
              </div>
            </div>

            <div className="exercises-picker">
              <h3>Seleccionar ejercicios por grupo muscular</h3>

              <div className="form-row">
                <div className="input-group">
                  <label htmlFor="muscleFilter">Grupo muscular</label>
                  <select
                    id="muscleFilter"
                    value={filtroMusculo}
                    onChange={(e) => {
                      setFiltroMusculo(e.target.value);
                      setEjercicioSeleccionadoNombre('');
                    }}
                  >
                    {gruposMusculares.map((grupo) => (
                      <option key={grupo} value={grupo}>
                        {grupo}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label htmlFor="exerciseSelect">Ejercicio disponible</label>
                  <div className="select-add-row">
                    <select
                      id="exerciseSelect"
                      value={ejercicioSeleccionadoNombre}
                      onChange={(e) => setEjercicioSeleccionadoNombre(e.target.value)}
                    >
                      <option value="">
                        {opcionesDesplegable.length === 0
                          ? 'No hay más ejercicios disponibles en este grupo'
                          : '-- Elige un ejercicio --'}
                      </option>
                      {opcionesDesplegable.map((ej) => (
                        <option key={ej.key} value={ej.name}>
                          {ej.name} ({ej.muscleGroup})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="add-exercise-button"
                      onClick={handleAgregarEjercicio}
                      disabled={!ejercicioSeleccionadoNombre || loading}
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </div>

              <div className="selected-exercises-box">
                <strong>Ejercicios en la rutina ({ejerciciosSeleccionados.length}):</strong>

                {ejerciciosSeleccionados.length === 0 ? (
                  <p className="empty-state">
                    Aún no has agregado ejercicios a esta rutina.
                  </p>
                ) : (
                  <ul className="selected-exercises-list">
                    {ejerciciosSeleccionados.map((ej) => (
                      <li key={ej.exerciseName} className="selected-exercise-item">
                        <div className="selected-exercise-main">
                          <strong>{ej.exerciseName}</strong>
                          <small>{ej.muscleGroup}</small>
                        </div>

                        <div className="selected-exercise-params">
                          <label>
                            Series:
                            <input
                              type="number"
                              min="1"
                              max="20"
                              value={ej.series}
                              onChange={(e) =>
                                handleCambiarDetalleEjercicio(
                                  ej.exerciseName,
                                  'series',
                                  e.target.value
                                )
                              }
                            />
                          </label>
                          <label>
                            Reps:
                            <input
                              type="number"
                              min="1"
                              max="200"
                              value={normalizarNumeroReps(ej.repetitions, 12)}
                              onChange={(e) =>
                                handleCambiarDetalleEjercicio(
                                  ej.exerciseName,
                                  'repetitions',
                                  e.target.value
                                )
                              }
                            />
                          </label>
                          <label>
                            Descanso (s):
                            <input
                              type="number"
                              min="0"
                              max="600"
                              value={normalizarSegundosDescanso(ej.rest, 60)}
                              onChange={(e) =>
                                handleCambiarDetalleEjercicio(
                                  ej.exerciseName,
                                  'rest',
                                  e.target.value
                                )
                              }
                            />
                          </label>
                          <button
                            type="button"
                            className="remove-exercise-button"
                            onClick={() => handleQuitarEjercicio(ej.exerciseName)}
                            disabled={loading}
                          >
                            Quitar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="save-button" disabled={loading}>
                {loading
                  ? 'GUARDANDO...'
                  : editingRoutine
                    ? 'ACTUALIZAR RUTINA'
                    : 'GUARDAR RUTINA'}
              </button>

              {editingRoutine && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={limpiarFormulario}
                  disabled={loading}
                >
                  CANCELAR EDICIÓN
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="saved-routines-section">
          <h2>Mis rutinas guardadas</h2>

          {rutinas.length === 0 ? (
            <div className="empty-state">
              {loading
                ? 'Cargando rutinas...'
                : 'Aún no tienes rutinas guardadas. Crea la primera arriba.'}
            </div>
          ) : (
            <div className="routine-list">
              {rutinas.map((rut, index) => (
                <article className="routine-card" key={rut.id ?? `${rut.name}-${index}`}>
                  <div className="routine-header">
                    <div>
                      {rut.objective && <span className="routine-level">{rut.objective}</span>}
                      <h3>{rut.name}</h3>
                    </div>

                    {rut.id && (
                      <div className="routine-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => handlePrepararEdicion(rut)}
                          disabled={loading}
                        >
                          Actualizar
                        </button>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleSolicitarEliminarRutina(rut)}
                          disabled={loading}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="routine-exercises">
                    <strong>Ejercicios ({rut.exercises.length}):</strong>
                    {rut.exercises.length === 0 ? (
                      <p className="muted">Sin ejercicios asociados.</p>
                    ) : (
                      <ul>
                        {rut.exercises.map((ej, idx) => (
                          <li key={ej.id ?? `${ej.exerciseName}-${idx}`}>
                            <span>
                              {ej.exerciseName} <small>({ej.muscleGroup})</small>
                            </span>
                            <small>
                              {ej.series} series · {normalizarNumeroReps(ej.repetitions, 12)} reps · Descanso: {normalizarSegundosDescanso(ej.rest, 60)}s
                            </small>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <nav className="bottom-nav">
        <Link to="/home" className="nav-item"><span>⌂</span><small>Inicio</small></Link>
        <Link to="/routines" className="nav-item active"><span>🏋</span><small>Rutinas</small></Link>
        <Link to="/progress" className="nav-item"><span>📊</span><small>Progreso</small></Link>
        <Link to="/profile" className="nav-item"><span>👤</span><small>Perfil</small></Link>
      </nav>
    </>
  );
};