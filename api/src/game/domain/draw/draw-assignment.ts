import { DrawFailedError } from '../errors/game-errors.js';
import type { Couples } from '../model/couples.js';
import { GAME_RULES } from '../model/game-rules.js';
import type { ParticipantId } from '../model/ids.js';
import { Assignment, type AssignmentPair } from './assignment.js';
import { canGiftTo } from './gifting-rule.js';
import type { RandomInt } from './random.js';
import { sattolo } from './sattolo.js';

/**
 * Sortea con Sattolo (un solo ciclo, nadie se saca a sí mismo) y, si el ciclo
 * deja a alguien con su pareja, vuelve a sortear. Tras `maxAttempts` intentos
 * fallidos lanza DrawFailedError.
 */
export function drawAssignment(
  ids: readonly ParticipantId[],
  couples: Couples,
  randomInt: RandomInt,
  maxAttempts: number = GAME_RULES.maxDrawAttempts,
): Assignment {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const cycle = sattolo(ids.length, randomInt);
    const pairs = cycle.map((receiverIndex, giverIndex): AssignmentPair => [
      ids[giverIndex],
      ids[receiverIndex],
    ]);
    if (
      pairs.every(([giver, receiver]) => canGiftTo(giver, receiver, couples))
    ) {
      return Assignment.fromPairs(pairs);
    }
  }
  throw new DrawFailedError();
}
