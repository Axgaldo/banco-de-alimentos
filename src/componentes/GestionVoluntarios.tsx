import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import { agregarAsignacion, quitarAsignacion } from '../firebase/datos';
import { mensajeErrorFirestore } from '../firebase/errores';
import { normalizarTexto } from '../lib/constantes';
import {
  estadoVoluntarioEnActividad,
  type EstadoVoluntario,
} from '../lib/disponibilidad';
import { formatearRangoCorto } from '../lib/fechas';
import type { Actividad, Voluntario } from '../tipos';
import { Cargando } from './navegacion';
import { IconoBuscar, IconoCheck, IconoMas } from './Iconos';

interface Item {
  voluntario: Voluntario;
  estado: EstadoVoluntario;
  conflictos: Actividad[];
}

const ORDEN_ESTADO: Record<EstadoVoluntario, number> = { libre: 0, ocupado: 1, asignado: 2 };

function ConfirmarAsignacion({
  voluntario,
  conflictos,
  error,
  onCancelar,
  onConfirmar,
}: {
  voluntario: Voluntario;
  conflictos: Actividad[];
  error: string | null;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}) {
  const [procesando, setProcesando] = useState(false);
  const botonCancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    botonCancelar.current?.focus();
  }, []);

  useEffect(() => {
    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        // Evita que Escape cierre también el modal que contiene este diálogo.
        evento.stopPropagation();
        if (!procesando) onCancelar();
      }
    };
    window.addEventListener('keydown', alPulsarTecla, true);
    return () => window.removeEventListener('keydown', alPulsarTecla, true);
  }, [onCancelar, procesando]);

  const confirmar = async () => {
    setProcesando(true);
    await onConfirmar();
    setProcesando(false);
  };

  return (
    <div
      className="dialogo-fondo"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !procesando) onCancelar();
      }}
    >
      <div
        className="dialogo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogo-asignar-titulo"
        aria-describedby="dialogo-asignar-texto"
      >
        <h2 id="dialogo-asignar-titulo" className="dialogo-titulo">
          {voluntario.nombre} ya tiene actividad ese día
        </h2>
        <div id="dialogo-asignar-texto">
          <p>Está apuntado a:</p>
          <ul className="lista-conflictos">
            {conflictos.map((conflicto) => (
              <li key={conflicto.id}>
                <strong>{conflicto.titulo}</strong> · {formatearRangoCorto(conflicto.fecha, conflicto.fechaFin)}
              </li>
            ))}
          </ul>
          <p>Puedes apuntarlo igualmente si va a hacer doble turno.</p>
        </div>
        {error && (
          <p className="mensaje-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialogo-acciones">
          <button
            type="button"
            className="boton boton-fantasma"
            onClick={onCancelar}
            disabled={procesando}
            ref={botonCancelar}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="boton boton-primario"
            onClick={() => void confirmar()}
            disabled={procesando}
          >
            {procesando ? 'Asignando…' : 'Asignar igualmente'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GestionVoluntarios({ actividad }: { actividad: Actividad }) {
  const { actividades, voluntarios, cargandoVoluntarios } = useDatos();
  const { usuario } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [soloLibres, setSoloLibres] = useState(false);
  const [ocultarAsignados, setOcultarAsignados] = useState(false);
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<{ voluntario: Voluntario; conflictos: Actividad[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');

  const items = useMemo<Item[]>(
    () =>
      voluntarios
        .map((voluntario) => {
          const { estado, conflictos } = estadoVoluntarioEnActividad(
            voluntario.id,
            actividad,
            actividades,
          );
          return { voluntario, estado, conflictos };
        })
        .sort(
          (a, b) =>
            ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado] ||
            a.voluntario.nombre.localeCompare(b.voluntario.nombre, 'es', { sensitivity: 'base' }),
        ),
    [voluntarios, actividades, actividad],
  );

  const cuenta = useMemo(() => {
    let libres = 0;
    let ocupados = 0;
    for (const item of items) {
      if (item.estado === 'libre') libres += 1;
      else if (item.estado === 'ocupado') ocupados += 1;
    }
    return { libres, ocupados, asignados: actividad.voluntarioIds.length };
  }, [items, actividad.voluntarioIds.length]);

  const filtrados = useMemo(() => {
    const texto = normalizarTexto(busqueda);
    return items.filter((item) => {
      if (soloLibres && item.estado !== 'libre') return false;
      if (ocultarAsignados && item.estado === 'asignado') return false;
      if (!texto) return true;
      const v = item.voluntario;
      return normalizarTexto(`${v.nombre} ${v.ciudad} ${v.dni}`).includes(texto);
    });
  }, [items, busqueda, soloLibres, ocultarAsignados]);

  const asignar = async (voluntario: Voluntario): Promise<boolean> => {
    if (!usuario) return false;
    setGuardandoId(voluntario.id);
    setError(null);
    try {
      await agregarAsignacion(actividad.id, voluntario.id, usuario.uid);
      setAviso(`${voluntario.nombre} asignado a la actividad.`);
      return true;
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
      return false;
    } finally {
      setGuardandoId(null);
    }
  };

  const quitar = async (voluntario: Voluntario) => {
    setGuardandoId(voluntario.id);
    setError(null);
    try {
      await quitarAsignacion(actividad.id, voluntario.id);
      setAviso(`${voluntario.nombre} quitado de la actividad.`);
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
    } finally {
      setGuardandoId(null);
    }
  };

  const alternar = (item: Item) => {
    if (guardandoId) return;
    if (item.estado === 'asignado') {
      void quitar(item.voluntario);
    } else if (item.estado === 'ocupado') {
      setError(null);
      setConfirmar({ voluntario: item.voluntario, conflictos: item.conflictos });
    } else {
      void asignar(item.voluntario);
    }
  };

  const hayFiltros = busqueda.trim() !== '' || soloLibres || ocultarAsignados;

  return (
    <section className="gestion-voluntarios" aria-labelledby="titulo-voluntarios">
      <div className="seccion-cabecera">
        <div>
          <h2 id="titulo-voluntarios" className="seccion-titulo">
            Voluntarios apuntados <span className="contador">{cuenta.asignados}</span>
          </h2>
          <p className="seccion-subtitulo">
            {cuenta.libres} {cuenta.libres === 1 ? 'libre' : 'libres'} · {cuenta.ocupados}{' '}
            {cuenta.ocupados === 1 ? 'ocupado' : 'ocupados'} en esas fechas
          </p>
        </div>
        <Link
          to={`/voluntarios/nuevo?asignarA=${encodeURIComponent(actividad.id)}`}
          className="boton boton-primario boton-pequeno"
        >
          <IconoMas tamano={16} />
          Nuevo voluntario
        </Link>
      </div>

      <div className="buscador-campo">
        <IconoBuscar tamano={17} />
        <input
          type="search"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          placeholder="Buscar por nombre, ciudad o DNI"
          aria-label="Buscar voluntario"
        />
      </div>

      <div className="filtros-fila">
        <label className="casilla">
          <input
            type="checkbox"
            checked={soloLibres}
            onChange={(evento) => setSoloLibres(evento.target.checked)}
          />
          Solo libres
        </label>
        <label className="casilla">
          <input
            type="checkbox"
            checked={ocultarAsignados}
            onChange={(evento) => setOcultarAsignados(evento.target.checked)}
          />
          Ocultar asignados
        </label>
        <span className="leyenda-colores" aria-hidden="true">
          <span className="leyenda-item estado-libre">
            <span className="punto-estado" /> Libre
          </span>
          <span className="leyenda-item estado-ocupado">
            <span className="punto-estado" /> Ocupado
          </span>
          <span className="leyenda-item estado-asignado">
            <span className="punto-estado" /> Asignado
          </span>
        </span>
      </div>

      {error && !confirmar && (
        <p className="mensaje-error" role="alert">
          {error}
        </p>
      )}
      <p className="solo-lectores" aria-live="polite">
        {aviso}
      </p>

      {cargandoVoluntarios ? (
        <Cargando texto="Cargando voluntarios…" />
      ) : voluntarios.length === 0 ? (
        <p className="vacio-texto">
          Todavía no hay voluntarios guardados. Crea el primero para apuntarlo a esta actividad.
        </p>
      ) : filtrados.length === 0 ? (
        <div className="vacio-texto">
          <p>Ningún voluntario coincide con los filtros.</p>
          {hayFiltros && (
            <button
              type="button"
              className="boton boton-fantasma boton-pequeno"
              onClick={() => {
                setBusqueda('');
                setSoloLibres(false);
                setOcultarAsignados(false);
              }}
            >
              Quitar filtros
            </button>
          )}
        </div>
      ) : (
        <ul className="lista-voluntarios">
          {filtrados.map((item) => {
            const { voluntario, estado, conflictos } = item;
            const textoEstado =
              estado === 'asignado'
                ? 'Asignado'
                : estado === 'ocupado'
                  ? `Ocupado: «${conflictos[0]?.titulo ?? 'otra actividad'}»${conflictos.length > 1 ? ` y ${conflictos.length - 1} más` : ''}`
                  : 'Libre';
            const etiquetaAccion =
              estado === 'asignado'
                ? `${voluntario.nombre}, asignado. Pulsa para quitarlo de la actividad.`
                : estado === 'ocupado'
                  ? `${voluntario.nombre}, ocupado en otra actividad. Pulsa para asignarlo igualmente.`
                  : `${voluntario.nombre}, libre. Pulsa para asignarlo a la actividad.`;
            return (
              <li key={voluntario.id}>
                <button
                  type="button"
                  className={`fila-voluntario estado-${estado}`}
                  onClick={() => alternar(item)}
                  disabled={guardandoId === voluntario.id}
                  aria-pressed={estado === 'asignado'}
                  aria-label={etiquetaAccion}
                  title={etiquetaAccion}
                >
                  <span className="punto-estado" aria-hidden="true">
                    {estado === 'asignado' && <IconoCheck tamano={11} />}
                  </span>
                  <span className="fila-nombre">{voluntario.nombre}</span>
                  <span className="fila-ciudad">{voluntario.ciudad}</span>
                  <span className="fila-estado">
                    {guardandoId === voluntario.id ? 'Guardando…' : textoEstado}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {confirmar && (
        <ConfirmarAsignacion
          voluntario={confirmar.voluntario}
          conflictos={confirmar.conflictos}
          error={error}
          onCancelar={() => {
            setConfirmar(null);
            setError(null);
          }}
          onConfirmar={async () => {
            const ok = await asignar(confirmar.voluntario);
            if (ok) setConfirmar(null);
          }}
        />
      )}
    </section>
  );
}
