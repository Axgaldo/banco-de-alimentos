import { describe, expect, it } from 'vitest';
import type { Actividad, Voluntario } from '../tipos';
import { calcularResumen, rangoPeriodo } from './estadisticas';

function actividad(id: string, fecha: string, voluntarioIds: string[], fechaFin: string | null = null): Actividad {
  return {
    id,
    titulo: `Actividad ${id}`,
    tipo: 'charla',
    fecha,
    fechaFin,
    horaInicio: null,
    horaFin: null,
    ciudad: 'Granada',
    lugar: '',
    descripcion: '',
    imagen: null,
    creadoPor: null,
    createdAt: null,
    updatedAt: null,
    voluntarioIds,
  };
}

function voluntario(id: string, nombre: string): Voluntario {
  return {
    id,
    nombre,
    fechaNacimiento: '2000-01-01',
    dni: '12345678Z',
    genero: 'no_especifica',
    ciudad: 'Granada',
    telefono: '',
    email: '',
    observaciones: '',
    consentimiento: { aceptado: true, fecha: null },
    createdAt: null,
    updatedAt: null,
  };
}

const voluntarios = [voluntario('v1', 'Ana'), voluntario('v2', 'Bruno'), voluntario('v3', 'Carla')];

// 2027-01-01 es viernes: semana del 28 dic 2026 al 3 ene 2027.
const actividades = [
  actividad('dic', '2026-12-29', ['v1'], '2027-01-01'), // solapa con la semana y con el año nuevo
  actividad('ene1', '2027-01-02', ['v1', 'v2']),
  actividad('ene2', '2027-01-10', ['v2']),
  actividad('ene3', '2027-01-11', ['v2', 'v3']),
];

describe('estadísticas', () => {
  it('calcula los rangos de semana, mes y total', () => {
    expect(rangoPeriodo('semana', '2027-01-01')).toEqual(['2026-12-28', '2027-01-03']);
    expect(rangoPeriodo('mes', '2027-01-01')).toEqual(['2027-01-01', '2027-01-31']);
    expect(rangoPeriodo('total', '2027-01-01')).toBeNull();
  });

  it('resume la semana actual teniendo en cuenta actividades que solapan', () => {
    const resumen = calcularResumen(actividades, voluntarios, 'semana', '2027-01-01');
    expect(resumen.totalActividades).toBe(2); // dic (solapa) + ene1
    expect(resumen.totalAsignaciones).toBe(3);
    expect(resumen.voluntariosDistintos).toBe(2);
    expect(resumen.ranking.map((r) => [r.voluntario.nombre, r.total])).toEqual([
      ['Ana', 2],
      ['Bruno', 1],
    ]);
    expect(resumen.maximo).toBe(2);
  });

  it('resume el mes actual', () => {
    const resumen = calcularResumen(actividades, voluntarios, 'mes', '2027-01-01');
    // ene1, ene2, ene3 (dic termina el 1 ene y solapa con enero).
    expect(resumen.totalActividades).toBe(4);
    expect(resumen.totalAsignaciones).toBe(1 + 2 + 1 + 2);
    expect(resumen.ranking[0]).toMatchObject({ voluntario: { nombre: 'Bruno' }, total: 3 });
    expect(resumen.ranking[1]).toMatchObject({ voluntario: { nombre: 'Ana' }, total: 2 });
    expect(resumen.ranking[2]).toMatchObject({ voluntario: { nombre: 'Carla' }, total: 1 });
  });

  it('resume el histórico completo y desempata por nombre', () => {
    const resumen = calcularResumen(actividades, voluntarios, 'total', '2027-01-01');
    expect(resumen.totalActividades).toBe(4);
    expect(resumen.totalAsignaciones).toBe(6);
    expect(resumen.voluntariosDistintos).toBe(3);
    expect(resumen.ranking.map((r) => r.total)).toEqual([3, 2, 1]);
    expect(resumen.ranking.map((r) => r.voluntario.nombre)).toEqual(['Bruno', 'Ana', 'Carla']);
  });

  it('devuelve un resumen vacío sin actividades', () => {
    const resumen = calcularResumen([], voluntarios, 'total', '2027-01-01');
    expect(resumen).toEqual({
      totalActividades: 0,
      totalAsignaciones: 0,
      voluntariosDistintos: 0,
      ranking: [],
      maximo: 0,
    });
  });
});
