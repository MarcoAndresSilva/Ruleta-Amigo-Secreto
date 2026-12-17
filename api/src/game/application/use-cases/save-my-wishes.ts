import type { WishInput } from '../../domain/model/wish.js';
import { AccessToken, WishId } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import type { TokenGenerator } from '../ports/token-generator.js';
import { toMyWishesView, type MyWishesView } from '../views/game-views.js';

/** Reemplaza la lista de deseos (0 a 3). Vale antes y después del sorteo. */
export class SaveMyWishes {
  constructor(
    private readonly games: GameRepository,
    private readonly tokens: TokenGenerator,
  ) {}

  async execute(input: {
    token: string;
    wishes: readonly WishInput[];
  }): Promise<MyWishesView> {
    const view = await this.games.updateByParticipantToken(
      AccessToken(input.token),
      ({ game, participantId }) =>
        toMyWishesView(
          game.saveWishes(participantId, input.wishes, () =>
            WishId(this.tokens.newPublicId()),
          ),
        ),
    );
    if (!view) throw new GameNotFoundError();
    return view;
  }
}
