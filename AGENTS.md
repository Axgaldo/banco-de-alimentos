# AGENTS.md — Banco de Alimentos (gestión de actividades y voluntariado)

> Este archivo es el **manual de operación del proyecto** para agentes de IA y personas.
> Léelo entero antes de tocar nada y actualízalo al terminar cada sesión de trabajo.
> Última actualización: 2027-01-01 · Versión del proyecto: **v.0.0.1** (código completo, pendiente de configuración real de Firebase/GitHub)

---

## 1. Qué es este proyecto

Aplicación web de uso interno para la gestión de un banco de alimentos (pensada para el
Banco de Alimentos de Granada, pero ampliable a otras ciudades):

- Controlar **actividades** (Gran Recogida, charlas en colegios, clasificación en naves,
  formaciones, etc.) por fecha y con los **voluntarios apuntados** a cada una.
- Guardar y gestionar la ficha de **voluntarios** (nombre, nacimiento, DNI, género,
  observaciones y ciudad).
- **Solo cuentas autorizadas** (director y cuentas permitidas) pueden crear, editar o
  borrar. Sin sesión iniciada (modo invitado) se pueden ver las actividades, nunca los
  voluntarios ni sus datos.
- En el futuro el modo invitado debe poder servir como **catálogo público de actividades**.

Repositorio: <https://github.com/Axgaldo/banco-de-alimentos> · Despliegue: GitHub Pages.

---

## 2. Directivas obligatorias para agentes

1. **Solo `git commit`. NUNCA `git push`** (ni forzar, ni etiquetas remotas, ni crear PRs
   remotos). El propietario hace `push` con GitHub Desktop. Se trabaja y se commitea en
   `main`.
2. **Antes de empezar**: lee este archivo y `git status` / `git log -5`.
3. **Al terminar**: actualiza en este archivo la sección 11 (Progreso), la sección 12
   (Decisiones abiertas) si aplica y la sección 13 (Registro de sesiones). Si cambias una
   decisión de arquitectura, refléjalo aquí.
4. **Idioma**: interfaz, textos, nombres de rutas, colecciones, campos, tipos y commits en
   **español** (es-ES). Fechas mostradas en formato español (`dd/mm/aaaa`, `Europe/Madrid`).
5. **Minimalismo ante todo**: sin librerías de UI, sin fuentes externas, sin iconos de
   pago, sin animaciones innecesarias. CSS propio con variables. Cualquier dependencia
   nueva de runtime debe estar justificada aquí antes de instalarla.
6. **Secretos**: nunca commitear `.env`, `.env.local` ni claves reales. Solo se commitea
   `.env.example` (vacío). Los valores reales van en GitHub Secrets del repositorio
   (sección 9). La configuración web de Firebase **es pública por diseño**; la seguridad
   real está en las reglas de Firestore y en las cuentas autorizadas.
7. **Seguridad**: la UI nunca es la barrera de seguridad. Todo lo que un invitado no deba
   leer debe estar prohibido en `firestore.rules`. No poner DNI ni datos personales en
   URLs, logs, parámetros ni textos públicos.
8. **URLs como estado**: filtros, orden, agrupación, vista (lista/cuadrícula), año y mes
   viven en la URL (query params) para poder compartir cualquier vista. Los **formularios
   y fichas son rutas**, de modo que el botón «atrás» del navegador/móvil los cierra
   siempre (requisito crítico de usabilidad). No usar modales con estado interno que
   ignoren el historial.
9. **Fechas**: los días se guardan como texto `YYYY-MM-DD` (nunca `Timestamp` para el día
   del evento) y las horas como `HH:mm`. No usar `new Date('YYYY-MM-DD')` (interpreta UTC);
   usar las utilidades de `src/lib/fechas.ts`. `createdAt`/`updatedAt` sí son
   `serverTimestamp()`. Todo el cálculo de «hoy», semana y mes se hace en hora local
   (`Europe/Madrid`).
10. **Móvil y escritorio**: diseñar primero para móvil, objetivos táctiles ≥ 44 px,
    accesibilidad (elementos semánticos, foco visible, `aria-label`, contraste AA).
11. **La tarjeta es el botón**: la tarjeta completa de una actividad o voluntario es un
    enlace/botón interactivo que abre su ficha. No hay botones «Ver actividad» ni «Datos
    de usuario». En la ficha están «Editar» y «Eliminar» (con doble confirmación).
12. **Versión**: la versión vive en `package.json` (semver, ahora `0.0.1`) y se inyecta en
    el build. En el pie de página se muestra siempre **`v.0.0.1`** como enlace a
    <https://github.com/Axgaldo/banco-de-alimentos>. El README llevará badge/etiqueta de
    versión. Al publicar una versión se crea la etiqueta local `v.0.0.1`.
13. **Imágenes**: no implementar subida de imágenes todavía. El modelo deja reservado un
    campo opcional `imagen` (ruta de Firebase Storage) para el futuro.
