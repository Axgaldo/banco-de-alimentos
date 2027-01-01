import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendario } from '../componentes/Calendario';
import { TarjetaActividad } from '../componentes/TarjetaActividad';
import {
  Cargando,
  EnlaceModal,
  useAbrir,
} from '../componentes/navegacion';
import {
  IconoCuadricula,
  IconoLista,
  IconoMas,
} from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { useSesion } from '../contextos/SesionContexto';
import { MESES, TIPOS_ACTIVIDAD, capitalizar, etiquetaTipo, normalizarTexto } from '../lib/constantes';
import { actividadesEnRango, ordenarActividadesPorInicio } from '../lib/disponibilidad';
import {
  hoyISO,
  nombreMes,
  partesISO,
  rangoAnio,
  rangoMes,
} from '../lib/fechas';
import type { Actividad, Vista } from '../tipos';

type Orden = 'fecha-asc' | 'fecha-desc' | 'nombre-asc' | 'nombre-desc';
type Agrupacion = 'mes' | 'ciudad' | 'tipo' | 'ninguno';

interface Grupo {
  clave: string;
  titulo: string;
  actividades: Actividad[];
}

const ORDENES: { valor: Orden; etiqueta: string }[] = [
  { valor: 'fecha-asc', etiqueta: 'Fecha (más antiguas primero)' },
  { valor: 'fecha-desc', etiqueta: 'Fecha (más recientes primero)' },
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)' },
  { valor: 'nombre-desc', etiqueta: 'Nombre (Z–A)' },
];

function esNumero(valor: string | null): valor is string {
  return valor !== null && /^\d+$/.test(valor);
}

function compararActividades(a: Actividad, b: Actividad, orden: Orden): number {
  if (orden === 'nombre-asc' || orden === 'nombre-desc') {
    const porNombre = a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' });
    return orden === 'nombre-asc' ? porNombre : -porNombre;
  }
  const porFecha = ordenarActividadesPorInicio(a, b);
  return orden === 'fecha-asc' ? porFecha : -porFecha;
}

