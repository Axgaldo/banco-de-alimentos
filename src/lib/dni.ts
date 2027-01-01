export type TipoDocumento = 'dni' | 'nie' | 'pasaporte';

export interface ResultadoDocumento {
  valido: boolean;
  tipo: TipoDocumento | null;
  normalizado: string;
  error: string | null;
}

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** Normaliza un DNI/NIE/pasaporte: mayúsculas, sin espacios, guiones ni puntos. */
export function normalizarDocumento(entrada: string): string {
  return entrada.toUpperCase().replace(/[\s\-.]/g, '');
}

/**
 * Valida DNI o NIE español (con letra correcta). Si no tiene formato español pero es
 * alfanumérico de 5 a 20 caracteres, se acepta como pasaporte u otro documento.
 */
export function validarDocumento(entrada: string): ResultadoDocumento {
  const normalizado = normalizarDocumento(entrada ?? '');
  if (!normalizado) {
    return { valido: false, tipo: null, normalizado, error: 'El documento es obligatorio.' };
  }

  const dni = /^(\d{8})([A-Z])$/.exec(normalizado);
  if (dni) {
    const esperada = LETRAS_DNI[Number(dni[1]) % 23];
    if (dni[2] !== esperada) {
      return {
        valido: false,
        tipo: 'dni',
        normalizado,
        error: 'La letra del DNI no corresponde al número.',
      };
    }
    return { valido: true, tipo: 'dni', normalizado, error: null };
  }

  const nie = /^([XYZ])(\d{7})([A-Z])$/.exec(normalizado);
  if (nie) {
    const prefijo = { X: '0', Y: '1', Z: '2' }[nie[1] as 'X' | 'Y' | 'Z'];
    const esperada = LETRAS_DNI[Number(prefijo + nie[2]) % 23];
    if (nie[3] !== esperada) {
      return {
        valido: false,
        tipo: 'nie',
        normalizado,
        error: 'La letra del NIE no corresponde al número.',
      };
    }
    return { valido: true, tipo: 'nie', normalizado, error: null };
  }

  // Cualquier otra cosa que parezca un DNI/NIE mal formado es un error, no un pasaporte.
  if (/^[\dXYZ][\dA-Z]{6,10}$/.test(normalizado)) {
    return {
      valido: false,
      tipo: null,
      normalizado,
      error: 'El DNI/NIE no tiene un formato válido (8 cifras y letra, o X/Y/Z, 7 cifras y letra).',
    };
  }

  if (/^[A-Z0-9]{5,20}$/.test(normalizado)) {
    return { valido: true, tipo: 'pasaporte', normalizado, error: null };
  }

  return {
    valido: false,
    tipo: null,
    normalizado,
    error: 'Introduce un DNI/NIE válido o un pasaporte de 5 a 20 letras y números.',
  };
}

export function etiquetaDocumento(tipo: TipoDocumento | null): string {
  if (tipo === 'dni') return 'DNI';
  if (tipo === 'nie') return 'NIE';
  if (tipo === 'pasaporte') return 'Pasaporte u otro documento';
  return 'Documento';
}
