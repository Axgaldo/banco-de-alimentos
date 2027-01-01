import { Link } from 'react-router-dom';

export function NoEncontrado() {
  return (
    <div className="pagina">
      <div className="vacio">
        <p className="vacio-codigo" aria-hidden="true">
          404
        </p>
        <h1 className="vacio-titulo">Esta página no existe</h1>
        <p className="vacio-texto">
          Puede que el enlace sea incorrecto o que la actividad o el voluntario ya no estén
          disponibles.
        </p>
        <div className="acciones">
          <Link to="/" className="boton boton-primario">
            Ir al inicio
          </Link>
          <Link to="/actividades" className="boton boton-fantasma">
            Ver actividades
          </Link>
        </div>
      </div>
    </div>
  );
}
