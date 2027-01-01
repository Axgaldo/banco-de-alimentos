import { useEffect, useRef, useState } from 'react';

interface Props {
  /** «Eliminar actividad» o «Eliminar voluntario». */
  titulo: string;
  nombre: string;
  mensaje: string;
  detalle?: string;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}

/**
 * Diálogo de doble confirmación para borrar. Paso 1: explicación y «Continuar».
 * Paso 2: confirmación final explícita e irreversible.
 */
export function DialogoBorrado({ titulo, nombre, mensaje, detalle, onCancelar, onConfirmar }: Props) {
  const [paso, setPaso] = useState<1 | 2>(1);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const botonVolver = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (paso === 2) botonVolver.current?.focus();
  }, [paso]);

  useEffect(() => {
    const alPulsarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.stopPropagation();
        if (!procesando) onCancelar();
      }
    };
    window.addEventListener('keydown', alPulsarTecla, true);
    return () => window.removeEventListener('keydown', alPulsarTecla, true);
  }, [onCancelar, procesando]);

  const confirmar = async () => {
    setProcesando(true);
    setError(null);
    try {
      await onConfirmar();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo eliminar. Inténtalo de nuevo.');
      setProcesando(false);
    }
  };

  return (
    <div
      className="dialogo-fondo"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !procesando) onCancelar();
      }}
    >
      <div
        className="dialogo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogo-borrado-titulo"
        aria-describedby="dialogo-borrado-texto"
      >
        {paso === 1 ? (
          <>
            <h2 id="dialogo-borrado-titulo" className="dialogo-titulo">
              {titulo} «{nombre}»
            </h2>
            <p id="dialogo-borrado-texto">{mensaje}</p>
            {detalle && <p className="dialogo-detalle">{detalle}</p>}
            <div className="dialogo-acciones">
              <button type="button" className="boton boton-fantasma" onClick={onCancelar} autoFocus>
                Cancelar
              </button>
              <button type="button" className="boton boton-peligro" onClick={() => setPaso(2)}>
                Continuar
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="dialogo-borrado-titulo" className="dialogo-titulo">
              Confirma la eliminación
            </h2>
            <p id="dialogo-borrado-texto">
              Esta acción es <strong>definitiva y no se puede deshacer</strong>. ¿Seguro que
              quieres eliminar «{nombre}»?
            </p>
            {error && (
              <p className="mensaje-error" role="alert">
                {error}
              </p>
            )}
            <div className="dialogo-acciones">
              <button
                type="button"
                className="boton boton-fantasma"
                onClick={() => setPaso(1)}
                disabled={procesando}
                ref={botonVolver}
              >
                Volver
              </button>
              <button
                type="button"
                className="boton boton-peligro"
                onClick={() => void confirmar()}
                disabled={procesando}
              >
                {procesando ? 'Eliminando…' : 'Sí, eliminar definitivamente'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
