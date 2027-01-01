import { variablesFirebaseFaltantes } from '../firebase/config';
import { REPO_URL, VERSION } from '../lib/constantes';
import { useTema } from '../contextos/TemaContexto';
import { IconoAlerta, IconoLuna, IconoSol } from '../componentes/Iconos';

/**
 * Pantalla mostrada cuando faltan variables de entorno de Firebase (por ejemplo, en un
 * despliegue sin configurar los GitHub Secrets). Explica cómo completarlas.
 */
export function ConfiguracionPendiente() {
  const { tema, alternarTema } = useTema();
  return (
    <div className="app">
      <main className="contenido">
        <div className="pagina">
          <div className="tarjeta-mensaje">
            <span className="icono-circulo icono-circulo-alerta" aria-hidden="true">
              <IconoAlerta tamano={22} />
            </span>
            <h1>Falta configurar Firebase</h1>
            <p>
              La aplicación aún no puede conectarse porque no están definidas todas las variables de
              entorno <code>VITE_FIREBASE_*</code>.
            </p>
            <ul className="lista-variables">
              {variablesFirebaseFaltantes.map((variable) => (
                <li key={variable}>
                  <code>{variable}</code>
                </li>
              ))}
            </ul>
            <ol className="lista-pasos">
              <li>
                Crea un proyecto en la consola de Firebase y añade una aplicación web para obtener
                las claves.
              </li>
              <li>
                Copia <code>.env.example</code> a <code>.env</code> en tu equipo y rellena los
                valores para desarrollo local.
              </li>
              <li>
                En GitHub, ve a <em>Settings → Secrets and variables → Actions</em>, crea el
                secreto <code>ENV_FILE</code> y pega dentro el bloque completo de tu archivo{' '}
                <code>.env</code>.
              </li>
              <li>
                Vuelve a construir o publicar la aplicación.
              </li>
            </ol>
            <p className="ayuda">
              Más detalles en el <code>README.md</code> y en <code>AGENTS.md</code> (sección 9).
            </p>
            <div className="acciones">
              <a href={REPO_URL} className="boton boton-primario" target="_blank" rel="noopener noreferrer">
                Ver repositorio
              </a>
              <button type="button" className="boton boton-fantasma" onClick={alternarTema}>
                {tema === 'claro' ? <IconoLuna tamano={17} /> : <IconoSol tamano={17} />}
                {tema === 'claro' ? 'Modo oscuro' : 'Modo claro'}
              </button>
            </div>
          </div>
          <footer className="pie pie-suelto">
            <div className="pie-inner">
              <span className="pie-texto">Banco de Alimentos de Granada · Gestión interna</span>
              <nav className="pie-enlaces" aria-label="Enlaces legales y versión">
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  {VERSION}
                </a>
              </nav>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