14. **Comprobación antes de commitear**: `npm run build` debe pasar sin errores; si hay
    lint/tests, también. No dejar `console.log` de depuración.
15. **Commits**: atómicos, en español, con prefijo convencional
    (`feat:`, `fix:`, `docs:`, `chore:`, `style:`, `refactor:`). Ejemplo:
    `feat: listado de actividades con filtros por URL`.
16. Si un requisito es ambiguo o cambia el alcance, anótalo en «Decisiones abiertas» y
    pregunta al propietario antes de inventar comportamiento.

---

## 3. Stack y arquitectura (decidido)

| Pieza | Elección | Motivo |
|---|---|---|
| Build | Vite + React + TypeScript | Ligero, estándar, sin servidor |
| Rutas | `react-router-dom` con `HashRouter` + patrón de «modal sobre fondo» | GitHub Pages no reescribe rutas profundas; con hash (`#/actividades/...`) cualquier URL compartida funciona. Las fichas y formularios se abren como modal sobre la pantalla anterior y el botón atrás los cierra |
| Estilos | CSS propio con variables CSS (`data-tema="claro|oscuro"`) | Minimalismo, sin dependencias de UI |
| Backend | Firebase Firestore + Firebase Auth (correo+contraseña **y** Google) | Plan gratuito suficiente |
| Despliegue | GitHub Actions → GitHub Pages (oficial `deploy-pages`) | Se activa tras el primer push |
| Tests | Vitest para lógica pura (fechas, DNI, disponibilidad, estadísticas) | Sin DOM, rápido |

Estructura:

```
.github/workflows/deploy.yml     Despliegue a GitHub Pages
public/favicon.svg
src/
  main.tsx, App.tsx              Arranque, providers y rutas (incl. modales)
  estilos/tema.css, app.css      Variables de tema y estilos
  lib/                           fechas.ts, disponibilidad.ts, estadisticas.ts, dni.ts, constantes.ts
                                 + *.test.ts (Vitest)
  firebase/                      config.ts, datos.ts, errores.ts
  contextos/                     TemaContexto, SesionContexto, DatosContexto
  componentes/                   Layout, navegacion (EnModal, EnlaceModal, RutaProtegida…),
                                 TarjetaActividad, TarjetaVoluntario, EtiquetaTipo, Calendario,
                                 MiniCalendario, DialogoBorrado, GestionVoluntarios, Iconos
  paginas/                       Inicio, Actividades, ActividadFicha, ActividadFormulario,
                                 Voluntarios, VoluntarioFicha, VoluntarioFormulario, Entrar, Legal,
                                 NoEncontrado, ConfiguracionPendiente
firestore.rules                  Reglas de seguridad (fuente de verdad, se pegan en consola)
.env.example                     Variables VITE_FIREBASE_*
AGENTS.md, README.md
```

---

## 4. Modelo de datos (Firestore)

Colecciones en español, todo en minúsculas. IDs autogenerados por Firestore.

### `actividades/{id}` — lectura pública
| Campo | Tipo | Notas |
|---|---|---|
| `titulo` | string | obligatorio |
| `tipo` | string | `gran_recogida` \| `charla` \| `clasificacion` \| `formacion` \| `otro` |
| `fecha` | string `YYYY-MM-DD` | obligatorio |
| `fechaFin` | string `YYYY-MM-DD` \| null | opcional, para eventos de varios días (p. ej. Gran Recogida) |
| `horaInicio`, `horaFin` | string `HH:mm` \| null | opcionales |
| `ciudad` | string | obligatorio (por defecto Granada) |
| `lugar` | string | opcional |
| `descripcion` | string | opcional |
| `imagen` | string \| null | reservado para Firebase Storage (no se usa aún) |
| `creadoPor` | string (uid) | |
| `createdAt`, `updatedAt` | timestamp | `serverTimestamp()` |

> Las asignaciones de voluntarios **no** viven en el documento de la actividad: así el
> documento público no filtra identificadores de voluntarios a los invitados. Ver
> `asignaciones`.

### `asignaciones/{actividadId}_{voluntarioId}` — solo usuarios autorizados
| Campo | Tipo | Notas |
|---|---|---|
| `actividadId` | string | ID de la actividad |
| `voluntarioId` | string | ID del voluntario |
| `creadoPor` | string (uid) | |
| `createdAt` | timestamp | |

- El ID del documento es siempre `actividadId + '_' + voluntarioId` (idempotente: asignar
  es `setDoc`, quitar es `deleteDoc`; evita condiciones de carrera y límites de arrays).
- Al borrar una actividad se borran en lote sus asignaciones; al borrar un voluntario, las
  suyas. El estado de la app compone `actividad.voluntarioIds` a partir de esta colección
  solo para usuarios autorizados (los invitados siempre lo ven vacío).

