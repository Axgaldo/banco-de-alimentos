import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSesion } from '../contextos/SesionContexto';
import { useTema } from '../contextos/TemaContexto';
import { REPO_URL, VERSION } from '../lib/constantes';
import { IconoLuna, IconoSalir, IconoSol } from './Iconos';

export function Layout() {
  const { tema, alternarTema } = useTema();
  const { autorizado, esDirector, estado, perfil, salir } = useSesion();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const cerrarSesion = async () => {
    await salir();
    navigate('/');
  };

  return (
    <div className="app">
      <header className="cabecera">
        <div className="cabecera-inner">
          <Link to="/" className="marca" aria-label="Banco de Alimentos de Granada, ir al inicio">
            <span className="marca-icono" aria-hidden="true">
              BA
            </span>
            <span className="marca-texto">
              Banco de Alimentos
              <span className="marca-sub">Granada · Gestión</span>
            </span>
          </Link>

          <nav className="nav-principal" aria-label="Navegación principal">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-enlace activo' : 'nav-enlace')}>
              Inicio
            </NavLink>
            <NavLink
              to="/actividades"
              className={({ isActive }) => (isActive ? 'nav-enlace activo' : 'nav-enlace')}
            >
              Actividades
            </NavLink>
            {autorizado && (
              <NavLink
                to="/voluntarios"
                className={({ isActive }) => (isActive ? 'nav-enlace activo' : 'nav-enlace')}
              >
                Voluntarios
              </NavLink>
            )}
            {esDirector && (
              <NavLink
                to="/usuarios"
                className={({ isActive }) => (isActive ? 'nav-enlace activo' : 'nav-enlace')}
              >
                Cuentas
              </NavLink>
            )}
          </nav>

          <div className="cabecera-acciones">
            <button
              type="button"
              className="boton-icono boton-icono-cabecera"
              onClick={alternarTema}
              aria-label={tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
              title={tema === 'claro' ? 'Modo oscuro' : 'Modo claro'}
            >
              {tema === 'claro' ? <IconoLuna tamano={18} /> : <IconoSol tamano={18} />}
            </button>
            {autorizado ? (
              <>
                <span className="usuario-nombre" title={perfil?.email}>
                  {perfil?.nombre}
                </span>
                <button
                  type="button"
                  className="boton-fantasma-cabecera"
                  onClick={() => void cerrarSesion()}
                >
                  <IconoSalir tamano={16} />
                  <span>Salir</span>
                </button>
              </>
            ) : estado === 'no-autorizado' ? (
              <>
                <Link
                  to="/entrar"
                  className="boton boton-primario boton-pequeno boton-cabecera"
                >
                  Solicitar acceso
                </Link>
                <button
                  type="button"
                  className="boton-fantasma-cabecera"
                  onClick={() => void cerrarSesion()}
                >
                  <IconoSalir tamano={16} />
                  <span>Salir</span>
                </button>
              </>
            ) : (
              <Link to="/entrar" className="boton boton-primario boton-pequeno boton-cabecera">
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="contenido">
        <Outlet />
      </main>

      <footer className="pie">
        <div className="pie-inner">
          <span className="pie-texto">Banco de Alimentos de Granada · Gestión interna</span>
          <nav className="pie-enlaces" aria-label="Enlaces legales y versión">
            <Link to="/legal/privacidad">Privacidad</Link>
            <Link to="/legal/aviso">Aviso legal</Link>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" title="Repositorio en GitHub">
              {VERSION}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
