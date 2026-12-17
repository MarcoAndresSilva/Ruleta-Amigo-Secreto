import { AccessToken } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import { toAdminPanelView, type AdminPanelView } from '../views/game-views.js';

/** Panel del organizador: avance de cada persona, parejas y si puede sortear. */
export class GetAdminPanel {
  constructor(private readonly games: GameRepository) {}

  async execute(input: { adminToken: string }): Promise<AdminPanelView> {
    const game = await this.games.findByAdminToken(
      AccessToken(input.adminToken),
    );
    if (!game) throw new GameNotFoundError();
    return toAdminPanelView(game);
  }
}
