import type { AccessToken, ParticipantId, WishId } from './ids.js';
import type { ParticipantName } from './participant-name.js';
import type { WishInput } from './wish.js';
import { WishList } from './wish-list.js';

/**
 * Una persona del juego: id público, token secreto, nombre, deseos y, tras el
 * sorteo, el momento en que vio su resultado por primera vez.
 */
export class Participant {
  readonly id: ParticipantId;
  readonly token: AccessToken;
  readonly name: ParticipantName;
  private _wishes: WishList;
  private _revealedAt: Date | null;

  constructor(
    id: ParticipantId,
    token: AccessToken,
    name: ParticipantName,
    wishes: WishList = WishList.empty(),
    revealedAt: Date | null = null,
  ) {
    this.id = id;
    this.token = token;
    this.name = name;
    this._wishes = wishes;
    this._revealedAt = revealedAt ? new Date(revealedAt) : null;
  }

  get wishes(): WishList {
    return this._wishes;
  }

  /** Primera vez que giró su ruleta, o null si todavía no la gira. */
  get revealedAt(): Date | null {
    return this._revealedAt ? new Date(this._revealedAt) : null;
  }

  hasRevealed(): boolean {
    return this._revealedAt !== null;
  }

  replaceWishes(inputs: readonly WishInput[], newWishId: () => WishId): void {
    this._wishes = this._wishes.replace(inputs, newWishId);
  }

  hasCompleteWishes(): boolean {
    return this._wishes.isComplete();
  }

  /**
   * Anota que ya vio su resultado. Solo cuenta la primera vez: las siguientes
   * no cambian la hora. Quien decide si está permitido es Game.markRevealed.
   */
  markRevealed(now: Date): void {
    if (this._revealedAt === null) this._revealedAt = new Date(now);
  }
}