### `voluntarios/{id}` — lectura solo usuarios autorizados
| Campo | Tipo | Notas |
|---|---|---|
| `nombre` | string | obligatorio (nombre y apellidos) |
| `fechaNacimiento` | string `YYYY-MM-DD` | obligatorio |
| `dni` | string | obligatorio; DNI/NIE español validado (letra) o pasaporte libre |
| `genero` | string | `mujer` \| `hombre` \| `otro` \| `no_especifica` |
| `ciudad` | string | obligatorio (para agrupar por ciudad) |
| `telefono` | string | opcional (acordado en sesión 2) |
| `email` | string | opcional (acordado en sesión 2) |
| `observaciones` | string | opcional; aviso de no escribir datos de salud |
| `consentimiento` | objeto `{ aceptado: boolean, fecha: timestamp }` | casilla obligatoria en el formulario |
| `createdAt`, `updatedAt` | timestamp | |

### `usuarios/{uid}` — cuentas permitidas
| Campo | Tipo | Notas |
|---|---|---|
| `email` | string | |
| `nombre` | string | |
| `rol` | `director` \| `editor` | `director` podrá gestionar cuentas permitidas |
| `activo` | boolean | si es `false` no puede leer ni escribir |
| `createdAt` | timestamp | |

- La cuenta de Auth se crea en la consola de Firebase (Authentication → Usuarios) y su
  documento en `/usuarios/{uid}`. Sin documento activo, una cuenta autenticada no tiene
  permisos (y la app muestra «cuenta no autorizada»).
- Invitados (sin sesión): leen `actividades`. No leen `voluntarios` ni `usuarios`.

---

## 5. Mapa de rutas (HashRouter)

| URL (tras `#`) | Pantalla | Acceso |
|---|---|---|
| `/` | Inicio: próxima actividad, últimas y próximas; resumen si hay sesión | Público |
| `/actividades` | Listado + calendario. Query: `vista=lista\|cuadricula`, `orden=fecha-asc\|fecha-desc\|nombre-asc\|nombre-desc`, `agrupar=mes\|ciudad\|tipo\|ninguno`, `anio=AAAA`, `mes=1..12\|todos` | Público |
| `/actividades/nueva?fecha=YYYY-MM-DD` | Formulario de creación (fecha precargada si se pulsa un día del calendario) | Autorizado |
| `/actividades/:id` | Ficha (modal sobre el listado si se llega desde él; página completa si es enlace directo) | Público (sin voluntarios) |
| `/actividades/:id/editar` | Formulario de edición | Autorizado |
| `/voluntarios` | Listado. Query: `vista`, `orden=nombre-asc\|nombre-desc\|alta-desc`, `agrupar=ciudad\|genero\|ninguno` | Autorizado |
| `/voluntarios/nuevo` | Formulario de creación | Autorizado |
| `/voluntarios/:id` | Ficha con actividades asignadas y disponibilidad | Autorizado |
| `/voluntarios/:id/editar` | Formulario de edición | Autorizado |
| `/entrar?volver=<ruta>` | Inicio de sesión (correo+contraseña o Google) | Público |
| `/legal/privacidad`, `/legal/aviso` | Textos legales | Público |

- Al intentar una ruta protegida sin sesión se redirige a `/entrar?volver=...`.
- «Cancelar» y el botón atrás del navegador cierran el formulario/ficha. Si no hay
  historial previo (enlace directo), se navega a la ruta padre con `replace`.
- Tras guardar un formulario se va a la ficha correspondiente (sin dejar el formulario en
  el historial).

---

## 6. Especificación funcional y de experiencia

### 6.1 Inicio (`/`)
- Cabecera fija: marca → inicio; enlaces **Inicio · Actividades · Voluntarios** (este
  último solo con sesión); selector de tema claro/oscuro; «Entrar» o menú de cuenta
  (nombre, «Cerrar sesión»).
- **Hero**: próxima actividad con cuenta atrás («Hoy», «Mañana», «En 12 días»).
- **Próximas actividades** y **Últimas actividades** (estilo cartelera de conciertos):
  tarjetas pulsables, ordenadas por fecha, en cuadrícula/scroll horizontal.
- **Si hay sesión**: panel de resumen con selector Semana / Mes / Total: voluntarios más
  ocupados (top 5 con nº de actividades), nº de actividades y nº de asignaciones.
- **Invitado**: no ve ningún dato de voluntarios (ni nombres, ni recuentos, ni
  estadísticas). Solo actividades.
- Pie: `v.0.0.1` enlazado al repositorio + enlaces legales.

### 6.2 Actividades (`/actividades`)
- Selector de **año** (del presente hacia 20 años atrás y cualquier año con datos) y
  **mes** (1–12 o «Todos los meses»), por defecto **año y mes actuales**.
- Barra de herramientas: vista lista/cuadrícula; orden (fecha ↑, fecha ↓, nombre A–Z,
  nombre Z–A); agrupar (mes cuando hay «todos los meses», ciudad, tipo, ninguno).
