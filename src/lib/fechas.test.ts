import { describe, expect, it } from 'vitest';
import {
  componerISO,
  diasEntre,
  diasDelMes,
  edad,
  esBisiesto,
  esFechaISO,
  esHoraValida,
  finSemana,
  formatearHorario,
  formatearRangoCorto,
  formatearRangoLargo,
  hoyISO,
  inicioSemana,
  partesISO,
  rejillaMes,
  rangoAnio,
  rangoMes,
  sumarDias,
  textoCuentaAtras,
} from './fechas';

describe('fechas', () => {
  it('reconoce años bisiestos y días del mes', () => {
    expect(esBisiesto(2024)).toBe(true);
    expect(esBisiesto(2100)).toBe(false);
    expect(esBisiesto(2000)).toBe(true);
    expect(diasDelMes(2024, 2)).toBe(29);
    expect(diasDelMes(2027, 2)).toBe(28);
    expect(diasDelMes(2027, 4)).toBe(30);
  });

  it('valida fechas ISO reales sin usar UTC', () => {
    expect(esFechaISO('2027-01-01')).toBe(true);
    expect(esFechaISO('2024-02-29')).toBe(true);
    expect(esFechaISO('2027-02-29')).toBe(false);
    expect(esFechaISO('2027-13-01')).toBe(false);
    expect(esFechaISO('2027-1-1')).toBe(false);
    expect(esFechaISO(20270101)).toBe(false);
  });

  it('compone y descompone fechas', () => {
    expect(componerISO(2027, 1, 5)).toBe('2027-01-05');
    expect(partesISO('2027-01-05')).toEqual({ anio: 2027, mes: 1, dia: 5 });
  });

  it('suma días cruzando meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2024-02-28', 1)).toBe('2024-02-29');
    expect(sumarDias('2027-03-01', -1)).toBe('2027-02-28');
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
    expect(diasEntre('2027-01-02', '2026-12-30')).toBe(-3);
  });

  it('calcula la semana de lunes a domingo', () => {
    // 1 de enero de 2027 es viernes.
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28');
    expect(finSemana('2027-01-01')).toBe('2027-01-03');
    expect(inicioSemana('2026-12-28')).toBe('2026-12-28');
  });

  it('calcula rangos de mes y año', () => {
    expect(rangoMes(2024, 2)).toEqual(['2024-02-01', '2024-02-29']);
    expect(rangoAnio(2027)).toEqual(['2027-01-01', '2027-12-31']);
  });

  it('muestra fechas en formato español', () => {
    expect(formatearRangoCorto('2027-01-12')).toBe('12 ene 2027');
    expect(formatearRangoCorto('2027-01-12', '2027-01-14')).toBe('12–14 ene 2027');
    expect(formatearRangoCorto('2026-12-28', '2027-01-02')).toBe('28 dic 2026 – 2 ene 2027');
    expect(formatearRangoLargo('2027-01-12', '2027-01-14')).toBe('12–14 de enero de 2027');
    expect(formatearRangoLargo('2026-12-28', '2027-01-02')).toBe(
      '28 de diciembre de 2026 – 2 de enero de 2027',
    );
    expect(formatearHorario('10:00', '13:30')).toBe('10:00 – 13:30');
    expect(formatearHorario('10:00', null)).toBe('10:00');
    expect(formatearHorario(null, null)).toBe('');
  });

  it('valida horas HH:mm', () => {
    expect(esHoraValida('00:00')).toBe(true);
    expect(esHoraValida('23:59')).toBe(true);
    expect(esHoraValida('24:00')).toBe(false);
    expect(esHoraValida('9:30')).toBe(false);
    expect(esHoraValida('10:60')).toBe(false);
  });

  it('escribe la cuenta atrás en lenguaje natural', () => {
    expect(textoCuentaAtras('2027-01-01', '2027-01-01')).toBe('Hoy');
    expect(textoCuentaAtras('2027-01-02', '2027-01-01')).toBe('Mañana');
    expect(textoCuentaAtras('2027-01-13', '2027-01-01')).toBe('En 12 días');
    expect(textoCuentaAtras('2026-12-31', '2027-01-01')).toBe('Ayer');
    expect(textoCuentaAtras('2026-12-27', '2027-01-01')).toBe('Hace 5 días');
  });

  it('calcula la edad cumplida y descarta fechas futuras', () => {
    expect(edad('2000-01-01', '2027-01-01')).toBe(27);
    expect(edad('2000-01-02', '2027-01-01')).toBe(26);
    expect(edad('2000-01-01', '2027-01-01')).toBe(27);
    expect(edad('2027-01-02', '2027-01-01')).toBeNull();
    expect(edad('fecha-mala', '2027-01-01')).toBeNull();
  });

  it('construye una rejilla de mes completa de lunes a domingo', () => {
    const celdas = rejillaMes(2027, 1);
    // Enero de 2027 empieza en viernes y termina en domingo: 4 días de diciembre + 31 de enero.
    expect(celdas).toHaveLength(35);
    expect(celdas[0]).toEqual({ iso: '2026-12-28', delMes: false });
    expect(celdas[4]).toEqual({ iso: '2027-01-01', delMes: true });
    expect(celdas[celdas.length - 1]).toEqual({ iso: '2027-01-31', delMes: true });
    expect(celdas.filter((c) => c.delMes)).toHaveLength(31);
  });

  it('obtiene la fecha de hoy en formato ISO local', () => {
    expect(hoyISO(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01');
    expect(hoyISO(new Date(2027, 11, 31, 0, 1))).toBe('2027-12-31');
  });
});
