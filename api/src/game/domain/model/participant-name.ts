import { InvalidParticipantNameError } from '../errors/game-errors.js';
import { GAME_RULES } from './game-rules.js';

/**
 * Nombre de un participante: se recorta y se colapsan los espacios.
 * Se guarda tal como se escribió; para detectar duplicados se compara `key`.
 */
export class ParticipantName {
  readonly value: string;
  readonly key: string;

  private constructor(value: string) {
    this.value = value;
    this.key = value.normalize('NFC').toLocaleLowerCase('es');
  }

  static create(raw: string): ParticipantName {
    const value = raw.trim().replace(/\s+/g, ' ');
    const { min, max } = GAME_RULES.participantName;
    const length = value.length;
    if (length < min || length > max) {
      throw new InvalidParticipantNameError(min, max);
    }
    return new ParticipantName(value);
  }

  /** Reconstruye desde persistencia sin volver a validar. */
  static restore(value: string): ParticipantName {
    return new ParticipantName(value);
  }

  sameAs(other: ParticipantName): boolean {
    return this.key === other.key;
  }
}
