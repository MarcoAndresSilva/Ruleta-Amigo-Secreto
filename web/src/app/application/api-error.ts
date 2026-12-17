/**
 * Error que el puerto `GameApi` promete lanzar ante cualquier fallo.
 * Es parte del contrato del puerto: así los stores no saben nada de HTTP ni de HttpErrorResponse.
 */
export class ApiError extends Error {
  constructor(
    /** Código HTTP; 0 si no hubo respuesta (sin conexión, CORS, servidor caído). */
    readonly status: number,
    /** `error.code` del contrato, o un código local como `NETWORK_ERROR`. */
    readonly code: string,
    /** Mensaje en español, apto para mostrarse tal cual. */
    message: string,
    readonly details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const INVALID_LINK_MESSAGE = 'Este link no es válido';
const GENERIC_MESSAGE = 'Algo salió mal. Inténtalo de nuevo en un momento.';

/** Mensaje para mostrar al usuario a partir de cualquier error. */
export function userMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : GENERIC_MESSAGE;
}

/**
 * ¿El token de la URL no sirve? Un token inexistente o eliminado da 404 NOT_FOUND;
 * un token vacío o mal formado da 401. En ambos casos el link no es válido.
 */
export function isInvalidLink(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    ((error.status === 404 && error.code === 'NOT_FOUND') || error.status === 401)
  );
}
