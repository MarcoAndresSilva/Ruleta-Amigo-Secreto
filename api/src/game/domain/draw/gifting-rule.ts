import type { Couples } from '../model/couples.js';
import type { ParticipantId } from '../model/ids.js';

/**
 * ÚNICO lugar que responde quién puede regalarle a quién:
 * nadie a sí mismo ni a su pareja.
 */
export function canGiftTo(
  giver: ParticipantId,
  receiver: ParticipantId,
  couples: Couples,
): boolean {
  return giver !== receiver && !couples.areCouple(giver, receiver);
}
