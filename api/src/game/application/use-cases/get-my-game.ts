import { AccessToken } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import { toMyGameView, type MyGameView } from '../views/game-views.js';

/** Lo que ve un participante al abrir su link: el evento y sus deseos. */
export class GetMyGame {
  constructor(private readonly games: GameRepository) {}

  async execute(input: { token: string }): Promise<MyGameView> {
    const access = await this.games.findByParticipantToken(
      AccessToken(input.token),
    );
    if (!access) throw new GameNotFoundError();
    return toMyGameView(access.game, access.participantId);
  }
}
