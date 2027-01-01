# AGENTS.md — Banco de Alimentos (gestión de actividades y voluntariado)

> Este archivo es el **manual de operación del proyecto** para agentes de IA y personas.
> Léelo entero antes de tocar nada y actualízalo al terminar cada sesión de trabajo.
> Última actualización: 2027-01-01 · Versión del proyecto: **v.1.0.1** · Firestore en Madrid (UE) · aplicación desplegada en GitHub Pages

---

## 1. Qué es este proyecto

Aplicación web de uso interno para la gestión de un banco de alimentos (pensada para el
Banco de Alimentos de Granada, pero ampliable a otras ciudades):

- Controlar **actividades** (Gran Recogida, charlas en colegios, clasificación en naves,
  formaciones, etc.) por fecha y con los **voluntarios apuntados** a cada una.
- Guardar y gestionar la ficha de **voluntarios** (nombre, nacimiento, DNI, género,
  observaciones y ciudad).
- **Solo cuentas con rol `editor` o `administrador`** pueden crear, editar o borrar.
  Las cuentas con rol `voluntario` y los invitados solo ven el catálogo público de
  actividades, nunca los voluntarios ni sus datos. Solo el **administrador** gestiona
  cuentas y permisos desde `/usuarios`.
- Todas las cuentas nuevas se registran automáticamente con rol `voluntario` en
  `usuarios/{uid}` (correo+contraseña o Google).
- La marca visual usa el logotipo del Banco de Alimentos en la cabecera, el favicon y los
  iconos de la web app.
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
12. **Versión**: la versión vive en `package.json` (semver; ahora `1.0.1`) y se inyecta en
    el build. En el pie de página se muestra siempre la versión actual (p. ej. **`v.1.0.1`**)
    como enlace a <https://github.com/Axgaldo/banco-de-alimentos>. El README llevará
    badge/etiqueta de versión. Al publicar una versión se crea la etiqueta local
    correspondiente (`v.1.0.1`).
13. **Cada cambio, una versión y un commit**: todos los commits y cambios, por pequeños
    que sean (código, estilos, configuración, documentación o imágenes), deben incrementar
    la versión en `package.json` y en las referencias de versión del README y de este
    archivo. Un cambio versionado va en un único commit atómico que incluye el cambio y su
    incremento de versión. Si el propietario pide varios cambios distintos, se pueden
    hacer varios commits seguidos, cada uno con su propio incremento de versión. No mezclar
    cambios no relacionados en un mismo commit.
14. **Imágenes**: no implementar subida de imágenes todavía. El modelo deja reservado un
    campo opcional `imagen` (ruta de Firebase Storage) para el futuro.
15. **Comprobación antes de commitear**: `npm run build` debe pasar sin errores; si hay
    lint/tests, también. No dejar `console.log` de depuración.
16. **Commits**: atómicos, en español, con prefijo convencional
    (`feat:`, `fix:`, `docs:`, `chore:`, `style:`, `refactor:`), y siempre con el
    incremento de versión indicado en la directiva 13. Ejemplo:
    `feat: listado de actividades con filtros por URL (v1.0.2)`.
17. Si un requisito es ambiguo o cambia el alcance, anótalo en «Decisiones abiertas» y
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
| Tests | Vitest para lógica pura (fechas, DNI, disponibilidad, estadísticas, roles) | Sin DOM, rápido |

Estructura:

