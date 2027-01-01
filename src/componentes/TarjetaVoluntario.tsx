import type { Actividad, Voluntario } from '../tipos';
import { edad } from '../lib/fechas';
import { ocupacionEnDia } from '../lib/disponibilidad';
import { EnlaceModal } from './navegacion';
import { IconoLugar } from './Iconos';

interface Props {
  voluntario: Voluntario;
  actividades: Actividad[];
  hoy: string;
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primera = partes[0][0] ?? '';
  const segunda = partes.length > 1 ? (partes[partes.length - 1][0] ?? '') : '';
  return (primera + segunda).toUpperCase();
}

export function TarjetaVoluntario({ voluntario, actividades, hoy }: Props) {
  const ocupado = ocupacionEnDia(voluntario.id, hoy, actividades);
  const anios = edad(voluntario.fechaNacimiento, hoy);
  const total = actividades.filter((a) => a.voluntarioIds.includes(voluntario.id)).length;

  return (
    <EnlaceModal
      to={`/voluntarios/${voluntario.id}`}
      className="tarjeta tarjeta-voluntario"
      etiqueta={`Abrir ficha de ${voluntario.nombre}`}
    >
      <span className="avatar" aria-hidden="true">
        {iniciales(voluntario.nombre)}
      </span>
      <span className="tarjeta-cuerpo">
        <span className="tarjeta-titulo">{voluntario.nombre}</span>
        <span className="tarjeta-meta">
          <span>
            <IconoLugar tamano={14} />
            {voluntario.ciudad || 'Sin ciudad'}
          </span>
          {anios !== null && <span>{anios} años</span>}
          <span>
            {total} {total === 1 ? 'actividad' : 'actividades'}
          </span>
        </span>
        <span className={`estado-hoy ${ocupado.length > 0 ? 'ocupado' : 'libre'}`}>
          <span className="punto-estado" aria-hidden="true" />
          {ocupado.length > 0
            ? `Ocupado hoy (${ocupado.length} ${ocupado.length === 1 ? 'actividad' : 'actividades'})`
            : 'Libre hoy'}
        </span>
      </span>
    </EnlaceModal>
  );
}
