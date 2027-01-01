import type { Genero, TipoActividad } from '../tipos';

export const REPO_URL = 'https://github.com/Axgaldo/banco-de-alimentos';
export const VERSION = `v.${typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0'}`;
export const LOGO_URL = `${import.meta.env.BASE_URL}logo-cabecera.png`;

export const CIUDAD_POR_DEFECTO = 'Granada';
export const ZONA_HORARIA = 'Europe/Madrid';

export interface OpcionTipo {
  valor: TipoActividad;
  etiqueta: string;
}

export const TIPOS_ACTIVIDAD: OpcionTipo[] = [
  { valor: 'gran_recogida', etiqueta: 'Gran Recogida' },
  { valor: 'charla', etiqueta: 'Charla' },
  { valor: 'clasificacion', etiqueta: 'Clasificación' },
  { valor: 'formacion', etiqueta: 'Formación' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export function etiquetaTipo(tipo: TipoActividad): string {
  return TIPOS_ACTIVIDAD.find((t) => t.valor === tipo)?.etiqueta ?? 'Otro';
}

export interface OpcionGenero {
  valor: Genero;
  etiqueta: string;
  etiquetaGrupo: string;
}

export const GENEROS: OpcionGenero[] = [
  { valor: 'mujer', etiqueta: 'Mujer', etiquetaGrupo: 'Mujeres' },
  { valor: 'hombre', etiqueta: 'Hombre', etiquetaGrupo: 'Hombres' },
  { valor: 'otro', etiqueta: 'Otro', etiquetaGrupo: 'Otro' },
  { valor: 'no_especifica', etiqueta: 'Prefiere no decirlo', etiquetaGrupo: 'Sin especificar' },
];

export function etiquetaGenero(genero: Genero): string {
  return GENEROS.find((g) => g.valor === genero)?.etiqueta ?? 'Prefiere no decirlo';
}

export function etiquetaGeneroGrupo(genero: Genero): string {
  return GENEROS.find((g) => g.valor === genero)?.etiquetaGrupo ?? 'Sin especificar';
}

export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const DIAS_SEMANA_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Quita acentos y pasa a minúsculas para búsquedas y ordenaciones. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Capitaliza la primera letra (para ciudades escritas en minúsculas). */
export function capitalizar(texto: string): string {
  const limpio = texto.trim();
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}
