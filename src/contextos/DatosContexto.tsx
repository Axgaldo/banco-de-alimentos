import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { collection, onSnapshot, Timestamp } from 'firebase/firestore';
import { obtenerDb } from '../firebase/config';
import { mensajeErrorFirestore } from '../firebase/errores';
import { esFechaISO } from '../lib/fechas';
import { TIPOS_ACTIVIDAD, GENEROS } from '../lib/constantes';
import type {
  Actividad,
  Asignacion,
  Genero,
  TipoActividad,
  Voluntario,
} from '../tipos';
import { useSesion } from './SesionContexto';

type ActividadBase = Omit<Actividad, 'voluntarioIds'>;

interface ValorDatos {
  actividades: Actividad[];
  voluntarios: Voluntario[];
  asignaciones: Asignacion[];
  cargandoActividades: boolean;
  cargandoVoluntarios: boolean;
  errorActividades: string | null;
  errorVoluntarios: string | null;
}

const ContextoDatos = createContext<ValorDatos | null>(null);

function comoTimestamp(valor: unknown): Timestamp | null {
  return valor instanceof Timestamp ? valor : null;
}

function comoTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

function normalizarActividad(id: string, datos: Record<string, unknown>): ActividadBase | null {
  const fecha = comoTexto(datos.fecha);
  if (!esFechaISO(fecha)) return null;
  const tipoValido = TIPOS_ACTIVIDAD.some((t) => t.valor === datos.tipo);
  const fechaFinBruta = comoTexto(datos.fechaFin);
  const horaInicio = comoTexto(datos.horaInicio);
  const horaFin = comoTexto(datos.horaFin);
  return {
    id,
    titulo: comoTexto(datos.titulo).trim() || 'Actividad sin título',
    tipo: (tipoValido ? datos.tipo : 'otro') as TipoActividad,
    fecha,
    fechaFin: fechaFinBruta && fechaFinBruta >= fecha ? fechaFinBruta : null,
    horaInicio: horaInicio || null,
    horaFin: horaFin || null,
    ciudad: comoTexto(datos.ciudad).trim(),
    lugar: comoTexto(datos.lugar).trim(),
    descripcion: comoTexto(datos.descripcion).trim(),
    imagen: typeof datos.imagen === 'string' ? datos.imagen : null,
    creadoPor: typeof datos.creadoPor === 'string' ? datos.creadoPor : null,
    createdAt: comoTimestamp(datos.createdAt),
    updatedAt: comoTimestamp(datos.updatedAt),
  };
}

function normalizarVoluntario(id: string, datos: Record<string, unknown>): Voluntario {
  const generosValidos = GENEROS.map((g) => g.valor);
  const genero = generosValidos.includes(datos.genero as Genero)
    ? (datos.genero as Genero)
    : 'no_especifica';
  const consentimiento =
    datos.consentimiento && typeof datos.consentimiento === 'object'
      ? (datos.consentimiento as Record<string, unknown>)
      : {};
  return {
    id,
    nombre: comoTexto(datos.nombre).trim() || 'Voluntario sin nombre',
    fechaNacimiento: comoTexto(datos.fechaNacimiento),
    dni: comoTexto(datos.dni),
    genero,
    ciudad: comoTexto(datos.ciudad).trim(),
    telefono: comoTexto(datos.telefono).trim(),
    email: comoTexto(datos.email).trim(),
    observaciones: comoTexto(datos.observaciones).trim(),
    consentimiento: {
      aceptado: consentimiento.aceptado === true,
      fecha: comoTimestamp(consentimiento.fecha),
    },
    createdAt: comoTimestamp(datos.createdAt),
    updatedAt: comoTimestamp(datos.updatedAt),
  };
}

function normalizarAsignacion(id: string, datos: Record<string, unknown>): Asignacion | null {
  const actividadId = comoTexto(datos.actividadId);
  const voluntarioId = comoTexto(datos.voluntarioId);
  if (!actividadId || !voluntarioId) return null;
  return { id, actividadId, voluntarioId };
}

