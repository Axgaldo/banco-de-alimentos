import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { Cargando } from '../componentes/navegacion';
import { IconoCheck } from '../componentes/Iconos';
import { iniciales } from '../componentes/TarjetaVoluntario';
import { useSesion } from '../contextos/SesionContexto';
import { obtenerDb } from '../firebase/config';
import { mensajeErrorFirestore } from '../firebase/errores';
import { etiquetaRol, normalizarRol, ordenRol } from '../lib/roles';
import type { EstadoSolicitud, PerfilUsuario, Rol, SolicitudAcceso } from '../tipos';

function comoTimestamp(valor: unknown): Timestamp | null {
  if (valor && typeof valor === 'object' && 'toDate' in valor) {
    return valor as Timestamp;
  }
  return null;
}

function normalizarSolicitud(id: string, datos: Record<string, unknown>): SolicitudAcceso {
  const estado: EstadoSolicitud =
    datos.estado === 'aprobada' || datos.estado === 'rechazada' ? datos.estado : 'pendiente';
  return {
    id,
    uid: typeof datos.uid === 'string' ? datos.uid : id,
    email: typeof datos.email === 'string' ? datos.email : '',
    nombre: typeof datos.nombre === 'string' ? datos.nombre : '',
    mensaje: typeof datos.mensaje === 'string' ? datos.mensaje : '',
    estado,
    creadaEn: comoTimestamp(datos.creadaEn),
    actualizadaEn: comoTimestamp(datos.actualizadaEn),
  };
}

function normalizarUsuario(id: string, datos: Record<string, unknown>): PerfilUsuario {
  return {
    id,
    email: typeof datos.email === 'string' ? datos.email : '',
    nombre: typeof datos.nombre === 'string' ? datos.nombre : '',
    rol: normalizarRol(datos.rol),
    activo: datos.activo === true,
  };
}

