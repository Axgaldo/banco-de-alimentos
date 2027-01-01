import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams, type Location } from 'react-router-dom';
import { Cargando, useCerrar, useEsModal } from '../componentes/navegacion';
import { IconoFlechaIzquierda, IconoInfo } from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import {
  actualizarVoluntario,
  agregarAsignacion,
  crearVoluntario,
  type EntradaVoluntario,
} from '../firebase/datos';
import { mensajeErrorFirestore } from '../firebase/errores';
import { CIUDAD_POR_DEFECTO, GENEROS } from '../lib/constantes';
import { esFechaISO, hoyISO } from '../lib/fechas';
import { etiquetaDocumento, normalizarDocumento, validarDocumento } from '../lib/dni';
import type { Genero, Voluntario } from '../tipos';

type Campo =
  | 'nombre'
  | 'fechaNacimiento'
  | 'dni'
  | 'genero'
  | 'ciudad'
  | 'telefono'
  | 'email'
  | 'observaciones'
  | 'consentimiento';
type Errores = Partial<Record<Campo, string>>;

function esEmailValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
}

function esTelefonoValido(valor: string): boolean {
  if (!/^\+?[\d\s.-]+$/.test(valor)) return false;
  const digitos = valor.replace(/\D/g, '');
  return digitos.length >= 6 && digitos.length <= 15;
}