function ordenarActividades(a: ActividadBase, b: ActividadBase): number {
  if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
  const ha = a.horaInicio ?? '00:00';
  const hb = b.horaInicio ?? '00:00';
  if (ha !== hb) return ha < hb ? -1 : 1;
  return a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' });
}

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const { autorizado } = useSesion();
  const [actividadesBase, setActividadesBase] = useState<ActividadBase[]>([]);
  const [voluntarios, setVoluntarios] = useState<Voluntario[]>([]);
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
  const [cargandoActividades, setCargandoActividades] = useState(true);
  const [cargandoVoluntarios, setCargandoVoluntarios] = useState(false);
  const [errorActividades, setErrorActividades] = useState<string | null>(null);
  const [errorVoluntarios, setErrorVoluntarios] = useState<string | null>(null);

  useEffect(() => {
    const db = obtenerDb();
    const cancelar = onSnapshot(
      collection(db, 'actividades'),
      (instantanea) => {
        const lista: ActividadBase[] = [];
        for (const documento of instantanea.docs) {
          const actividad = normalizarActividad(documento.id, documento.data());
          if (actividad) lista.push(actividad);
        }
        lista.sort(ordenarActividades);
        setActividadesBase(lista);
        setErrorActividades(null);
        setCargandoActividades(false);
      },
      (error) => {
        setErrorActividades(mensajeErrorFirestore(error));
        setCargandoActividades(false);
      },
    );
    return cancelar;
  }, []);

  useEffect(() => {
    if (!autorizado) {
      setVoluntarios([]);
      setAsignaciones([]);
      setCargandoVoluntarios(false);
      setErrorVoluntarios(null);
      return;
    }
    const db = obtenerDb();
    setCargandoVoluntarios(true);
    setErrorVoluntarios(null);
    let voluntariosListos = false;
    let asignacionesListas = false;
    const comprobarCarga = () => {
      if (voluntariosListos && asignacionesListas) setCargandoVoluntarios(false);
    };
    const cancelarVoluntarios = onSnapshot(
      collection(db, 'voluntarios'),
      (instantanea) => {
        const lista = instantanea.docs.map((d) => normalizarVoluntario(d.id, d.data()));
        lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
        setVoluntarios(lista);
        voluntariosListos = true;
        setErrorVoluntarios(null);
        comprobarCarga();
      },
      (error) => {
        setErrorVoluntarios(mensajeErrorFirestore(error));
        voluntariosListos = true;
        comprobarCarga();
      },
    );
    const cancelarAsignaciones = onSnapshot(
      collection(db, 'asignaciones'),
      (instantanea) => {
        const lista: Asignacion[] = [];
        for (const d of instantanea.docs) {
          const asignacion = normalizarAsignacion(d.id, d.data());
          if (asignacion) lista.push(asignacion);
        }
        setAsignaciones(lista);
        asignacionesListas = true;
        comprobarCarga();
      },
      () => {
        asignacionesListas = true;
        comprobarCarga();
      },
    );
    return () => {
      cancelarVoluntarios();
      cancelarAsignaciones();
    };
  }, [autorizado]);

  const actividades = useMemo<Actividad[]>(() => {
    if (!autorizado) {
      return actividadesBase.map((a) => ({ ...a, voluntarioIds: [] }));
    }
    const idsVoluntarios = new Set(voluntarios.map((v) => v.id));
    const porActividad = new Map<string, string[]>();
    for (const asignacion of asignaciones) {
      if (!idsVoluntarios.has(asignacion.voluntarioId)) continue;
      const lista = porActividad.get(asignacion.actividadId);
      if (lista) lista.push(asignacion.voluntarioId);
      else porActividad.set(asignacion.actividadId, [asignacion.voluntarioId]);
    }
    return actividadesBase.map((a) => ({
      ...a,
      voluntarioIds: porActividad.get(a.id) ?? [],
    }));
  }, [actividadesBase, asignaciones, voluntarios, autorizado]);

  const valor = useMemo<ValorDatos>(
    () => ({
      actividades,
      voluntarios,
      asignaciones,
      cargandoActividades,
      cargandoVoluntarios,
      errorActividades,
      errorVoluntarios,
    }),
    [
      actividades,
      voluntarios,
      asignaciones,
      cargandoActividades,
      cargandoVoluntarios,
      errorActividades,
      errorVoluntarios,
    ],
  );

  return <ContextoDatos.Provider value={valor}>{children}</ContextoDatos.Provider>;
}

export function useDatos(): ValorDatos {
  const contexto = useContext(ContextoDatos);
  if (!contexto) throw new Error('useDatos debe usarse dentro de ProveedorDatos');
  return contexto;
}
