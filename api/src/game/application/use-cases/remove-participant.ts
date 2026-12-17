import { AccessToken, ParticipantId } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';

/** Quita a una persona antes del sorteo; su token deja de servir. */
export class RemoveParticipant {
  constructor(private readonly games: GameRepository) {}

  async execute(input: {
    adminToken: string;
    participantId: string;
  }): Promise<void> {
    const done = await this.games.updateByAdminToken(
      AccessToken(input.adminToken),
      (game) => {
        game.removeParticipant(ParticipantId(input.participantId));
        return true;
      },
    );
    if (!done) throw new GameNotFoundError();
  }
}
