import { AccessToken } from '../../domain/model/ids.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import type { GameRepository } from '../ports/game-repository.js';
import { toMyResultView, type MyResultView } from '../views/game-views.js';

/** A quién le regala quien consulta, con los deseos leídos en vivo y la ruleta. */
export class GetMyResult {
  constructor(private readonly games: GameRepository) {}

  async execute(input: { token: string }): Promise<MyResultView> {
    const access = await this.games.findByParticipantToken(
      AccessToken(input.token),
    );
    if (!access) throw new GameNotFoundError();
    return toMyResultView(access.game, access.participantId);
  }
}