```
.github/workflows/deploy.yml     Despliegue a GitHub Pages
public/                          favicon-32.png, apple-touch-icon.png, icono-192.png,
                                 icono-512.png, logo-cabecera.png, manifest.webmanifest
src/
  assets/marca/                  Logotipos originales del Banco de Alimentos
  main.tsx, App.tsx              Arranque, providers y rutas (incl. modales)
  estilos/tema.css, app.css      Variables de tema y estilos
  lib/                           fechas.ts, disponibilidad.ts, estadisticas.ts, dni.ts,
                                 constantes.ts, roles.ts + *.test.ts (Vitest)
  firebase/                      config.ts, datos.ts, errores.ts
  contextos/                     TemaContexto, SesionContexto, DatosContexto
  componentes/                   Layout, navegacion (EnModal, EnlaceModal, RutaProtegida…),
                                 TarjetaActividad, TarjetaVoluntario, EtiquetaTipo, Calendario,
                                 MiniCalendario, DialogoBorrado, GestionVoluntarios, Iconos,
                                 SolicitudAcceso
  paginas/                       Inicio, Actividades, ActividadFicha, ActividadFormulario,
                                 Voluntarios, VoluntarioFicha, VoluntarioFormulario, Usuarios,
                                 Entrar, Legal, NoEncontrado, ConfiguracionPendiente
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

### `asignaciones/{actividadId}_{voluntarioId}` — solo editor/administrador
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
  solo para editor/administrador (invitados y voluntarios lo ven vacío).

### `voluntarios/{id}` — lectura/escritura solo editor/administrador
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

### `usuarios/{uid}` — cuentas registradas
| Campo | Tipo | Notas |
|---|---|---|
| `email` | string | |
| `nombre` | string | |
| `rol` | `administrador` \| `editor` \| `voluntario` | `administrador` lo gestiona todo y gestiona cuentas y permisos; `editor` gestiona actividades, voluntarios y asignaciones; `voluntario` solo ve el catálogo público (igual que un invitado). Los valores heredados `director` y `admin` se tratan como `administrador`. |
| `activo` | boolean | si es `false` no puede leer datos privados ni escribir |
| `createdAt`, `updatedAt` | timestamp | |

- Cualquier persona puede registrarse (correo+contraseña o Google). Al registrarse se crea
  automáticamente `usuarios/{uid}` con rol `voluntario` y `activo: true`; si el documento
  ya existía (por ejemplo, una cuenta desactivada), no se modifica.
- Sin un documento `usuarios/{uid}` activo no hay permisos de gestión: la app muestra la
  pantalla de solicitud de acceso/permisos.
- El primer administrador se crea a mano en la consola de Firebase (Authentication → Users
  y documento `usuarios/{uid}` con `rol: 'administrador'`; también se acepta el alias
  heredado `director`). A partir de ahí, el administrador gestiona las demás cuentas desde
  `/usuarios` (aprobar/rechazar solicitudes, cambiar rol y activar/desactivar).
- Nadie puede cambiar su propio `rol` ni su `activo` (evita dejar el sistema sin
  administrador).
- Invitados y cuentas con rol `voluntario`: leen `actividades`. No leen `voluntarios`,
  `asignaciones` ni `usuarios`.

### `solicitudes/{uid}` — solicitudes de acceso o permisos de gestión
| Campo | Tipo | Notas |
|---|---|---|
| `uid` | string | UID de Authentication (mismo que el ID del documento) |
| `email` | string | Debe coincidir con el correo de la cuenta autenticada |
| `nombre` | string | Nombre y apellidos declarados (1–120 caracteres) |
| `mensaje` | string | Opcional (máx. 500 caracteres) |
| `estado` | `pendiente` \| `aprobada` \| `rechazada` | La cuenta solo puede escribir `pendiente`; el administrador lo resuelve |
| `creadaEn`, `actualizadaEn` | timestamp | |

- La cuenta autenticada puede crear/actualizar su propia solicitud (siempre en
  `pendiente`), verla y borrarla. Solo el administrador puede listar todas y cambiar su
  estado.
- Aprobar una solicitud crea/actualiza en lote el documento `usuarios/{uid}` con el rol
  elegido (`voluntario`, `editor` o `administrador`) y `activo: true`.

---

## 5. Mapa de rutas (HashRouter)

| URL (tras `#`) | Pantalla | Acceso |
|---|---|---|
| `/` | Inicio: próxima actividad, últimas y próximas; resumen si hay sesión | Público |
| `/actividades` | Listado + calendario. Query: `vista=lista\|cuadricula`, `orden=fecha-asc\|fecha-desc\|nombre-asc\|nombre-desc`, `agrupar=mes\|ciudad\|tipo\|ninguno`, `anio=AAAA`, `mes=1..12\|todos` | Público |
| `/actividades/nueva?fecha=YYYY-MM-DD` | Formulario de creación (fecha precargada si se pulsa un día del calendario) | Editor/administrador |
| `/actividades/:id` | Ficha (modal sobre el listado si se llega desde él; página completa si es enlace directo) | Público (sin voluntarios) |
| `/actividades/:id/editar` | Formulario de edición | Editor/administrador |
| `/voluntarios` | Listado. Query: `vista`, `orden=nombre-asc\|nombre-desc\|alta-desc`, `agrupar=ciudad\|genero\|ninguno` | Editor/administrador |
| `/voluntarios/nuevo` | Formulario de creación | Editor/administrador |
| `/voluntarios/:id` | Ficha con actividades asignadas y disponibilidad | Editor/administrador |
| `/voluntarios/:id/editar` | Formulario de edición | Editor/administrador |
| `/usuarios` | Cuentas y permisos: solicitudes pendientes, roles y acceso | Administrador |
| `/entrar?volver=<ruta>` | Inicio de sesión (correo+contraseña o Google) o solicitud de acceso/permisos si la cuenta no tiene permisos de gestión | Público |
| `/entrar?modo=registro` | Crear cuenta (se crea con rol voluntario) | Público |
| `/legal/privacidad`, `/legal/aviso` | Textos legales | Público |

