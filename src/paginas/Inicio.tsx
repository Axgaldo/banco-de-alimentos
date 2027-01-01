import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import { PERIODOS, calcularResumen, rangoPeriodo, type Periodo } from '../lib/estadisticas';
import {
  formatearHorario,
  formatearRangoLargo,
  hoyISO,
  nombreMes,
  partesISO,
  textoCuentaAtras,
} from '../lib/fechas';
import { MESES_CORTOS } from '../lib/constantes';
import {
  actividadesDeHoy,
  ordenarActividadesPorInicio,
  proximaActividad,
  rangoDe,
} from '../lib/disponibilidad';
import { Cargando, EnlaceModal, useAbrir } from '../componentes/navegacion';
import { EtiquetaTipo } from '../componentes/EtiquetaTipo';
import { TarjetaActividad } from '../componentes/TarjetaActividad';
import {
  IconoCalendario,
  IconoLugar,
  IconoMas,
  IconoReloj,
} from '../componentes/Iconos';

function esPeriodo(valor: string | null): valor is Periodo {
  return valor === 'semana' || valor === 'mes' || valor === 'total';
}

export function Inicio() {
  const { actividades, voluntarios, cargandoActividades, cargandoVoluntarios, errorActividades } =
    useDatos();
  const { autorizado, estado } = useSesion();
  const [parametros, setParametros] = useSearchParams();
  const abrir = useAbrir();
  const hoy = hoyISO();

  const periodo: Periodo = esPeriodo(parametros.get('resumen'))
    ? (parametros.get('resumen') as Periodo)
    : 'mes';

  const proxima = useMemo(() => {
    const futura = proximaActividad(actividades, hoy);
    if (futura) return futura;
    // Si no hay futuras, una actividad de varios días que siga en curso hoy es la protagonista.
    return actividadesDeHoy(actividades, hoy)
      .filter((actividad) => actividad.fecha < hoy)
      .sort(ordenarActividadesPorInicio)[0];
  }, [actividades, hoy]);

  const proximas = useMemo(
    () =>
      actividades
        .filter((a) => a.fecha >= hoy && a.id !== proxima?.id)
        .sort(ordenarActividadesPorInicio)
        .slice(0, 8),
    [actividades, hoy, proxima],
  );

  const ultimas = useMemo(
    () =>
      actividades
        .filter((a) => rangoDe(a)[1] < hoy)
        .sort((a, b) => ordenarActividadesPorInicio(b, a))
        .slice(0, 6),
    [actividades, hoy],
  );

  const resumen = useMemo(
    () => calcularResumen(actividades, voluntarios, periodo, hoy),
    [actividades, voluntarios, periodo, hoy],
  );

  const hoyMismo = useMemo(() => actividadesDeHoy(actividades, hoy), [actividades, hoy]);

  const cambiarPeriodo = (nuevo: Periodo) => {
    const siguientes = new URLSearchParams(parametros);
    if (nuevo === 'mes') siguientes.delete('resumen');
    else siguientes.set('resumen', nuevo);
    setParametros(siguientes, { replace: true });
  };

  const descripcionPeriodo = (): string => {
    const rango = rangoPeriodo(periodo, hoy);
    if (!rango) return 'Histórico completo';
    if (periodo === 'semana') {
      return `Semana del ${rango[0]} al ${rango[1]}`.replace(
        /(\d{4})-(\d{2})-(\d{2})/g,
        (_, a, m, d) => `${Number(d)} ${MESES_CORTOS[Number(m) - 1]} ${a}`,
      );
    }
    const { anio, mes } = partesISO(hoy);
    return `${nombreMes(mes)} de ${anio}`;
  };

  if (cargandoActividades && actividades.length === 0) {
    return <Cargando texto="Cargando actividades…" />;
  }

  const hayProximas = Boolean(proxima);

  return (
    <div className="pagina pagina-inicio">
      {errorActividades && <p className="aviso-error">{errorActividades}</p>}

      {proxima ? (
        <EnlaceModal to={`/actividades/${proxima.id}`} className="hero" etiqueta={`Abrir actividad: ${proxima.titulo}`}>
          <div className="hero-contenido">
            <div className="hero-etiquetas">
              <EtiquetaTipo tipo={proxima.tipo} />
              <span className="hero-cuenta">
                {proxima.fecha < hoy ? 'En curso' : textoCuentaAtras(proxima.fecha, hoy)}
              </span>
            </div>
            <h1 className="hero-titulo">{proxima.titulo}</h1>
            <p className="hero-meta">
              <span>
                <IconoCalendario tamano={16} />
                {formatearRangoLargo(proxima.fecha, proxima.fechaFin)}
              </span>
              {formatearHorario(proxima.horaInicio, proxima.horaFin) && (
                <span>
                  <IconoReloj tamano={16} />
                  {formatearHorario(proxima.horaInicio, proxima.horaFin)}
                </span>
              )}
              {(proxima.ciudad || proxima.lugar) && (
                <span>
                  <IconoLugar tamano={16} />
                  {[proxima.ciudad, proxima.lugar].filter(Boolean).join(' · ')}
                </span>
              )}
            </p>
            {proxima.descripcion && <p className="hero-descripcion">{proxima.descripcion}</p>}
          </div>
          <div className="hero-fecha" aria-hidden="true">
            <span className="hero-fecha-dia">{partesISO(proxima.fecha).dia}</span>
            <span className="hero-fecha-mes">{MESES_CORTOS[partesISO(proxima.fecha).mes - 1]}</span>
            <span className="hero-fecha-anio">{partesISO(proxima.fecha).anio}</span>
          </div>
        </EnlaceModal>
      ) : (
        <section className="hero hero-vacio">
          <div className="hero-contenido">
            <h1 className="hero-titulo">Próximas actividades</h1>
            <p className="hero-meta">
              Todavía no hay actividades publicadas. Cuando se publique una, aparecerá aquí con su
              cuenta atrás.
            </p>
            {autorizado && (
              <Link to="/actividades/nueva" className="boton boton-primario hero-boton">
                <IconoMas tamano={17} />
                Crear la primera actividad
              </Link>
            )}
          </div>
        </section>
      )}

      {hoyMismo.length > 0 && (
        <section className="seccion">
          <div className="seccion-encabezado">
            <h2 className="seccion-titulo">Hoy</h2>
            <Link to="/actividades" className="enlace-ver-todas">
              Ver calendario
            </Link>
          </div>
          <div className="rejilla rejilla-cuadricula">
            {hoyMismo.map((actividad) => (
              <TarjetaActividad
                key={actividad.id}
                actividad={actividad}
                mostrarVoluntarios={autorizado}
              />
            ))}
          </div>
        </section>
      )}

      {proximas.length > 0 && (
        <section className="seccion">
          <div className="seccion-encabezado">
            <h2 className="seccion-titulo">Próximas actividades</h2>
            <Link to="/actividades" className="enlace-ver-todas">
              Ver todas
            </Link>
          </div>
          <div className="rejilla rejilla-cuadricula">
            {proximas.map((actividad) => (
              <TarjetaActividad
                key={actividad.id}
                actividad={actividad}
                mostrarVoluntarios={autorizado}
              />
            ))}
          </div>
        </section>
      )}

      {ultimas.length > 0 && (
        <section className="seccion">
          <div className="seccion-encabezado">
            <h2 className="seccion-titulo">Últimas actividades</h2>
            <Link to="/actividades" className="enlace-ver-todas">
              Ver todas
            </Link>
          </div>
          <div className="rejilla rejilla-cuadricula">
            {ultimas.map((actividad) => (
              <TarjetaActividad
                key={actividad.id}
                actividad={actividad}
                mostrarVoluntarios={autorizado}
              />
            ))}
          </div>
        </section>
      )}

      {!hayProximas && ultimas.length === 0 && autorizado && (
        <p className="vacio-texto">Aún no hay actividades registradas.</p>
      )}

      {autorizado && (
        <section className="seccion seccion-resumen" aria-labelledby="titulo-resumen">
          <div className="seccion-encabezado seccion-encabezado-resumen">
            <div>
              <h2 id="titulo-resumen" className="seccion-titulo">
                Resumen de voluntariado
              </h2>
              <p className="seccion-subtitulo">{descripcionPeriodo()}</p>
            </div>
            <div className="segmentado" role="group" aria-label="Periodo del resumen">
              {PERIODOS.map((opcion) => (
                <button
                  key={opcion.valor}
                  type="button"
                  className={periodo === opcion.valor ? 'activo' : ''}
                  aria-pressed={periodo === opcion.valor}
                  onClick={() => cambiarPeriodo(opcion.valor)}
                >
                  {opcion.etiqueta}
                </button>
              ))}
            </div>
          </div>

          <div className="estadisticas">
            <div className="estadistica">
              <span className="estadistica-valor">{resumen.totalActividades}</span>
              <span className="estadistica-etiqueta">Actividades</span>
            </div>
            <div className="estadistica">
              <span className="estadistica-valor">{resumen.totalAsignaciones}</span>
              <span className="estadistica-etiqueta">Asignaciones</span>
            </div>
            <div className="estadistica">
              <span className="estadistica-valor">{resumen.voluntariosDistintos}</span>
              <span className="estadistica-etiqueta">Voluntarios distintos</span>
            </div>
          </div>

          <div className="panel-ranking">
            <h3 className="panel-titulo">Voluntarios más ocupados</h3>
            {cargandoVoluntarios ? (
              <p className="vacio-texto">Cargando voluntarios…</p>
            ) : resumen.ranking.length === 0 ? (
              <p className="vacio-texto">
                {resumen.totalActividades === 0
                  ? 'No hay actividades en este periodo.'
                  : 'Ninguna actividad de este periodo tiene voluntarios apuntados.'}
              </p>
            ) : (
              <ol className="ranking">
                {resumen.ranking.slice(0, 5).map((entrada, indice) => (
                  <li key={entrada.voluntario.id} className="ranking-fila">
                    <span className="ranking-puesto" aria-hidden="true">
                      {indice + 1}
                    </span>
                    <button
                      type="button"
                      className="ranking-nombre"
                      onClick={() => abrir(`/voluntarios/${entrada.voluntario.id}`)}
                    >
                      {entrada.voluntario.nombre}
                    </button>
                    <span className="ranking-barra" aria-hidden="true">
                      <span
                        className="ranking-relleno"
                        style={{
                          width: `${resumen.maximo > 0 ? Math.round((entrada.total / resumen.maximo) * 100) : 0}%`,
                        }}
                      />
                    </span>
                    <span className="ranking-total">
                      {entrada.total} {entrada.total === 1 ? 'actividad' : 'actividades'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}

      {!autorizado && (
        <p className="nota-invitado">
          {estado === 'voluntario' ? (
            <>
              Tu cuenta está activa como voluntario: ves el catálogo público de actividades. Pide
              a un administrador permisos de gestión si los necesitas.
            </>
          ) : (
            <>
              Estás viendo el catálogo público de actividades.{' '}
              <Link to="/entrar">Entra con tu cuenta</Link> para gestionar actividades y
              voluntarios.
            </>
          )}
        </p>
      )}
    </div>
  );
}
