/** Traducción de errores de Firebase a mensajes claros en español. */

function codigoDe(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const codigo = (error as { code?: unknown }).code;
    if (typeof codigo === 'string') return codigo;
  }
  return '';
}

export function mensajeErrorAuth(error: unknown): string {
  const codigo = codigoDe(error);
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'El correo electrónico no tiene un formato válido.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta con ese correo. Inicia sesión o recupera la contraseña.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/user-disabled':
      return 'Esta cuenta está desactivada.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos y vuelve a probar.';
    case 'auth/network-request-failed':
      return 'No hay conexión. Comprueba tu internet e inténtalo de nuevo.';
    case 'auth/operation-not-allowed':
      return 'Este método de acceso no está habilitado en Firebase Authentication.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/account-exists-with-different-credential':
      return 'Ya existe una cuenta con ese correo usando otro método de acceso.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Authentication.';
    case 'auth/missing-password':
      return 'Escribe tu contraseña.';
    default:
      return 'No se pudo completar el acceso. Inténtalo de nuevo.';
  }
}

export function mensajeErrorFirestore(error: unknown): string {
  const codigo = codigoDe(error);
  switch (codigo) {
    case 'permission-denied':
      return 'No tienes permisos para hacer esto. Comprueba que tu cuenta sigue autorizada.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
    case 'not-found':
      return 'El elemento ya no existe. Puede que lo haya borrado otra persona.';
    case 'failed-precondition':
      return 'La base de datos no está lista. Revisa la configuración de Firestore.';
    case 'invalid-argument':
      return 'Algún dato no es válido. Revisa el formulario e inténtalo de nuevo.';
    default:
      return 'No se pudo completar la operación. Inténtalo de nuevo.';
  }
}

export function esCancelacionUsuario(error: unknown): boolean {
  const codigo = codigoDe(error);
  return codigo === 'auth/popup-closed-by-user' || codigo === 'auth/cancelled-popup-request';
}
