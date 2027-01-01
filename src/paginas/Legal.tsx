import { Link, useParams } from 'react-router-dom';
import { IconoFlechaIzquierda } from '../componentes/Iconos';

function AvisoPlaceholder() {
  return (
    <p className="aviso-placeholder" role="note">
      <strong>Texto base pendiente de revisión:</strong> los datos entre corchetes deben completarse
      con la información real de la entidad responsable y revisarse antes de publicar en producción.
    </p>
  );
}

function Privacidad() {
  return (
    <>
      <h1>Política de privacidad</h1>
      <AvisoPlaceholder />

      <h2>1. Responsable del tratamiento</h2>
      <p>
        El responsable del tratamiento de los datos personales recogidos en esta aplicación es{' '}
        <strong>[Razón social de la entidad]</strong>, con NIF <strong>[NIF]</strong> y domicilio en{' '}
        <strong>[dirección completa]</strong>. Puedes contactar con la entidad en{' '}
        <strong>[correo electrónico de contacto]</strong> o en el teléfono{' '}
        <strong>[teléfono]</strong>, indicando en el asunto «Protección de datos».
      </p>
      <p>
        La aplicación es una herramienta de gestión interna para organizar actividades y el
        voluntariado del banco de alimentos. La ciudad y la entidad pueden adaptarse a otras sedes.
      </p>

      <h2>2. Qué datos tratamos y para qué</h2>
      <p>Según el uso de la aplicación, podemos tratar las siguientes categorías de datos:</p>
      <ul>
        <li>
          <strong>Cuentas registradas y solicitudes:</strong> correo electrónico, nombre, rol
          (voluntario, editor o administrador), estado de la cuenta y, si se solicita acceso o
          permisos de gestión, el mensaje que acompañe a la solicitud, en Firebase Authentication
          y en las colecciones de usuarios y solicitudes. Las cuentas nuevas se crean con rol de
          voluntario solo para consultar el catálogo público; los permisos de gestión se asignan
          manualmente por un administrador. Finalidad: controlar el acceso a la gestión y
          garantizar que solo personas autorizadas crean, editan o borran información. Base
          jurídica: ejecución de la relación de colaboración y el interés legítimo en la seguridad
          de la información.
        </li>
        <li>
          <strong>Datos de voluntarios:</strong> nombre y apellidos, fecha de nacimiento, documento
          de identidad (DNI, NIE o pasaporte), género, ciudad, teléfono y correo electrónico
          (opcionales), observaciones y registro del consentimiento informado. Finalidad: gestionar
          la incorporación, disponibilidad y participación de las personas voluntarias en las
          actividades del banco de alimentos. Base jurídica: consentimiento informado de la persona
          interesada y/o ejecución de la relación de voluntariado.
        </li>
        <li>
          <strong>Actividades y asignaciones:</strong> título, tipo, fecha, horario, ciudad, lugar,
          descripción y relación de personas voluntarias apuntadas a cada actividad. Finalidad:
          organizar la actividad del banco de alimentos y coordinar al voluntariado.
        </li>
      </ul>
      <p>
        No se solicitan datos de salud ni otras categorías especiales de datos. Se recomienda no
        incluirlos en el campo de observaciones.
      </p>

      <h2>3. Quién puede ver los datos</h2>
      <p>
        Las actividades son visibles públicamente en modo invitado, pero nunca muestran datos
        personales de voluntarios ni identificadores de las personas apuntadas. Los datos de
        voluntarios y las asignaciones solo son accesibles para cuentas autorizadas mediante las
        reglas de seguridad de Firestore. La aplicación no utiliza herramientas de analítica,
        publicidad ni cookies de terceros; solo guarda en el navegador la preferencia de tema
        claro/oscuro y la sesión de Firebase.
      </p>

      <h2>4. Conservación</h2>
      <p>
        Los datos se conservarán mientras dure la relación con la persona voluntaria o la cuenta
        autorizada y, después, durante los plazos necesarios para cumplir obligaciones legales
        (por ejemplo, justificación de subvenciones, seguros o responsabilidad). Una vez dejen de
        ser necesarios se suprimirán o anonimizarán de forma segura.
      </p>

      <h2>5. Destinatarios y encargados del tratamiento</h2>
      <p>
        La aplicación se apoya en los servicios de Google (Firebase Authentication, Cloud Firestore
        y alojamiento web en GitHub Pages). Google actúa como encargado del tratamiento y puede
        implicar transferencias internacionales de datos amparadas por el Marco de Privacidad de
        Datos UE-EE. UU. o cláusulas contractuales tipo. No se ceden datos a terceros salvo
        obligación legal o cuando sea imprescindible para la gestión (por ejemplo, aseguradora o
        administración pública en caso de subvención).
      </p>

      <h2>6. Derechos de las personas</h2>
      <p>
        Cualquier persona puede solicitar el acceso, la rectificación, la supresión, la oposición,
        la limitación del tratamiento o la portabilidad de sus datos, así como retirar su
        consentimiento en cualquier momento, escribiendo a <strong>[correo electrónico]</strong>.
        También puede presentar una reclamación ante la Agencia Española de Protección de Datos
        (www.aepd.es) si considera que el tratamiento no se ajusta a la normativa.
      </p>

      <h2>7. Seguridad</h2>
      <p>
        Aplicamos medidas técnicas y organizativas razonables: cuentas nominales sin contraseñas
        compartidas, reglas de seguridad que deniegan por defecto el acceso no autorizado,
        minimización de datos y revisión periódica de las cuentas permitidas. Las contraseñas se
        gestionan a través de Firebase Authentication y no son visibles para la entidad.
      </p>

      <h2>8. Menores de edad</h2>
      <p>
        Si participan personas menores de edad, su incorporación debe contar con la autorización de
        padre, madre o tutor legal, conforme a la normativa aplicable.
      </p>

      <h2>9. Cambios en esta política</h2>
      <p>
        Esta política puede actualizarse para reflejar cambios normativos o de funcionamiento de la
        aplicación. Se recomienda conservar la fecha de la última revisión:{' '}
        <strong>[fecha de revisión]</strong>.
      </p>
    </>
  );
}

