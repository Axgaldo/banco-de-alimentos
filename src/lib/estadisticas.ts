import type { Actividad, Voluntario } from '../tipos';
import { finSemana, hoyISO, inicioSemana, rangoMes, partesISO } from './fechas';
import { actividadesEnRango } from './disponibilidad';

export type Periodo = 'semana' | 'mes' | 'total';

export const PERIODOS: { valor: Periodo; etiqueta: string }[] = [
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
  { valor: 'total', etiqueta: 'Total' },
];

export interface EntradaRanking {
  voluntario: Voluntario;
  total: number;
}

export interface Resumen {
  totalActividades: number;
  totalAsignaciones: number;
  voluntariosDistintos: number;
  ranking: EntradaRanking[];
  maximo: number;
}

/** Rango [inicio, fin] del periodo que contiene `hoy`; null para «total» (sin límites). */
export function rangoPeriodo(periodo: Periodo, hoy: string): [string, string] | null {
  if (periodo === 'semana') return [inicioSemana(hoy), finSemana(hoy)];
  if (periodo === 'mes') {
    const { anio, mes } = partesISO(hoy);
    return rangoMes(anio, mes);
  }
  return null;
}

/**
 * Actividades del periodo (por solapamiento de fechas), asignaciones totales,
 * voluntarios distintos y ranking de voluntarios con más actividades en el periodo.
 */
export function calcularResumen(
  actividades: Actividad[],
  voluntarios: Voluntario[],
  periodo: Periodo,
  hoy: string = hoyISO(),
): Resumen {
  const rango = rangoPeriodo(periodo, hoy);
  const delPeriodo = rango
    ? actividadesEnRango(actividades, rango[0], rango[1])
    : actividades;

  const porVoluntario = new Map<string, number>();
  let totalAsignaciones = 0;
  for (const actividad of delPeriodo) {
    for (const id of actividad.voluntarioIds) {
      totalAsignaciones += 1;
      porVoluntario.set(id, (porVoluntario.get(id) ?? 0) + 1);
    }
  }

  const ranking: EntradaRanking[] = [];
  for (const voluntario of voluntarios) {
    const total = porVoluntario.get(voluntario.id);
    if (total) ranking.push({ voluntario, total });
  }
  ranking.sort(
    (a, b) =>
      b.total - a.total ||
      a.voluntario.nombre.localeCompare(b.voluntario.nombre, 'es', { sensitivity: 'base' }),
  );

  return {
    totalActividades: delPeriodo.length,
    totalAsignaciones,
    voluntariosDistintos: porVoluntario.size,
    ranking,
    maximo: ranking[0]?.total ?? 0,
  };
}
