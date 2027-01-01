import type { Rol } from '../tipos';

/**
 * Normaliza el rol guardado en Firestore. Acepta los valores antiguos (`director` y
 * `admin`) como administrador y aplica el principio de mínimo privilegio: cualquier valor
 * desconocido se trata como voluntario.
 */
export function normalizarRol(valor: unknown): Rol {
  const texto = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (texto === 'administrador' || texto === 'director' || texto === 'admin') {
    return 'administrador';
  }
  if (texto === 'editor') return 'editor';
  return 'voluntario';
}

export function esRolAdministrador(rol: Rol | null | undefined): boolean {
  return rol === 'administrador';
}

/** Editor y administrador pueden gestionar actividades, voluntarios y asignaciones. */
export function puedeGestionar(rol: Rol | null | undefined): boolean {
  return rol === 'administrador' || rol === 'editor';
}

export function etiquetaRol(rol: Rol): string {
  if (rol === 'administrador') return 'Administrador';
  if (rol === 'editor') return 'Editor';
  return 'Voluntario';
}

/** Orden de presentación de roles: administrador, editor y voluntario. */
export function ordenRol(rol: Rol): number {
  if (rol === 'administrador') return 0;
  if (rol === 'editor') return 1;
  return 2;
}
