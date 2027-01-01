import { describe, expect, it } from 'vitest';
import type { Actividad } from '../tipos';
import {
  actividadesDeHoy,
  actividadesEnRango,
  actividadesQueOcupan,
  estadoVoluntarioEnActividad,
  ocupacionEnDia,
  proximaActividad,
  rangoDe,
  rangosSolapan,
} from './disponibilidad';

function actividad(
  id: string,
  fecha: string,
  voluntarioIds: string[] = [],
  extra: Partial<Actividad> = {},
): Actividad {
  return {
    id,
    titulo: `Actividad ${id}`,
    tipo: 'charla',
    fecha,
    fechaFin: null,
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
    ...extra,
  };
}

describe('disponibilidad', () => {
  it('calcula el rango de una actividad de uno o varios días', () => {
    expect(rangoDe({ fecha: '2027-01-10', fechaFin: null })).toEqual(['2027-01-10', '2027-01-10']);
    expect(rangoDe({ fecha: '2027-01-10', fechaFin: '2027-01-12' })).toEqual([
      '2027-01-10',
      '2027-01-12',
    ]);
    // Una fechaFin anterior se ignora por seguridad.
    expect(rangoDe({ fecha: '2027-01-10', fechaFin: '2027-01-09' })).toEqual([
      '2027-01-10',
      '2027-01-10',
    ]);
  });

  it('detecta solapamientos totales y parciales', () => {
    expect(rangosSolapan('2027-01-10', '2027-01-10', '2027-01-10', '2027-01-10')).toBe(true);
    expect(rangosSolapan('2027-01-10', '2027-01-12', '2027-01-12', '2027-01-15')).toBe(true);
    expect(rangosSolapan('2027-01-10', '2027-01-12', '2027-01-13', '2027-01-15')).toBe(false);
    expect(rangosSolapan('2027-01-10', '2027-01-10', '2027-01-11', '2027-01-11')).toBe(false);
  });

  it('filtra actividades por rango de fechas', () => {
    const lista = [
      actividad('a', '2027-01-05'),
      actividad('b', '2027-01-10', [], { fechaFin: '2027-01-12' }),
      actividad('c', '2027-01-15'),
    ];
    expect(actividadesEnRango(lista, '2027-01-10', '2027-01-10').map((a) => a.id)).toEqual(['b']);
    expect(actividadesEnRango(lista, '2027-01-12', '2027-01-15').map((a) => a.id)).toEqual(['b', 'c']);
    expect(actividadesDeHoy(lista, '2027-01-11').map((a) => a.id)).toEqual(['b']);
  });

  it('elige la próxima actividad desde hoy por fecha y hora', () => {
    const lista = [
      actividad('tarde', '2027-01-10', [], { horaInicio: '17:00' }),
      actividad('manana', '2027-01-10', [], { horaInicio: '09:00' }),
      actividad('pasada', '2027-01-09'),
      actividad('futura', '2027-01-11'),
      // Actividad en curso que empezó ayer: hoy ya está activa pero no es «próxima».
      actividad('en-curso', '2027-01-09', [], { fechaFin: '2027-01-11' }),
    ];
    expect(proximaActividad(lista, '2027-01-10')?.id).toBe('manana');
    expect(proximaActividad(lista, '2027-01-12')?.id).toBeUndefined();
  });

  it('determina si un voluntario está libre, ocupado o asignado', () => {
    const objetivo = actividad('objetivo', '2027-01-10', ['u-asignado'], {
      fechaFin: '2027-01-11',
    });
    const lista = [
      objetivo,
      actividad('conflicto', '2027-01-11', ['u-ocupado', 'u-asignado']),
      actividad('otro-dia', '2027-01-15', ['u-libre']),
    ];

    expect(estadoVoluntarioEnActividad('u-asignado', objetivo, lista)).toEqual({
      estado: 'asignado',
      conflictos: [],
    });

    const ocupado = estadoVoluntarioEnActividad('u-ocupado', objetivo, lista);
    expect(ocupado.estado).toBe('ocupado');
    expect(ocupado.conflictos.map((a) => a.id)).toEqual(['conflicto']);

    expect(estadoVoluntarioEnActividad('u-libre', objetivo, lista)).toEqual({
      estado: 'libre',
      conflictos: [],
    });
  });

  it('detecta actividades de un voluntario en un día concreto', () => {
    const lista = [
      actividad('a', '2027-01-10', ['v1'], { fechaFin: '2027-01-12' }),
      actividad('b', '2027-01-11', ['v1']),
      actividad('c', '2027-01-11', ['v2']),
    ];
    expect(ocupacionEnDia('v1', '2027-01-11', lista).map((a) => a.id)).toEqual(['a', 'b']);
    expect(ocupacionEnDia('v1', '2027-01-13', lista)).toEqual([]);
    expect(ocupacionEnDia('v2', '2027-01-10', lista)).toEqual([]);
    expect(actividadesQueOcupan('v1', ['2027-01-12', '2027-01-12'], lista).map((a) => a.id)).toEqual([
      'a',
    ]);
  });
});