- Al intentar una ruta protegida sin sesión se redirige a `/entrar?volver=...`.
- Las rutas protegidas exigen rol `editor` o `administrador` activo. Si la cuenta está
  desactivada o es `voluntario`, muestran la pantalla de solicitud de acceso/permisos sin
  cargar datos privados. En `/entrar`, una cuenta desactivada ve esa misma pantalla y una
  cuenta activa (incluido `voluntario`) se redirige a `volver`.
- «Cancelar» y el botón atrás del navegador cierran el formulario/ficha. Si no hay
  historial previo (enlace directo), se navega a la ruta padre con `replace`.
- Tras guardar un formulario se va a la ficha correspondiente (sin dejar el formulario en
  el historial).

---

## 6. Especificación funcional y de experiencia

### 6.1 Inicio (`/`)
- Cabecera fija: logotipo + marca → inicio; enlaces **Inicio · Actividades · Voluntarios**
  (solo editor/administrador) y **Cuentas** (solo administrador); selector de tema
  claro/oscuro; «Entrar»; «Solicitar acceso» + «Salir» para una cuenta autenticada sin
  perfil activo; y nombre + «Salir» para cuentas con rol voluntario, editor o
  administrador.
- **Hero**: próxima actividad con cuenta atrás («Hoy», «Mañana», «En 12 días»).
- **Próximas actividades** y **Últimas actividades** (estilo cartelera de conciertos):
  tarjetas pulsables, ordenadas por fecha, en cuadrícula/scroll horizontal.
- **Si hay sesión de gestión (editor/administrador)**: panel de resumen con selector
  Semana / Mes / Total: voluntarios más ocupados (top 5 con nº de actividades), nº de
  actividades y nº de asignaciones.
- **Invitados y cuentas voluntarias**: no ven ningún dato de voluntarios (ni nombres, ni
  recuentos, ni estadísticas). Solo actividades.
- Pie: versión actual (p. ej. `v.1.0.0`) enlazada al repositorio + enlaces legales.

### 6.2 Actividades (`/actividades`)
- Selector de **año** (del presente hacia 20 años atrás y cualquier año con datos) y
  **mes** (1–12 o «Todos los meses»), por defecto **año y mes actuales**.
- Barra de herramientas: vista lista/cuadrícula; orden (fecha ↑, fecha ↓, nombre A–Z,
  nombre Z–A); agrupar (mes cuando hay «todos los meses», ciudad, tipo, ninguno).
- Lista o cuadrícula de tarjetas-agrupadas con encabezado de grupo. Cada tarjeta: fecha,
  título, tipo, ciudad y (con sesión de gestión) nº de voluntarios apuntados. Tarjeta =
  enlace a la ficha.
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
- Voluntarios apuntados (solo editor/administrador): lista de los asignados y gestión:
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
- Botones **Editar** y **Eliminar** (solo editor/administrador). Eliminar exige **doble
  confirmación** en dos pasos.
- Invitado o cuenta voluntaria: ve la ficha sin la sección de voluntarios ni botones de
  gestión.

### 6.4 Voluntarios (`/voluntarios`) — solo editor/administrador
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
  La marca usa el logotipo real del Banco de Alimentos de Granada (originales en
  `src/assets/marca/` y versiones optimizadas en `public/`): versión transparente en la
  cabecera y versión con fondo blanco para `favicon-32.png`, `apple-touch-icon.png` e
  iconos del manifest (192 y 512 px).
- La paleta vive en variables CSS (`src/estilos/tema.css`); los componentes no usan colores
  literales.

### 6.8 Tema
- Claro por defecto; oscuro conmutable desde la cabecera; preferencia en `localStorage`
  (`tema`), respetando `prefers-color-scheme` si no hay preferencia guardada.
- Variables CSS para colores, radios y espaciados; sin parpadeo al cargar.

### 6.9 Cuentas, roles y permisos (sesión 5)

- **Roles**:
  - `voluntario`: cuenta activa sin permisos de gestión. Ve exactamente lo mismo que un
    invitado (el catálogo público de actividades); no lee voluntarios ni asignaciones y
    no puede editar nada.
  - `editor`: gestiona actividades, voluntarios y asignaciones. No ve `/usuarios`.
  - `administrador`: todo lo de `editor` y además gestiona cuentas, roles, solicitudes y
    accesos desde `/usuarios`.
  - Los valores heredados `director` y `admin` se aceptan como alias de `administrador`
    tanto en la app (`src/lib/roles.ts`) como en las reglas de Firestore.
- **Registro automático**: el registro público de Firebase Authentication sigue activado
  (correo+contraseña y Google). Al crear una cuenta se crea automáticamente su documento
  `usuarios/{uid}` con `rol: 'voluntario'` y `activo: true` (las cuentas existentes sin
  perfil también lo reciben al iniciar sesión). Si el perfil ya existe (por ejemplo, una
  cuenta desactivada), no se modifica.
