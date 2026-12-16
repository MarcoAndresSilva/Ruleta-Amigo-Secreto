import { DomainError } from './domain-error.js';

export class ParticipantNotFoundError extends DomainError {
  readonly code = 'PARTICIPANT_NOT_FOUND';

  constructor(participantId: string) {
    super('Esa persona no está en el juego.', { participantId });
  }
}

export type GameDetailsField = 'eventName' | 'eventDate' | 'budget' | 'message';

export class InvalidGameDetailsError extends DomainError {
  readonly code = 'INVALID_GAME_DETAILS';

  constructor(field: GameDetailsField, message: string) {
    super(message, { field });
  }
}

export class InvalidParticipantNameError extends DomainError {
  readonly code = 'INVALID_PARTICIPANT_NAME';

  constructor(min: number, max: number) {
    super(`El nombre debe tener entre ${min} y ${max} caracteres.`);
  }
}

export class DuplicateParticipantNameError extends DomainError {
  readonly code = 'DUPLICATE_PARTICIPANT_NAME';

  constructor(name: string) {
    super(`Ya hay alguien llamado "${name}" en el juego.`, { name });
  }
}

export class ParticipantCountOutOfRangeError extends DomainError {
  readonly code = 'PARTICIPANT_COUNT_OUT_OF_RANGE';

  constructor(min: number, max: number, actual: number) {
    super(`El juego necesita entre ${min} y ${max} participantes.`, {
      min,
      max,
      actual,
    });
  }
}

export type InvalidCoupleReason =
  'SELF_COUPLE' | 'ALREADY_IN_COUPLE' | 'INDEX_OUT_OF_RANGE';

const COUPLE_MESSAGES: Record<InvalidCoupleReason, string> = {
  SELF_COUPLE: 'Una persona no puede ser pareja de sí misma.',
  ALREADY_IN_COUPLE: 'Cada persona puede estar como máximo en una pareja.',
  INDEX_OUT_OF_RANGE: 'La pareja apunta a una persona que no está en la lista.',
};

export class InvalidCoupleError extends DomainError {
  readonly code = 'INVALID_COUPLE';

  constructor(reason: InvalidCoupleReason) {
    super(COUPLE_MESSAGES[reason], { reason });
  }
}

export class InvalidWishesError extends DomainError {
  readonly code = 'INVALID_WISHES';

  constructor(message: string, index?: number) {
    super(message, index === undefined ? undefined : { index });
  }
}

export class GameAlreadyDrawnError extends DomainError {
  readonly code = 'GAME_ALREADY_DRAWN';

  constructor() {
    super('El juego ya fue sorteado y no se puede modificar.');
  }
}

export class WishesIncompleteError extends DomainError {
  readonly code = 'WISHES_INCOMPLETE';

  constructor(pendingParticipantIds: readonly string[]) {
    super('Todavía hay personas que no completaron sus 3 deseos.', {
      pendingParticipantIds: [...pendingParticipantIds],
    });
  }
}

export class GameNotDrawnError extends DomainError {
  readonly code = 'GAME_NOT_DRAWN';

  constructor() {
    super('El juego todavía no se ha sorteado.');
  }
}

export class DrawFailedError extends DomainError {
  readonly code = 'DRAW_FAILED';

  constructor() {
    super('No se pudo completar el sorteo. Inténtalo de nuevo.');
  }
}