function fechaHora(marca: Timestamp | null): string {
  if (!marca) return '';
  return marca.toDate().toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function Usuarios() {
  const { perfil: perfilActual } = useSesion();
  const [solicitudes, setSolicitudes] = useState<SolicitudAcceso[]>([]);
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [rolesSolicitud, setRolesSolicitud] = useState<Record<string, Rol>>({});

  useEffect(() => {
    document.title = 'Cuentas y permisos · Banco de Alimentos';
  }, []);

  useEffect(() => {
    const db = obtenerDb();
    let solicitudesListas = false;
    let usuariosListos = false;
    const comprobarCarga = () => {
      if (solicitudesListas && usuariosListos) setCargando(false);
    };

    const cancelarSolicitudes = onSnapshot(
      collection(db, 'solicitudes'),
      (instantanea) => {
        const lista = instantanea.docs
          .map((documento) => normalizarSolicitud(documento.id, documento.data()))
          .sort((a, b) => {
            if (a.estado !== b.estado) {
              if (a.estado === 'pendiente') return -1;
              if (b.estado === 'pendiente') return 1;
            }
            const fa = a.creadaEn?.toMillis() ?? 0;
            const fb = b.creadaEn?.toMillis() ?? 0;
            return fb - fa;
          });
        setSolicitudes(lista);
        solicitudesListas = true;
        comprobarCarga();
      },
      (fallo) => {
        setError(mensajeErrorFirestore(fallo));
        solicitudesListas = true;
        comprobarCarga();
      },
    );

    const cancelarUsuarios = onSnapshot(
      collection(db, 'usuarios'),
      (instantanea) => {
        const lista = instantanea.docs.map((documento) =>
          normalizarUsuario(documento.id, documento.data()),
        );
        setUsuarios(lista);
        usuariosListos = true;
        comprobarCarga();
      },
      (fallo) => {
        setError(mensajeErrorFirestore(fallo));
        usuariosListos = true;
        comprobarCarga();
      },
    );

    return () => {
      cancelarSolicitudes();
      cancelarUsuarios();
    };
  }, []);

  const pendientes = useMemo(
    () => solicitudes.filter((solicitud) => solicitud.estado === 'pendiente'),
    [solicitudes],
  );

  const usuariosOrdenados = useMemo(() => {
    return [...usuarios].sort((a, b) => {
      if (a.id === perfilActual?.id && b.id !== perfilActual?.id) return -1;
      if (b.id === perfilActual?.id && a.id !== perfilActual?.id) return 1;
      if (a.activo !== b.activo) return a.activo ? -1 : 1;
      if (a.rol !== b.rol) return ordenRol(a.rol) - ordenRol(b.rol);
      return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
    });
  }, [usuarios, perfilActual?.id]);

  const aprobar = async (solicitud: SolicitudAcceso, rol: Rol) => {
    if (ocupado) return;
    setError(null);
    setAviso(null);
    setOcupado(`sol:${solicitud.uid}`);
    try {
      const db = obtenerDb();
      const lote = writeBatch(db);
      lote.set(
        doc(db, 'usuarios', solicitud.uid),
        {
          email: solicitud.email,
          nombre: solicitud.nombre,
          rol,
          activo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      lote.update(doc(db, 'solicitudes', solicitud.uid), {
        estado: 'aprobada',
        actualizadaEn: serverTimestamp(),
      });
      await lote.commit();
      setAviso(`Acceso aprobado para ${solicitud.email} con rol ${etiquetaRol(rol)}.`);
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
    } finally {
      setOcupado(null);
    }
  };

  const rechazar = async (solicitud: SolicitudAcceso) => {
    if (ocupado) return;
    setError(null);
    setAviso(null);
    setOcupado(`sol:${solicitud.uid}`);
    try {
      const db = obtenerDb();
      await updateDoc(doc(db, 'solicitudes', solicitud.uid), {
        estado: 'rechazada',
        actualizadaEn: serverTimestamp(),
      });
      setAviso(`Solicitud de ${solicitud.email} rechazada.`);
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
    } finally {
      setOcupado(null);
    }
  };

  const cambiarUsuario = async (
    usuario: PerfilUsuario,
    cambios: { rol?: Rol; activo?: boolean },
  ) => {
    if (ocupado || usuario.id === perfilActual?.id) return;
    setError(null);
    setAviso(null);
    setOcupado(`usr:${usuario.id}`);
    const rol = cambios.rol ?? usuario.rol;
    const activo = cambios.activo ?? usuario.activo;
    try {
      const db = obtenerDb();
      await setDoc(
        doc(db, 'usuarios', usuario.id),
        {
          email: usuario.email,
          nombre: usuario.nombre,
          rol,
          activo,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      if (cambios.rol) {
        setAviso(`${usuario.nombre || usuario.email} ahora tiene rol ${etiquetaRol(rol)}.`);
      } else {
        setAviso(
          activo
            ? `Acceso reactivado para ${usuario.email}.`
            : `Acceso retirado a ${usuario.email}.`,
        );
      }
    } catch (fallo) {
      setError(mensajeErrorFirestore(fallo));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="pagina pagina-usuarios">
      <header className="pagina-cabecera">
        <div>
          <h1>Cuentas y permisos</h1>
          <p className="subtitulo">
            Las cuentas nuevas se crean como voluntario y solo ven el catálogo público. Los
            editores gestionan actividades y voluntarios; los administradores lo gestionan todo y
            además aprueban solicitudes y cambian roles o accesos.
          </p>
        </div>
      </header>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}
      {aviso && (
        <p className="aviso-info" role="status">
          <IconoCheck tamano={17} />
          {aviso}
        </p>
      )}

      {cargando ? (
        <Cargando texto="Cargando cuentas y solicitudes…" />
      ) : (
        <>
          <section className="seccion-cuentas" aria-labelledby="titulo-solicitudes">
            <div className="seccion-encabezado">
              <div>
                <h2 id="titulo-solicitudes" className="seccion-titulo">
                  Solicitudes pendientes <span className="contador">{pendientes.length}</span>
                </h2>
                <p className="seccion-subtitulo">
                  Personas que han pedido permisos de gestión o reactivar su acceso.
                </p>
              </div>
            </div>

            {pendientes.length === 0 ? (
              <p className="vacio-texto">No hay solicitudes pendientes.</p>
            ) : (
              <div className="cuenta-lista">
                {pendientes.map((solicitud) => {
                  const rol = rolesSolicitud[solicitud.id] ?? 'editor';
                  const ocupada = ocupado === `sol:${solicitud.uid}`;
                  return (
                    <article key={solicitud.id} className="tarjeta cuenta-tarjeta">
                      <span className="avatar" aria-hidden="true">
                        {iniciales(solicitud.nombre || solicitud.email || '?')}
                      </span>
                      <div className="tarjeta-cuerpo">
                        <div className="cuenta-cabecera">
                          <h3 className="cuenta-nombre">{solicitud.nombre || 'Sin nombre'}</h3>
                          <span className="insignia-rol">Pendiente</span>
                        </div>
                        <p className="cuenta-email">
                          {solicitud.email}
                          {solicitud.creadaEn ? ` · ${fechaHora(solicitud.creadaEn)}` : ''}
                        </p>
                        {solicitud.mensaje && (
                          <p className="cuenta-mensaje">{solicitud.mensaje}</p>
                        )}
                        <div className="cuenta-acciones">
                          <label className="selector cuenta-rol">
                            <span className="selector-etiqueta">Rol al aprobar</span>
                            <select
                              value={rol}
                              disabled={ocupado !== null}
                              onChange={(evento) =>
                                setRolesSolicitud((anterior) => ({
                                  ...anterior,
                                  [solicitud.id]: normalizarRol(evento.target.value),
                                }))
                              }
                            >
                              <option value="voluntario">Voluntario</option>
                              <option value="editor">Editor</option>
                              <option value="administrador">Administrador</option>
                            </select>
                          </label>
                          <button
                            type="button"
                            className="boton boton-primario boton-pequeno"
                            disabled={ocupado !== null}
                            onClick={() => void aprobar(solicitud, rol)}
                          >
                            {ocupada ? 'Guardando…' : 'Aprobar acceso'}
                          </button>
                          <button
                            type="button"
                            className="boton boton-fantasma boton-pequeno"
                            disabled={ocupado !== null}
                            onClick={() => void rechazar(solicitud)}
                          >
                            Rechazar
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="seccion-cuentas" aria-labelledby="titulo-cuentas">
            <div className="seccion-encabezado">
              <div>
                <h2 id="titulo-cuentas" className="seccion-titulo">
                  Cuentas registradas <span className="contador">{usuarios.length}</span>
                </h2>
                <p className="seccion-subtitulo">
                  Puedes cambiar el rol de otra cuenta o retirarle el acceso en cualquier momento.
                </p>
              </div>
            </div>

            {usuarios.length === 0 ? (
              <p className="vacio-texto">No hay cuentas registradas.</p>
            ) : (
              <div className="cuenta-lista">
                {usuariosOrdenados.map((usuario) => {
                  const esYo = usuario.id === perfilActual?.id;
                  const ocupada = ocupado === `usr:${usuario.id}`;
                  return (
                    <article
                      key={usuario.id}
                      className={`tarjeta cuenta-tarjeta${usuario.activo ? '' : ' cuenta-inactiva'}`}
                    >
                      <span className="avatar" aria-hidden="true">
                        {iniciales(usuario.nombre || usuario.email || '?')}
                      </span>
                      <div className="tarjeta-cuerpo">
                        <div className="cuenta-cabecera">
                          <h3 className="cuenta-nombre">
                            {usuario.nombre || 'Cuenta'}
                            {esYo && <span className="dato-secundario"> · tú</span>}
                          </h3>
                          <span className={`insignia-rol ${usuario.rol}`}>
                            {etiquetaRol(usuario.rol)}
                          </span>
                          <span className={`estado-hoy ${usuario.activo ? 'libre' : 'ocupado'}`}>
                            <span className="punto-estado" aria-hidden="true" />
                            {usuario.activo ? 'Activa' : 'Desactivada'}
                          </span>
                        </div>
                        <p className="cuenta-email">{usuario.email || 'Sin correo'}</p>
                        {esYo ? (
                          <p className="ayuda">
                            No puedes cambiar tu propio rol ni quitarte el acceso para no dejar el
                            sistema sin administrador.
                          </p>
                        ) : (
                          <div className="cuenta-acciones">
                            <label className="selector cuenta-rol">
                              <span className="selector-etiqueta">Rol</span>
                              <select
                                value={usuario.rol}
                                disabled={ocupado !== null}
                                onChange={(evento) =>
                                  void cambiarUsuario(usuario, {
                                    rol: normalizarRol(evento.target.value),
                                  })
                                }
                              >
                                <option value="voluntario">Voluntario</option>
                                <option value="editor">Editor</option>
                                <option value="administrador">Administrador</option>
                              </select>
                            </label>
                            <button
                              type="button"
                              className={`boton boton-pequeno ${usuario.activo ? 'boton-fantasma' : 'boton-primario'}`}
                              disabled={ocupado !== null}
                              onClick={() =>
                                void cambiarUsuario(usuario, { activo: !usuario.activo })
                              }
                            >
                              {ocupada
                                ? 'Guardando…'
                                : usuario.activo
                                  ? 'Quitar acceso'
                                  : 'Dar acceso'}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
