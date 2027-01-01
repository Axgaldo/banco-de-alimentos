import { describe, expect, it } from 'vitest';
import { etiquetaDocumento, normalizarDocumento, validarDocumento } from './dni';

describe('dni', () => {
  it('normaliza espacios, guiones, puntos y minúsculas', () => {
    expect(normalizarDocumento(' 12.345.678-z ')).toBe('12345678Z');
    expect(normalizarDocumento('x-1234567-l')).toBe('X1234567L');
  });

  it('acepta un DNI válido con la letra correcta', () => {
    const resultado = validarDocumento('12345678Z');
    expect(resultado.valido).toBe(true);
    expect(resultado.tipo).toBe('dni');
    expect(resultado.error).toBeNull();
  });

  it('rechaza un DNI con letra incorrecta', () => {
    const resultado = validarDocumento('12345678A');
    expect(resultado.valido).toBe(false);
    expect(resultado.tipo).toBe('dni');
    expect(resultado.error).toContain('letra del DNI');
  });

  it('acepta un NIE válido y rechaza uno con letra incorrecta', () => {
    const valido = validarDocumento('X1234567L');
    expect(valido.valido).toBe(true);
    expect(valido.tipo).toBe('nie');

    const invalido = validarDocumento('X1234567A');
    expect(invalido.valido).toBe(false);
    expect(invalido.tipo).toBe('nie');
    expect(invalido.error).toContain('letra del NIE');
  });

  it('rechaza DNI/NIE mal formados en lugar de tratarlos como pasaporte', () => {
    expect(validarDocumento('1234567').valido).toBe(false);
    expect(validarDocumento('12345678').valido).toBe(false);
    expect(validarDocumento('X123456L').valido).toBe(false);
  });

  it('acepta pasaportes alfanuméricos de 5 a 20 caracteres', () => {
    const pasaporte = validarDocumento('AB123456');
    expect(pasaporte.valido).toBe(true);
    expect(pasaporte.tipo).toBe('pasaporte');
    expect(validarDocumento('abc12').valido).toBe(true);
    expect(validarDocumento('abc').valido).toBe(false);
    expect(validarDocumento('').valido).toBe(false);
  });

  it('etiqueta cada tipo de documento', () => {
    expect(etiquetaDocumento('dni')).toBe('DNI');
    expect(etiquetaDocumento('nie')).toBe('NIE');
    expect(etiquetaDocumento('pasaporte')).toContain('Pasaporte');
    expect(etiquetaDocumento(null)).toBe('Documento');
  });
});
