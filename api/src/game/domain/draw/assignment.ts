import type { ParticipantId } from '../model/ids.js';

export type AssignmentPair = readonly [
  giver: ParticipantId,
  receiver: ParticipantId,
];

/**
 * Resultado del sorteo: mapa inmutable giver → receiver. Es biyectivo y forma
 * un solo ciclo. Solo lo crea `drawAssignment`; `restore` existe para
 * reconstruirlo desde persistencia.
 */
export class Assignment {
  private readonly receivers: ReadonlyMap<ParticipantId, ParticipantId>;

  private constructor(pairs: readonly AssignmentPair[]) {
    this.receivers = new Map(pairs);
  }

  /** Lo usa el sorteo una vez que comprobó todas las reglas. */
  static fromPairs(pairs: readonly AssignmentPair[]): Assignment {
    return new Assignment(pairs);
  }

  /** Reconstruye desde persistencia sin volver a validar. */
  static restore(pairs: readonly AssignmentPair[]): Assignment {
    return new Assignment(pairs);
  }

  /** A quién le regala `giver`, o null si no participa del sorteo. */
  receiverOf(giver: ParticipantId): ParticipantId | null {
    return this.receivers.get(giver) ?? null;
  }

  get size(): number {
    return this.receivers.size;
  }

  toPairs(): AssignmentPair[] {
    return [...this.receivers];
  }
}
