import { useMemo } from 'react';
import type { Actividad } from '../tipos';
import { DIAS_SEMANA_CORTOS } from '../lib/constantes';
import {
  esFechaISO,
  formatearFechaCorta,
  formatearFechaMedia,
  nombreMes,
  partesISO,
  rejillaMes,
  textoCuentaAtras,
} from '../lib/fechas';
import {
  actividadesDeHoy,
  actividadesEnRango,
  ordenarActividadesPorInicio,
  proximaActividad,
} from '../lib/disponibilidad';
import { IconoFlechaDerecha, IconoFlechaIzquierda } from './Iconos';

interface Props {
  anio: number;
  mes: number; // 1-12
  hoy: string;
  actividades: Actividad[];
  autorizado: boolean;
  onCambiarMes: (anio: number, mes: number) => void;
  onDia: (iso: string) => void;
  onAbrirActividad: (id: string) => void;
}

export function desplazarMes(anio: number, mes: number, delta: number): { anio: number; mes: number } {
  const total = anio * 12 + (mes - 1) + delta;
  return { anio: Math.floor(total / 12), mes: (((total % 12) + 12) % 12) + 1 };
}

export function mensajeCalendario(actividades: Actividad[], hoy: string): string {
  const hoyActividades = actividadesDeHoy(actividades, hoy);
  if (hoyActividades.length > 0) {
    const titulos = hoyActividades.map((a) => `«${a.titulo}»`).join(', ');
    return `Hoy hay ${hoyActividades.length} ${hoyActividades.length === 1 ? 'actividad' : 'actividades'}: ${titulos}.`;
  }
  const proxima = proximaActividad(actividades, hoy);
  if (proxima) {
    return `Próxima actividad: «${proxima.titulo}» · ${textoCuentaAtras(proxima.fecha, hoy)} (${formatearFechaCorta(proxima.fecha)}).`;
  }
  return 'No hay actividades próximas.';
}

export function Calendario({
  anio,
  mes,
  hoy,
  actividades: todas,
  autorizado,
  onCambiarMes,
  onDia,
  onAbrirActividad,
}: Props) {
  const { anio: anioHoy, mes: mesHoy } = partesISO(hoy);
  const celdas = useMemo(() => rejillaMes(anio, mes), [anio, mes]);
  const mensaje = useMemo(() => mensajeCalendario(todas, hoy), [todas, hoy]);
  const anterior = desplazarMes(anio, mes, -1);
  const siguiente = desplazarMes(anio, mes, 1);

  return (
    <section className="calendario" aria-label="Calendario de actividades">
      <div className="calendario-mensaje" role="status">
        {mensaje}
      </div>

      <div className="calendario-cabecera">
        <button
          type="button"
          className="boton-icono boton-icono-pequeno"
          onClick={() => onCambiarMes(anterior.anio, anterior.mes)}
          aria-label="Mes anterior"
          title="Mes anterior"
        >
          <IconoFlechaIzquierda tamano={18} />
        </button>
        <h2 className="calendario-titulo">
          {nombreMes(mes)} {anio}
        </h2>
        <button
          type="button"
          className="boton-icono boton-icono-pequeno"
          onClick={() => onCambiarMes(siguiente.anio, siguiente.mes)}
          aria-label="Mes siguiente"
          title="Mes siguiente"
        >
          <IconoFlechaDerecha tamano={18} />
        </button>
        <button
          type="button"
          className="boton boton-fantasma boton-pequeno calendario-hoy"
          onClick={() => onCambiarMes(anioHoy, mesHoy)}
          disabled={anio === anioHoy && mes === mesHoy}
        >
          Hoy
        </button>
      </div>

      <div className="calendario-dias" aria-hidden="true">
        {DIAS_SEMANA_CORTOS.map((dia, indice) => (
          <span key={indice} className="calendario-dia-semana">
            {dia}
          </span>
        ))}
      </div>

      <div className="calendario-rejilla">
        {celdas.map(({ iso, delMes }) => {
          if (!delMes) {
            return (
              <div key={iso} className="celda celda-fuera" aria-hidden="true">
                <span className="celda-numero">{partesISO(iso).dia}</span>
              </div>
            );
          }
          const esHoy = iso === hoy;
          const eventos = actividadesEnRango(todas, iso, iso).sort(ordenarActividadesPorInicio);
          const visibles = eventos.slice(0, 3);
          const ocultos = eventos.length - visibles.length;
          const etiquetaDia = esFechaISO(iso) ? formatearFechaMedia(iso) : iso;
          return (
            <div key={iso} className={`celda${esHoy ? ' celda-hoy' : ''}`}>
              <button
                type="button"
                className="celda-fondo"
                onClick={() => onDia(iso)}
                aria-label={
                  autorizado
                    ? `Crear actividad el ${etiquetaDia}`
                    : `Entrar para crear una actividad el ${etiquetaDia}`
                }
                title={autorizado ? 'Crear actividad este día' : 'Entra para crear una actividad'}
              />
              <span className="celda-numero" aria-hidden="true">
                {partesISO(iso).dia}
              </span>
              <span className="celda-eventos">
                {visibles.map((actividad) => (
                  <button
                    key={actividad.id}
                    type="button"
                    className={`evento-punto tipo-${actividad.tipo}`}
                    onClick={(evento) => {
                      evento.stopPropagation();
                      onAbrirActividad(actividad.id);
                    }}
                    title={actividad.titulo}
                    aria-label={`Abrir Actividad: ${actividad.titulo} (${etiquetaDia})`}
                  />
                ))}
                {ocultos > 0 && (
                  <span className="celda-mas" aria-label={`y ${ocultos} actividades más`}>
                    +{ocultos}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      <p className="calendario-ayuda">
        {autorizado
          ? 'Pulsa un día para crear una actividad; pulsa una barra de color para abrir una actividad.'
          : 'Pulsa una barra de color para abrir una actividad. Entra para crear actividades.'}
      </p>
    </section>
  );
}