- `/entrar?modo=registro` permite crear cuenta con nombre, correo y contraseña; Google
  también crea el perfil de voluntario. Tras el registro, la cuenta activa vuelve a la
  ruta de origen (`volver`) o al inicio.
- Las cuentas nuevas aparecen en **Cuentas registradas** de `/usuarios` con su rol y
  estado, para que un administrador pueda ascenderlas a `editor` o `administrador` o
  desactivarlas.
- `/usuarios` (solo administrador, `RutaSoloAdministrador` + reglas) muestra:
  - **Solicitudes pendientes**: nombre, correo, mensaje y fecha; selector de rol
    (`voluntario`, `editor` o `administrador`); botones «Aprobar acceso» (crea/actualiza
    en lote `usuarios/{uid}` y marca la solicitud como `aprobada`) y «Rechazar».
  - **Cuentas registradas**: rol y estado; permite cambiar el rol de otra cuenta entre
    `voluntario`, `editor` y `administrador` y activar/desactivar su acceso. La propia
    cuenta no tiene controles (no puede autodegradarse ni desactivarse).
- La pantalla `SolicitudAcceso` permite a una cuenta sin perfil activo (o a un voluntario
  que abra una ruta protegida) enviar una solicitud de acceso o permisos de gestión en
  `solicitudes/{uid}`, con nombre y mensaje opcional; el administrador la ve en tiempo
  real y decide. Si se rechaza o se desactiva, se puede volver a solicitar.
- Las reglas de Firestore son la barrera real; la UI solo refleja los permisos.

---

## 7. Seguridad: reglas de Firestore

La fuente de verdad es `firestore.rules`; se pega en la consola de Firebase (Firestore →
Reglas → Publicar) o se despliega con CLI. Regla de oro: todo denegado salvo lo aquí
escrito (incluye un `match /{document=**}` final que deniega cualquier ruta no prevista).
Las reglas permiten a una cuenta recién creada crear únicamente su propio
`usuarios/{uid}` con rol `voluntario` y `activo: true`; no puede editar su perfil después.
Para retirar el acceso se pone `activo: false` (no se borra el documento), de modo que la
cuenta no puede volver a autoregistrarse como voluntario.

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Editor o administrador con perfil activo: puede gestionar actividades,
    // voluntarios y asignaciones. El rol voluntario no tiene permisos de gestión.
    function puedeGestionar() {
      let ruta = /databases/$(database)/documents/usuarios/$(request.auth.uid);
      return request.auth != null
        && exists(ruta)
        && get(ruta).data.activo == true
        && get(ruta).data.rol is string
        && get(ruta).data.rol.trim().lower() in ['administrador', 'director', 'admin', 'editor'];
    }

    // Administrador activo: además puede gestionar cuentas y solicitudes.
    // Se aceptan `director` y `admin` como alias heredados.
    function esAdministrador() {
      let ruta = /databases/$(database)/documents/usuarios/$(request.auth.uid);
      return request.auth != null
        && exists(ruta)
        && get(ruta).data.activo == true
        && get(ruta).data.rol is string
        && get(ruta).data.rol.trim().lower() in ['administrador', 'director', 'admin'];
    }

    // Actividades: lectura pública; escritura solo para editor/administrador.
    match /actividades/{id} {
      allow read: if true;

      allow create, update: if puedeGestionar()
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

      allow delete: if puedeGestionar();
    }

    // Voluntarios: solo lectura/escritura para editor/administrador.
    match /voluntarios/{id} {
      allow read: if puedeGestionar();

      allow create, update: if puedeGestionar()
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

      allow delete: if puedeGestionar();
    }

    // Asignaciones: solo editor/administrador; el ID debe ser actividadId + '_' + voluntarioId.
    match /asignaciones/{id} {
      allow read, delete: if puedeGestionar();
      allow update: if false;
      allow create: if puedeGestionar()
        && request.resource.data.actividadId is string
        && request.resource.data.voluntarioId is string
        && request.resource.data.actividadId.size() > 0
        && request.resource.data.voluntarioId.size() > 0
        && request.resource.data.actividadId + '_' + request.resource.data.voluntarioId == id;
    }

    // Solicitudes de acceso/permisos: cada cuenta registrada puede crear/actualizar la
    // suya (siempre en estado pendiente) y verla. Solo el administrador las lista y resuelve.
    match /solicitudes/{uid} {
      allow get: if request.auth != null && (request.auth.uid == uid || esAdministrador());
      allow list: if esAdministrador();

      allow create: if request.auth != null
        && request.auth.uid == uid
        && request.resource.data.uid == uid
        && request.resource.data.email is string
        && request.resource.data.email == request.auth.token.email
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 120
        && request.resource.data.mensaje is string
        && request.resource.data.mensaje.size() <= 500
        && request.resource.data.estado == 'pendiente';

      allow update: if (
        request.auth != null
        && request.auth.uid == uid
        && request.resource.data.uid == uid
        && request.resource.data.email is string
        && request.resource.data.email == request.auth.token.email
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 120
        && request.resource.data.mensaje is string
        && request.resource.data.mensaje.size() <= 500
        && request.resource.data.estado == 'pendiente'
      ) || (
        esAdministrador()
        && request.resource.data.estado in ['pendiente', 'aprobada', 'rechazada']
      );

      allow delete: if request.auth != null && (request.auth.uid == uid || esAdministrador());
    }

    // Cuentas: cada persona lee su propio perfil; solo el administrador lista y gestiona
    // el resto. Cualquier cuenta recién creada puede darse de alta a sí misma únicamente
    // con rol voluntario (sin permisos de gestión); nunca puede modificarse después.
    match /usuarios/{uid} {
      allow get: if request.auth != null && (request.auth.uid == uid || esAdministrador());
      allow list: if esAdministrador();

      allow create: if (
        esAdministrador()
        && uid != request.auth.uid
        && request.resource.data.email is string
        && request.resource.data.email.size() > 0
        && request.resource.data.email.size() <= 120
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 200
        && request.resource.data.rol is string
        && request.resource.data.rol in ['administrador', 'editor', 'voluntario']
        && request.resource.data.activo is bool
      ) || (
        request.auth != null
        && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['email', 'nombre', 'rol', 'activo', 'createdAt', 'updatedAt'])
        && request.resource.data.email is string
        && request.resource.data.email == request.auth.token.email
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 200
        && request.resource.data.rol == 'voluntario'
        && request.resource.data.activo == true
      );

      allow update: if esAdministrador()
        && uid != request.auth.uid
        && request.resource.data.email is string
        && request.resource.data.email.size() > 0
        && request.resource.data.email.size() <= 120
        && request.resource.data.nombre is string
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 200
        && request.resource.data.rol is string
        && request.resource.data.rol in ['administrador', 'editor', 'voluntario']
        && request.resource.data.activo is bool;

      allow delete: if esAdministrador() && uid != request.auth.uid;
    }

    // Cualquier otra ruta queda denegada.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> Nota: el borrado en lote de asignaciones al eliminar una actividad o un voluntario se
