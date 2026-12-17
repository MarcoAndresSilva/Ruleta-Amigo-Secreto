import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../application/api-error';

interface ApiErrorBody {
  error?: { code?: unknown; message?: unknown; details?: unknown };
}

/**
 * Traduce cualquier error de HttpClient al `ApiError` que promete el puerto.
 * Si la API mandó `{ error: { code, message } }`, se usa su mensaje en español tal cual.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError(0, 'UNKNOWN', 'Algo salió mal. Inténtalo de nuevo en un momento.');
  }

  if (error.status === 0) {
    return new ApiError(
      0,
      'NETWORK_ERROR',
      'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    );
  }

  const body = (error.error ?? {}) as ApiErrorBody;
  const code = typeof body.error?.code === 'string' ? body.error.code : `HTTP_${error.status}`;
  const message =
    typeof body.error?.message === 'string' && body.error.message
      ? body.error.message
      : fallbackMessage(error.status);
  const details =
    body.error?.details && typeof body.error.details === 'object'
      ? (body.error.details as Record<string, unknown>)
      : undefined;

  return new ApiError(error.status, code, message, details);
}

function fallbackMessage(status: number): string {
  if (status === 404) return 'No encontramos lo que buscabas.';
  if (status === 429) return 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.';
  if (status >= 500) return 'El servidor tuvo un problema. Inténtalo de nuevo en un momento.';
  return 'Algo salió mal. Inténtalo de nuevo en un momento.';
}