function FormularioVoluntario({
  voluntario,
  asignarA,
}: {
  voluntario: Voluntario | null;
  asignarA: string | null;
}) {
  const { usuario } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const cerrar = useCerrar();
  const esModal = useEsModal();
  const hoy = hoyISO();

  const [nombre, setNombre] = useState(voluntario?.nombre ?? '');
  const [fechaNacimiento, setFechaNacimiento] = useState(voluntario?.fechaNacimiento ?? '');
  const [dni, setDni] = useState(voluntario?.dni ?? '');
  const [genero, setGenero] = useState<Genero | ''>(voluntario?.genero ?? '');
  const [ciudad, setCiudad] = useState(voluntario?.ciudad ?? CIUDAD_POR_DEFECTO);
  const [telefono, setTelefono] = useState(voluntario?.telefono ?? '');
  const [email, setEmail] = useState(voluntario?.email ?? '');
  const [observaciones, setObservaciones] = useState(voluntario?.observaciones ?? '');
  const [consentimiento, setConsentimiento] = useState(voluntario?.consentimiento.aceptado ?? false);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [creadoId, setCreadoId] = useState<string | null>(null);

  const documento = validarDocumento(dni);
  const ayudaDocumento =
    dni.trim() === ''
      ? 'DNI/NIE español (con letra) o pasaporte.'
      : documento.valido
        ? documento.tipo === 'pasaporte'
          ? 'Se guardará como pasaporte u otro documento.'
          : `${etiquetaDocumento(documento.tipo)} válido.`
        : '';

  const limpiarError = (campo: Campo) => {
    if (errores[campo]) setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }));
  };

  const validar = (): Errores => {
    const nuevos: Errores = {};
    if (!nombre.trim()) nuevos.nombre = 'Escribe el nombre y apellidos.';
    else if (nombre.trim().length > 200) nuevos.nombre = 'Máximo 200 caracteres.';
    if (!esFechaISO(fechaNacimiento)) {
      nuevos.fechaNacimiento = 'Indica una fecha de nacimiento válida.';
    } else if (fechaNacimiento > hoy) {
      nuevos.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
    }
    if (!documento.valido) {
      nuevos.dni = documento.error ?? 'El documento no es válido.';
    }
    if (!genero) nuevos.genero = 'Elige una opción.';
    if (!ciudad.trim()) nuevos.ciudad = 'Indica la ciudad.';
    if (telefono.trim() && !esTelefonoValido(telefono.trim())) {
      nuevos.telefono = 'Teléfono no válido (solo números, espacios y prefijo +).';
    }
    if (email.trim() && !esEmailValido(email.trim())) {
      nuevos.email = 'Correo electrónico no válido.';
    }
    if (observaciones.length > 1000) nuevos.observaciones = 'Máximo 1000 caracteres.';
    if (!consentimiento) {
      nuevos.consentimiento =
        'Marca la casilla para confirmar que la persona ha sido informada del tratamiento de sus datos.';
    }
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
    if (!genero) return;

    const entrada: EntradaVoluntario = {
      nombre: nombre.trim(),
      fechaNacimiento,
      dni: normalizarDocumento(dni),
      genero,
      ciudad: ciudad.trim(),
      telefono: telefono.trim(),
      email: email.trim(),
      observaciones: observaciones.trim(),
    };

    setGuardando(true);
    setErrorGeneral(null);
    try {
      if (voluntario) {
        await actualizarVoluntario(voluntario.id, entrada, consentimiento, voluntario.consentimiento.fecha);
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate(`/voluntarios/${voluntario.id}`, { replace: true });
        return;
      }

      let idVoluntario = creadoId;
      if (!idVoluntario) {
        idVoluntario = await crearVoluntario(entrada);
        setCreadoId(idVoluntario);
      }

      if (asignarA) {
        if (usuario) {
          await agregarAsignacion(asignarA, idVoluntario, usuario.uid);
        }
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate(`/actividades/${asignarA}`, { replace: true });
      } else {
        const estado = location.state as { fondo?: Location } | null;
        navigate(`/voluntarios/${idVoluntario}`, {
          replace: true,
          state: estado?.fondo ? { fondo: estado.fondo } : undefined,
        });
      }
    } catch (fallo) {
      setErrorGeneral(
        creadoId
          ? 'El voluntario se ha creado, pero no se pudo apuntar a la actividad. Vuelve a intentarlo o apúntalo desde la actividad.'
          : mensajeErrorFirestore(fallo),
      );
      setGuardando(false);
    }
  };

  const cancelar = () => {
    if (voluntario) {
      cerrar(`/voluntarios/${voluntario.id}`);
    } else if (asignarA) {
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (idx > 0) navigate(-1);
      else navigate(`/actividades/${asignarA}`, { replace: true });
    } else {
      cerrar('/voluntarios');
    }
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

  const titulo = voluntario
    ? 'Editar voluntario'
    : asignarA
      ? 'Nuevo voluntario para la actividad'
      : 'Nuevo voluntario';

  return (
    <form
      className={`formulario${esModal ? ' en-modal' : ' ficha-pagina'}`}
      onSubmit={(evento) => void enviar(evento)}
      noValidate
    >
      {!esModal && (
        <Link to="/voluntarios" className="volver">
          <IconoFlechaIzquierda tamano={16} />
          Voluntarios
        </Link>
      )}
      <h1 className="formulario-titulo">{titulo}</h1>

      {asignarA && !voluntario && (
        <p className="aviso-info">
          <IconoInfo tamano={17} />
          Al guardar, la persona quedará apuntada automáticamente a la actividad.
        </p>
      )}
      {errorGeneral && (
        <p className="aviso-error" role="alert">
          {errorGeneral}
        </p>
      )}

      <div className="form-grid">
        <div className="campo campo-ancho">
          <label htmlFor="campo-nombre">Nombre y apellidos *</label>
          <input
            id="campo-nombre"
            type="text"
            value={nombre}
            onChange={(evento) => {
              setNombre(evento.target.value);
              limpiarError('nombre');
            }}
            maxLength={200}
            autoComplete="off"
            autoFocus={esModal}
            {...atributosError('nombre')}
          />
          {errorDe('nombre')}
        </div>

        <div className="campo">
          <label htmlFor="campo-fechaNacimiento">Fecha de nacimiento *</label>
          <input
            id="campo-fechaNacimiento"
            type="date"
            value={fechaNacimiento}
            max={hoy}
            onChange={(evento) => {
              setFechaNacimiento(evento.target.value);
              limpiarError('fechaNacimiento');
            }}
            {...atributosError('fechaNacimiento')}
          />
          {errorDe('fechaNacimiento')}
        </div>

        <div className="campo">
          <label htmlFor="campo-dni">DNI / NIE / Pasaporte *</label>
          <input
            id="campo-dni"
            type="text"
            value={dni}
            onChange={(evento) => {
              setDni(evento.target.value);
              limpiarError('dni');
            }}
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            {...atributosError('dni')}
          />
          {ayudaDocumento && <p className="ayuda">{ayudaDocumento}</p>}
          {errorDe('dni')}
        </div>

        <div className="campo">
          <label htmlFor="campo-genero">Género *</label>
          <select
            id="campo-genero"
            value={genero}
            onChange={(evento) => {
              setGenero(evento.target.value as Genero | '');
              limpiarError('genero');
            }}
            {...atributosError('genero')}
          >
            <option value="">Selecciona una opción…</option>
            {GENEROS.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          {errorDe('genero')}
        </div>

        <div className="campo">
          <label htmlFor="campo-ciudad">Ciudad *</label>
          <input
            id="campo-ciudad"
            type="text"
            value={ciudad}
            onChange={(evento) => {
              setCiudad(evento.target.value);
              limpiarError('ciudad');
            }}
            maxLength={100}
            autoComplete="off"
            {...atributosError('ciudad')}
          />
          {errorDe('ciudad')}
        </div>

        <div className="campo">
          <label htmlFor="campo-telefono">Teléfono (opcional)</label>
          <input
            id="campo-telefono"
            type="tel"
            value={telefono}
            onChange={(evento) => {
              setTelefono(evento.target.value);
              limpiarError('telefono');
            }}
            maxLength={20}
            autoComplete="off"
            {...atributosError('telefono')}
          />
          {errorDe('telefono')}
        </div>

        <div className="campo">
          <label htmlFor="campo-email">Correo electrónico (opcional)</label>
          <input
            id="campo-email"
            type="email"
            value={email}
            onChange={(evento) => {
              setEmail(evento.target.value);
              limpiarError('email');
            }}
            maxLength={120}
            autoComplete="off"
            {...atributosError('email')}
          />
          {errorDe('email')}
        </div>

        <div className="campo campo-ancho">
          <label htmlFor="campo-observaciones">Observaciones (opcional)</label>
          <textarea
            id="campo-observaciones"
            rows={3}
            value={observaciones}
            onChange={(evento) => {
              setObservaciones(evento.target.value);
              limpiarError('observaciones');
            }}
            maxLength={1000}
            {...atributosError('observaciones')}
          />
          <p className="ayuda">
            No escribas aquí datos de salud ni otra información sensible (protección de datos).
          </p>
          {errorDe('observaciones')}
        </div>

        <div className="campo campo-ancho">
          <label className="casilla casilla-consentimiento" htmlFor="campo-consentimiento">
            <input
              id="campo-consentimiento"
              type="checkbox"
              checked={consentimiento}
              onChange={(evento) => {
                setConsentimiento(evento.target.checked);
                limpiarError('consentimiento');
              }}
              {...atributosError('consentimiento')}
            />
            <span>
              La persona voluntaria ha sido informada y acepta el tratamiento de sus datos según
              la{' '}
              <Link to="/legal/privacidad" target="_blank" rel="noopener noreferrer">
                política de privacidad
              </Link>
              . *
            </span>
          </label>
          {errorDe('consentimiento')}
        </div>
      </div>

      <div className="formulario-acciones">
        <button type="button" className="boton boton-fantasma" onClick={cancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className="boton boton-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : voluntario ? 'Guardar cambios' : 'Crear voluntario'}
        </button>
      </div>
    </form>
  );
}

export function VoluntarioFormulario() {
  const { id } = useParams<{ id: string }>();
  const [parametros] = useSearchParams();
  const { voluntarios, actividades, cargandoVoluntarios } = useDatos();
  const esModal = useEsModal();
  const asignarA = parametros.get('asignarA');

  if (id) {
    const voluntario = voluntarios.find((v) => v.id === id);
    if (!voluntario) {
      if (cargandoVoluntarios) return <Cargando texto="Cargando voluntario…" />;
      return (
        <div className={`vacio${esModal ? '' : ' ficha-pagina'}`}>
          <h1 className="vacio-titulo">Voluntario no encontrado</h1>
          <p className="vacio-texto">No se puede editar porque no existe o se ha eliminado.</p>
          <Link to="/voluntarios" className="boton boton-primario boton-pequeno">
            Ir a voluntarios
          </Link>
        </div>
      );
    }
    return <FormularioVoluntario key={voluntario.id} voluntario={voluntario} asignarA={null} />;
  }

  const asignarValido = asignarA && actividades.some((a) => a.id === asignarA) ? asignarA : null;
  return <FormularioVoluntario voluntario={null} asignarA={asignarValido} />;
}