> hace desde el cliente con rol editor o administrador; si fallara a medias, las
> asignaciones huérfanas no son visibles para invitados ni voluntarios y se pueden limpiar
> a mano. Las reglas validan campos y tipos, pero no comprueban que las referencias de una
> asignación existan; endurecerlo más adelante si hiciera falta (o con Cloud Functions).

---

## 8. Protección de datos (RGPD / LOPDGDD / LSSI)

La app trata datos personales (DNI, nacimiento, género, observaciones, teléfono, correo)
de personas voluntarias y de las cuentas autorizadas. La base de datos está en Madrid
(UE) y las medidas aplicadas son:

- **Responsable**: la entidad titular del banco de alimentos figura en la Política de
  privacidad y el Aviso legal (`/legal/privacidad` y `/legal/aviso`), enlazados en el pie.
- **Base jurídica**: relación de voluntariado (ejecución) y/o consentimiento informado;
  el consentimiento se registra en la ficha (`consentimiento`).
- **Minimización**: DNI solo si es necesario (seguro/certificados); género opcional;
  «observaciones» no debe contener datos de salud ni categorías especiales (se avisa en
  el formulario). El DNI no aparece en listados ni en modo invitado.
- **Menores**: si hay voluntarios menores, consentimiento de padre/madre/tutor.
- **Catálogo público**: las actividades no son datos personales; los voluntarios sí.
  En invitado y con rol voluntario nunca se muestran nombres ni recuentos. Fotos futuras:
  consentimiento de imagen independiente y reglas de Storage.
- **Encargados**: Google (Firebase) actúa como encargado; tratamiento de datos de Google
  Cloud/Firebase cubierto por el marco UE-EE. UU. y/o cláusulas contractuales tipo.
- **Seguridad**: reglas de Firestore, cuentas nominales (sin cuentas compartidas),
  contraseñas robustas, revisión periódica de `/usuarios` y MFA cuando sea posible. Sin
  analítica ni cookies de terceros (solo almacenamiento técnico: sesión y tema). Las
  solicitudes guardan nombre, correo y mensaje opcional solo para gestionar permisos.
- **Conservación y derechos**: datos conservados mientras dure la relación y plazos
  legales; atención de derechos (acceso, rectificación, supresión…) y mención a la AEPD.
