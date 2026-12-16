import type { AccessToken, ParticipantId, WishId } from './ids.js';
import type { ParticipantName } from './participant-name.js';
import type { WishInput } from './wish.js';
import { WishList } from './wish-list.js';

/** Una persona del juego: id público, token secreto, nombre y deseos. */
export class Participant {
  readonly id: ParticipantId;
  readonly token: AccessToken;
  readonly name: ParticipantName;
  private _wishes: WishList;

  constructor(
    id: ParticipantId,
    token: AccessToken,
    name: ParticipantName,
    wishes: WishList = WishList.empty(),
  ) {
    this.id = id;
    this.token = token;
    this.name = name;
    this._wishes = wishes;
  }

  get wishes(): WishList {
    return this._wishes;
  }

  replaceWishes(inputs: readonly WishInput[], newWishId: () => WishId): void {
    this._wishes = this._wishes.replace(inputs, newWishId);
  }

  hasCompleteWishes(): boolean {
    return this._wishes.isComplete();
  }
}
