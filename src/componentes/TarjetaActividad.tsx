import type { Actividad } from '../tipos';
import { MESES_CORTOS } from '../lib/constantes';
import {
  formatearHorario,
  formatearRangoCorto,
  partesISO,
} from '../lib/fechas';
import { rangoDe } from '../lib/disponibilidad';
import { EnlaceModal } from './navegacion';
import { EtiquetaTipo } from './EtiquetaTipo';
import { IconoCalendario, IconoLugar, IconoReloj, IconoUsuario } from './Iconos';

interface Props {
  actividad: Actividad;
  /** Solo debe ser true para usuarios autorizados (los invitados no ven voluntarios). */
  mostrarVoluntarios?: boolean;
  compacta?: boolean;
}

export function TarjetaActividad({ actividad, mostrarVoluntarios = false, compacta = false }: Props) {
  const [inicio, fin] = rangoDe(actividad);
  const { dia, mes } = partesISO(actividad.fecha);
  const horario = formatearHorario(actividad.horaInicio, actividad.horaFin);
  const voluntarios = actividad.voluntarioIds.length;
  const sitio = [actividad.ciudad, actividad.lugar].filter(Boolean).join(' · ');

  return (
    <EnlaceModal
      to={`/actividades/${actividad.id}`}
      className={`tarjeta tarjeta-actividad${compacta ? ' compacta' : ''}`}
      etiqueta={`Abrir actividad: ${actividad.titulo}`}
    >
      <span className="fecha-bloque" aria-hidden="true">
        <span className="fecha-dia">{dia}</span>
        <span className="fecha-mes">{MESES_CORTOS[mes - 1]}</span>
      </span>
      <span className="tarjeta-cuerpo">
        <span className="tarjeta-fila-superior">
          <EtiquetaTipo tipo={actividad.tipo} />
          {mostrarVoluntarios && (
            <span className="cuenta-voluntarios" title="Voluntarios apuntados">
              <IconoUsuario tamano={14} />
              {voluntarios}
            </span>
          )}
        </span>
        <span className="tarjeta-titulo">{actividad.titulo}</span>
        <span className="tarjeta-meta">
          <span>
            <IconoCalendario tamano={14} />
            {formatearRangoCorto(inicio, fin)}
          </span>
          {horario && (
            <span>
              <IconoReloj tamano={14} />
              {horario}
            </span>
          )}
          {sitio && (
            <span>
              <IconoLugar tamano={14} />
              {sitio}
            </span>
          )}
        </span>
      </span>
    </EnlaceModal>
  );
}
