import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { doc, onSnapshot, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { useSesion } from '../contextos/SesionContexto';
import { obtenerDb } from '../firebase/config';
import { mensajeErrorFirestore } from '../firebase/errores';
import type { EstadoSolicitud, SolicitudAcceso as Solicitud } from '../tipos';
import { IconoCandado, IconoCheck, IconoSobre } from './Iconos';

function normalizarSolicitud(id: string, datos: Record<string, unknown>): Solicitud {
  const estado: EstadoSolicitud =
    datos.estado === 'aprobada' || datos.estado === 'rechazada' ? datos.estado : 'pendiente';
  return {
    id,
    uid: typeof datos.uid === 'string' ? datos.uid : id,
    email: typeof datos.email === 'string' ? datos.email : '',
    nombre: typeof datos.nombre === 'string' ? datos.nombre : '',
    mensaje: typeof datos.mensaje === 'string' ? datos.mensaje : '',
    estado,
    creadaEn: datos.creadaEn instanceof Object && 'toDate' in datos.creadaEn
      ? (datos.creadaEn as Timestamp)
      : null,
    actualizadaEn: datos.actualizadaEn instanceof Object && 'toDate' in datos.actualizadaEn
      ? (datos.actualizadaEn as Timestamp)
      : null,
  };
}

function formatearFecha(marca: Timestamp | null): string {
  if (!marca) return '';
  return marca.toDate().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function FormularioSolicitud({
  uid,
  email,
  nombreInicial,
  mensajeInicial,
  rechazada,
}: {
  uid: string;
  email: string;
  nombreInicial: string;
  mensajeInicial: string;
  rechazada: boolean;
}) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [mensaje, setMensaje] = useState(mensajeInicial);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (enviando) return;
    setError(null);
    const nombreLimpio = nombre.trim();
    const mensajeLimpio = mensaje.trim();
    if (!email) {
      setError('Tu cuenta no tiene un correo electrónico asociado. No se puede enviar la solicitud.');
      return;
    }
    if (!nombreLimpio) {
      setError('Escribe tu nombre y apellidos.');
      return;
    }
    if (nombreLimpio.length > 120) {
      setError('El nombre no puede superar los 120 caracteres.');
      return;
    }
    if (mensajeLimpio.length > 500) {
      setError('El mensaje no puede superar los 500 caracteres.');
      return;
    }
    setEnviando(true);
    try {
      await setDoc(doc(obtenerDb(), 'solicitudes', uid), {
        uid,
        email,
        nombre: nombreLimpio,
        mensaje: mensajeLimpio,
        estado: 'pendiente',
        creadaEn: serverTimestamp(),
        actualizadaEn: serverTimestamp(),
      });
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <p>
        Para gestionar actividades y voluntarios necesitas que un administrador apruebe tu
        solicitud. Envíala con tus datos y la revisará lo antes posible.
      </p>
      {rechazada && (
        <p className="aviso-bloqueado" role="status">
          <IconoSobre tamano={17} />
          <span>Tu solicitud anterior fue rechazada. Puedes enviar una nueva si lo necesitas.</span>
        </p>
      )}
      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}
      <form className="formulario-entrar" onSubmit={(evento) => void enviar(evento)} noValidate>
        <div className="campo">
          <label htmlFor="solicitud-nombre">Nombre y apellidos</label>
          <input
            id="solicitud-nombre"
            type="text"
            autoComplete="name"
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            maxLength={120}
            disabled={enviando}
            required
          />
        </div>
        <div className="campo">
          <label htmlFor="solicitud-email">Correo electrónico</label>
          <input id="solicitud-email" type="email" value={email} readOnly disabled />
          <p className="ayuda">La solicitud se vincula a la cuenta con la que has iniciado sesión.</p>
        </div>
        <div className="campo">
          <label htmlFor="solicitud-mensaje">Mensaje (opcional)</label>
          <textarea
            id="solicitud-mensaje"
            value={mensaje}
            onChange={(evento) => setMensaje(evento.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Cuéntanos quién eres o por qué necesitas acceso."
            disabled={enviando}
          />
        </div>
        <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
          {enviando ? 'Enviando solicitud…' : 'Solicitar acceso'}
        </button>
      </form>
    </>
  );
}

/**
 * Pantalla para una cuenta que ha iniciado sesión pero no tiene permisos de gestión.
 * Permite enviar (o ver el estado de) una solicitud de acceso o permisos de gestión.
 */
export function SolicitudAcceso() {
  const { usuario, perfil, salir, errorPerfil } = useSesion();
  const [solicitud, setSolicitud] = useState<Solicitud | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const uid = usuario?.uid ?? '';
  const email = usuario?.email ?? '';

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(obtenerDb(), 'solicitudes', uid),
      (instantanea) => {
        setSolicitud(
          instantanea.exists() ? normalizarSolicitud(instantanea.id, instantanea.data()) : null,
        );
        setError(null);
      },
      (fallo) => {
        setError(mensajeErrorFirestore(fallo));
        setSolicitud(null);
      },
    );
  }, [uid]);

  if (!usuario) return null;

  const pendiente = solicitud?.estado === 'pendiente';
  const rechazada = solicitud?.estado === 'rechazada';
  const solicitudAprobadaPeroSinAcceso = solicitud?.estado === 'aprobada' && !perfil?.activo;
  const esVoluntarioActivo = perfil?.activo === true && perfil?.rol === 'voluntario';
  const nombreInicial =
    solicitud?.nombre ||
    perfil?.nombre ||
    usuario.displayName ||
    (usuario.email ? usuario.email.split('@')[0] : '');
  const mensajeInicial = solicitud?.mensaje ?? '';

  return (
    <section className="tarjeta-mensaje solicitud-acceso" aria-labelledby="titulo-solicitud">
      <span className="icono-circulo" aria-hidden="true">
        {pendiente ? <IconoCheck tamano={22} /> : <IconoCandado tamano={22} />}
      </span>
      <h1 id="titulo-solicitud">
        {pendiente
          ? 'Solicitud enviada'
          : esVoluntarioActivo
            ? 'Solicitar permisos de gestión'
            : 'Solicitar acceso'}
      </h1>

      {pendiente && solicitud ? (
        <>
          <p>
            La cuenta <strong>{email || solicitud.email}</strong> está registrada, pero aún no tiene
            permisos de gestión. Tu solicitud está pendiente de revisión por un administrador.
          </p>
          <div className="solicitud-resumen">
            <p>
              <strong>{solicitud.nombre}</strong>
              {solicitud.creadaEn && (
                <span className="dato-secundario"> · {formatearFecha(solicitud.creadaEn)}</span>
              )}
            </p>
            {solicitud.mensaje && <p className="solicitud-mensaje">{solicitud.mensaje}</p>}
            <p className="ayuda">
              Cuando un administrador la apruebe, esta pantalla se actualizará automáticamente y
              podrás acceder a la gestión.
            </p>
          </div>
        </>
      ) : (
        <>
          <p>
            {esVoluntarioActivo ? (
              <>
                Tu cuenta <strong>{email || 'actual'}</strong> está activa con el rol de
                voluntario: puedes consultar las actividades públicas, pero no gestionar
                voluntarios ni actividades. Si necesitas permisos de gestión, envía una solicitud
                a un administrador.
              </>
            ) : (
              <>
                La cuenta <strong>{email || 'actual'}</strong> ha iniciado sesión, pero no tiene
                permisos de gestión. La autenticación no da acceso a voluntarios ni a la edición
                de actividades: solo un administrador puede autorizar cuentas.
              </>
            )}
          </p>
          {solicitudAprobadaPeroSinAcceso && (
            <p className="aviso-bloqueado" role="status">
              <IconoSobre tamano={17} />
              <span>Tu acceso está desactivado en este momento. Puedes solicitar que lo reactiven.</span>
            </p>
          )}
          {solicitud === undefined ? (
            <div className="estado-cargando" role="status" aria-live="polite">
              <span className="cargador" aria-hidden="true" />
              Comprobando tu solicitud…
            </div>
          ) : (
            <FormularioSolicitud
              key={`${solicitud?.actualizadaEn?.toMillis() ?? 'nueva'}-${solicitud?.estado ?? 'ninguna'}`}
              uid={usuario.uid}
              email={email}
              nombreInicial={nombreInicial}
              mensajeInicial={mensajeInicial}
              rechazada={rechazada}
            />
          )}
        </>
      )}

      {(error || errorPerfil) && (
        <p className="aviso-error" role="alert">
          {error || errorPerfil}
        </p>
      )}

      <div className="acciones">
        <Link to="/" className="boton boton-fantasma">
          Volver al inicio
        </Link>
        <button type="button" className="boton boton-fantasma" onClick={() => void salir()}>
          Cerrar sesión
        </button>
      </div>
    </section>
  );
}
