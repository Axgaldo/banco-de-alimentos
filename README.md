# Banco de Alimentos · Gestión de actividades y voluntariado

![Versión](https://img.shields.io/badge/versi%C3%B3n-v1.0.1-0087C9)
![Licencia](https://img.shields.io/badge/licencia-MIT-4A6076)

Aplicación web de uso interno para gestionar las **actividades** y las fichas de
**voluntarios** de un banco de alimentos (pensada para el Banco de Alimentos de Granada,
ampliable a otras ciudades). Incluye un catálogo público de actividades para invitados y
un área de gestión para cuentas con rol `editor` o `administrador`.

Repositorio: <https://github.com/Axgaldo/banco-de-alimentos> · Despliegue: GitHub Pages.

## Qué permite hacer

- **Invitados (sin sesión):** ver el inicio con la próxima actividad y su cuenta atrás,
  próximas y últimas actividades, el listado de actividades con calendario, filtros por
  año y mes, vista de lista o cuadrícula, orden y agrupación. Nunca ven datos de
  voluntarios ni de cuentas.
- **Cuentas con rol voluntario:** ven exactamente lo mismo que un invitado (el catálogo
  público de actividades), pero con su sesión iniciada. No acceden a voluntarios,
  asignaciones ni herramientas de edición.
- **Cuentas de gestión (editor y administrador):** todo lo anterior y además crear, editar
  y eliminar actividades; gestionar voluntarios (ficha, DNI/NIE/pasaporte, consentimiento,
  disponibilidad, calendario de ocupación); apuntar voluntarios a cada actividad con
  semáforo de disponibilidad y aviso si ya tienen otra actividad; y consultar el resumen
  de voluntarios más ocupados por semana, mes o histórico. Los **editores** gestionan
  actividades y voluntarios; los **administradores** también gestionan cuentas y permisos.
- **Registro automático como voluntario:** cualquier persona puede crear una cuenta
  (correo+contraseña o Google). Al registrarse se crea su perfil en Firestore con rol
  `voluntario`, sin acceso a datos privados. Las cuentas nuevas aparecen en la pantalla
  **Cuentas** (`/usuarios`), donde un administrador puede cambiarles el rol a `editor` o
  `administrador`, activarlas o desactivarlas. Nadie puede cambiar su propio rol ni
  quitarse el acceso.
- **Marca del Banco de Alimentos:** logotipo en la cabecera, favicon, iconos de
  aplicación y manifest para instalar la web app.
- **Tema claro/oscuro**, diseño adaptado a móvil y escritorio, y estado en la URL para
  compartir cualquier vista. Las fichas y formularios son rutas que se abren sobre la
  pantalla anterior, de modo que el botón «atrás» siempre las cierra.

## Stack

- [Vite](https://vite.dev/) + React 19 + TypeScript
- [React Router](https://reactrouter.com/) 7 con `HashRouter`
- [Firebase](https://firebase.google.com/) (Firestore + Authentication)
- CSS propio con variables de tema (sin librerías de UI)
- [Vitest](https://vitest.dev/) para la lógica de fechas, DNI, disponibilidad, estadísticas
  y roles

La versión visible en el pie de página (`v.1.0.1`) se inyecta desde `package.json` y
enlaza al repositorio. El detalle completo de requisitos, modelo de datos, rutas,
decisiones y notas de seguridad está en [`AGENTS.md`](./AGENTS.md).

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
   y **Google**. El registro de cuentas puede quedar activado: al registrarse se crea
   automáticamente un perfil con rol `voluntario` (sin permisos de gestión) que aparece
   en **Cuentas** para que un administrador pueda ascenderlo. En **Authentication →
   Settings → Dominios autorizados**, añade `axgaldo.github.io` (junto con `localhost`,
   que ya viene por defecto).
4. En **Firestore Database**, crea la base de datos en Madrid (`europe-southwest1`), en
   modo producción. Copia el contenido de [`firestore.rules`](./firestore.rules) en
   **Firestore → Reglas → Publicar** (o despliega con Firebase CLI). Vuelve a publicar las
   reglas siempre que cambie `firestore.rules`.
5. Crea el primer usuario en **Authentication → Users → Add user** (correo y contraseña,
   o entra con Google). Copia su UID y crea en Firestore el documento
   `usuarios/{uid}` con:
   ```
   email: "correo@ejemplo.org"
   nombre: "Nombre Apellidos"
   rol: "administrador"
   activo: true
   createdAt: (marca de tiempo del servidor)
   ```
   El primer administrador se crea a mano en la consola de Firebase (también se acepta
   el valor heredado `director` como alias de `administrador`). Las cuentas que se
   registran después se crean automáticamente con rol `voluntario` y solo ven el catálogo
   público de actividades. Una vez creado este primer administrador, el resto de cuentas
   se gestionan desde la pantalla **Cuentas** (`/usuarios`, visible en la cabecera solo
   para administradores):
   - Cada cuenta registrada aparece en la lista de **Cuentas registradas** con su rol
     (`voluntario`, `editor` o `administrador`) y su estado.
   - El administrador puede cambiar el rol de otra cuenta o quitarle/reactivarle el acceso
     en cualquier momento. No puede cambiar su propio rol ni quitarse el acceso.
   - Las personas que envíen una solicitud de permisos de gestión aparecen en
     **Solicitudes pendientes**; el administrador elige el rol y aprueba o rechaza la
     solicitud. Al aprobarla, esa persona obtiene acceso automáticamente.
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
| `/` | Inicio: próxima actividad, próximas/últimas y resumen para editor/administrador | Público |
| `/actividades` | Listado + calendario (año/mes, vista, orden y agrupación en la URL) | Público |
| `/actividades/nueva` | Crear actividad (fecha precargada con `?fecha=YYYY-MM-DD`) | Editor/administrador |
| `/actividades/:id` | Ficha de actividad (modal sobre la pantalla anterior) | Público, sin voluntarios |
| `/actividades/:id/editar` | Editar actividad | Editor/administrador |
| `/voluntarios` | Listado de voluntarios (orden, agrupación, disponibilidad hoy) | Editor/administrador |
| `/voluntarios/nuevo` | Crear voluntario (`?asignarA=<actividadId>` lo apunta al guardar) | Editor/administrador |
| `/voluntarios/:id` | Ficha con actividades asignadas y calendario de ocupación | Editor/administrador |
| `/voluntarios/:id/editar` | Editar voluntario | Editor/administrador |
| `/usuarios` | Cuentas y permisos: solicitudes pendientes, roles y acceso | Administrador |
| `/entrar` | Inicio de sesión (correo+contraseña o Google) | Público |
| `/entrar?modo=registro` | Crear cuenta (se crea automáticamente con rol voluntario) | Público |
| `/legal/privacidad`, `/legal/aviso` | Política de privacidad y aviso legal | Público |

## Protección de datos y seguridad

La aplicación trata datos personales (DNI/NIE/pasaporte, fecha de nacimiento, género,
teléfono, correo, observaciones) de personas voluntarias conforme al RGPD, la LOPDGDD y la
LSSI-CE. La base de datos de Cloud Firestore está alojada en Madrid (UE).

- Las páginas `/legal/privacidad` y `/legal/aviso` recogen la política de privacidad y el
  aviso legal de la entidad titular.
- La seguridad efectiva reside en `firestore.rules`: solo las cuentas con un documento
  `usuarios/{uid}` activo y rol `editor` o `administrador` pueden leer voluntarios y
  asignaciones o escribir cualquier dato. Las cuentas con rol `voluntario` tienen el mismo
  acceso público que un invitado. Los invitados únicamente leen `actividades`, que nunca
  contienen IDs ni datos de voluntarios. Las solicitudes de permisos de gestión
  (`solicitudes/{uid}`) solo pueden crearlas y verlas sus dueñas; únicamente el
  administrador puede listarlas y aprobarlas, y también es el único que puede modificar o
  borrar cuentas ajenas en `usuarios`. El registro abierto no concede permisos de gestión
  por sí solo.
- Minimización de datos: el DNI solo se solicita si es necesario (seguros, certificados),
  el género puede quedar sin especificar y en «observaciones» no deben escribirse datos de
  salud. Si hay personas menores, se requiere autorización de su padre, madre o tutor legal.
- Google/Firebase actúa como encargado del tratamiento. La entidad mantiene el registro de
  actividades de tratamiento (art. 30 RGPD) y el contrato/DPA correspondiente.
- La app no usa analítica, publicidad ni cookies de terceros; solo guarda en el navegador
  la preferencia de tema y la sesión. Así no necesita banner de cookies si no se añaden
  otros servicios.

## Licencia

MIT — ver [`LICENSE`](./LICENSE).