- **Registro de actividades de tratamiento** (art. 30 RGPD) y **contrato/DPA** con Google.
- **LSSI-CE**: aviso legal con identificación del titular y condiciones de uso.

Los textos completos están en `src/paginas/Legal.tsx`; los datos identificativos de la
entidad se completan ahí.

---

## 9. Configuración de Firebase y GitHub

### Firebase (plan Spark gratuito)
1. Crear proyecto en <https://console.firebase.google.com> (p. ej. `banco-alimentos-granada`).
2. Agregar app web; copiar el objeto `firebaseConfig`.
3. Authentication → Comenzar → activar **Correo electrónico/contraseña** y **Google**
   (con correo de asistencia); plantillas de correo en español. El registro público está
   activado: al registrarse se crea automáticamente un perfil con rol `voluntario` (sin
   permisos de gestión) que aparece en `/usuarios` para que un administrador pueda
   ascenderlo o desactivarlo.
4. Authentication → Settings → Dominios autorizados: añadir `axgaldo.github.io` (y
   `localhost` ya viene).
5. Firestore Database → crear en Madrid (`europe-southwest1`) → modo producción → pegar
   reglas de la sección 7 (contenido exacto en `firestore.rules`). Cada cambio de
   `firestore.rules` debe publicarse en la consola de Firebase.
6. Crear el primer administrador en Authentication (correo+contraseña o Google); copiar
   su UID y crear en Firestore `usuarios/{uid}` =
   `{ email, nombre, rol: 'administrador', activo: true, createdAt }`. A partir de ahí ya
   puede iniciar sesión y gestionar cuentas, roles, solicitudes y accesos desde
   `/usuarios`.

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
- **Un único secret** del repositorio (Settings → Secrets and variables → Actions →
  New repository secret): nombre `ENV_FILE`, valor = pegado literal del bloque completo
  del archivo `.env` (con las seis `VITE_FIREBASE_*`, comentarios incluidos y, si aplica,
  `VITE_BASE_PATH`). Los antiguos secretos individuales ya no se usan.
- Settings → Pages → Source: **GitHub Actions**.
- El workflow `.github/workflows/deploy.yml` escribe ese secreto en `.env`, comprueba que
  están las seis variables, pasa las pruebas, construye y publica en cada push a `main`.
  El propietario publica con GitHub Desktop; los agentes nunca hacen `git push`.

---

## 10. Criterios de aceptación de la v1.0.1

> Estado: código de la v1.0.1 implementado y verificado con `npm test` y
> `npm run build`; aplicación desplegada en GitHub Pages con Firestore en Madrid (UE).
> Las reglas de `firestore.rules` deben publicarse en la consola de Firebase para que el
> autorregistro y los roles funcionen con la última versión.

- [x] Un invitado ve Inicio y Actividades con calendario, filtros y fichas, sin ningún
      dato de voluntarios ni de cuentas.
- [x] Solo las cuentas activas con rol `editor` o `administrador` pueden crear, editar o
      borrar actividades, voluntarios y asignaciones; las reglas lo garantizan aunque se
      llame a Firestore directamente.
- [x] Las cuentas nuevas se crean automáticamente con rol `voluntario` y solo acceden al
      catálogo público. El administrador las aprueba, cambia de rol o retira el acceso
      desde `/usuarios`; las reglas impiden que un editor o un voluntario lo hagan y que
      un administrador se quite a sí mismo el rol o el acceso.
- [x] Los formularios y fichas se cierran con el botón atrás; las URLs son compartibles
      y reproducen la misma vista (filtros, orden, año/mes).
- [x] Selección de voluntarios por actividad con colores libre/ocupado/asignado y
      creación de voluntario desde la propia actividad.
- [x] Calendario con cuenta atrás y creación de actividad al pulsar un día.
- [x] Inicio con «últimas» y «próximas» + estadísticas de voluntarios más ocupados
      (semana/mes/total) para editor/administrador.
- [x] Tema claro/oscuro; listas en lista/cuadrícula; orden y agrupación.
- [x] Marca del Banco de Alimentos en cabecera, favicon e iconos de la web app.
- [x] `v.1.0.1` visible y enlazado al repositorio; README con badges; despliegue
      automático en GitHub Pages con un único secreto `ENV_FILE` que contiene el bloque
      `.env`.

---

## 11. Progreso

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecho

### Fase 0 — Fundaciones
- [x] `AGENTS.md` con directivas, modelo, rutas y hoja de ruta
- [x] Decisiones cerradas (sección 12)
- [x] Andamiaje Vite + React + TS + react-router-dom
- [x] Estilos base, tema claro/oscuro, layout y pie con versión
- [x] `README.md` (descripción, badges de versión, enlaces, puesta en marcha)
- [x] `.env.example`, `.gitignore`, `firestore.rules`
- [x] Workflow de GitHub Actions para GitHub Pages