export function Actividades() {
  const { actividades, cargandoActividades, errorActividades } = useDatos();
  const { autorizado } = useSesion();
  const [parametros, setParametros] = useSearchParams();
  const navigate = useNavigate();
  const abrir = useAbrir();
  const hoy = hoyISO();
  const { anio: anioActual, mes: mesActual } = partesISO(hoy);

  // --- Lectura de parámetros de la URL (con valores por defecto) ---
  const anio = esNumero(parametros.get('anio')) ? Number(parametros.get('anio')) : anioActual;
  const mesParam = parametros.get('mes');
  const mes: number | 'todos' = mesParam === 'todos'
    ? 'todos'
    : esNumero(mesParam) && Number(mesParam) >= 1 && Number(mesParam) <= 12
      ? Number(mesParam)
      : mesActual;
  const vista: Vista = parametros.get('vista') === 'cuadricula' ? 'cuadricula' : 'lista';
  const ordenParam = parametros.get('orden');
  const orden: Orden = ORDENES.some((o) => o.valor === ordenParam)
    ? (ordenParam as Orden)
    : 'fecha-asc';
  const agruparParam = parametros.get('agrupar');
  const agrupacionPorDefecto: Agrupacion = mes === 'todos' ? 'mes' : 'ninguno';
  const agrupacion: Agrupacion =
    agruparParam === 'ciudad' || agruparParam === 'tipo' || agruparParam === 'ninguno' || agruparParam === 'mes'
      ? agruparParam === 'mes' && mes !== 'todos'
        ? 'ninguno'
        : agruparParam
      : agrupacionPorDefecto;

  // La URL siempre lleva año y mes explícitos para que el enlace compartido sea exacto.
  useEffect(() => {
    if (!parametros.has('anio') || !parametros.has('mes')) {
      const siguientes = new URLSearchParams(parametros);
      if (!siguientes.has('anio')) siguientes.set('anio', String(anioActual));
      if (!siguientes.has('mes')) siguientes.set('mes', String(mesActual));
      setParametros(siguientes, { replace: true });
    }
  }, [parametros, setParametros, anioActual, mesActual]);

  const actualizar = (cambios: Record<string, string | null>) => {
    const siguientes = new URLSearchParams(parametros);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor === null) siguientes.delete(clave);
      else siguientes.set(clave, valor);
    }
    setParametros(siguientes);
  };

  // --- Calendario: mes y año visibles ---
  // Con un mes concreto, el calendario sigue siempre a la URL. Con «todos los meses»
  // se puede navegar por el calendario sin cambiar el listado (que sigue mostrando el año).
  const [vistaCalendario, setVistaCalendario] = useState(() => ({
    anio,
    mes: mes === 'todos' ? (anio === anioActual ? mesActual : 1) : mes,
  }));

  useEffect(() => {
    if (mes !== 'todos') {
      setVistaCalendario((anterior) =>
        anterior.anio === anio && anterior.mes === mes ? anterior : { anio, mes },
      );
    }
  }, [anio, mes]);

  useEffect(() => {
    if (mes !== 'todos') return;
    setVistaCalendario((anterior) => (anterior.anio === anio ? anterior : { anio, mes: 1 }));
  }, [anio, mes]);

  const { anio: anioCalendario, mes: mesCalendario } = vistaCalendario;

  const cambiarMesCalendario = (nuevoAnio: number, nuevoMes: number) => {
    if (mes === 'todos') {
      setVistaCalendario({ anio: nuevoAnio, mes: nuevoMes });
    } else {
      actualizar({ anio: String(nuevoAnio), mes: String(nuevoMes) });
    }
  };

  // --- Años disponibles: últimos 20 años, año actual, años con datos y el seleccionado ---
  const anios = useMemo(() => {
    const conjunto = new Set<number>();
    for (let i = 0; i <= 20; i += 1) conjunto.add(anioActual - i);
    for (const actividad of actividades) {
      conjunto.add(partesISO(actividad.fecha).anio);
      if (actividad.fechaFin) conjunto.add(partesISO(actividad.fechaFin).anio);
    }
    conjunto.add(anio);
    return Array.from(conjunto).sort((a, b) => b - a);
  }, [actividades, anioActual, anio]);

  // --- Filtrado, orden y agrupación ---
  const [rangoInicio, rangoFin] = mes === 'todos' ? rangoAnio(anio) : rangoMes(anio, mes);

  const grupos = useMemo<Grupo[]>(() => {
    const filtradas = actividadesEnRango(actividades, rangoInicio, rangoFin);
    const ordenadas = [...filtradas].sort((a, b) => compararActividades(a, b, orden));
    if (agrupacion === 'ninguno') {
      return ordenadas.length > 0 ? [{ clave: 'todas', titulo: '', actividades: ordenadas }] : [];
    }
    const mapa = new Map<string, Grupo>();
    for (const actividad of ordenadas) {
      let clave: string;
      let titulo: string;
      if (agrupacion === 'mes') {
        const { anio: a, mes: m } = partesISO(actividad.fecha);
        clave = `${a}-${String(m).padStart(2, '0')}`;
        titulo = `${nombreMes(m)} de ${a}`;
      } else if (agrupacion === 'ciudad') {
        const ciudad = actividad.ciudad.trim();
        clave = normalizarTexto(ciudad) || 'sin-ciudad';
        titulo = ciudad ? capitalizar(ciudad) : 'Sin ciudad';
      } else {
        clave = actividad.tipo;
        titulo = etiquetaTipo(actividad.tipo);
      }
      const existente = mapa.get(clave);
      if (existente) existente.actividades.push(actividad);
      else mapa.set(clave, { clave, titulo, actividades: [actividad] });
    }
    const lista = Array.from(mapa.values());
    if (agrupacion === 'mes') {
      lista.sort((a, b) => a.clave.localeCompare(b.clave));
    } else if (agrupacion === 'tipo') {
      const ordenTipos = TIPOS_ACTIVIDAD.map((t) => t.valor);
      lista.sort((a, b) => ordenTipos.indexOf(a.clave as never) - ordenTipos.indexOf(b.clave as never));
    } else {
      lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }));
    }
    return lista;
  }, [actividades, rangoInicio, rangoFin, orden, agrupacion]);

  const totalFiltradas = useMemo(
    () => grupos.reduce((suma, grupo) => suma + grupo.actividades.length, 0),
    [grupos],
  );

  const periodoTexto =
    mes === 'todos' ? `todo ${anio}` : `${nombreMes(mes)} de ${anio}`;

  const irANuevaConFecha = (iso: string) => {
    if (autorizado) {
      abrir(`/actividades/nueva?fecha=${iso}`);
    } else {
      navigate(`/entrar?volver=${encodeURIComponent(`/actividades/nueva?fecha=${iso}`)}`);
    }
  };

  const opcionesAgrupar: { valor: Agrupacion; etiqueta: string }[] = [
    ...(mes === 'todos' ? [{ valor: 'mes' as Agrupacion, etiqueta: 'Mes' }] : []),
    { valor: 'ciudad', etiqueta: 'Ciudad' },
    { valor: 'tipo', etiqueta: 'Tipo de actividad' },
    { valor: 'ninguno', etiqueta: 'Sin agrupar' },
  ];

  return (
    <div className="pagina pagina-actividades">
      <header className="pagina-cabecera">
        <div>
          <h1>Actividades</h1>
          <p className="subtitulo">
            {cargandoActividades
              ? 'Cargando actividades…'
              : `${totalFiltradas} ${totalFiltradas === 1 ? 'actividad' : 'actividades'} en ${periodoTexto}`}
          </p>
        </div>
        {autorizado && (
          <EnlaceModal to="/actividades/nueva" className="boton boton-primario">
            <IconoMas tamano={17} />
            Nueva actividad
          </EnlaceModal>
        )}
      </header>

      {errorActividades && <p className="aviso-error">{errorActividades}</p>}

      <div className="barra-herramientas" role="group" aria-label="Filtros y vista de actividades">
        <label className="selector">
          <span className="selector-etiqueta">Año</span>
          <select
            value={anio}
            onChange={(evento) => actualizar({ anio: evento.target.value })}
          >
            {anios.map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </select>
        </label>

        <label className="selector">
          <span className="selector-etiqueta">Mes</span>
          <select
            value={mes === 'todos' ? 'todos' : String(mes)}
            onChange={(evento) => {
              const valor = evento.target.value;
              if (valor === 'todos') {
                actualizar({ mes: 'todos' });
              } else {
                // Si se elige un mes concreto, la agrupación por mes deja de tener sentido.
                const cambios: Record<string, string | null> = { mes: valor };
                if (parametros.get('agrupar') === 'mes') cambios.agrupar = null;
                actualizar(cambios);
              }
            }}
          >
            <option value="todos">Todos los meses</option>
            {MESES.map((nombre, indice) => (
              <option key={nombre} value={indice + 1}>
                {capitalizar(nombre)}
              </option>
            ))}
          </select>
        </label>

        <label className="selector">
          <span className="selector-etiqueta">Ordenar por</span>
          <select
            value={orden}
            onChange={(evento) => {
              const valor = evento.target.value;
              actualizar({ orden: valor === 'fecha-asc' ? null : valor });
            }}
          >
            {ORDENES.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <label className="selector">
          <span className="selector-etiqueta">Agrupar por</span>
          <select
            value={agrupacion}
            onChange={(evento) => {
              const valor = evento.target.value;
              actualizar({ agrupar: valor === agrupacionPorDefecto ? null : valor });
            }}
          >
            {opcionesAgrupar.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </label>

        <div className="barra-vista">
          <span className="selector-etiqueta">Vista</span>
          <div className="segmentado" role="group" aria-label="Tipo de vista">
            <button
              type="button"
              className={vista === 'lista' ? 'activo' : ''}
              aria-pressed={vista === 'lista'}
              onClick={() => actualizar({ vista: null })}
              title="Vista de lista"
            >
              <IconoLista tamano={16} />
              <span>Lista</span>
            </button>
            <button
              type="button"
              className={vista === 'cuadricula' ? 'activo' : ''}
              aria-pressed={vista === 'cuadricula'}
              onClick={() => actualizar({ vista: 'cuadricula' })}
              title="Vista de cuadrícula"
            >
              <IconoCuadricula tamano={16} />
              <span>Cuadrícula</span>
            </button>
          </div>
        </div>
      </div>

      {cargandoActividades && actividades.length === 0 ? (
        <Cargando texto="Cargando actividades…" />
      ) : (
        <div className="disposicion-actividades">
          <aside className="lateral-actividades">
            <Calendario
              anio={anioCalendario}
              mes={mesCalendario}
              hoy={hoy}
              actividades={actividades}
              autorizado={autorizado}
              onCambiarMes={cambiarMesCalendario}
              onDia={irANuevaConFecha}
              onAbrirActividad={(id) => abrir(`/actividades/${id}`)}
            />
          </aside>

          <section className="principal-actividades" aria-label="Listado de actividades">
            {grupos.length === 0 ? (
              <div className="vacio">
                <p className="vacio-titulo">No hay actividades en {periodoTexto}.</p>
                <p className="vacio-texto">
                  {autorizado
                    ? 'Puedes crear una nueva o cambiar el año y el mes en los selectores de arriba.'
                    : 'Cambia el año o el mes en los selectores de arriba para ver otras fechas.'}
                </p>
                {autorizado && (
                  <EnlaceModal to="/actividades/nueva" className="boton boton-primario boton-pequeno">
                    <IconoMas tamano={16} />
                    Nueva actividad
                  </EnlaceModal>
                )}
              </div>
            ) : (
              grupos.map((grupo) => (
                <section key={grupo.clave} className="grupo" aria-label={grupo.titulo || undefined}>
                  {grupo.titulo && (
                    <h2 className="grupo-titulo">
                      {grupo.titulo}
                      <span className="contador">{grupo.actividades.length}</span>
                    </h2>
                  )}
                  <div className={`rejilla${vista === 'cuadricula' ? ' rejilla-cuadricula' : ''}`}>
                    {grupo.actividades.map((actividad) => (
                      <TarjetaActividad
                        key={actividad.id}
                        actividad={actividad}
                        mostrarVoluntarios={autorizado}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
