import type { Game, GameStatus } from '../../domain/model/game.js';
import type { ParticipantId } from '../../domain/model/ids.js';
import type { Participant } from '../../domain/model/participant.js';

/**
 * Lo que devuelven los casos de uso: objetos planos, listos para JSON, con
 * la forma del contrato `docs/api-v1.md`. Los mappers leen getters de Game y
 * NUNCA usan `toSnapshot()` (que trae asignaciones y tokens de todos): así,
 * cada vista solo contiene lo que su lector puede ver.
 */

export interface GameInfoView {
  readonly eventName: string;
  readonly eventDate: string;
  readonly budget: string;
  readonly message: string;
  readonly status: GameStatus;
  /** ISO 8601 UTC, o null si no se ha sorteado. */
  readonly drawnAt: string | null;
}

export type CoupleView = readonly [string, string];

export interface ParticipantLinkView {
  readonly id: string;
  readonly name: string;
  readonly token: string;
}

export interface CreatedGameView {
  readonly adminToken: string;
  readonly game: GameInfoView;
  readonly participants: readonly ParticipantLinkView[];
  readonly couples: readonly CoupleView[];
}

export interface AdminParticipantView {
  readonly id: string;
  readonly name: string;
  readonly wishesComplete: boolean;
  /** Ya giró su ruleta. Solo un booleano: ni la hora ni a quién le tocó. */
  readonly revealed: boolean;
  readonly token: string;
}

/** Panel del organizador. A propósito NO tiene asignaciones. */
export interface AdminPanelView {
  readonly game: GameInfoView;
  readonly participants: readonly AdminParticipantView[];
  readonly couples: readonly CoupleView[];
  readonly canDraw: boolean;
}

export interface DrawView {
  readonly status: 'drawn';
  readonly drawnAt: string;
}

export interface WishView {
  readonly id: string;
  readonly text: string;
}

/** Lo que ve un participante de sí mismo. Sin tokens. */
export interface MyGameView {
  readonly me: { readonly id: string; readonly name: string };
  readonly game: GameInfoView;
  readonly wishes: readonly WishView[];
  readonly wishesComplete: boolean;
}

export interface MyWishesView {
  readonly wishes: readonly WishView[];
  readonly wishesComplete: boolean;
}

export interface WheelSectorView {
  readonly id: string;
  readonly name: string;
}

/** Resultado del sorteo para quien regala. Sin tokens. */
export interface MyResultView {
  readonly receiver: {
    readonly id: string;
    readonly name: string;
    readonly wishes: readonly WishView[];
  };
  readonly game: {
    readonly eventName: string;
    readonly eventDate: string;
    readonly budget: string;
    readonly message: string;
  };
  readonly wheel: {
    readonly sectors: readonly WheelSectorView[];
    readonly targetId: string;
  };
  /** true si quien consulta ya giró su ruleta antes (POST /me/reveal). */
  readonly revealed: boolean;
}

export function toGameInfoView(game: Game): GameInfoView {
  return {
    eventName: game.details.eventName,
    eventDate: game.details.eventDate,
    budget: game.details.budget,
    message: game.details.message,
    status: game.status,
    drawnAt: game.drawnAt?.toISOString() ?? null,
  };
}

export function toCoupleViews(game: Game): CoupleView[] {
  return game.couples.toPairs().map(([a, b]): CoupleView => [a, b]);
}

export function toAdminParticipantView(
  participant: Participant,
): AdminParticipantView {
  return {
    id: participant.id,
    name: participant.name.value,
    wishesComplete: participant.hasCompleteWishes(),
    revealed: participant.hasRevealed(),
    token: participant.token,
  };
}

export function toCreatedGameView(game: Game): CreatedGameView {
  return {
    adminToken: game.adminToken,
    game: toGameInfoView(game),
    participants: game.participants.map((p) => ({
      id: p.id,
      name: p.name.value,
      token: p.token,
    })),
    couples: toCoupleViews(game),
  };
}

export function toAdminPanelView(game: Game): AdminPanelView {
  return {
    game: toGameInfoView(game),
    participants: game.participants.map(toAdminParticipantView),
    couples: toCoupleViews(game),
    canDraw: game.canDraw(),
  };
}

export function toDrawView(game: Game): DrawView {
  const drawnAt = game.drawnAt;
  if (game.status !== 'drawn' || !drawnAt) {
    throw new Error('toDrawView: el juego no está sorteado.');
  }
  return { status: 'drawn', drawnAt: drawnAt.toISOString() };
}

function toWishViews(participant: Participant): WishView[] {
  return participant.wishes.items.map((w) => ({ id: w.id, text: w.text }));
}

export function toMyWishesView(participant: Participant): MyWishesView {
  return {
    wishes: toWishViews(participant),
    wishesComplete: participant.hasCompleteWishes(),
  };
}

export function toMyGameView(
  game: Game,
  participantId: ParticipantId,
): MyGameView {
  const me = game.participant(participantId);
  return {
    me: { id: me.id, name: me.name.value },
    game: toGameInfoView(game),
    ...toMyWishesView(me),
  };
}

export function toMyResultView(
  game: Game,
  participantId: ParticipantId,
): MyResultView {
  const { receiver } = game.resultFor(participantId);
  return {
    receiver: {
      id: receiver.id,
      name: receiver.name.value,
      wishes: receiver.wishes.map((w) => ({ id: w.id, text: w.text })),
    },
    game: {
      eventName: game.details.eventName,
      eventDate: game.details.eventDate,
      budget: game.details.budget,
      message: game.details.message,
    },
    wheel: {
      sectors: game.participants
        .filter((p) => p.id !== participantId)
        .map((p) => ({ id: p.id, name: p.name.value })),
      targetId: receiver.id,
    },
    revealed: game.participant(participantId).hasRevealed(),
  };
}
