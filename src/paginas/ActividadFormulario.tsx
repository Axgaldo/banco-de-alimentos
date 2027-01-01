import { useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams, type Location } from 'react-router-dom';
import { Cargando, useCerrar, useEsModal } from '../componentes/navegacion';
import { IconoFlechaIzquierda } from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import { actualizarActividad, crearActividad, type EntradaActividad } from '../firebase/datos';
import { mensajeErrorFirestore } from '../firebase/errores';
import { CIUDAD_POR_DEFECTO, TIPOS_ACTIVIDAD } from '../lib/constantes';
import { esFechaISO, esHoraValida, hoyISO } from '../lib/fechas';
import type { Actividad, TipoActividad } from '../tipos';

type Campo = 'titulo' | 'tipo' | 'fecha' | 'fechaFin' | 'horaInicio' | 'horaFin' | 'ciudad';
type Errores = Partial<Record<Campo, string>>;

function formularioVacio(fechaInicial: string) {
  return {
    titulo: '',
    tipo: '' as TipoActividad | '',
    fecha: fechaInicial,
    fechaFin: '',
    horaInicio: '',
    horaFin: '',
    ciudad: CIUDAD_POR_DEFECTO,
    lugar: '',
    descripcion: '',
  };
}

function FormularioActividad({
  actividad,
  fechaInicial,
}: {
  actividad: Actividad | null;
  fechaInicial: string;
}) {
  const { actividades } = useDatos();
  const { usuario } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const cerrar = useCerrar();
  const esModal = useEsModal();

  const [valores, setValores] = useState(() =>
    actividad
      ? {
          titulo: actividad.titulo,
          tipo: actividad.tipo as TipoActividad | '',
          fecha: actividad.fecha,
          fechaFin: actividad.fechaFin ?? '',
          horaInicio: actividad.horaInicio ?? '',
          horaFin: actividad.horaFin ?? '',
          ciudad: actividad.ciudad,
          lugar: actividad.lugar,
          descripcion: actividad.descripcion,
        }
      : formularioVacio(fechaInicial),
  );
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const ciudades = useMemo(() => {
    const conjunto = new Set<string>(actividades.map((a) => a.ciudad).filter(Boolean));
    if (!conjunto.has(CIUDAD_POR_DEFECTO)) conjunto.add(CIUDAD_POR_DEFECTO);
    return Array.from(conjunto).sort((a, b) => a.localeCompare(b, 'es'));
  }, [actividades]);

  const cambiar = (campo: Campo | 'lugar' | 'descripcion', valor: string) => {
    setValores((anteriores) => ({ ...anteriores, [campo]: valor }));
    if (campo in errores) {
      setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }));
    }
  };

  const validar = (): Errores => {
    const nuevos: Errores = {};
    if (!valores.titulo.trim()) nuevos.titulo = 'Escribe un título.';
    else if (valores.titulo.trim().length > 200) nuevos.titulo = 'Máximo 200 caracteres.';
    if (!valores.tipo) nuevos.tipo = 'Elige un tipo de actividad.';
    if (!esFechaISO(valores.fecha)) nuevos.fecha = 'Indica una fecha de inicio válida.';
    if (valores.fechaFin) {
      if (!esFechaISO(valores.fechaFin)) nuevos.fechaFin = 'La fecha de fin no es válida.';
      else if (esFechaISO(valores.fecha) && valores.fechaFin < valores.fecha) {
        nuevos.fechaFin = 'La fecha de fin no puede ser anterior a la de inicio.';
      }
    }
    if (valores.horaInicio && !esHoraValida(valores.horaInicio)) {
      nuevos.horaInicio = 'La hora de inicio no es válida.';
    }
    if (valores.horaFin && !esHoraValida(valores.horaFin)) {
      nuevos.horaFin = 'La hora de fin no es válida.';
    } else if (valores.horaInicio && valores.horaFin && valores.horaFin <= valores.horaInicio) {
      nuevos.horaFin = 'La hora de fin debe ser posterior a la de inicio.';
    }
    if (!valores.ciudad.trim()) nuevos.ciudad = 'Indica la ciudad.';
    return nuevos;
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (guardando) return;
    const nuevos = validar();
    setErrores(nuevos);
    const primerError = (Object.keys(nuevos) as Campo[]).find((campo) => nuevos[campo]);
    if (primerError) {
      document.getElementById(`campo-${primerError}`)?.focus();
      return;
    }
    if (!valores.tipo) return;

    const entrada: EntradaActividad = {
      titulo: valores.titulo.trim(),
      tipo: valores.tipo,
      fecha: valores.fecha,
      fechaFin: valores.fechaFin || null,
      horaInicio: valores.horaInicio || null,
      horaFin: valores.horaFin || null,
      ciudad: valores.ciudad.trim(),
      lugar: valores.lugar.trim(),
      descripcion: valores.descripcion.trim(),
    };

    setGuardando(true);
    setErrorGeneral(null);
    try {
      if (actividad) {
        await actualizarActividad(actividad.id, entrada);
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate(`/actividades/${actividad.id}`, { replace: true });
      } else {
        if (!usuario) throw new Error('No hay sesión activa.');
        const nuevoId = await crearActividad(entrada, usuario.uid);
        const estado = location.state as { fondo?: Location } | null;
        navigate(`/actividades/${nuevoId}`, {
          replace: true,
          state: estado?.fondo ? { fondo: estado.fondo } : undefined,
        });
      }
    } catch (fallo) {
      setErrorGeneral(
        fallo instanceof Error && fallo.message === 'No hay sesión activa.'
          ? 'Tu sesión ha caducado. Vuelve a entrar.'
          : mensajeErrorFirestore(fallo),
      );
      setGuardando(false);
    }
  };

  const cancelar = () => {
    cerrar(actividad ? `/actividades/${actividad.id}` : '/actividades');
  };

  const errorDe = (campo: Campo) =>
    errores[campo] ? (
      <p className="mensaje-error" id={`error-${campo}`}>
        {errores[campo]}
      </p>
    ) : null;

  const atributosError = (campo: Campo) =>
    errores[campo]
      ? { 'aria-invalid': true as const, 'aria-describedby': `error-${campo}` }
      : {};

  return (
    <form
      className={`formulario${esModal ? ' en-modal' : ' ficha-pagina'}`}
      onSubmit={(evento) => void enviar(evento)}
      noValidate
    >
      {!esModal && (
        <Link to="/actividades" className="volver">
          <IconoFlechaIzquierda tamano={16} />
          Actividades
        </Link>
      )}
      <h1 className="formulario-titulo">{actividad ? 'Editar actividad' : 'Nueva actividad'}</h1>

      {errorGeneral && (
        <p className="aviso-error" role="alert">
          {errorGeneral}
        </p>
      )}

      <div className="form-grid">
        <div className="campo campo-ancho">
          <label htmlFor="campo-titulo">Título *</label>
          <input
            id="campo-titulo"
            type="text"
            value={valores.titulo}
            onChange={(evento) => cambiar('titulo', evento.target.value)}
            maxLength={200}
            autoComplete="off"
            autoFocus={esModal}
            {...atributosError('titulo')}
          />
          {errorDe('titulo')}
        </div>

        <div className="campo">
          <label htmlFor="campo-tipo">Tipo de actividad *</label>
          <select
            id="campo-tipo"
            value={valores.tipo}
            onChange={(evento) => cambiar('tipo', evento.target.value)}
            {...atributosError('tipo')}
          >
            <option value="">Selecciona un tipo…</option>
            {TIPOS_ACTIVIDAD.map((tipo) => (
              <option key={tipo.valor} value={tipo.valor}>
                {tipo.etiqueta}
              </option>
            ))}
          </select>
          {errorDe('tipo')}
        </div>

        <div className="campo">
          <label htmlFor="campo-ciudad">Ciudad *</label>
          <input
            id="campo-ciudad"
            type="text"
            list="lista-ciudades"
            value={valores.ciudad}
            onChange={(evento) => cambiar('ciudad', evento.target.value)}
            maxLength={100}
            autoComplete="off"
            {...atributosError('ciudad')}
          />
          <datalist id="lista-ciudades">
            {ciudades.map((ciudad) => (
              <option key={ciudad} value={ciudad} />
            ))}
          </datalist>
          {errorDe('ciudad')}
        </div>

        <div className="campo">
          <label htmlFor="campo-fecha">Fecha de inicio *</label>
          <input
            id="campo-fecha"
            type="date"
            value={valores.fecha}
            onChange={(evento) => cambiar('fecha', evento.target.value)}
            {...atributosError('fecha')}
          />
          {errorDe('fecha')}
        </div>

        <div className="campo">
          <label htmlFor="campo-fechaFin">Fecha de fin (opcional)</label>
          <input
            id="campo-fechaFin"
            type="date"
            value={valores.fechaFin}
            min={valores.fecha || undefined}
            onChange={(evento) => cambiar('fechaFin', evento.target.value)}
            {...atributosError('fechaFin')}
          />
          <p className="ayuda">Déjala vacía si la actividad es de un solo día.</p>
          {errorDe('fechaFin')}
        </div>

        <div className="campo">
          <label htmlFor="campo-horaInicio">Hora de inicio (opcional)</label>
          <input
            id="campo-horaInicio"
            type="time"
            value={valores.horaInicio}
            onChange={(evento) => cambiar('horaInicio', evento.target.value)}
            {...atributosError('horaInicio')}
          />
          {errorDe('horaInicio')}
        </div>

        <div className="campo">
          <label htmlFor="campo-horaFin">Hora de fin (opcional)</label>
          <input
            id="campo-horaFin"
            type="time"
            value={valores.horaFin}
            onChange={(evento) => cambiar('horaFin', evento.target.value)}
            {...atributosError('horaFin')}
          />
          {errorDe('horaFin')}
        </div>

        <div className="campo campo-ancho">
          <label htmlFor="campo-lugar">Lugar (opcional)</label>
          <input
            id="campo-lugar"
            type="text"
            value={valores.lugar}
            onChange={(evento) => cambiar('lugar', evento.target.value)}
            maxLength={200}
            placeholder="Colegio, nave, sede…"
            autoComplete="off"
          />
        </div>

        <div className="campo campo-ancho">
          <label htmlFor="campo-descripcion">Descripción (opcional)</label>
          <textarea
            id="campo-descripcion"
            rows={4}
            value={valores.descripcion}
            onChange={(evento) => cambiar('descripcion', evento.target.value)}
            maxLength={2000}
          />
        </div>
      </div>

      <div className="formulario-acciones">
        <button type="button" className="boton boton-fantasma" onClick={cancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className="boton boton-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : actividad ? 'Guardar cambios' : 'Crear actividad'}
        </button>
      </div>
    </form>
  );
}

export function ActividadFormulario() {
  const { id } = useParams<{ id: string }>();
  const [parametros] = useSearchParams();
  const { actividades, cargandoActividades } = useDatos();
  const esModal = useEsModal();
  const hoy = hoyISO();

  if (id) {
    const actividad = actividades.find((a) => a.id === id);
    if (!actividad) {
      if (cargandoActividades) return <Cargando texto="Cargando actividad…" />;
      return (
        <div className={`vacio${esModal ? '' : ' ficha-pagina'}`}>
          <h1 className="vacio-titulo">Actividad no encontrada</h1>
          <p className="vacio-texto">No se puede editar porque no existe o se ha eliminado.</p>
          <Link to="/actividades" className="boton boton-primario boton-pequeno">
            Ir a actividades
          </Link>
        </div>
      );
    }
    return <FormularioActividad key={actividad.id} actividad={actividad} fechaInicial={actividad.fecha} />;
  }

  const fechaParam = parametros.get('fecha');
  const fechaInicial = esFechaISO(fechaParam) ? fechaParam : hoy;
  return <FormularioActividad actividad={null} fechaInicial={fechaInicial} />;
}