### Fase 1 — Firebase y sesión
- [x] `src/firebase/config.ts` leyendo variables `VITE_FIREBASE_*`
- [x] Contexto de sesión (login, logout, perfil `/usuarios`, cuenta no autorizada)
- [x] Pantalla `/entrar` y protección de rutas con `volver`
- [x] Registro de cuenta (`/entrar?modo=registro`) con perfil automático de voluntario y solicitud de permisos
- [x] Contexto de datos en tiempo real (actividades públicas; voluntarios solo con rol editor/administrador)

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
- [x] Solicitudes de permisos de gestión desde la propia app (`solicitudes/{uid}`)
- [x] Roles `administrador`, `editor` y `voluntario` con alias heredados `director`/`admin`
- [x] Autorregistro automático como `voluntario` y gestión de cuentas/permisos desde `/usuarios` (solo administrador)

### Fase 5 — Marca, legal y publicación
- [x] Logotipo del Banco de Alimentos en cabecera, favicon, iconos y manifest
- [x] Páginas de privacidad y aviso legal
- [x] Configuración de Firebase (Madrid) y GitHub Pages documentada y desplegada
- [x] Publicación de `v.1.0.0` (roles y marca) y `v.1.0.1` (limpieza de README y directiva de versionado)

### Futuro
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
14. **Textos legales**: `/legal/privacidad` y `/legal/aviso` contienen la política de
    privacidad y el aviso legal en español.

### Decisiones de la sesión 3 (2027-01-01)

15. **Registro abierto y solicitudes**: Firebase mantiene activado el registro público
    (correo+contraseña y Google). Una cuenta nueva sin permisos de gestión puede enviar
    una solicitud (nombre y mensaje opcional) en `solicitudes/{uid}`. El registro no
    concede acceso; las reglas son la barrera real. La decisión 4 de la sesión 2 (gestión
    solo por consola) queda sustituida por la 16.
16. **Gestión de cuentas en la app**: el administrador dispone de `/usuarios` para
    aprobar o rechazar solicitudes y para cambiar el rol o activar/desactivar otras
    cuentas. El primer administrador se crea a mano en la consola; nadie puede cambiar su
    propio rol/activo. Los editores no ven `/usuarios`.
17. **Reglas de cuentas y solicitudes**: `usuarios` solo lo lista/modifica el
    administrador (salvo la lectura del propio perfil y la escritura del propio
    solicitante en `solicitudes`, siempre en estado `pendiente`). El correo de la
    solicitud debe coincidir con el token de Auth.
18. **Despliegue con un solo secreto**: en GitHub Actions se configura únicamente el
    secreto `ENV_FILE` con el bloque completo del `.env` pegado; el workflow lo escribe
    como `.env`, valida las seis variables `VITE_FIREBASE_*` y construye. `vite.config.ts`
    lee `VITE_BASE_PATH` con `loadEnv`.

### Decisiones de la sesión 5 (2027-01-01)

19. **Modelo de roles**: roles canónicos `administrador`, `editor` y `voluntario`. Los
    alias heredados `director` y `admin` se normalizan como `administrador` en
    `src/lib/roles.ts` y en las reglas; cualquier valor desconocido se trata como
    `voluntario` (mínimo privilegio).
20. **Autorregistro automático**: al crear cuenta (correo+contraseña o Google) se crea el
    perfil `usuarios/{uid}` con `rol: 'voluntario'` y `activo: true`; si el perfil ya
    existe (por ejemplo, una cuenta desactivada), no se modifica. El rol voluntario ve
    exactamente lo mismo que un invitado.
21. **Reglas de autorregistro**: la autocreación de `usuarios/{uid}` exige UID y correo
    coincidentes con el token, solo campos permitidos, `rol == 'voluntario'` y
    `activo == true`; el perfil propio no se puede actualizar ni borrar. Un
    administrador puede crear/actualizar/borrar perfiles ajenos, nunca el suyo. Para
    retirar acceso se usa `activo: false` (no borrar el documento).
22. **Marca**: logo del Banco de Alimentos en cabecera (fondo circular blanco para
    contraste en ambos temas), favicon, apple-touch-icon, iconos 192/512 y manifest.
23. **Versionado por commit**: cada cambio incrementa la versión y se registra en un
    único commit; los cambios distintos se separan en commits versionados consecutivos.
    `v1.0.0` agrupa roles, autorregistro y marca; `v1.0.1` limpia el README y añade esta
    directiva.

Preguntas abiertas: datos identificativos de la entidad titular para completar los
marcadores de `src/paginas/Legal.tsx` (razón social, NIF, dirección, contacto y partido
judicial). El resto de configuración está desplegado y operativo.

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

