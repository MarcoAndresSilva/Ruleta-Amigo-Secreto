import { Game, type NewParticipant } from '../model/game.js';
import type { CouplePair } from '../model/couples.js';
import type { GameDetailsInput } from '../model/game-details.js';
import { AccessToken, GameId, ParticipantId, WishId } from '../model/ids.js';

export const validDetails: GameDetailsInput = {
  eventName: 'Navidad familia',
  eventDate: '2026-12-24',
  budget: '20 lucas máximo',
  message: '¡Nos vemos en la casa de la abuela!',
};

export const pid = (n: number): ParticipantId => ParticipantId(`p-${n}`);

/** Participante n con id `p-n`, token `t-n` y nombre `Persona n`. */
export function newParticipant(
  n: number,
  name = `Persona ${n}`,
): NewParticipant {
  return { id: pid(n), token: AccessToken(`t-${n}`), name };
}

export function participants(count: number): NewParticipant[] {
  return Array.from({ length: count }, (_, i) => newParticipant(i + 1));
}

/** Generador de ids de deseo secuenciales: w-1, w-2, ... */
export function wishIdSequence(prefix = 'w'): () => WishId {
  let next = 1;
  return () => WishId(`${prefix}-${next++}`);
}

export function threeWishes(): { text: string }[] {
  return [{ text: 'Un libro' }, { text: 'Una taza' }, { text: 'Chocolates' }];
}

export function createGame(
  count: number,
  couples: readonly CouplePair[] = [],
): Game {
  return Game.create({
    id: GameId('game-1'),
    adminToken: AccessToken('admin-token'),
    details: validDetails,
    participants: participants(count),
    couples,
  });
}

/** Juego con todos sus deseos completos, listo para sortear. */
export function readyGame(
  count: number,
  couples: readonly CouplePair[] = [],
): Game {
  const game = createGame(count, couples);
  const newWishId = wishIdSequence();
  for (const p of game.participants) {
    game.saveWishes(p.id, threeWishes(), newWishId);
  }
  return game;
}
