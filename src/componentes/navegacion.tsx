import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  type Location,
} from 'react-router-dom';
import { useSesion } from '../contextos/SesionContexto';
import { IconoCerrar } from './Iconos';
import { SolicitudAcceso } from './SolicitudAcceso';

interface EstadoConFondo {
  fondo?: Location;
}

/** Indica si el componente se está mostrando dentro de un modal (patrón «modal sobre fondo»). */
export const ContextoModal = createContext(false);

export function useEsModal(): boolean {
  return useContext(ContextoModal);
}

function useFondoResuelto(): Location {
  const location = useLocation();
  const estado = location.state as EstadoConFondo | null;
  return estado?.fondo ?? location;
}

/** Enlace que abre la ruta como modal sobre la pantalla actual (el botón atrás lo cierra). */
export function EnlaceModal({
  to,
  className,
  children,
  etiqueta,
  title,
}: {
  to: string;
  className?: string;
  children: ReactNode;
  etiqueta?: string;
  title?: string;
}) {
  const location = useLocation();
  const estado = location.state as EstadoConFondo | null;
  const fondo = estado?.fondo ?? location;
  return (
    <Link to={to} state={{ fondo }} className={className} aria-label={etiqueta} title={title}>
      {children}
    </Link>
  );
}

/** Navega abriendo la ruta como modal sobre el fondo actual (conserva el fondo si ya había modal). */
export function useAbrir(): (to: string) => void {
  const navigate = useNavigate();
  const fondo = useFondoResuelto();
  return useCallback((to: string) => navigate(to, { state: { fondo } }), [navigate, fondo]);
}

/**
 * Cierra la pantalla actual: si hay historial vuelve atrás (así el botón atrás y
 * «Cancelar» hacen exactamente lo mismo); si se llegó por enlace directo, sustituye
 * por la ruta padre.
 */
export function useCerrar(): (rutaPadre: string) => void {
  const navigate = useNavigate();
  return useCallback(
    (rutaPadre: string) => {
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (idx > 0) navigate(-1);
      else navigate(rutaPadre, { replace: true });
    },
    [navigate],
  );
}

/** Envuelve una pantalla en modal con foco atrapado, Escape y clic en el fondo. */
export function EnModal({
  children,
  cerrarAlFondo = true,
}: {
  children: ReactNode;
  cerrarAlFondo?: boolean;
}) {
  const navigate = useNavigate();
  const dialogo = useRef<HTMLDivElement>(null);

  const cerrar = useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/', { replace: true });
  }, [navigate]);

  useEffect(() => {
    const focoPrevio = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const desbordamientoPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogo.current?.focus();

    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        // Si hay un diálogo de confirmación dentro, Escape lo cierra a él, no al modal.
        if (dialogo.current?.querySelector('[role="alertdialog"]')) return;
        cerrar();
        return;
      }
      if (evento.key === 'Tab' && dialogo.current) {
        const enfocables = Array.from(
          dialogo.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (enfocables.length === 0) {
          evento.preventDefault();
          return;
        }
        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        const activo = document.activeElement;
        if (evento.shiftKey && (activo === primero || activo === dialogo.current)) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && activo === ultimo) {
          evento.preventDefault();
          primero.focus();
        }
      }
    };

    document.addEventListener('keydown', alPulsarTecla);
    return () => {
      document.removeEventListener('keydown', alPulsarTecla);
      document.body.style.overflow = desbordamientoPrevio;
      focoPrevio?.focus?.();
    };
  }, [cerrar]);

  return (
    <div
      className="modal-fondo"
      onMouseDown={(evento) => {
        if (cerrarAlFondo && evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        ref={dialogo}
      >
        <button type="button" className="modal-cerrar boton-icono" onClick={cerrar} aria-label="Cerrar">
          <IconoCerrar tamano={20} />
        </button>
        <ContextoModal.Provider value={true}>{children}</ContextoModal.Provider>
      </div>
    </div>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="estado-cargando" role="status" aria-live="polite">
      <span className="cargador" aria-hidden="true" />
      {texto}
    </div>
  );
}

/** Protege una pantalla: sin sesión manda a /entrar y conserva la ruta de vuelta. */
export function RutaProtegida({ children }: { children: ReactNode }) {
  const { estado } = useSesion();
  const location = useLocation();

  if (estado === 'cargando') return <Cargando texto="Comprobando tu cuenta…" />;

  if (estado === 'sin-sesion') {
    const volver = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/entrar?volver=${volver}`} replace />;
  }

  if (estado === 'no-autorizado' || estado === 'voluntario') {
    return (
      <div className="pagina">
        <SolicitudAcceso />
      </div>
    );
  }

  return <>{children}</>;
}

function ComprobarAdministrador({ children }: { children: ReactNode }) {
  const { esAdministrador } = useSesion();

  if (!esAdministrador) {
    return (
      <div className="tarjeta-mensaje">
        <h1>Solo para administradores</h1>
        <p>
          La gestión de cuentas y permisos está reservada a las cuentas con rol de
          administrador.
        </p>
        <div className="acciones">
          <Link to="/" className="boton boton-primario">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/** Protege una pantalla para que solo pueda verla una cuenta con rol administrador. */
export function RutaSoloAdministrador({ children }: { children: ReactNode }) {
  return (
    <RutaProtegida>
      <ComprobarAdministrador>{children}</ComprobarAdministrador>
    </RutaProtegida>
  );
}