function AvisoLegal() {
  return (
    <>
      <h1>Aviso legal</h1>
      <AvisoPlaceholder />

      <h2>1. Identificación del titular</h2>
      <p>
        Este sitio web y la aplicación de gestión son titularidad de{' '}
        <strong>[Razón social de la entidad]</strong>, con NIF <strong>[NIF]</strong> y domicilio en{' '}
        <strong>[dirección completa]</strong>. Correo de contacto:{' '}
        <strong>[correo electrónico]</strong>. Teléfono: <strong>[teléfono]</strong>. Inscripción
        registral o datos adicionales que resulten exigibles: <strong>[datos registrales]</strong>.
      </p>

      <h2>2. Objeto y condiciones de uso</h2>
      <p>
        La aplicación tiene como finalidad la gestión interna de actividades y del voluntariado del
        banco de alimentos, así como la publicación de un catálogo de actividades accesible al
        público. El acceso a las funciones de gestión está restringido a cuentas autorizadas.
      </p>
      <p>
        La persona usuaria se compromete a hacer un uso lícito y adecuado de la aplicación, a no
        intentar acceder a áreas reservadas sin autorización y a no introducir contenidos falsos,
        ofensivos o ilícitos. El acceso a las actividades como invitado no requiere registro.
      </p>

      <h2>3. Propiedad intelectual</h2>
      <p>
        Los contenidos, marcas, logotipos, textos, código y diseño de la aplicación pertenecen a la
        entidad titular o a sus licenciantes, salvo indicación en contrario. No se permite su
        reproducción, distribución o transformación sin autorización, salvo para el uso normal de
        la aplicación.
      </p>

      <h2>4. Responsabilidad</h2>
      <p>
        La entidad procura que la información sea correcta y que el servicio funcione sin
        interrupciones, pero no garantiza la disponibilidad permanente ni la ausencia de errores.
        La persona usuaria es responsable de la exactitud de los datos que introduce. La entidad no
        se responsabiliza de los daños derivados del mal uso de la aplicación o de la falta de
        verificación de los datos por las personas autorizadas.
      </p>

      <h2>5. Protección de datos</h2>
      <p>
        El tratamiento de datos personales se describe en la{' '}
        <Link to="/legal/privacidad">Política de privacidad</Link>.
      </p>

      <h2>6. Legislación aplicable y jurisdicción</h2>
      <p>
        Este aviso legal se rige por la legislación española. Para la resolución de controversias,
        las partes se someterán a los juzgados y tribunales de{' '}
        <strong>[partido judicial / ciudad]</strong>, salvo que la normativa de consumo establezca
        otro fuero.
      </p>
      <p>
        Fecha de última revisión: <strong>[fecha de revisión]</strong>.
      </p>
    </>
  );
}

export function Legal() {
  const { documento } = useParams<{ documento: string }>();
  const esPrivacidad = documento === 'privacidad';
  const esAviso = documento === 'aviso';

  return (
    <div className="pagina pagina-legal">
      <Link to="/" className="volver">
        <IconoFlechaIzquierda tamano={16} />
        Volver al inicio
      </Link>
      <article className="texto-legal">
        {esPrivacidad ? (
          <Privacidad />
        ) : esAviso ? (
          <AvisoLegal />
        ) : (
          <>
            <h1>Documento no encontrado</h1>
            <p>
              El documento legal solicitado no existe. Consulta la{' '}
              <Link to="/legal/privacidad">política de privacidad</Link> o el{' '}
              <Link to="/legal/aviso">aviso legal</Link>.
            </p>
          </>
        )}
      </article>
    </div>
  );
}
