import { AccessToken } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { Clock } from '../ports/clock.js';
import type { GameRepository } from '../ports/game-repository.js';

/**
 * Quien consulta ya giró su ruleta: se anota la hora de la primera vez para
 * que el organizador vea que ya sabe a quién le regala (nunca a quién).
 * Es idempotente: repetirlo no cambia nada.
 */
export class RevealMyResult {
  constructor(
    private readonly games: GameRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: { token: string }): Promise<void> {
    const found = await this.games.updateByParticipantToken(
      AccessToken(input.token),
      ({ game, participantId }) => {
        game.markRevealed(participantId, this.clock.now());
        return true;
      },
    );
    if (!found) throw new GameNotFoundError();
  }
}
