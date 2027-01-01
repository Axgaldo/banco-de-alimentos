import { useMemo, useState } from 'react';
import type { Actividad } from '../tipos';
import { DIAS_SEMANA_CORTOS, MESES } from '../lib/constantes';
import { partesISO, rejillaMes } from '../lib/fechas';
import { ocupacionEnDia } from '../lib/disponibilidad';
import { IconoFlechaDerecha, IconoFlechaIzquierda } from './Iconos';
import { desplazarMes } from './Calendario';

interface Props {
  voluntarioId: string;
  actividades: Actividad[];
  hoy: string;
}

/** Calendario de solo lectura con los días en que el voluntario tiene actividad. */
export function MiniCalendario({ voluntarioId, actividades, hoy }: Props) {
  const inicial = partesISO(hoy);
  const [vista, setVista] = useState({ anio: inicial.anio, mes: inicial.mes });
  const { anio, mes } = vista;
  const celdas = useMemo(() => rejillaMes(anio, mes), [anio, mes]);

  return (
    <section className="mini-calendario" aria-label="Calendario de ocupación del voluntario">
      <div className="calendario-cabecera">
        <button
          type="button"
          className="boton-icono boton-icono-pequeno"
          onClick={() => setVista({ ...desplazarMes(anio, mes, -1) })}
          aria-label="Mes anterior"
        >
          <IconoFlechaIzquierda tamano={18} />
        </button>
        <h3 className="calendario-titulo">
          {MESES[mes - 1]} {anio}
        </h3>
        <button
          type="button"
          className="boton-icono boton-icono-pequeno"
          onClick={() => setVista({ ...desplazarMes(anio, mes, 1) })}
          aria-label="Mes siguiente"
        >
          <IconoFlechaDerecha tamano={18} />
        </button>
      </div>
      <div className="calendario-dias" aria-hidden="true">
        {DIAS_SEMANA_CORTOS.map((dia, indice) => (
          <span key={indice} className="calendario-dia-semana">
            {dia}
          </span>
        ))}
      </div>
      <div className="calendario-rejilla">
        {celdas.map(({ iso, delMes }) => {
          const ocupado = ocupacionEnDia(voluntarioId, iso, actividades);
          const numero = partesISO(iso).dia;
          const clases = ['celda', 'celda-mini'];
          if (!delMes) clases.push('celda-fuera');
          if (iso === hoy) clases.push('celda-hoy');
          if (ocupado.length > 0) clases.push('celda-ocupada');
          return (
            <div
              key={iso}
              className={clases.join(' ')}
              title={ocupado.length > 0 ? ocupado.map((a) => a.titulo).join(', ') : undefined}
              aria-label={
                delMes
                  ? `${numero}: ${ocupado.length > 0 ? `${ocupado.length} ${ocupado.length === 1 ? 'actividad' : 'actividades'}` : 'sin actividad'}`
                  : undefined
              }
            >
              <span className="celda-numero">{numero}</span>
            </div>
          );
        })}
      </div>
      <p className="calendario-ayuda">Días marcados en azul: el voluntario tiene alguna actividad.</p>
    </section>
  );
}
