# Banco de Alimentos · Gestión de actividades y voluntariado

![Versión](https://img.shields.io/badge/versi%C3%B3n-v0.0.1-0087C9)
![Licencia](https://img.shields.io/badge/licencia-MIT-4A6076)

Aplicación web de uso interno para gestionar las **actividades** y las fichas de
**voluntarios** de un banco de alimentos (pensada para el Banco de Alimentos de Granada,
ampliable a otras ciudades). Incluye un catálogo público de actividades para invitados y
un área de gestión restringida a cuentas autorizadas.

Repositorio: <https://github.com/Axgaldo/banco-de-alimentos> · Despliegue: GitHub Pages.

## Qué permite hacer

- **Invitados (sin sesión):** ver el inicio con la próxima actividad y su cuenta atrás,
  próximas y últimas actividades, el listado de actividades con calendario, filtros por
  año y mes, vista de lista o cuadrícula, orden y agrupación. Nunca ven datos de
  voluntarios ni de cuentas.
- **Cuentas autorizadas:** todo lo anterior y además crear, editar y eliminar
  actividades; gestionar voluntarios (ficha, DNI/NIE/pasaporte, consentimiento,
  disponibilidad, calendario de ocupación); apuntar voluntarios a cada actividad con
  semáforo de disponibilidad y aviso si ya tienen otra actividad; y consultar el resumen
  de voluntarios más ocupados por semana, mes o histórico.
- **Registro y solicitudes de acceso:** cualquier persona puede crear una cuenta
  (correo+contraseña o Google), pero una cuenta nueva **no tiene acceso a la gestión**:
  solo ve la opción de enviar una solicitud al director. El director la aprueba o
  rechaza y decide si es `editor` o `director` desde la pantalla **Cuentas**
  (`/usuarios`). Los editores gestionan actividades y voluntarios; los directores
  también gestionan cuentas y permisos. Nadie puede quitarse a sí mismo el rol de
  director ni desactivarse.
- **Tema claro/oscuro**, diseño adaptado a móvil y escritorio, y estado en la URL para
  compartir cualquier vista. Las fichas y formularios son rutas que se abren sobre la
  pantalla anterior, de modo que el botón «atrás» siempre las cierra.

## Stack

- [Vite](https://vite.dev/) + React 19 + TypeScript
- [React Router](https://reactrouter.com/) 7 con `HashRouter`
- [Firebase](https://firebase.google.com/) (Firestore + Authentication)
- CSS propio con variables de tema (sin librerías de UI)
- [Vitest](https://vitest.dev/) para la lógica de fechas, DNI, disponibilidad y estadísticas

La versión visible en el pie de página (`v.0.0.1`) se inyecta desde `package.json` y
enlaza al repositorio. El detalle completo de requisitos, modelo de datos, rutas,
decisiones y notas legales está en [`AGENTS.md`](./AGENTS.md).

## Puesta en marcha en local

Requisitos: Node.js 20.19+ o 22.12+ y npm.

```bash
npm install
cp .env.example .env   # en Windows/PowerShell: Copy-Item .env.example .env
# Rellena en .env los valores VITE_FIREBASE_* de tu app web de Firebase
npm run dev
```

Scripts disponibles:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite |
| `npm run build` | Comprueba tipos (`tsc --noEmit`) y construye en `dist/` |
| `npm run preview` | Sirve la build localmente |
| `npm test` | Ejecuta las pruebas con Vitest |

Sin las variables `VITE_FIREBASE_*`, la aplicación muestra una pantalla de configuración
pendiente con las variables que faltan.

## Configuración de Firebase (una sola vez)

1. Crea un proyecto en la [consola de Firebase](https://console.firebase.google.com/)
   (plan Spark gratuito es suficiente; por ejemplo `banco-alimentos-granada`).
2. Añade una **app web** al proyecto y copia el objeto `firebaseConfig` a tu `.env` (y
   después pega el bloque completo de `.env` en el secreto único `ENV_FILE` de GitHub;
   ver más abajo). La configuración web de Firebase es pública por diseño: la seguridad
   real está en las reglas de Firestore.
3. En **Authentication → Comenzar**, activa los métodos **Correo electrónico/contraseña**
   y **Google**. El registro de cuentas puede quedar activado: las cuentas nuevas no
   tienen permisos hasta que el director las aprueba desde la propia aplicación (ver
   paso 5). En **Authentication → Settings → Dominios autorizados**, añade
   `axgaldo.github.io` (junto con `localhost`, que ya viene por defecto).
4. En **Firestore Database**, crea la base de datos en `eur3` o `europe-west1`, en modo
   producción. Copia el contenido de [`firestore.rules`](./firestore.rules) en
   **Firestore → Reglas → Publicar** (o despliega con Firebase CLI).
5. Crea el primer usuario en **Authentication → Users → Add user** (correo y contraseña,
   o entra con Google). Copia su UID y crea en Firestore el documento
   `usuarios/{uid}` con:
   ```
   email: "correo@ejemplo.org"
   nombre: "Nombre Apellidos"
   rol: "director"
   activo: true
   createdAt: (marca de tiempo del servidor)
   ```
   Sin un documento `usuarios/{uid}` con `activo: true`, cualquier cuenta que inicie
   sesión verá la pantalla **Solicitar acceso** y no podrá leer voluntarios ni escribir
   nada. Una vez creado este primer director, el resto de cuentas se gestionan desde la
   pantalla **Cuentas** (`/usuarios`, visible en la cabecera solo para directores):
   - Quien se registre en `/entrar?modo=registro` o entre por primera vez con Google
     puede enviar una solicitud de acceso (nombre y mensaje opcional).
   - El director ve las solicitudes pendientes en `/usuarios`, elige si la cuenta será
     `editor` o `director` y aprueba o rechaza. Al aprobarla, esa persona obtiene
     acceso automáticamente.
   - En la misma pantalla puede cambiar el rol de otra cuenta o quitarle/reactivarle el
     acceso. No puede cambiar su propio rol ni quitarse el acceso.
6. Opcional: en **Authentication → Templates**, revisa que las plantillas de correo
   estén en español (recuperación de contraseña, verificación, etc.).

## Despliegue en GitHub Pages

1. Sube el contenido de `main` a GitHub (el propietario lo hace con GitHub Desktop).
2. En **Settings → Secrets and variables → Actions → New repository secret**, crea **un
   único secreto** llamado `ENV_FILE` y pega como valor el **bloque completo de tu
   archivo `.env`** (con las líneas `VITE_FIREBASE_*=...`, comentarios incluidos). No
   hace falta crear seis secretos separados; los antiguos secretos individuales ya no
   se usan y pueden eliminarse.
3. En **Settings → Pages → Build and deployment → Source**, elige **GitHub Actions**.
4. El workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) crea el
   archivo `.env` a partir de ese secreto, comprueba que están las seis variables de
   Firebase, ejecuta las pruebas, construye y publica en cada push a `main` (o al
   lanzarlo a mano desde la pestaña Actions).
5. La aplicación queda en `https://axgaldo.github.io/banco-de-alimentos/`. Si usas un
   dominio propio u otra ruta, añade `VITE_BASE_PATH=...` dentro de tu `.env` y del
   secreto `ENV_FILE` (por defecto `/banco-de-alimentos/`).

## Rutas principales

| URL (tras `#`) | Pantalla | Acceso |
|---|---|---|
| `/` | Inicio: próxima actividad, próximas/últimas y resumen si hay sesión | Público |
| `/actividades` | Listado + calendario (año/mes, vista, orden y agrupación en la URL) | Público |
| `/actividades/nueva` | Crear actividad (fecha precargada con `?fecha=YYYY-MM-DD`) | Autorizado |
| `/actividades/:id` | Ficha de actividad (modal sobre la pantalla anterior) | Público, voluntarios solo con sesión |
| `/actividades/:id/editar` | Editar actividad | Autorizado |
| `/voluntarios` | Listado de voluntarios (orden, agrupación, disponibilidad hoy) | Autorizado |
| `/voluntarios/nuevo` | Crear voluntario (`?asignarA=<actividadId>` lo apunta al guardar) | Autorizado |
| `/voluntarios/:id` | Ficha con actividades asignadas y calendario de ocupación | Autorizado |
| `/voluntarios/:id/editar` | Editar voluntario | Autorizado |
| `/usuarios` | Cuentas y permisos: solicitudes pendientes, roles y acceso | Director |
| `/entrar` | Inicio de sesión (correo+contraseña o Google) | Público |
| `/entrar?modo=registro` | Crear cuenta (después permite solicitar acceso) | Público |
| `/legal/privacidad`, `/legal/aviso` | Textos legales (borrador con marcadores) | Público |

## Protección de datos y textos legales

La aplicación trata datos personales (DNI/NIE/pasaporte, fecha de nacimiento, género,
teléfono, correo, observaciones) de personas voluntarias, por lo que conviene revisar la
normativa española y europea aplicable (**RGPD, LOPDGDD y LSSI-CE**):

- Las páginas `/legal/privacidad` y `/legal/aviso` incluyen un **texto base con
  marcadores** (`[Razón social]`, `[NIF]`, `[dirección]`, etc.) que la entidad debe
  completar y revisar antes de publicar en producción.
- La seguridad efectiva reside en `firestore.rules`: solo las cuentas con un documento
  `usuarios/{uid}` activo pueden leer voluntarios y asignaciones o escribir cualquier
  dato. Los invitados únicamente leen `actividades`, que nunca contienen IDs ni datos de
  voluntarios. Las solicitudes de acceso (`solicitudes/{uid}`) solo pueden crearlas y
  verlas sus dueñas; únicamente el director puede listarlas y aprobarlas, y también es
  el único que puede modificar o borrar cuentas ajenas en `usuarios`. El registro
  abierto no concede permisos por sí solo.
- Minimiza los datos: el DNI solo debería pedirse si es necesario (seguros,
  certificados), el género es opcional en la práctica y en «observaciones» no deben
  escribirse datos de salud. Si hay personas menores, se requiere autorización de su
  padre, madre o tutor legal.
- Google/Firebase actúa como encargado del tratamiento: conviene aceptar el tratamiento
  de datos de Google Cloud/Firebase y firmar el DPA correspondiente. Lleva también el
  registro de actividades de tratamiento (art. 30 RGPD) de la entidad.
- La app no usa analítica, publicidad ni cookies de terceros; solo guarda en el
  navegador la preferencia de tema y la sesión. Así no necesita banner de cookies si no
  se añaden otros servicios.

Estas notas no son asesoramiento jurídico vinculante: la entidad titular debe revisar
los textos y su situación antes de publicar.

## Licencia

MIT — ver [`LICENSE`](./LICENSE).
