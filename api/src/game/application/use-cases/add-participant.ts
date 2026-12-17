import { AccessToken, ParticipantId } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import type { TokenGenerator } from '../ports/token-generator.js';
import {
  toAdminParticipantView,
  type AdminParticipantView,
} from '../views/game-views.js';

/** Agrega una persona antes del sorteo. Los links de los demás no cambian. */
export class AddParticipant {
  constructor(
    private readonly games: GameRepository,
    private readonly tokens: TokenGenerator,
  ) {}

  async execute(input: {
    adminToken: string;
    name: string;
  }): Promise<AdminParticipantView> {
    const view = await this.games.updateByAdminToken(
      AccessToken(input.adminToken),
      (game) =>
        toAdminParticipantView(
          game.addParticipant({
            id: ParticipantId(this.tokens.newPublicId()),
            token: this.tokens.newToken(),
            name: input.name,
          }),
        ),
    );
    if (!view) throw new GameNotFoundError();
    return view;
  }
}
