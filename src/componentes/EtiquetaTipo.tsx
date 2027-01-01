import { etiquetaTipo as nombreTipo } from '../lib/constantes';
import type { TipoActividad } from '../tipos';

export function EtiquetaTipo({ tipo }: { tipo: TipoActividad }) {
  return (
    <span className={`etiqueta-tipo tipo-${tipo}`}>
      <span className="punto-tipo" aria-hidden="true" />
      {nombreTipo(tipo)}
    </span>
  );
}