- Lista o cuadrícula de tarjetas-agrupadas con encabezado de grupo. Cada tarjeta: fecha,
  título, tipo, ciudad y (con sesión) nº de voluntarios apuntados. Tarjeta = enlace a la
  ficha.
- **Calendario** (lateral fijo en escritorio, arriba en móvil) del mes seleccionado:
  - Mensaje superior: «Hoy hay N actividades», «Próxima actividad: … en N días» o «No hay
    actividades próximas». Cuenta atrás siempre referida a la próxima actividad respecto a
    hoy.
  - Días con actividades marcados (color por tipo); clic en una actividad → su ficha.
  - Clic en un día vacío → crear actividad con esa fecha (con sesión) o ir a `/entrar`
    (invitado).
  - Navegación de mes y botón «Hoy», sincronizada con los selectores de año/mes.

### 6.3 Ficha de actividad (`/actividades/:id`)
- Cabecera con título, tipo, fecha(s), horario, ciudad y lugar, descripción.
- Voluntarios apuntados (solo con sesión): lista de los asignados y gestión:
  - Buscador/selector con todos los voluntarios, ordenados con los libres primero y toggles
    «Solo libres» y «Ocultar asignados».
  - **Código de colores** respecto a las fechas de la actividad: **verde = libre**,
    **rojo = ocupado** en otra actividad que coincide total o parcialmente, **azul/✓ = ya
    asignado a esta actividad**. Asignar a un ocupado pide confirmación indicando en qué
    actividad está.
  - Quitar voluntario de la actividad con un clic (con deshacer visual o confirmación
    ligera; nunca doble confirmación para quitar, sí para borrar entidades).
  - Botón «Nuevo voluntario»: abre el formulario de creación y, al guardar, lo asigna
    automáticamente a esta actividad.
- Botones **Editar** y **Eliminar** (solo con sesión). Eliminar exige **doble
  confirmación** en dos pasos.
- Invitado: ve la ficha sin la sección de voluntarios ni botones de gestión.

### 6.4 Voluntarios (`/voluntarios`) — solo con sesión
- Barra de herramientas: vista lista/cuadrícula; orden (nombre A–Z, Z–A, alta más
  reciente); agrupar (ciudad, género, ninguno).
- Tarjeta: nombre, ciudad, edad (o fecha de nacimiento), punto de disponibilidad **hoy**
  (verde libre / rojo ocupado), nº de actividades asignadas. Tarjeta = enlace a la ficha.
- Ficha: todos los datos, consentimiento, actividades asignadas (próximas y pasadas) con
  enlace a cada una, y botones Editar / Eliminar (doble confirmación).

### 6.5 Formularios (rutas, no modales con estado)
- Validación en cliente con mensajes en español; no se pierde lo escrito al fallar.
- «Guardar» y «Cancelar». Atrás = cancelar. Si hay cambios sin guardar y se pulsa
  «Cancelar»/atrás, se cierra igualmente (prioridad a que atrás siempre cierre).
- Crear voluntario desde una actividad lo asigna al volver.
- Fecha de nacimiento y edad coherentes (no futura). DNI/NIE con letra válida; se admite
  pasaporte si no cumple formato español (indicador visible).

### 6.6 Disponibilidad y estadísticas (ideas acordadas para v1)
1. Semáforo verde/rojo/azul en el selector de voluntarios de cada actividad + filtro
   «Solo libres».
2. Punto verde/rojo de disponibilidad hoy en el listado de voluntarios + filtro
   «Disponibles hoy».
3. Ficha de voluntario: próximas actividades asignadas y mini calendario mensual con días
   ocupados.
4. Aviso al asignar un voluntario ocupado (se permite, es habitual el doble turno).
5. Inicio con sesión: ranking de voluntarios más ocupados (semana actual, mes actual,
   histórico) calculado a partir de las actividades.
6. Futuro (no v1): disponibilidad declarada por el propio voluntario (portal del
   voluntariado), plazas máximas por actividad.

Criterio de «ocupado»: el voluntario está en `voluntarioIds` de otra actividad cuyas
fechas `[fecha, fechaFin || fecha]` solapan con las de la actividad consultada.

### 6.7 Paleta y estética (acordada por el propietario)

