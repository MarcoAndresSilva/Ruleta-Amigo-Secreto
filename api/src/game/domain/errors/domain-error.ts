/**
 * Códigos de error que puede producir el dominio. Los de infraestructura
 * (VALIDATION_ERROR, UNAUTHORIZED, NOT_FOUND, RATE_LIMITED) no viven aquí.
 */
export type DomainErrorCode =
  | 'PARTICIPANT_NOT_FOUND'
  | 'INVALID_GAME_DETAILS'
  | 'INVALID_PARTICIPANT_NAME'
  | 'DUPLICATE_PARTICIPANT_NAME'
  | 'PARTICIPANT_COUNT_OUT_OF_RANGE'
  | 'INVALID_COUPLE'
  | 'INVALID_WISHES'
  | 'GAME_ALREADY_DRAWN'
  | 'WISHES_INCOMPLETE'
  | 'GAME_NOT_DRAWN'
  | 'DRAW_FAILED';

export type DomainErrorDetails = Readonly<Record<string, unknown>>;

/** Base de todos los errores de reglas de negocio. El mensaje va en español. */
export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;
  readonly details?: DomainErrorDetails;

  protected constructor(message: string, details?: DomainErrorDetails) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}
