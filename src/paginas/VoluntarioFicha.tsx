import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DialogoBorrado } from '../componentes/DialogoBorrado';
import { EtiquetaTipo } from '../componentes/EtiquetaTipo';
import { MiniCalendario } from '../componentes/MiniCalendario';
import {
  Cargando,
  EnlaceModal,
  useCerrar,
  useEsModal,
} from '../componentes/navegacion';
import { iniciales } from '../componentes/TarjetaVoluntario';
import {
  IconoCalendario,
  IconoEditar,
  IconoFlechaIzquierda,
  IconoPapelera,
  IconoSobre,
  IconoTelefono,
} from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { eliminarVoluntario } from '../firebase/datos';
import { mensajeErrorFirestore } from '../firebase/errores';
import { etiquetaGenero } from '../lib/constantes';
import { ocupacionEnDia, ordenarActividadesPorInicio, rangoDe } from '../lib/disponibilidad';
import {
  edad,
  formatearFechaMedia,
  formatearRangoCorto,
  hoyISO,
} from '../lib/fechas';
import type { Actividad, Voluntario } from '../tipos';

function FilaActividad({ actividad, pasada }: { actividad: Actividad; pasada?: boolean }) {
  const [inicio, fin] = rangoDe(actividad);
  return (
    <EnlaceModal
      to={`/actividades/${actividad.id}`}
      className={`fila-actividad${pasada ? ' pasada' : ''}`}
      etiqueta={`Abrir actividad: ${actividad.titulo}`}
    >
      <span className="fila-actividad-fecha">
        <IconoCalendario tamano={15} />
        {formatearRangoCorto(inicio, fin)}
      </span>
      <span className="fila-actividad-titulo">{actividad.titulo}</span>
      <EtiquetaTipo tipo={actividad.tipo} />
    </EnlaceModal>
  );
}