Referencia: logotipo de la Fundación Banco de Alimentos de Granada
(<https://www.bancoalimentosgranada.org>), azul claro de cabecera y azul intenso del icono.
No hay que copiarlo literalmente, pero la app debe sentirse de la misma familia.

- **Colores de marca** (muestreados del logo): azul intenso `#0087C9` y azul claro
  `#97C5E6`. El azul claro se usa en la cabecera en tema claro con texto azul muy oscuro
  (nunca blanco sobre `#97C5E6`, que no tiene contraste suficiente) y como acento suave.
- **Tema claro**: fondo `#F5F9FC`, superficie `#FFFFFF`, texto `#0F2233`, texto suave
  `#4A6076`, borde `#D5E3EF`. Para texto/enlaces/botones con texto blanco usar un azul
  oscurecido `#0072A8` (contraste AA); `#0087C9` queda para acentos, bordes, iconos y
  elementos grandes.
- **Tema oscuro**: fondo `#0B1620`, superficie `#122230`, superficie elevada `#182C3D`,
  texto `#E6F0F8`, texto suave `#9FB3C6`, borde `#23405A`; azul de acento `#5CB8E6` y
  botón primario con texto oscuro `#08202F`.
- **Semáforo de disponibilidad** (siempre acompañado de texto o símbolo, no solo color):
  libre `#1B8A4B`, ocupado `#C0392B`, ya asignado `#0087C9`; en oscuro variantes más
  claras (`#4CC27B`, `#F07167`, `#5CB8E6`) con fondos translúcidos.
- **Estilo**: minimalista, mucho aire, tarjetas con borde fino y esquinas suaves (8–12 px),
  sin sombras fuertes, tipografía del sistema (`system-ui, "Segoe UI", Roboto, sans-serif`),
  títulos con peso 650–700 y `letter-spacing` ligeramente negativo, sin fuentes externas.
  La marca puede ser un pequeño icono/logo textual en azul (sin descargar imágenes de la
  web original por derechos).
- La paleta vive en variables CSS (`src/estilos/tema.css`); los componentes no usan colores
  literales.

### 6.8 Tema
- Claro por defecto; oscuro conmutable desde la cabecera; preferencia en `localStorage`
  (`tema`), respetando `prefers-color-scheme` si no hay preferencia guardada.
- Variables CSS para colores, radios y espaciados; sin parpadeo al cargar.

---

## 7. Seguridad: reglas de Firestore

La fuente de verdad es `firestore.rules`; se pega en la consola de Firebase (Firestore →
Reglas → Publicar) o se despliega con CLI. Regla de oro: todo denegado salvo lo aquí
escrito (incluye un `match /{document=**}` final que deniega cualquier ruta no prevista).

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function autorizado() {
      let ruta = /databases/$(database)/documents/usuarios/$(request.auth.uid);
      return request.auth != null
        && exists(ruta)
        && get(ruta).data.activo == true;
    }

    match /actividades/{id} {
      allow read: if true;
      allow create, update: if autorizado()
        && request.resource.data.titulo is string
        && request.resource.data.titulo.size() > 0
        && request.resource.data.titulo.size() <= 200
        && request.resource.data.tipo is string
        && request.resource.data.tipo in ['gran_recogida', 'charla', 'clasificacion', 'formacion', 'otro']
        && request.resource.data.fecha is string
        && request.resource.data.fecha.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
        && (
          request.resource.data.fechaFin == null
          || (
            request.resource.data.fechaFin is string
            && request.resource.data.fechaFin.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
            && request.resource.data.fechaFin >= request.resource.data.fecha
          )
        )
        && request.resource.data.ciudad is string
        && request.resource.data.ciudad.size() > 0
        && request.resource.data.ciudad.size() <= 100
        && (
          request.resource.data.horaInicio == null
          || (request.resource.data.horaInicio is string
            && request.resource.data.horaInicio.matches('^([01][0-9]|2[0-3]):[0-5][0-9]$'))
        )
        && (
          request.resource.data.horaFin == null
          || (request.resource.data.horaFin is string
            && request.resource.data.horaFin.matches('^([01][0-9]|2[0-3]):[0-5][0-9]$'))
        )
        && request.resource.data.descripcion is string
        && request.resource.data.descripcion.size() <= 2000
        && request.resource.data.lugar is string
        && request.resource.data.lugar.size() <= 200;
      allow delete: if autorizado();
    }

    match /voluntarios/{id} {
      allow read: if autorizado();
      allow create, update: if autorizado()
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 200
        && request.resource.data.fechaNacimiento is string
        && request.resource.data.fechaNacimiento.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
        && request.resource.data.dni is string
        && request.resource.data.dni.size() > 0
        && request.resource.data.dni.size() <= 20
        && request.resource.data.genero is string
        && request.resource.data.genero in ['mujer', 'hombre', 'otro', 'no_especifica']
        && request.resource.data.ciudad is string
        && request.resource.data.ciudad.size() > 0
        && request.resource.data.ciudad.size() <= 100
        && request.resource.data.telefono is string
        && request.resource.data.telefono.size() <= 20
        && request.resource.data.email is string
        && request.resource.data.email.size() <= 120
        && request.resource.data.observaciones is string
        && request.resource.data.observaciones.size() <= 1000
        && request.resource.data.consentimiento is map
        && request.resource.data.consentimiento.aceptado is bool;
      allow delete: if autorizado();
    }

    match /asignaciones/{id} {
      allow read, delete: if autorizado();
      allow update: if false;
      // El ID debe ser actividadId + '_' + voluntarioId
      allow create: if autorizado()
        && request.resource.data.actividadId is string
        && request.resource.data.voluntarioId is string
        && request.resource.data.actividadId.size() > 0
        && request.resource.data.voluntarioId.size() > 0
        && request.resource.data.actividadId + '_' + request.resource.data.voluntarioId == id;
    }

    match /usuarios/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || autorizado());
      allow create, delete: if autorizado() && uid != request.auth.uid;
      allow update: if autorizado() && (uid != request.auth.uid
        || (request.resource.data.rol == resource.data.rol
            && request.resource.data.activo == resource.data.activo));
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> Nota: el borrado en lote de asignaciones al eliminar una actividad o un voluntario se
> hace desde el cliente autorizado; si fallara a medias, las asignaciones huérfanas no son
> visibles para invitados y se pueden limpiar a mano. Las reglas validan campos y tipos,
> pero no comprueban que las referencias de una asignación existan; endurecerlo más
> adelante si hiciera falta (o con Cloud Functions).

