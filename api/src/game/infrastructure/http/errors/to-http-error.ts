import { HttpException, HttpStatus } from '@nestjs/common';
import { GameNotFoundError } from '../../../application/errors/game-not-found.error.js';
import {
  DomainError,
  type DomainErrorCode,
} from '../../../domain/errors/domain-error.js';
import { RequestValidationError } from '../dto/request-validation.js';

/** Cuerpo de error del contrato: `{ error: { code, message, details? } }`. */
export interface ErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: Readonly<Record<string, unknown>>;
  };
}

export interface HttpError {
  readonly status: number;
  readonly body: ErrorBody;
  /** true si es un fallo nuestro (500) y conviene dejarlo en el log. */
  readonly unexpected: boolean;
}

/**
 * Tabla del contrato `docs/api-v1.md`: código de dominio → HTTP. Es un
 * `Record` sobre `DomainErrorCode`, así que si el dominio agrega un código
 * nuevo, TypeScript obliga a decidir aquí su status.
 */
export const DOMAIN_ERROR_STATUS: Readonly<Record<DomainErrorCode, number>> = {
  PARTICIPANT_NOT_FOUND: HttpStatus.NOT_FOUND,
  INVALID_GAME_DETAILS: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_PARTICIPANT_NAME: HttpStatus.UNPROCESSABLE_ENTITY,
  DUPLICATE_PARTICIPANT_NAME: HttpStatus.UNPROCESSABLE_ENTITY,
  PARTICIPANT_COUNT_OUT_OF_RANGE: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_COUPLE: HttpStatus.UNPROCESSABLE_ENTITY,
  INVALID_WISHES: HttpStatus.UNPROCESSABLE_ENTITY,
  GAME_ALREADY_DRAWN: HttpStatus.CONFLICT,
  WISHES_INCOMPLETE: HttpStatus.CONFLICT,
  GAME_NOT_DRAWN: HttpStatus.CONFLICT,
  DRAW_FAILED: HttpStatus.INTERNAL_SERVER_ERROR,
};

const MESSAGES = {
  VALIDATION_ERROR: 'La petición no tiene la forma esperada.',
  UNAUTHORIZED: 'Falta el link de acceso o está incompleto.',
  ROUTE_NOT_FOUND: 'No encontramos lo que buscas.',
  RATE_LIMITED:
    'Demasiadas peticiones seguidas. Espera un momento y vuelve a intentarlo.',
  INTERNAL_ERROR:
    'Algo salió mal en el servidor. Inténtalo de nuevo en un rato.',
} as const;

function httpError(
  status: number,
  code: string,
  message: string,
  details?: Readonly<Record<string, unknown>>,
): HttpError {
  return {
    status,
    body: { error: details ? { code, message, details } : { code, message } },
    unexpected: status >= 500,
  };
}

/**
 * Traduce cualquier excepción a la respuesta HTTP del contrato. Función pura
 * para poder probarla sin levantar Nest.
 *
 * Privacidad: solo los errores que conocemos aportan `message`/`details`, y
 * esos ya están escritos para mostrarse (el dominio nunca pone tokens en
 * ellos). Cualquier otro error (Prisma, bugs) sale como 500 genérico, SIN su
 * mensaje original: podría traer fragmentos de la consulta, incluido un token.
 */
export function toHttpError(exception: unknown): HttpError {
  if (exception instanceof DomainError) {
    return httpError(
      DOMAIN_ERROR_STATUS[exception.code],
      exception.code,
      exception.message,
      exception.details,
    );
  }
  if (exception instanceof GameNotFoundError) {
    return httpError(HttpStatus.NOT_FOUND, exception.code, exception.message);
  }
  if (exception instanceof RequestValidationError) {
    return httpError(
      HttpStatus.BAD_REQUEST,
      'VALIDATION_ERROR',
      MESSAGES.VALIDATION_ERROR,
      { fields: exception.fields },
    );
  }
  const status = httpStatusOf(exception);
  if (status !== undefined && status < 500) {
    return fromClientStatus(status);
  }
  return httpError(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'INTERNAL_ERROR',
    MESSAGES.INTERNAL_ERROR,
  );
}

/**
 * Status 4xx de errores que no son nuestros: los de Nest (`HttpException`,
 * como el 401 del guard, el 429 del throttler o una ruta inexistente) y los
 * del body parser de Express (JSON roto, cuerpo demasiado grande), que traen
 * `status` y `expose: true`.
 */
function httpStatusOf(exception: unknown): number | undefined {
  if (exception instanceof HttpException) return exception.getStatus();
  if (
    typeof exception === 'object' &&
    exception !== null &&
    'status' in exception &&
    'expose' in exception &&
    exception.expose === true &&
    typeof exception.status === 'number'
  ) {
    return exception.status;
  }
  return undefined;
}

function fromClientStatus(status: number): HttpError {
  switch (status) {
    case HttpStatus.UNAUTHORIZED:
      return httpError(status, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
    case HttpStatus.NOT_FOUND:
      return httpError(status, 'NOT_FOUND', MESSAGES.ROUTE_NOT_FOUND);
    case HttpStatus.TOO_MANY_REQUESTS:
      return httpError(status, 'RATE_LIMITED', MESSAGES.RATE_LIMITED);
    default:
      // JSON mal formado, cuerpo demasiado grande, tipo de contenido raro…:
      // para el cliente todo eso es "el cuerpo no tiene la forma esperada".
      return httpError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        MESSAGES.VALIDATION_ERROR,
      );
  }
}
