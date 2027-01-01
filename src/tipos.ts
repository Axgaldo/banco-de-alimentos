import type { Timestamp } from 'firebase/firestore';

export type TipoActividad =
  | 'gran_recogida'
  | 'charla'
  | 'clasificacion'
  | 'formacion'
  | 'otro';

export type Genero = 'mujer' | 'hombre' | 'otro' | 'no_especifica';

export type Rol = 'administrador' | 'editor' | 'voluntario';

export interface Actividad {
  id: string;
  titulo: string;
  tipo: TipoActividad;
  /** Día de inicio en formato YYYY-MM-DD (hora local). */
  fecha: string;
  /** Último día si es de varios días; null si es de un solo día. */
  fechaFin: string | null;
  horaInicio: string | null;
  horaFin: string | null;
  ciudad: string;
  lugar: string;
  descripcion: string;
  /** Reservado para Firebase Storage; no se usa todavía. */
  imagen: string | null;
  creadoPor: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  /**
   * IDs de voluntarios apuntados. NO se guarda en el documento de Firestore:
   * se compone en el cliente a partir de la colección `asignaciones` y solo para
   * usuarios autorizados. Un invitado siempre lo ve vacío.
   */
  voluntarioIds: string[];
}

/** Documento tal cual se guarda en `actividades/{id}`. */
export type ActividadDoc = Omit<Actividad, 'id' | 'voluntarioIds'>;

export interface Voluntario {
  id: string;
  nombre: string;
  fechaNacimiento: string;
  dni: string;
  genero: Genero;
  ciudad: string;
  telefono: string;
  email: string;
  observaciones: string;
  consentimiento: {
    aceptado: boolean;
    fecha: Timestamp | null;
  };
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type VoluntarioDoc = Omit<Voluntario, 'id'>;

export interface Asignacion {
  id: string;
  actividadId: string;
  voluntarioId: string;
}

export interface PerfilUsuario {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

/** Solicitud de acceso creada por una cuenta registrada que aún no tiene permisos. */
export interface SolicitudAcceso {
  id: string;
  uid: string;
  email: string;
  nombre: string;
  mensaje: string;
  estado: EstadoSolicitud;
  creadaEn: Timestamp | null;
  actualizadaEn: Timestamp | null;
}

export type EstadoSesion =
  | 'cargando'
  | 'sin-sesion'
  | 'no-autorizado'
  | 'voluntario'
  | 'autorizado';

export type Vista = 'lista' | 'cuadricula';
