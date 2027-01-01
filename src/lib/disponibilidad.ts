import type { Actividad } from '../tipos';

export type EstadoVoluntario = 'libre' | 'ocupado' | 'asignado';

export type RangoFechas = [string, string];

/** Rango [inicio, fin] que ocupa una actividad (un solo día si no tiene fechaFin). */
export function rangoDe(actividad: Pick<Actividad, 'fecha' | 'fechaFin'>): RangoFechas {
  const fin = actividad.fechaFin && actividad.fechaFin >= actividad.fecha
    ? actividad.fechaFin
    : actividad.fecha;
  return [actividad.fecha, fin];
}

/** Dos rangos de días se solapan (comparación lexicográfica válida en YYYY-MM-DD). */
export function rangosSolapan(aIni: string, aFin: string, bIni: string, bFin: string): boolean {
  return aIni <= bFin && bIni <= aFin;
}

export function actividadesEnRango(
  actividades: Actividad[],
  inicio: string,
  fin: string,
): Actividad[] {
  return actividades.filter((a) => {
    const [ai, af] = rangoDe(a);
    return rangosSolapan(ai, af, inicio, fin);
  });
}

export function actividadesDeHoy(actividades: Actividad[], hoy: string): Actividad[] {
  return actividadesEnRango(actividades, hoy, hoy);
}

export function ordenarActividadesPorInicio(a: Actividad, b: Actividad): number {
  if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
  const ha = a.horaInicio ?? '00:00';
  const hb = b.horaInicio ?? '00:00';
  if (ha !== hb) return ha < hb ? -1 : 1;
  return a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' });
}

/**
 * Próxima actividad a partir de hoy (por fecha de inicio y hora). Las actividades en
 * curso que empezaron otro día no cuentan aquí: para eso está `actividadesDeHoy`.
 */
export function proximaActividad(actividades: Actividad[], hoy: string): Actividad | undefined {
  return actividades
    .filter((a) => a.fecha >= hoy)
    .sort(ordenarActividadesPorInicio)[0];
}

/** Actividades (distintas de la actual) que ocupan al voluntario en el rango dado. */
export function actividadesQueOcupan(
  voluntarioId: string,
  rango: RangoFechas,
  actividades: Actividad[],
  excluirActividadId?: string,
): Actividad[] {
  return actividades
    .filter((a) => {
      if (a.id === excluirActividadId) return false;
      if (!a.voluntarioIds.includes(voluntarioId)) return false;
      const [ai, af] = rangoDe(a);
      return rangosSolapan(ai, af, rango[0], rango[1]);
    })
    .sort(ordenarActividadesPorInicio);
}

/**
 * Estado de un voluntario respecto a una actividad:
 * - `asignado`: ya está apuntado a esta actividad.
 * - `ocupado`: tiene otra actividad que se solapa (aunque sea en parte).
 * - `libre`: no tiene nada ese día.
 */
export function estadoVoluntarioEnActividad(
  voluntarioId: string,
  actividad: Pick<Actividad, 'id' | 'fecha' | 'fechaFin' | 'voluntarioIds'>,
  actividades: Actividad[],
): { estado: EstadoVoluntario; conflictos: Actividad[] } {
  if (actividad.voluntarioIds.includes(voluntarioId)) {
    return { estado: 'asignado', conflictos: [] };
  }
  const conflictos = actividadesQueOcupan(voluntarioId, rangoDe(actividad), actividades, actividad.id);
  return { estado: conflictos.length > 0 ? 'ocupado' : 'libre', conflictos };
}

/** Actividades del voluntario que se solapan con un día concreto. */
export function ocupacionEnDia(
  voluntarioId: string,
  dia: string,
  actividades: Actividad[],
): Actividad[] {
  return actividadesQueOcupan(voluntarioId, [dia, dia], actividades);
}

export function textoEstado(estado: EstadoVoluntario): string {
  if (estado === 'asignado') return 'Asignado';
  if (estado === 'ocupado') return 'Ocupado';
  return 'Libre';
}
