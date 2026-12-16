import {
  InvalidGameDetailsError,
  type GameDetailsField,
} from '../errors/game-errors.js';
import { GAME_RULES } from './game-rules.js';

export interface GameDetailsInput {
  eventName: string;
  eventDate: string;
  budget: string;
  message: string;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Datos del evento que define el organizador al crear el juego. */
export class GameDetails {
  readonly eventName: string;
  /** Fecha del calendario `YYYY-MM-DD`, sin hora ni zona horaria. */
  readonly eventDate: string;
  /** Texto libre, ej. "20 lucas máximo". */
  readonly budget: string;
  readonly message: string;

  private constructor(input: GameDetailsInput) {
    this.eventName = input.eventName;
    this.eventDate = input.eventDate;
    this.budget = input.budget;
    this.message = input.message;
  }

  static create(input: GameDetailsInput): GameDetails {
    const eventName = input.eventName.trim();
    const budget = input.budget.trim();
    const message = input.message.trim();
    const eventDate = input.eventDate.trim();

    assertLength(
      'eventName',
      eventName,
      GAME_RULES.eventName,
      'El nombre del evento',
    );
    assertLength('budget', budget, GAME_RULES.budget, 'El presupuesto');
    assertLength('message', message, GAME_RULES.message, 'El mensaje');
    if (!isCalendarDate(eventDate)) {
      throw new InvalidGameDetailsError(
        'eventDate',
        'La fecha del evento debe ser una fecha válida con formato AAAA-MM-DD.',
      );
    }

    return new GameDetails({ eventName, eventDate, budget, message });
  }

  /** Reconstruye desde persistencia sin volver a validar. */
  static restore(input: GameDetailsInput): GameDetails {
    return new GameDetails(input);
  }
}

function assertLength(
  field: GameDetailsField,
  value: string,
  limits: { readonly min: number; readonly max: number },
  label: string,
): void {
  const length = value.length;
  if (length < limits.min || length > limits.max) {
    const range =
      limits.min === 0
        ? `como máximo ${limits.max}`
        : `entre ${limits.min} y ${limits.max}`;
    throw new InvalidGameDetailsError(
      field,
      `${label} debe tener ${range} caracteres.`,
    );
  }
}

function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
