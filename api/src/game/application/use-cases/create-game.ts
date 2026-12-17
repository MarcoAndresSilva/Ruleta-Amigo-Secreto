import { InvalidCoupleError } from '../../domain/errors/game-errors.js';
import type { CouplePair } from '../../domain/model/couples.js';
import { Game, type NewParticipant } from '../../domain/model/game.js';
import type { GameDetailsInput } from '../../domain/model/game-details.js';
import { GameId, ParticipantId } from '../../domain/model/ids.js';
import type { GameRepository } from '../ports/game-repository.js';
import type { TokenGenerator } from '../ports/token-generator.js';
import {
  toCreatedGameView,
  type CreatedGameView,
} from '../views/game-views.js';

export interface CreateGameInput {
  readonly details: GameDetailsInput;
  readonly participants: readonly { readonly name: string }[];
  /** Parejas como índices del arreglo `participants`. */
  readonly couples: readonly (readonly [number, number])[];
}

/** Crea el juego: genera id, token de admin y un id y token por persona. */
export class CreateGame {
  constructor(
    private readonly games: GameRepository,
    private readonly tokens: TokenGenerator,
  ) {}

  async execute(input: CreateGameInput): Promise<CreatedGameView> {
    const participants: NewParticipant[] = input.participants.map((p) => ({
      id: ParticipantId(this.tokens.newPublicId()),
      token: this.tokens.newToken(),
      name: p.name,
    }));
    const couples = input.couples.map(([a, b]): CouplePair => [
      participantAt(participants, a),
      participantAt(participants, b),
    ]);

    const game = Game.create({
      id: GameId(this.tokens.newPublicId()),
      adminToken: this.tokens.newToken(),
      details: input.details,
      participants,
      couples,
    });
    await this.games.create(game);
    return toCreatedGameView(game);
  }
}

function participantAt(
  participants: readonly NewParticipant[],
  index: number,
): ParticipantId {
  if (!Number.isInteger(index) || index < 0 || index >= participants.length) {
    throw new InvalidCoupleError('INDEX_OUT_OF_RANGE');
  }
  return participants[index].id;
}
