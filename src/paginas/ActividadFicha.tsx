import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DialogoBorrado } from '../componentes/DialogoBorrado';
import { GestionVoluntarios } from '../componentes/GestionVoluntarios';
import { EtiquetaTipo } from '../componentes/EtiquetaTipo';
import { Cargando, EnlaceModal, useCerrar, useEsModal } from '../componentes/navegacion';
import {
  IconoCandado,
  IconoCalendario,
  IconoEditar,
  IconoFlechaIzquierda,
  IconoLugar,
  IconoPapelera,
  IconoReloj,
} from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import { eliminarActividad } from '../firebase/datos';
import { mensajeErrorFirestore } from '../firebase/errores';
import { rangoDe } from '../lib/disponibilidad';
import { formatearHorario, formatearRangoLargo } from '../lib/fechas';
import type { Actividad } from '../tipos';

export function ActividadFicha() {
  const { id } = useParams<{ id: string }>();
  const { actividades, asignaciones, cargandoActividades, errorActividades } = useDatos();
  const { autorizado } = useSesion();
  const esModal = useEsModal();
  const cerrar = useCerrar();
  const [confirmando, setConfirmando] = useState(false);
  const ultima = useRef<Actividad | null>(null);

  const encontrada = actividades.find((a) => a.id === id);
  if (encontrada) ultima.current = encontrada;
  const actividad = encontrada ?? ultima.current;

  if (!actividad) {
    if (cargandoActividades) return <Cargando texto="Cargando actividad…" />;
    return (
      <div className="vacio ficha-pagina">
        <h1 className="vacio-titulo">Actividad no encontrada</h1>
        <p className="vacio-texto">
          {errorActividades ?? 'Puede que se haya eliminado o que el enlace no sea correcto.'}
        </p>
        <Link to="/actividades" className="boton boton-primario boton-pequeno">
          Ir a actividades
        </Link>
      </div>
    );
  }

  const [inicio, fin] = rangoDe(actividad);
  const horario = formatearHorario(actividad.horaInicio, actividad.horaFin);
  const sitio = [actividad.ciudad, actividad.lugar].filter(Boolean).join(' · ');
  const rutaActual = `/actividades/${actividad.id}`;

  const confirmarBorrado = async () => {
    try {
      await eliminarActividad(actividad.id, asignaciones);
      cerrar('/actividades');
    } catch (fallo) {
      throw new Error(mensajeErrorFirestore(fallo));
    }
  };

  return (
    <article className={`ficha ficha-actividad${esModal ? ' en-modal' : ' ficha-pagina'}`}>
      {!esModal && (
        <Link to="/actividades" className="volver">
          <IconoFlechaIzquierda tamano={16} />
          Actividades
        </Link>
      )}

      <header className="ficha-cabecera">
        <div className="ficha-etiquetas">
          <EtiquetaTipo tipo={actividad.tipo} />
        </div>
        <h1 className="ficha-titulo">{actividad.titulo}</h1>
        <div className="ficha-meta">
          <span>
            <IconoCalendario tamano={16} />
            {formatearRangoLargo(inicio, fin)}
          </span>
          {horario && (
            <span>
              <IconoReloj tamano={16} />
              {horario}
            </span>
          )}
          {sitio && (
            <span>
              <IconoLugar tamano={16} />
              {sitio}
            </span>
          )}
        </div>
      </header>

      {actividad.descripcion && <p className="ficha-descripcion">{actividad.descripcion}</p>}

      {autorizado ? (
        <GestionVoluntarios actividad={actividad} />
      ) : (
        <div className="aviso-bloqueado">
          <IconoCandado tamano={18} />
          <p>
            Los voluntarios apuntados solo son visibles para cuentas autorizadas.{' '}
            <Link to={`/entrar?volver=${encodeURIComponent(rutaActual)}`}>
              Entra con tu cuenta
            </Link>
            .
          </p>
        </div>
      )}

      {autorizado && (
        <div className="acciones-ficha">
          <EnlaceModal
            to={`/actividades/${actividad.id}/editar`}
            className="boton boton-fantasma"
          >
            <IconoEditar tamano={16} />
            Editar
          </EnlaceModal>
          <button
            type="button"
            className="boton boton-peligro"
            onClick={() => setConfirmando(true)}
          >
            <IconoPapelera tamano={16} />
            Eliminar
          </button>
        </div>
      )}

      {confirmando && (
        <DialogoBorrado
          titulo="Eliminar actividad"
          nombre={actividad.titulo}
          mensaje="Se borrará la actividad y las asignaciones de sus voluntarios. Los voluntarios y sus fichas no se borran."
          detalle={
            actividad.voluntarioIds.length > 0
              ? `Ahora mismo tiene ${actividad.voluntarioIds.length} ${actividad.voluntarioIds.length === 1 ? 'voluntario apuntado' : 'voluntarios apuntados'}.`
              : undefined
          }
          onCancelar={() => setConfirmando(false)}
          onConfirmar={confirmarBorrado}
        />
      )}
    </article>
  );
}