---

## 8. Legal (RGPD / LOPDGDD / LSSI) — borrador de trabajo

La app trata datos personales (DNI, nacimiento, género, observaciones) aunque sea de uso
interno. Medidas recomendadas y a confirmar con la entidad:

- **Responsable**: la entidad titular del banco de alimentos (razón social, NIF y
  domicilio en el aviso legal). Publicar **Política de privacidad** y **Aviso legal** en
  `/legal/...` y enlazarlos en el pie.
- **Base jurídica**: relación de voluntariado (ejecución) y/o consentimiento informado;
  registrar consentimiento en la ficha (`consentimiento`).
- **Minimización**: DNI solo si es necesario (seguro/certificados); género opcional;
  «observaciones» no debe contener datos de salud ni categorías especiales (avisar en el
  formulario). No mostrar DNI en listados ni en modo invitado.
- **Menores**: si hay voluntarios menores, consentimiento de padre/madre/tutor.
- **Catálogo público**: las actividades no son datos personales; los voluntarios sí.
  En invitado nunca se muestran nombres ni recuentos. Fotos futuras: consentimiento de
  imagen independiente y reglas de Storage.
- **Encargados**: Google (Firebase) actúa como encargado; aceptar el tratamiento de datos
  de Google Cloud/Firebase; transferencias internacionales cubiertas por el marco
  UE-EE. UU. y/o cláusulas contractuales tipo.
- **Seguridad**: reglas de Firestore, cuentas nominales (sin cuentas compartidas),
  contraseñas robustas, revisar periódicamente `/usuarios`, activar MFA cuando se pueda,
  no usar analítica ni cookies de terceros (así no hace falta banner si solo hay
  almacenamiento técnico: sesión y tema).
- **Conservación y derechos**: política de conservación mientras dure la relación y plazos
  legales; atención de derechos (acceso, rectificación, supresión…); mención a la AEPD.
- **Registro de actividades de tratamiento** (art. 30 RGPD) y **contrato/DPA** con Google.
- **LSSI-CE**: aviso legal con identificación del titular y condiciones de uso.
- Este apartado no es asesoramiento jurídico vinculante: la entidad debe revisar los
  textos finales.

---

## 9. Configuración de Firebase y GitHub (pendiente de ejecutar)

### Firebase (plan Spark gratuito)
1. Crear proyecto en <https://console.firebase.google.com> (p. ej. `banco-alimentos-granada`).
2. Agregar app web; copiar el objeto `firebaseConfig`.
3. Authentication → Comenzar → activar **Correo electrónico/contraseña** y **Google**
   (con correo de asistencia); desactivar el registro público (la creación de cuentas es
   manual por el director); plantillas de correo en español.
4. Authentication → Settings → Dominios autorizados: añadir `axgaldo.github.io` (y
   `localhost` ya viene).
5. Firestore Database → crear en `eur3` (o `europe-west1`) → modo producción → pegar
   reglas de la sección 7.
6. Crear el primer usuario en Authentication → Users → Add user; copiar su UID y crear
   `usuarios/{uid}` = `{ email, nombre, rol: 'director', activo: true, createdAt }`.

