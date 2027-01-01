import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TarjetaVoluntario } from '../componentes/TarjetaVoluntario';
import { Cargando, EnlaceModal } from '../componentes/navegacion';
import { IconoCuadricula, IconoLista, IconoMas } from '../componentes/Iconos';
import { useDatos } from '../contextos/DatosContexto';
import { GENEROS, capitalizar, etiquetaGeneroGrupo, normalizarTexto } from '../lib/constantes';
import { ocupacionEnDia } from '../lib/disponibilidad';
import { hoyISO } from '../lib/fechas';
import type { Genero, Vista, Voluntario } from '../tipos';

type Orden = 'nombre-asc' | 'nombre-desc' | 'alta-desc';
type Agrupacion = 'ninguno' | 'ciudad' | 'genero';

interface Grupo {
  clave: string;
  titulo: string;
  voluntarios: Voluntario[];
}

const ORDENES: { valor: Orden; etiqueta: string }[] = [
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)' },
  { valor: 'nombre-desc', etiqueta: 'Nombre (Z–A)' },
  { valor: 'alta-desc', etiqueta: 'Alta más reciente' },
];

function compararVoluntarios(a: Voluntario, b: Voluntario, orden: Orden): number {
  if (orden === 'alta-desc') {
    const diferencia = (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
    if (diferencia !== 0) return diferencia;
  }
  const porNombre = a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
  return orden === 'nombre-desc' ? -porNombre : porNombre;
}

export function Voluntarios() {
  const { voluntarios, actividades, cargandoVoluntarios, errorVoluntarios } = useDatos();
  const [parametros, setParametros] = useSearchParams();
  const hoy = hoyISO();

  const vista: Vista = parametros.get('vista') === 'cuadricula' ? 'cuadricula' : 'lista';
  const orden: Orden = ORDENES.some((o) => o.valor === parametros.get('orden'))
    ? (parametros.get('orden') as Orden)
    : 'nombre-asc';
  const agrupacion: Agrupacion =
    parametros.get('agrupar') === 'ciudad' || parametros.get('agrupar') === 'genero'
      ? (parametros.get('agrupar') as Agrupacion)
      : 'ninguno';
  const soloDisponibles = parametros.get('disponible') === 'hoy';

  const actualizar = (cambios: Record<string, string | null>) => {
    const siguientes = new URLSearchParams(parametros);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor === null) siguientes.delete(clave);
      else siguientes.set(clave, valor);
    }
    setParametros(siguientes);
  };

  const visibles = useMemo(() => {
    const filtrados = soloDisponibles
      ? voluntarios.filter((v) => ocupacionEnDia(v.id, hoy, actividades).length === 0)
      : voluntarios;
    return [...filtrados].sort((a, b) => compararVoluntarios(a, b, orden));
  }, [voluntarios, soloDisponibles, hoy, actividades, orden]);

  const grupos = useMemo<Grupo[]>(() => {
    if (agrupacion === 'ninguno') {
      return visibles.length > 0 ? [{ clave: 'todos', titulo: '', voluntarios: visibles }] : [];
    }
    const mapa = new Map<string, Grupo>();
    for (const voluntario of visibles) {
      let clave: string;
      let titulo: string;
      if (agrupacion === 'ciudad') {
        const ciudad = voluntario.ciudad.trim();
        clave = normalizarTexto(ciudad) || 'sin-ciudad';
        titulo = ciudad ? capitalizar(ciudad) : 'Sin ciudad';
      } else {
        clave = voluntario.genero;
        titulo = etiquetaGeneroGrupo(voluntario.genero);
      }
      const existente = mapa.get(clave);
      if (existente) existente.voluntarios.push(voluntario);
      else mapa.set(clave, { clave, titulo, voluntarios: [voluntario] });
    }
    const lista = Array.from(mapa.values());
    if (agrupacion === 'genero') {
      const ordenGeneros = GENEROS.map((g) => g.valor as Genero);
      lista.sort((a, b) => ordenGeneros.indexOf(a.clave as Genero) - ordenGeneros.indexOf(b.clave as Genero));
    } else {
      lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }));
    }
    return lista;
  }, [visibles, agrupacion]);

  return (
    <div className="pagina pagina-voluntarios">
      <header className="pagina-cabecera">
        <div>
          <h1>Voluntarios</h1>
          <p className="subtitulo">
            {cargandoVoluntarios && voluntarios.length === 0
              ? 'Cargando voluntarios…'
              : `${visibles.length} de ${voluntarios.length} ${voluntarios.length === 1 ? 'voluntario' : 'voluntarios'}${soloDisponibles ? ' · disponibles hoy' : ''}`}
          </p>
        </div>
        <EnlaceModal to="/voluntarios/nuevo" className="boton boton-primario">
          <IconoMas tamano={17} />
          Nuevo voluntario
        </EnlaceModal>
      </header>

      {errorVoluntarios && <p className="aviso-error">{errorVoluntarios}</p>}

      <div className="barra-herramientas" role="group" aria-label="Filtros y vista de voluntarios">
        <label className="selector">
          <span className="selector-etiqueta">Ordenar por</span>
          <select
            value={orden}
            onChange={(evento) => {
              const valor = evento.target.value;
              actualizar({ orden: valor === 'nombre-asc' ? null : valor });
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
              actualizar({ agrupar: valor === 'ninguno' ? null : valor });
            }}
          >
            <option value="ninguno">Sin agrupar</option>
            <option value="ciudad">Ciudad</option>
            <option value="genero">Género</option>
          </select>
        </label>

        <label className="casilla casilla-barra">
          <input
            type="checkbox"
            checked={soloDisponibles}
            onChange={(evento) => actualizar({ disponible: evento.target.checked ? 'hoy' : null })}
          />
          Disponibles hoy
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

      {cargandoVoluntarios && voluntarios.length === 0 ? (
        <Cargando texto="Cargando voluntarios…" />
      ) : grupos.length === 0 ? (
        <div className="vacio">
          {voluntarios.length === 0 ? (
            <>
              <p className="vacio-titulo">Todavía no hay voluntarios guardados.</p>
              <p className="vacio-texto">
                Crea la primera ficha para poder apuntarla a las actividades.
              </p>
              <EnlaceModal to="/voluntarios/nuevo" className="boton boton-primario boton-pequeno">
                <IconoMas tamano={16} />
                Nuevo voluntario
              </EnlaceModal>
            </>
          ) : (
            <>
              <p className="vacio-titulo">No hay voluntarios disponibles hoy.</p>
              <p className="vacio-texto">
                Todos los voluntarios tienen alguna actividad asignada para hoy.
              </p>
              <button
                type="button"
                className="boton boton-fantasma boton-pequeno"
                onClick={() => actualizar({ disponible: null })}
              >
                Ver todos
              </button>
            </>
          )}
        </div>
      ) : (
        grupos.map((grupo) => (
          <section key={grupo.clave} className="grupo" aria-label={grupo.titulo || undefined}>
            {grupo.titulo && (
              <h2 className="grupo-titulo">
                {grupo.titulo}
                <span className="contador">{grupo.voluntarios.length}</span>
              </h2>
            )}
            <div className={`rejilla${vista === 'cuadricula' ? ' rejilla-cuadricula' : ''}`}>
              {grupo.voluntarios.map((voluntario) => (
                <TarjetaVoluntario
                  key={voluntario.id}
                  voluntario={voluntario}
                  actividades={actividades}
                  hoy={hoy}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
