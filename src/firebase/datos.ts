import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type UpdateData,
  type DocumentData,
} from 'firebase/firestore';
import type { Actividad, Asignacion, Genero, TipoActividad, Voluntario } from '../tipos';
import { obtenerDb } from './config';

export interface EntradaActividad {
  titulo: string;
  tipo: TipoActividad;
  fecha: string;
  fechaFin: string | null;
  horaInicio: string | null;
  horaFin: string | null;
  ciudad: string;
  lugar: string;
  descripcion: string;
}

export interface EntradaVoluntario {
  nombre: string;
  fechaNacimiento: string;
  dni: string;
  genero: Genero;
  ciudad: string;
  telefono: string;
  email: string;
  observaciones: string;
}

export function idAsignacion(actividadId: string, voluntarioId: string): string {
  return `${actividadId}_${voluntarioId}`;
}

// ---------------------------------------------------------------- Actividades

export async function crearActividad(entrada: EntradaActividad, uid: string): Promise<string> {
  const db = obtenerDb();
  const ref = await addDoc(collection(db, 'actividades'), {
    ...entrada,
    imagen: null,
    creadoPor: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function actualizarActividad(id: string, entrada: EntradaActividad): Promise<void> {
  const db = obtenerDb();
  await updateDoc(doc(db, 'actividades', id), {
    ...entrada,
    updatedAt: serverTimestamp(),
  } as UpdateData<DocumentData>);
}

/** Borra la actividad y, en el mismo lote, todas sus asignaciones. */
export async function eliminarActividad(id: string, asignaciones: Asignacion[]): Promise<void> {
  const db = obtenerDb();
  const lote = writeBatch(db);
  lote.delete(doc(db, 'actividades', id));
  for (const asignacion of asignaciones) {
    if (asignacion.actividadId === id) {
      lote.delete(doc(db, 'asignaciones', asignacion.id));
    }
  }
  await lote.commit();
}

// ---------------------------------------------------------------- Voluntarios

export async function crearVoluntario(entrada: EntradaVoluntario): Promise<string> {
  const db = obtenerDb();
  const ref = await addDoc(collection(db, 'voluntarios'), {
    ...entrada,
    consentimiento: { aceptado: true, fecha: serverTimestamp() },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function actualizarVoluntario(
  id: string,
  entrada: EntradaVoluntario,
  consentimientoAceptado: boolean,
  fechaConsentimientoPrevia: Voluntario['consentimiento']['fecha'],
): Promise<void> {
  const db = obtenerDb();
  const consentimiento = consentimientoAceptado
    ? { aceptado: true, fecha: fechaConsentimientoPrevia ?? serverTimestamp() }
    : { aceptado: false, fecha: null };
  await updateDoc(doc(db, 'voluntarios', id), {
    ...entrada,
    consentimiento,
    updatedAt: serverTimestamp(),
  } as UpdateData<DocumentData>);
}

/** Borra el voluntario y, en el mismo lote, todas sus asignaciones. */
export async function eliminarVoluntario(id: string, asignaciones: Asignacion[]): Promise<void> {
  const db = obtenerDb();
  const lote = writeBatch(db);
  lote.delete(doc(db, 'voluntarios', id));
  for (const asignacion of asignaciones) {
    if (asignacion.voluntarioId === id) {
      lote.delete(doc(db, 'asignaciones', asignacion.id));
    }
  }
  await lote.commit();
}

// ---------------------------------------------------------------- Asignaciones

export async function agregarAsignacion(
  actividadId: string,
  voluntarioId: string,
  uid: string,
): Promise<void> {
  const db = obtenerDb();
  await setDoc(doc(db, 'asignaciones', idAsignacion(actividadId, voluntarioId)), {
    actividadId,
    voluntarioId,
    creadoPor: uid,
    createdAt: serverTimestamp(),
  });
}

export async function quitarAsignacion(actividadId: string, voluntarioId: string): Promise<void> {
  const db = obtenerDb();
  await deleteDoc(doc(db, 'asignaciones', idAsignacion(actividadId, voluntarioId)));
}

export type { Actividad };