### Variables de entorno (`.env.example`; valores reales en `.env` local y GitHub Secrets)
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```
`VITE_BASE_PATH` opcional (por defecto `/banco-de-alimentos/`).

### GitHub
- Secrets del repositorio (Settings → Secrets and variables → Actions): los seis
  `VITE_FIREBASE_*` anteriores.
- Settings → Pages → Source: **GitHub Actions**.
- El workflow `.github/workflows/deploy.yml` construye con los secrets y publica en cada
  push a `main`. Se activa solo tras el primer push del propietario.

---

## 10. Criterios de aceptación de la v0.0.1

> Estado: el código de la v0.0.1 está implementado y pasa `npm test` (30 pruebas) y
> `npm run build`. La verificación con un proyecto real de Firebase y el despliegue en
> GitHub Pages queda pendiente de que el propietario configure los secretos y haga el
> primer push (sección 9 y README).

- [ ] Un invitado ve Inicio y Actividades con calendario, filtros y fichas, sin ningún
      dato de voluntarios ni de cuentas.
- [ ] Solo cuentas `/usuarios` activas pueden crear/editar/borrar actividades y
      voluntarios; las reglas lo garantizan aunque se llame a Firestore directamente.
- [ ] Los formularios y fichas se cierran con el botón atrás; las URLs son compartibles
      y reproducen la misma vista (filtros, orden, año/mes).
- [ ] Selección de voluntarios por actividad con colores libre/ocupado/asignado y
      creación de voluntario desde la propia actividad.
- [ ] Calendario con cuenta atrás y creación de actividad al pulsar un día.
- [ ] Inicio con «últimas» y «próximas» + estadísticas de voluntarios más ocupados
      (semana/mes/total) con sesión.
- [ ] Tema claro/oscuro; listas en lista/cuadrícula; orden y agrupación.
- [ ] `v.0.0.1` visible y enlazado al repositorio; README con badges/tags; despliegue
      automático en GitHub Pages funcionando.

---

## 11. Progreso

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecho

### Fase 0 — Fundaciones
- [x] `AGENTS.md` con directivas, modelo, rutas y hoja de ruta
- [x] Confirmar decisiones abiertas (sección 12; quedan datos legales de la entidad)
- [x] Andamiaje Vite + React + TS + react-router-dom
- [x] Estilos base, tema claro/oscuro, layout y pie con versión
- [x] `README.md` (descripción, badges de versión, enlaces, puesta en marcha)
- [x] `.env.example`, `.gitignore`, `firestore.rules`
- [x] Workflow de GitHub Actions para GitHub Pages

### Fase 1 — Firebase y sesión
- [x] `src/firebase/config.ts` leyendo variables `VITE_FIREBASE_*`
- [x] Contexto de sesión (login, logout, perfil `/usuarios`, cuenta no autorizada)
- [x] Pantalla `/entrar` y protección de rutas con `volver`
- [x] Contexto de datos en tiempo real (actividades públicas; voluntarios solo con sesión)

### Fase 2 — Actividades
- [x] Utilidades de fechas y disponibilidad con tests básicos
- [x] Listado con vista lista/cuadrícula, orden, agrupación y año/mes en URL
- [x] Calendario mensual con cuenta atrás, marcas por día y creación al pulsar día
- [x] Ficha de actividad (ruta modal/página) con editar y borrar (doble confirmación)
- [x] Formulario de actividad (crear con fecha precargada / editar)
- [x] Inicio con próxima actividad, próximas y últimas

### Fase 3 — Voluntarios
- [x] Listado con vista, orden, agrupación, disponibilidad hoy
- [x] Ficha de voluntario con actividades asignadas y calendario
- [x] Formulario de voluntario con validaciones (DNI/NIE, edad, consentimiento)
- [x] Asignación de voluntarios en la actividad con colores y creación rápida

### Fase 4 — Resumen y cuenta
- [x] Estadísticas de inicio (semana/mes/total)
- [x] Gestión de cuentas permitidas (solo consola de Firebase, documentado en README)

### Fase 5 — Legal y publicación
- [x] Páginas de privacidad y aviso legal (texto base revisable con marcadores)
- [~] Instrucciones de configuración de Firebase y GitHub verificadas (documentadas; falta probarlas con el proyecto real)
- [ ] Primer push del propietario, secrets, despliegue verificado
- [ ] Etiqueta local `v.0.0.1` (al publicar la versión)

### Futuro (no v0.0.1)
- Imágenes de actividades con Firebase Storage
- Disponibilidad declarada por voluntarios / portal del voluntariado
- Plazas máximas y lista de espera por actividad
- Exportación CSV, auditoría de cambios, App Check

---

## 12. Decisiones tomadas (sesión 2, 2027-01-01)

1. **Acceso**: correo+contraseña **y** Google (ambos activados en Firebase Auth).
2. **Actividad**: fecha obligatoria, horas opcionales (`horaInicio`, `horaFin`) y `fechaFin`
   opcional para eventos de varios días.
3. **Voluntario**: se añaden `telefono` y `email` opcionales además de los campos pedidos
   y `ciudad`.
4. **Cuentas permitidas**: solo consola de Firebase (sin pantalla `/cuenta`); los agentes
   documentan el proceso. `director`/`editor` quedan en el modelo para el futuro.
5. **Stack**: confirmado Vite + React + TS + `HashRouter` + Firestore.
6. **Disponibilidad v1**: semáforo en el selector de la actividad, indicador «disponible
   hoy» en Voluntarios, mini calendario en la ficha del voluntario y aviso (con
   confirmación) al asignar un voluntario ocupado.
7. **Asignaciones**: colección aparte `asignaciones` para no exponer IDs de voluntarios a
   invitados.
8. **Estética**: paleta azulada basada en el logotipo (sección 6.7).

### Decisiones de implementación (código v0.0.1)

9. **Rutas y URLs**: `/actividades` escribe `anio` y `mes` por defecto en la URL con
   `replace`; `agrupar` por defecto es `mes` cuando `mes=todos` y `ninguno` en el resto.
   Con `mes=todos`, la navegación del calendario es local (no cambia el listado anual).
   `vista` y `orden` solo se escriben en la URL cuando no son el valor por defecto.
10. **Estado en la URL y modales**: las fichas/formularios abiertos como modal llevan
    `location.state.fondo` con la ubicación de fondo; al cerrar se usa `navigate(-1)` si
    hay historial y `replace` a la ruta padre si se entró por enlace directo.
11. **Crear voluntario desde actividad**: `/voluntarios/nuevo?asignarA=<id>` se abre como
    página completa; al guardar se crea la asignación y se vuelve atrás (o a la ficha de
    la actividad si no hay historial).
12. **Firebase sin configurar**: si faltan variables `VITE_FIREBASE_*`, la app muestra
    `ConfiguracionPendiente` con las variables que faltan en lugar de fallar.
13. **Reglas**: `firestore.rules` valida todos los campos escritos por la app, impide
    asignaciones con ID incorrecto y añade un `match /{document=**}` que deniega todo lo
    no previsto. Las asignaciones siguen viviendo fuera del documento público.
14. **Textos legales**: `/legal/privacidad` y `/legal/aviso` contienen un texto base en
    español con marcadores `[...]` y un aviso visible de que deben revisarse. No son
    asesoramiento jurídico vinculante.

Preguntas abiertas: datos reales de la entidad titular para los textos legales (razón
social, NIF, domicilio, contacto, plazos de conservación, partido judicial), política de
conservación y revisión jurídica final. La configuración real de Firebase/GitHub y el
primer despliegue quedan pendientes del propietario (sección 9 y README).

---

## 13. Registro de sesiones

### Sesión 1 — 2027-01-01
- Creado `AGENTS.md` con requisitos, directivas, modelo de datos, rutas, seguridad,
  notas legales y hoja de ruta.
- Repositorio vacío (solo `LICENSE` y `.gitattributes`); sin código todavía.
- Pendiente: respuestas del propietario a las decisiones abiertas y configuración de
  Firebase/GitHub.

### Sesión 2 — 2027-01-01
- Confirmadas las decisiones de la sección 12 (acceso con correo y Google, actividades
  de varios días, teléfono/correo opcionales, cuentas solo por consola, disponibilidad v1,
  asignaciones aparte y paleta azulada del logotipo).
- Implementada la aplicación v0.0.1 completa:
  - Fundaciones: Vite 8 + React 19 + TS + react-router-dom 7 + Firebase 13, CSS propio
    con tokens de tema claro/oscuro, `index.html` con arranque de tema sin parpadeo,
    layout con cabecera/pie y versión `v.0.0.1` enlazada al repositorio.
  - Firebase: `config.ts` (variables `VITE_FIREBASE_*` y detección de faltantes),
    `datos.ts` (CRUD de actividades/voluntarios con borrado en lote de asignaciones y
    `setDoc`/`deleteDoc` idempotente para asignaciones), `errores.ts`.
  - Sesión y datos: contextos de tema, sesión (correo/Google, perfil `/usuarios`,
    estados cargando/sin-sesión/no-autorizado/autorizado) y datos en tiempo real
    (actividades públicas; voluntarios y asignaciones solo con cuenta activa).
  - Pantallas: Inicio (hero con cuenta atrás, hoy, próximas, últimas y resumen con
    ranking por semana/mes/total), Actividades (calendario lateral sticky en escritorio,
    año/mes/vista/orden/agrupación en URL, creación al pulsar un día), fichas y
    formularios de actividad y voluntario como rutas modales/página, gestión de
    voluntarios con semáforo y confirmación al asignar ocupado, listado de voluntarios
    con disponibilidad hoy, mini calendario, Entrar, Legal, 404 y pantalla de
    configuración pendiente.
  - Utilidades con pruebas Vitest: fechas, DNI/NIE/pasaporte, disponibilidad y
    estadísticas (30 pruebas en verde).
  - `firestore.rules` endurecidas (validación de campos, ID de asignación y denegación
    por defecto), workflow `.github/workflows/deploy.yml` para GitHub Pages y
    `README.md` con puesta en marcha, configuración de Firebase/GitHub y notas legales.
- Verificado: `npm test` (4 archivos, 30 pruebas) y `npm run build` (TypeScript + Vite)
  pasan sin errores.
- Pendiente para cerrar la publicación: configurar el proyecto real de Firebase y los
  secretos de GitHub (sección 9), revisar/completar los textos legales con los datos de
  la entidad, primer push del propietario, comprobar el despliegue en GitHub Pages y
  crear la etiqueta local `v.0.0.1` al publicar. No se ha hecho `git push`.