### Sesión 3 — 2027-01-01
- Ajustes pedidos por el propietario tras dejar el registro de Firebase activado:
  - **Solicitudes de acceso**: nueva colección `solicitudes/{uid}` y componente
    `SolicitudAcceso` para cuentas autenticadas sin permisos (o desactivadas). Permite
    enviar nombre y mensaje, ver el estado pendiente en tiempo real y volver a solicitar
    si fue rechazada o desactivada. También se muestra en `/entrar` y en rutas
    protegidas.
  - **Registro desde la app**: `/entrar?modo=registro` crea cuenta con nombre, correo y
    contraseña (`createUserWithEmailAndPassword` + `displayName`); Google sigue
    funcionando y también pasa por la solicitud si no hay perfil activo.
  - **Gestión de cuentas para el director**: nueva pantalla `/usuarios` (enlace
    «Cuentas» en la cabecera solo para directores; `RutaSoloDirector`): lista solicitudes
    pendientes con selector de rol y acciones aprobar/rechazar; lista cuentas con rol y
    estado y permite cambiar rol o activar/desactivar el acceso de otras cuentas. La
    propia cuenta no tiene controles.
  - **Cabecera**: para cuentas sin permisos muestra «Solicitar acceso» + «Salir».
  - **Reglas**: nueva función `esDirector()`; `solicitudes` con permisos por dueño y
    lectura/listado/actualización de estado solo para director; `usuarios` solo
    listable/modificable por director y sin cambios sobre uno mismo. `firestore.rules` y
    la sección 7 de `AGENTS.md` actualizadas.
  - **Despliegue**: workflow con un único secreto `ENV_FILE` (bloque `.env` pegado),
    validación de las seis variables y `vite.config.ts` usando `loadEnv` para
    `VITE_BASE_PATH`. README y `ConfiguracionPendiente` actualizados.
  - Privacidad: se menciona la solicitud de acceso (nombre, correo y mensaje) y las
    medidas de conservación.
- Verificado: `npm test` (30 pruebas) y `npm run build` pasan sin errores.

### Sesión 4 — 2027-01-01
- Corregido un fallo de `src/firebase/config.ts` que dejaba la aplicación en blanco en
  producción: `variablesFirebaseFaltantes` buscaba los nombres de variable
  (`VITE_FIREBASE_*`) como claves del objeto de configuración y llamaba a `.trim()` sobre
  `undefined`. Ahora se mapea cada variable a su clave (`apiKey`, `authDomain`, etc.).
- Verificado en local con el navegador: Inicio, `/entrar` y `/entrar?modo=registro`
  cargan sin errores de consola; `npm test` y `npm run build` pasan. No se ha hecho
  `git push`.

### Sesión 5 — 2027-01-01
- **Roles y autorregistro (v1.0.0)**:
  - Nuevo módulo `src/lib/roles.ts` con roles canónicos `administrador`, `editor` y
    `voluntario`, normalización de alias `director`/`admin` y mínimo privilegio, con
    pruebas Vitest.
  - `Entrar` crea automáticamente `usuarios/{uid}` como `voluntario` al registrar con
    correo o Google y al iniciar sesión si falta el perfil, sin modificar perfiles
    existentes desactivados.
  - `SesionContexto` añade el estado `voluntario`; el rol voluntario se comporta como
    invitado en visibilidad y `DatosContexto` no carga voluntarios ni asignaciones.
  - `/usuarios` gestiona tres roles, solicitudes y activación; solo es accesible para
    administradores activos.
  - `firestore.rules` reescrito con `puedeGestionar()`, `esAdministrador()`, autocreación
    restringida a `voluntario`, alias heredados y protección del perfil propio.
  - Marca del Banco de Alimentos integrada: logo en cabecera con fondo circular claro,
    favicon, apple-touch-icon, iconos 192/512, manifest y originales en
    `src/assets/marca/`.
- **README y directiva de versionado (v1.0.1)**:
  - Limpiado el README de advertencias y notas de trabajo pendiente; documentados roles,
    autorregistro, marca, seguridad y Firestore en Madrid (`europe-southwest1`).
  - Añadida la directiva de que cada cambio incrementa la versión y se agrupa en un único
    commit, permitiendo varios commits versionados si hay varios cambios distintos.
  - Actualizadas las secciones de modelo de roles, reglas, legal, progreso y decisiones de
    `AGENTS.md`.
- Verificado: `npm test` y `npm run build` pasan sin errores. No se ha hecho `git push`.
- Pendiente para el propietario: publicar las reglas actualizadas en Firestore → Reglas
  y revisar que las cuentas existentes tengan rol `administrador`/`editor`/`voluntario`.
