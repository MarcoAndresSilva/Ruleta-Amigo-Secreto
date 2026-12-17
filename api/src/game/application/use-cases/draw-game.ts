import { AccessToken } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { Clock } from '../ports/clock.js';
import type { GameRepository } from '../ports/game-repository.js';
import type { RandomSource } from '../ports/random-source.js';
import { toDrawView, type DrawView } from '../views/game-views.js';

/**
 * Sortea una sola vez. El repositorio bloquea el juego mientras dura, así que
 * dos sorteos simultáneos no pueden pisarse: el segundo ve `drawn` y falla.
 */
export class DrawGame {
  constructor(
    private readonly games: GameRepository,
    private readonly random: RandomSource,
    private readonly clock: Clock,
  ) {}

  async execute(input: { adminToken: string }): Promise<DrawView> {
    const view = await this.games.updateByAdminToken(
      AccessToken(input.adminToken),
      (game) => {
        game.draw((max) => this.random.int(max), this.clock.now());
        return toDrawView(game);
      },
    );
    if (!view) throw new GameNotFoundError();
    return view;
  }
}
