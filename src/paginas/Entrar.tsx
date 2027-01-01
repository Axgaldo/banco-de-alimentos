import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Cargando } from '../componentes/navegacion';
import { IconoCandado, IconoSobre } from '../componentes/Iconos';
import { SolicitudAcceso } from '../componentes/SolicitudAcceso';
import { useSesion } from '../contextos/SesionContexto';
import { obtenerAuth, obtenerDb } from '../firebase/config';
import { esCancelacionUsuario, mensajeErrorAuth } from '../firebase/errores';

/**
 * Crea el perfil de una cuenta recién registrada con el rol mínimo (voluntario).
 * Si ya existe un perfil (por ejemplo, una cuenta desactivada), no se modifica.
 */
async function asegurarPerfilVoluntario(usuario: User, nombrePreferido?: string): Promise<void> {
  try {
    const db = obtenerDb();
    const referencia = doc(db, 'usuarios', usuario.uid);
    const existente = await getDoc(referencia);
    if (existente.exists()) return;
    const email = usuario.email ?? '';
    const nombre =
      (nombrePreferido?.trim() ||
        usuario.displayName?.trim() ||
        (email ? email.split('@')[0] : '') ||
        'Voluntario').slice(0, 200);
    await setDoc(referencia, {
      email,
      nombre,
      rol: 'voluntario',
      activo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Si el perfil no se puede crear (por ejemplo, reglas de Firestore aún sin
    // publicar), la cuenta sigue pudiendo iniciar sesión y enviar una solicitud.
  }
}

function rutaVueltaSegura(valor: string | null): string {
  if (!valor) return '/';
  // Solo rutas internas (evita redirecciones a dominios externos).
  if (!valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return '/';
  return valor;
}

export function Entrar() {
  const { estado } = useSesion();
  const [parametros] = useSearchParams();
  const volver = rutaVueltaSegura(parametros.get('volver'));
  const modoRegistro = parametros.get('modo') === 'registro';

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [trabajando, setTrabajando] = useState<
    'correo' | 'registro' | 'google' | 'recuperar' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    document.title = modoRegistro
      ? 'Crear cuenta · Banco de Alimentos'
      : 'Entrar · Banco de Alimentos';
  }, [modoRegistro]);

  if (estado === 'cargando') return <Cargando texto="Comprobando tu cuenta…" />;

  if (estado === 'autorizado' || estado === 'voluntario') {
    return <Navigate to={volver} replace />;
  }

  if (estado === 'no-autorizado') {
    return (
      <div className="pagina pagina-entrar">
        <SolicitudAcceso />
      </div>
    );
  }

  const enlaceModo = (registro: boolean) => {
    const siguientes = new URLSearchParams();
    if (parametros.has('volver')) siguientes.set('volver', volver);
    if (registro) siguientes.set('modo', 'registro');
    const consulta = siguientes.toString();
    return consulta ? `/entrar?${consulta}` : '/entrar';
  };

  const iniciarConCorreo = async (evento: FormEvent) => {
    evento.preventDefault();
    if (trabajando) return;
    setError(null);
    setAviso(null);
    if (!email.trim() || !contrasena) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setTrabajando('correo');
    try {
      const credencial = await signInWithEmailAndPassword(
        obtenerAuth(),
        email.trim(),
        contrasena,
      );
      await asegurarPerfilVoluntario(credencial.user);
    } catch (fallo) {
      setError(mensajeErrorAuth(fallo) || 'No se pudo iniciar sesión.');
    } finally {
      setTrabajando(null);
    }
  };

  const crearCuenta = async (evento: FormEvent) => {
    evento.preventDefault();
    if (trabajando) return;
    setError(null);
    setAviso(null);
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setError('Escribe tu nombre y apellidos.');
      return;
    }
    if (nombreLimpio.length > 120) {
      setError('El nombre no puede superar los 120 caracteres.');
      return;
    }
    if (!email.trim()) {
      setError('Escribe tu correo electrónico.');
      return;
    }
    if (contrasena.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setTrabajando('registro');
    try {
      const credencial = await createUserWithEmailAndPassword(
        obtenerAuth(),
        email.trim(),
        contrasena,
      );
      await updateProfile(credencial.user, { displayName: nombreLimpio });
      await asegurarPerfilVoluntario(credencial.user, nombreLimpio);
    } catch (fallo) {
      setError(mensajeErrorAuth(fallo) || 'No se pudo crear la cuenta.');
    } finally {
      setTrabajando(null);
    }
  };

  const iniciarConGoogle = async () => {
    if (trabajando) return;
    setError(null);
    setAviso(null);
    setTrabajando('google');
    try {
      const proveedor = new GoogleAuthProvider();
      proveedor.setCustomParameters({ prompt: 'select_account' });
      const credencial = await signInWithPopup(obtenerAuth(), proveedor);
      await asegurarPerfilVoluntario(credencial.user);
    } catch (fallo) {
      if (!esCancelacionUsuario(fallo)) {
        setError(mensajeErrorAuth(fallo) || 'No se pudo continuar con Google.');
      }
    } finally {
      setTrabajando(null);
    }
  };

  const recuperarContrasena = async () => {
    if (trabajando) return;
    setError(null);
    setAviso(null);
    if (!email.trim()) {
      setError('Escribe primero tu correo electrónico para recuperar la contraseña.');
      return;
    }
    setTrabajando('recuperar');
    try {
      await sendPasswordResetEmail(obtenerAuth(), email.trim());
      setAviso('Si la cuenta existe, recibirás un correo con instrucciones para cambiar la contraseña.');
    } catch (fallo) {
      setError(mensajeErrorAuth(fallo) || 'No se pudo enviar el correo de recuperación.');
    } finally {
      setTrabajando(null);
    }
  };

  return (
    <div className="pagina pagina-entrar">
      <section className="tarjeta-entrar" aria-labelledby="titulo-entrar">
        <div className="tarjeta-entrar-cabecera">
          <span className="icono-circulo" aria-hidden="true">
            <IconoCandado tamano={22} />
          </span>
          <h1 id="titulo-entrar">{modoRegistro ? 'Crear cuenta' : 'Entrar'}</h1>
          <p className="subtitulo">
            {modoRegistro
              ? 'Crea tu cuenta de voluntario para consultar las actividades. Un administrador podrá asignarte permisos de gestión más adelante.'
              : 'Accede con tu cuenta del banco de alimentos. Los invitados pueden consultar las actividades sin iniciar sesión.'}
          </p>
        </div>

        {error && (
          <p className="aviso-error" role="alert">
            {error}
          </p>
        )}
        {aviso && (
          <p className="aviso-info" role="status">
            <IconoSobre tamano={17} />
            {aviso}
          </p>
        )}

        <form
          className="formulario-entrar"
          onSubmit={(evento) => void (modoRegistro ? crearCuenta(evento) : iniciarConCorreo(evento))}
          noValidate
        >
          {modoRegistro && (
            <div className="campo">
              <label htmlFor="entrar-nombre">Nombre y apellidos</label>
              <input
                id="entrar-nombre"
                type="text"
                autoComplete="name"
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                maxLength={120}
                disabled={trabajando !== null}
              />
            </div>
          )}
          <div className="campo">
            <label htmlFor="entrar-email">Correo electrónico</label>
            <input
              id="entrar-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              placeholder="nombre@ejemplo.org"
              disabled={trabajando !== null}
            />
          </div>
          <div className="campo">
            <label htmlFor="entrar-contrasena">Contraseña</label>
            <input
              id="entrar-contrasena"
              type="password"
              autoComplete={modoRegistro ? 'new-password' : 'current-password'}
              value={contrasena}
              onChange={(evento) => setContrasena(evento.target.value)}
              disabled={trabajando !== null}
            />
            {modoRegistro && <p className="ayuda">Mínimo 6 caracteres.</p>}
          </div>
          <button
            type="submit"
            className="boton boton-primario boton-bloque"
            disabled={trabajando !== null}
          >
            {modoRegistro
              ? trabajando === 'registro'
                ? 'Creando cuenta…'
                : 'Crear cuenta de voluntario'
              : trabajando === 'correo'
                ? 'Entrando…'
                : 'Entrar con correo'}
          </button>
        </form>

        <div className="separador" aria-hidden="true">
          <span>o</span>
        </div>

        <button
          type="button"
          className="boton boton-fantasma boton-bloque boton-google"
          onClick={() => void iniciarConGoogle()}
          disabled={trabajando !== null}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.2 0 6-.9 8-2.7l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.9-5H1.1v3.1A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.1 14.5a7.2 7.2 0 0 1 0-4.6V6.8H1.1a12 12 0 0 0 0 10.8l4-3.1z"
            />
            <path
              fill="#EA4335"
              d="M12 4.8c1.8 0 3.4.6 4.7 1.8l3.5-3.5A11.8 11.8 0 0 0 12 0 12 12 0 0 0 1.1 6.8l4 3.1c1-2.9 3.7-5.1 6.9-5.1z"
            />
          </svg>
          {trabajando === 'google'
            ? 'Conectando con Google…'
            : modoRegistro
              ? 'Continuar con Google'
              : 'Entrar con Google'}
        </button>

        <div className="entrar-pie">
          {!modoRegistro && (
            <button
              type="button"
              className="enlace-boton"
              onClick={() => void recuperarContrasena()}
              disabled={trabajando !== null}
            >
              ¿Has olvidado la contraseña?
            </button>
          )}
          <p className="ayuda">
            {modoRegistro
              ? 'Tu cuenta se creará con el rol de voluntario: podrás ver las actividades públicas, pero no los datos de voluntarios ni la edición. Si necesitas gestionar, pide a un administrador que te asigne otro rol.'
              : 'Las cuentas nuevas se crean con el rol de voluntario. Un administrador puede cambiar el rol desde Cuentas.'}
          </p>
          <Link to={enlaceModo(!modoRegistro)} className="enlace-boton">
            {modoRegistro ? '¿Ya tienes cuenta? Iniciar sesión' : '¿No tienes cuenta? Crear cuenta'}
          </Link>
        </div>
      </section>
    </div>
  );
}
