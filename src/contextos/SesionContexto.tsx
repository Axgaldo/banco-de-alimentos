import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { obtenerAuth, obtenerDb } from '../firebase/config';
import { mensajeErrorFirestore } from '../firebase/errores';
import { esRolAdministrador, normalizarRol, puedeGestionar } from '../lib/roles';
import type { EstadoSesion, PerfilUsuario } from '../tipos';

interface ValorSesion {
  usuario: User | null;
  perfil: PerfilUsuario | null;
  estado: EstadoSesion;
  /** Cuenta activa con rol editor o administrador (puede gestionar). */
  autorizado: boolean;
  esAdministrador: boolean;
  errorPerfil: string | null;
  salir: () => Promise<void>;
}

const ContextoSesion = createContext<ValorSesion | null>(null);

function normalizarPerfil(uid: string, datos: Record<string, unknown>, usuario: User): PerfilUsuario {
  return {
    id: uid,
    email: typeof datos.email === 'string' ? datos.email : (usuario.email ?? ''),
    nombre:
      typeof datos.nombre === 'string' && datos.nombre.trim()
        ? datos.nombre
        : (usuario.displayName ?? usuario.email ?? 'Cuenta'),
    rol: normalizarRol(datos.rol),
    activo: datos.activo === true,
  };
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [cargandoPerfil, setCargandoPerfil] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);

  useEffect(() => {
    const auth = obtenerAuth();
    return onAuthStateChanged(auth, (nuevoUsuario) => {
      setUsuario(nuevoUsuario);
      setCargandoAuth(false);
      setPerfil(null);
      setErrorPerfil(null);
      setCargandoPerfil(Boolean(nuevoUsuario));
    });
  }, []);

  useEffect(() => {
    if (!usuario) return;
    const db = obtenerDb();
    const referencia = doc(db, 'usuarios', usuario.uid);
    const cancelar = onSnapshot(
      referencia,
      (instantanea) => {
        if (instantanea.exists()) {
          setPerfil(normalizarPerfil(usuario.uid, instantanea.data(), usuario));
        } else {
          setPerfil(null);
        }
        setErrorPerfil(null);
        setCargandoPerfil(false);
      },
      (error) => {
        setPerfil(null);
        setCargandoPerfil(false);
        setErrorPerfil(mensajeErrorFirestore(error));
      },
    );
    return cancelar;
  }, [usuario]);

  const salir = useCallback(async () => {
    await signOut(obtenerAuth());
  }, []);

  const estado: EstadoSesion =
    cargandoAuth || (usuario !== null && cargandoPerfil)
      ? 'cargando'
      : !usuario
        ? 'sin-sesion'
        : !perfil?.activo
          ? 'no-autorizado'
          : puedeGestionar(perfil.rol)
            ? 'autorizado'
            : 'voluntario';

  const valor = useMemo<ValorSesion>(
    () => ({
      usuario,
      perfil,
      estado,
      autorizado: estado === 'autorizado',
      esAdministrador: estado === 'autorizado' && esRolAdministrador(perfil?.rol),
      errorPerfil,
      salir,
    }),
    [usuario, perfil, estado, errorPerfil, salir],
  );

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): ValorSesion {
  const contexto = useContext(ContextoSesion);
  if (!contexto) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return contexto;
}
