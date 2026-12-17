import { validDetails } from '../../domain/testing/game-fixtures.js';
import { AddParticipant } from '../use-cases/add-participant.js';
import { CreateGame } from '../use-cases/create-game.js';
import { DrawGame } from '../use-cases/draw-game.js';
import { GetAdminPanel } from '../use-cases/get-admin-panel.js';
import { GetMyGame } from '../use-cases/get-my-game.js';
import { GetMyResult } from '../use-cases/get-my-result.js';
import { RemoveParticipant } from '../use-cases/remove-participant.js';
import { ReplaceCouples } from '../use-cases/replace-couples.js';
import { RevealMyResult } from '../use-cases/reveal-my-result.js';
import { SaveMyWishes } from '../use-cases/save-my-wishes.js';
import type { CreatedGameView } from '../views/game-views.js';
import {
  FixedClock,
  SeededRandomSource,
  SequentialTokenGenerator,
} from './fakes.js';
import { InMemoryGameRepository } from './in-memory-game-repository.js';

export const DRAW_INSTANT = new Date('2026-12-20T18:30:00.000Z');
export const REVEAL_INSTANT = new Date('2026-12-21T09:00:00.000Z');

/** Arma todos los casos de uso sobre el repositorio en memoria y los fakes. */
export function useCaseFixture() {
  const repo = new InMemoryGameRepository();
  const tokens = new SequentialTokenGenerator();
  const random = new SeededRandomSource(42);
  const clock = new FixedClock(DRAW_INSTANT);
  const revealClock = new FixedClock(REVEAL_INSTANT);
  return {
    repo,
    revealClock,
    createGame: new CreateGame(repo, tokens),
    getAdminPanel: new GetAdminPanel(repo),
    addParticipant: new AddParticipant(repo, tokens),
    removeParticipant: new RemoveParticipant(repo),
    replaceCouples: new ReplaceCouples(repo),
    drawGame: new DrawGame(repo, random, clock),
    getMyGame: new GetMyGame(repo),
    saveMyWishes: new SaveMyWishes(repo, tokens),
    getMyResult: new GetMyResult(repo),
    revealMyResult: new RevealMyResult(repo, revealClock),
  };
}

export type UseCaseFixture = ReturnType<typeof useCaseFixture>;

export const THREE_WISHES = [
  { text: 'Un libro' },
  { text: 'Una taza' },
  { text: 'Chocolates' },
];

export function createFamilyGame(
  f: UseCaseFixture,
  names: readonly string[] = ['Marco', 'Ana', 'Luis', 'Rosa'],
  couples: readonly (readonly [number, number])[] = [],
): Promise<CreatedGameView> {
  return f.createGame.execute({
    details: validDetails,
    participants: names.map((name) => ({ name })),
    couples,
  });
}

/** Juego creado y con los 3 deseos de todos, listo para sortear. */
export async function createReadyGame(
  f: UseCaseFixture,
  names?: readonly string[],
  couples?: readonly (readonly [number, number])[],
): Promise<CreatedGameView> {
  const created = await createFamilyGame(f, names, couples);
  for (const p of created.participants) {
    await f.saveMyWishes.execute({ token: p.token, wishes: THREE_WISHES });
  }
  return created;
}
