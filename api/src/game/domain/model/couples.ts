import { InvalidCoupleError } from '../errors/game-errors.js';
import type { ParticipantId } from './ids.js';

export type CouplePair = readonly [ParticipantId, ParticipantId];

/**
 * Parejas reales del juego (esposos, novios). Mapa simétrico: si A es pareja
 * de B, B es pareja de A. Cada persona está como máximo en una pareja.
 * No valida que los ids existan en el juego: eso lo hace Game.
 */
export class Couples {
  private readonly partners: ReadonlyMap<ParticipantId, ParticipantId>;

  private constructor(partners: ReadonlyMap<ParticipantId, ParticipantId>) {
    this.partners = partners;
  }

  static empty(): Couples {
    return new Couples(new Map());
  }

  static from(pairs: readonly CouplePair[]): Couples {
    const partners = new Map<ParticipantId, ParticipantId>();
    for (const [a, b] of pairs) {
      if (a === b) throw new InvalidCoupleError('SELF_COUPLE');
      if (partners.has(a) || partners.has(b)) {
        throw new InvalidCoupleError('ALREADY_IN_COUPLE');
      }
      partners.set(a, b);
      partners.set(b, a);
    }
    return new Couples(partners);
  }

  partnerOf(id: ParticipantId): ParticipantId | null {
    return this.partners.get(id) ?? null;
  }

  areCouple(a: ParticipantId, b: ParticipantId): boolean {
    return this.partners.get(a) === b;
  }

  /** Devuelve las parejas sin la de `id` (si tenía, se deshace). */
  without(id: ParticipantId): Couples {
    const partner = this.partners.get(id);
    if (partner === undefined) return this;
    const partners = new Map(this.partners);
    partners.delete(id);
    partners.delete(partner);
    return new Couples(partners);
  }

  isEmpty(): boolean {
    return this.partners.size === 0;
  }

  /** Ids de todas las personas que están en alguna pareja. */
  members(): ParticipantId[] {
    return [...this.partners.keys()];
  }

  /** Cada pareja una sola vez, en el orden en que se registró. */
  toPairs(): CouplePair[] {
    const seen = new Set<ParticipantId>();
    const pairs: CouplePair[] = [];
    for (const [a, b] of this.partners) {
      if (seen.has(a)) continue;
      seen.add(a);
      seen.add(b);
      pairs.push([a, b]);
    }
    return pairs;
  }
}