export function VoluntarioFicha() {
  const { id } = useParams<{ id: string }>();
  const { voluntarios, actividades, asignaciones, cargandoVoluntarios, errorVoluntarios } = useDatos();
  const esModal = useEsModal();
  const cerrar = useCerrar();
  const [confirmando, setConfirmando] = useState(false);
  const ultimo = useRef<Voluntario | null>(null);
  const hoy = hoyISO();

  const encontrado = voluntarios.find((v) => v.id === id);
  if (encontrado) ultimo.current = encontrado;
  const voluntario = encontrado ?? ultimo.current;

  const asignadas = useMemo(() => {
    if (!voluntario) return { proximas: [] as Actividad[], pasadas: [] as Actividad[] };
    const suyas = actividades.filter((a) => a.voluntarioIds.includes(voluntario.id));
    const proximas = suyas
      .filter((a) => rangoDe(a)[1] >= hoy)
      .sort(ordenarActividadesPorInicio);
    const pasadas = suyas
      .filter((a) => rangoDe(a)[1] < hoy)
      .sort((a, b) => ordenarActividadesPorInicio(b, a));
    return { proximas, pasadas };
  }, [actividades, voluntario, hoy]);

  if (!voluntario) {
    if (cargandoVoluntarios) return <Cargando texto="Cargando voluntario…" />;
    return (
      <div className={`vacio${esModal ? '' : ' ficha-pagina'}`}>
        <h1 className="vacio-titulo">Voluntario no encontrado</h1>
        <p className="vacio-texto">
          {errorVoluntarios ?? 'Puede que se haya eliminado o que el enlace no sea correcto.'}
        </p>
        <Link to="/voluntarios" className="boton boton-primario boton-pequeno">
          Ir a voluntarios
        </Link>
      </div>
    );
  }

  const anios = edad(voluntario.fechaNacimiento, hoy);
  const ocupadoHoy = ocupacionEnDia(voluntario.id, hoy, actividades);
  const totalAsignadas = asignadas.proximas.length + asignadas.pasadas.length;
  const fechaConsentimiento = voluntario.consentimiento.fecha
    ? voluntario.consentimiento.fecha.toDate().toLocaleDateString('es-ES')
    : null;

  const confirmarBorrado = async () => {
    try {
      await eliminarVoluntario(voluntario.id, asignaciones);
      cerrar('/voluntarios');
    } catch (fallo) {
      throw new Error(mensajeErrorFirestore(fallo));
    }
  };

  return (
    <article className={`ficha ficha-voluntario${esModal ? ' en-modal' : ' ficha-pagina'}`}>
      {!esModal && (
        <Link to="/voluntarios" className="volver">
          <IconoFlechaIzquierda tamano={16} />
          Voluntarios
        </Link>
      )}

      <header className="ficha-cabecera ficha-cabecera-voluntario">
        <span className="avatar avatar-grande" aria-hidden="true">
          {iniciales(voluntario.nombre)}
        </span>
        <div>
          <h1 className="ficha-titulo">{voluntario.nombre}</h1>
          <p className="ficha-meta-simple">
            {[voluntario.ciudad, anios !== null ? `${anios} años` : null, etiquetaGenero(voluntario.genero)]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <span className={`estado-hoy ${ocupadoHoy.length > 0 ? 'ocupado' : 'libre'}`}>
            <span className="punto-estado" aria-hidden="true" />
            {ocupadoHoy.length > 0
              ? `Ocupado hoy en ${ocupadoHoy.map((a) => `«${a.titulo}»`).join(', ')}`
              : 'Libre hoy'}
          </span>
        </div>
      </header>

      <dl className="datos-voluntario">
        <div>
          <dt>Fecha de nacimiento</dt>
          <dd>
            {formatearFechaMedia(voluntario.fechaNacimiento)}
            {anios !== null && <span className="dato-secundario"> · {anios} años</span>}
          </dd>
        </div>
        <div>
          <dt>Documento de identidad</dt>
          <dd>{voluntario.dni || '—'}</dd>
        </div>
        <div>
          <dt>Género</dt>
          <dd>{etiquetaGenero(voluntario.genero)}</dd>
        </div>
        <div>
          <dt>Ciudad</dt>
          <dd>{voluntario.ciudad || '—'}</dd>
        </div>
        <div>
          <dt>Teléfono</dt>
          <dd>
            {voluntario.telefono ? (
              <a href={`tel:${voluntario.telefono.replace(/\s+/g, '')}`}>
                <IconoTelefono tamano={14} /> {voluntario.telefono}
              </a>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>Correo electrónico</dt>
          <dd>
            {voluntario.email ? (
              <a href={`mailto:${voluntario.email}`}>
                <IconoSobre tamano={14} /> {voluntario.email}
              </a>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className="dato-ancho">
          <dt>Observaciones</dt>
          <dd className="dato-observaciones">{voluntario.observaciones || '—'}</dd>
        </div>
        <div className="dato-ancho">
          <dt>Consentimiento de datos</dt>
          <dd>
            {voluntario.consentimiento.aceptado
              ? `Registrado${fechaConsentimiento ? ` el ${fechaConsentimiento}` : ''}.`
              : 'No registrado.'}
          </dd>
        </div>
      </dl>

      <section className="seccion-ficha" aria-labelledby="titulo-proximas">
        <h2 id="titulo-proximas" className="seccion-titulo">
          Próximas actividades <span className="contador">{asignadas.proximas.length}</span>
        </h2>
        {asignadas.proximas.length === 0 ? (
          <p className="vacio-texto">Sin actividades próximas asignadas.</p>
        ) : (
          <div className="lista-filas-actividades">
            {asignadas.proximas.map((actividad) => (
              <FilaActividad key={actividad.id} actividad={actividad} />
            ))}
          </div>
        )}
      </section>

      <section className="seccion-ficha" aria-labelledby="titulo-pasadas">
        <h2 id="titulo-pasadas" className="seccion-titulo">
          Actividades pasadas <span className="contador">{asignadas.pasadas.length}</span>
        </h2>
        {asignadas.pasadas.length === 0 ? (
          <p className="vacio-texto">Sin actividades pasadas asignadas.</p>
        ) : (
          <div className="lista-filas-actividades">
            {asignadas.pasadas.map((actividad) => (
              <FilaActividad key={actividad.id} actividad={actividad} pasada />
            ))}
          </div>
        )}
      </section>

      <section className="seccion-ficha" aria-label="Calendario de ocupación">
        <MiniCalendario voluntarioId={voluntario.id} actividades={actividades} hoy={hoy} />
      </section>

      <div className="acciones-ficha">
        <EnlaceModal to={`/voluntarios/${voluntario.id}/editar`} className="boton boton-fantasma">
          <IconoEditar tamano={16} />
          Editar
        </EnlaceModal>
        <button type="button" className="boton boton-peligro" onClick={() => setConfirmando(true)}>
          <IconoPapelera tamano={16} />
          Eliminar
        </button>
      </div>

      {confirmando && (
        <DialogoBorrado
          titulo="Eliminar voluntario"
          nombre={voluntario.nombre}
          mensaje="Se borrará la ficha del voluntario y se quitará de todas sus actividades. Las actividades no se borran."
          detalle={
            totalAsignadas > 0
              ? `Está apuntado a ${totalAsignadas} ${totalAsignadas === 1 ? 'actividad' : 'actividades'}.`
              : undefined
          }
          onCancelar={() => setConfirmando(false)}
          onConfirmar={confirmarBorrado}
        />
      )}
    </article>
  );
}
