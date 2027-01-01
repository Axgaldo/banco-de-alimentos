import { MESES, MESES_CORTOS } from './constantes';

/**
 * Utilidades de fecha para días de calendario en hora local (Europe/Madrid).
 * Los días se representan siempre como texto 'YYYY-MM-DD' y NUNCA se construyen
 * con `new Date('YYYY-MM-DD')` (que interpreta UTC). Para operar se usa mediodía local.
 */

export interface PartesFecha {
  anio: number;
  mes: number; // 1-12
  dia: number;
}

const RE_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

const DIAS_SEMANA_LARGOS = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
];

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

export function esBisiesto(anio: number): boolean {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

export function diasDelMes(anio: number, mes: number): number {
  const dias = [31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dias[mes - 1] ?? 0;
}

export function partesISO(iso: string): PartesFecha {
  const m = RE_ISO.exec(iso);
  if (!m) throw new Error(`Fecha no válida: ${iso}`);
  return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
}

export function esFechaISO(valor: unknown): valor is string {
  if (typeof valor !== 'string') return false;
  const m = RE_ISO.exec(valor);
  if (!m) return false;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (mes < 1 || mes > 12) return false;
  return dia >= 1 && dia <= diasDelMes(anio, mes);
}

export function componerISO(anio: number, mes: number, dia: number): string {
  return `${String(anio).padStart(4, '0')}-${dosCifras(mes)}-${dosCifras(dia)}`;
}

/** Fecha local a medianoche (solo para calcular el día de hoy). */
export function fechaLocalDesdeDate(fecha: Date): string {
  return componerISO(fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate());
}

export function hoyISO(ahora: Date = new Date()): string {
  return fechaLocalDesdeDate(ahora);
}

/** Convierte un día ISO en un Date local a mediodía (evita problemas de DST). */
export function aDateLocal(iso: string): Date {
  const { anio, mes, dia } = partesISO(iso);
  return new Date(anio, mes - 1, dia, 12, 0, 0, 0);
}

export function sumarDias(iso: string, dias: number): string {
  const d = aDateLocal(iso);
  d.setDate(d.getDate() + dias);
  return fechaLocalDesdeDate(d);
}

/** Días naturales entre dos fechas (b - a). */
export function diasEntre(a: string, b: string): number {
  const pa = partesISO(a);
  const pb = partesISO(b);
  const utcA = Date.UTC(pa.anio, pa.mes - 1, pa.dia);
  const utcB = Date.UTC(pb.anio, pb.mes - 1, pb.dia);
  return Math.round((utcB - utcA) / 86400000);
}

/** 0 = lunes … 6 = domingo */
export function diaSemanaLunes(iso: string): number {
  return (aDateLocal(iso).getDay() + 6) % 7;
}

export function inicioSemana(iso: string): string {
  return sumarDias(iso, -diaSemanaLunes(iso));
}

export function finSemana(iso: string): string {
  return sumarDias(inicioSemana(iso), 6);
}

export function rangoMes(anio: number, mes: number): [string, string] {
  return [componerISO(anio, mes, 1), componerISO(anio, mes, diasDelMes(anio, mes))];
}

export function rangoAnio(anio: number): [string, string] {
  return [componerISO(anio, 1, 1), componerISO(anio, 12, 31)];
}

export function anioDe(iso: string): number {
  return partesISO(iso).anio;
}

export function mesDe(iso: string): number {
  return partesISO(iso).mes;
}

export function nombreMes(mes: number): string {
  return MESES[mes - 1] ?? '';
}

export function formatearFechaCorta(iso: string): string {
  const { anio, mes, dia } = partesISO(iso);
  return `${dia} ${MESES_CORTOS[mes - 1]} ${anio}`;
}

export function formatearFechaMedia(iso: string): string {
  const { anio, mes, dia } = partesISO(iso);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

export function formatearFechaLarga(iso: string): string {
  const { anio, mes, dia } = partesISO(iso);
  const semana = DIAS_SEMANA_LARGOS[diaSemanaLunes(iso)];
  return `${semana}, ${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/** «12 ene 2027» o «12–14 ene 2027» o «28 dic 2026 – 2 ene 2027». */
export function formatearRangoCorto(ini: string, fin?: string | null): string {
  if (!fin || fin === ini) return formatearFechaCorta(ini);
  const a = partesISO(ini);
  const b = partesISO(fin);
  if (a.anio === b.anio && a.mes === b.mes) {
    return `${a.dia}–${b.dia} ${MESES_CORTOS[a.mes - 1]} ${a.anio}`;
  }
  if (a.anio === b.anio) {
    return `${a.dia} ${MESES_CORTOS[a.mes - 1]} – ${b.dia} ${MESES_CORTOS[b.mes - 1]} ${a.anio}`;
  }
  return `${formatearFechaCorta(ini)} – ${formatearFechaCorta(fin)}`;
}

/** «12 de enero de 2027» o «12–14 de enero de 2027» o «28 de diciembre de 2026 – 2 de enero de 2027». */
export function formatearRangoLargo(ini: string, fin?: string | null): string {
  if (!fin || fin === ini) return formatearFechaMedia(ini);
  const a = partesISO(ini);
  const b = partesISO(fin);
  if (a.anio === b.anio && a.mes === b.mes) {
    return `${a.dia}–${b.dia} de ${MESES[a.mes - 1]} de ${a.anio}`;
  }
  if (a.anio === b.anio) {
    return `${a.dia} de ${MESES[a.mes - 1]} – ${b.dia} de ${MESES[b.mes - 1]} de ${a.anio}`;
  }
  return `${formatearFechaMedia(ini)} – ${formatearFechaMedia(fin)}`;
}

/** «10:00 – 13:30», «10:00» o «». */
export function formatearHorario(inicio?: string | null, fin?: string | null): string {
  if (inicio && fin) return `${inicio} – ${fin}`;
  return inicio || fin || '';
}

export function esHoraValida(valor: unknown): valor is string {
  return typeof valor === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(valor);
}

/** Cuenta atrás en días respecto a hoy: «Hoy», «Mañana», «En 12 días», «Ayer», «Hace 5 días». */
export function textoCuentaAtras(fecha: string, hoy: string): string {
  const dias = diasEntre(hoy, fecha);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias === -1) return 'Ayer';
  if (dias > 1) return `En ${dias} días`;
  return `Hace ${Math.abs(dias)} días`;
}

/** Edad en años cumplidos a día de hoy (null si la fecha no es válida o es futura). */
export function edad(fechaNacimiento: string, hoy: string): number | null {
  if (!esFechaISO(fechaNacimiento) || !esFechaISO(hoy)) return null;
  if (fechaNacimiento > hoy) return null;
  const n = partesISO(fechaNacimiento);
  const h = partesISO(hoy);
  let anios = h.anio - n.anio;
  if (h.mes < n.mes || (h.mes === n.mes && h.dia < n.dia)) anios -= 1;
  return anios;
}

/** Rejilla del mes: semanas completas de lunes a domingo (incluye días de meses vecinos). */
export function rejillaMes(anio: number, mes: number): { iso: string; delMes: boolean }[] {
  const primero = componerISO(anio, mes, 1);
  const ultimo = componerISO(anio, mes, diasDelMes(anio, mes));
  const inicio = inicioSemana(primero);
  const fin = finSemana(ultimo);
  const celdas: { iso: string; delMes: boolean }[] = [];
  let actual = inicio;
  while (actual <= fin) {
    celdas.push({ iso: actual, delMes: actual >= primero && actual <= ultimo });
    actual = sumarDias(actual, 1);
  }
  return celdas;
}
