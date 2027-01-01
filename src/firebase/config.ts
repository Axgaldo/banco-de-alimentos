import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const configuracion = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

export const VARIABLES_FIREBASE = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

const CLAVES_FIREBASE = {
  VITE_FIREBASE_API_KEY: 'apiKey',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_STORAGE_BUCKET: 'storageBucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_APP_ID: 'appId',
} as const satisfies Record<(typeof VARIABLES_FIREBASE)[number], keyof typeof configuracion>;

/** Variables que faltan por definir (vacías o ausentes). */
export const variablesFirebaseFaltantes = VARIABLES_FIREBASE.filter(
  (nombre) => !configuracion[CLAVES_FIREBASE[nombre]].trim(),
);

export const firebaseConfigurado = variablesFirebaseFaltantes.length === 0;

let app: FirebaseApp | null = null;

export function obtenerApp(): FirebaseApp {
  if (!app) {
    if (!firebaseConfigurado) {
      throw new Error('Firebase no está configurado: faltan variables de entorno.');
    }
    app = initializeApp(configuracion);
  }
  return app;
}

export function obtenerAuth(): Auth {
  return getAuth(obtenerApp());
}

export function obtenerDb(): Firestore {
  return getFirestore(obtenerApp());
}
