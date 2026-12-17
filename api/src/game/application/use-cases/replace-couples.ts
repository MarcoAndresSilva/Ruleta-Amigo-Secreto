import type { CouplePair } from '../../domain/model/couples.js';
import { AccessToken, ParticipantId } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import { toAdminPanelView, type AdminPanelView } from '../views/game-views.js';

/** Reemplaza todas las parejas antes del sorteo; `[]` las borra. */
export class ReplaceCouples {
  constructor(private readonly games: GameRepository) {}

  async execute(input: {
    adminToken: string;
    couples: readonly (readonly [string, string])[];
  }): Promise<AdminPanelView> {
    const pairs = input.couples.map(([a, b]): CouplePair => [
      ParticipantId(a),
      ParticipantId(b),
    ]);
    const view = await this.games.updateByAdminToken(
      AccessToken(input.adminToken),
      (game) => {
        game.setCouples(pairs);
        return toAdminPanelView(game);
      },
    );
    if (!view) throw new GameNotFoundError();
    return view;
  }
}
