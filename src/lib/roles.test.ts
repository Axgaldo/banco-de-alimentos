import { describe, expect, it } from 'vitest';
import { esRolAdministrador, etiquetaRol, normalizarRol, ordenRol, puedeGestionar } from './roles';

describe('roles', () => {
  it('reconoce el rol administrador y sus alias antiguos', () => {
    expect(normalizarRol('administrador')).toBe('administrador');
    expect(normalizarRol('director')).toBe('administrador');
    expect(normalizarRol('admin')).toBe('administrador');
    expect(normalizarRol(' Administrador ')).toBe('administrador');
  });

  it('reconoce editor y voluntario', () => {
    expect(normalizarRol('editor')).toBe('editor');
    expect(normalizarRol('voluntario')).toBe('voluntario');
  });

  it('trata roles desconocidos o ausentes como voluntario', () => {
    expect(normalizarRol(undefined)).toBe('voluntario');
    expect(normalizarRol('superusuario')).toBe('voluntario');
  });

  it('solo el administrador tiene rol de administrador', () => {
    expect(esRolAdministrador('administrador')).toBe(true);
    expect(esRolAdministrador('editor')).toBe(false);
    expect(esRolAdministrador('voluntario')).toBe(false);
    expect(esRolAdministrador(null)).toBe(false);
  });

  it('administrador y editor pueden gestionar; voluntario no', () => {
    expect(puedeGestionar('administrador')).toBe(true);
    expect(puedeGestionar('editor')).toBe(true);
    expect(puedeGestionar('voluntario')).toBe(false);
    expect(puedeGestionar(undefined)).toBe(false);
  });

  it('muestra etiquetas legibles y ordena los roles', () => {
    expect(etiquetaRol('administrador')).toBe('Administrador');
    expect(etiquetaRol('editor')).toBe('Editor');
    expect(etiquetaRol('voluntario')).toBe('Voluntario');
    expect(ordenRol('administrador')).toBeLessThan(ordenRol('editor'));
    expect(ordenRol('editor')).toBeLessThan(ordenRol('voluntario'));
  });
});
