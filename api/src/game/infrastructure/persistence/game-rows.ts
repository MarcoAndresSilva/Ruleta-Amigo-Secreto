import type { AssignmentPair } from '../../domain/draw/assignment.js';
import type { CouplePair } from '../../domain/model/couples.js';
import type { GameSnapshot, GameStatus } from '../../domain/model/game.js';
import {
  AccessToken,
  GameId,
  ParticipantId,
  WishId,
} from '../../domain/model/ids.js';
import type { Prisma } from './generated/prisma/client.js';

/**
 * Traductor filas de Postgres ↔ GameSnapshot. Es el único lugar, junto con el
 * repositorio, que conoce la forma de las tablas; y el único que usa
 * `toSnapshot()` del dominio (lo hace el repositorio al llamar a estas funciones).
 */

/** Qué se carga de un juego: todo el agregado, en orden. */
export const gameInclude = {
  participants: {
    orderBy: { position: 'asc' },
    include: { wishes: { orderBy: { position: 'asc' } } },
  },
  couples: { orderBy: { position: 'asc' } },
  assignments: true,
} satisfies Prisma.GameInclude;

export type GameRow = Prisma.GameGetPayload<{ include: typeof gameInclude }>;

/**
 * Trampa de fecha: `@db.Date` vuelve como un Date a medianoche UTC. Se lee
 * siempre en UTC para no correrse un día según la zona horaria del servidor.
 */
export function eventDateFromRow(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function eventDateToRow(eventDate: string): Date {
  return new Date(`${eventDate}T00:00:00Z`);
}

export function rowToSnapshot(row: GameRow): GameSnapshot {
  return {
    id: GameId(row.id),
    adminToken: AccessToken(row.adminToken),
    details: {
      eventName: row.eventName,
      eventDate: eventDateFromRow(row.eventDate),
      budget: row.budget,
      message: row.message,
    },
    participants: row.participants.map((p) => ({
      id: ParticipantId(p.id),
      token: AccessToken(p.token),
      name: p.name,
      wishes: p.wishes.map((w) => ({ id: WishId(w.id), text: w.text })),
      revealedAt: p.revealedAt,
    })),
    couples: row.couples.map((c): CouplePair => [
      ParticipantId(c.memberA),
      ParticipantId(c.memberB),
    ]),
    status: toStatus(row.status),
    assignment:
      row.assignments.length > 0
        ? row.assignments.map((a): AssignmentPair => [
            ParticipantId(a.giverId),
            ParticipantId(a.receiverId),
          ])
        : null,
    drawnAt: row.drawnAt,
  };
}

export function snapshotToGameRow(
  s: GameSnapshot,
): Prisma.GameUncheckedCreateInput {
  return {
    id: s.id,
    adminToken: s.adminToken,
    eventName: s.details.eventName,
    eventDate: eventDateToRow(s.details.eventDate),
    budget: s.details.budget,
    message: s.details.message,
    status: s.status,
    drawnAt: s.drawnAt,
  };
}

export function snapshotToParticipantRows(
  s: GameSnapshot,
): Prisma.ParticipantCreateManyInput[] {
  return s.participants.map((p, position) => ({
    id: p.id,
    gameId: s.id,
    token: p.token,
    name: p.name,
    position,
    revealedAt: p.revealedAt,
  }));
}

export function snapshotToWishRows(
  s: GameSnapshot,
): Prisma.WishCreateManyInput[] {
  return s.participants.flatMap((p) =>
    p.wishes.map((w, position) => ({
      id: w.id,
      participantId: p.id,
      position,
      text: w.text,
    })),
  );
}

export function snapshotToCoupleRows(
  s: GameSnapshot,
): Prisma.CoupleCreateManyInput[] {
  return s.couples.map(([memberA, memberB], position) => ({
    gameId: s.id,
    memberA,
    memberB,
    position,
  }));
}

export function snapshotToAssignmentRows(
  s: GameSnapshot,
): Prisma.AssignmentCreateManyInput[] {
  return (s.assignment ?? []).map(([giverId, receiverId]) => ({
    gameId: s.id,
    giverId,
    receiverId,
  }));
}

function toStatus(value: string): GameStatus {
  if (value === 'open' || value === 'drawn') return value;
  throw new Error(`Estado de juego desconocido en la base: ${value}`);
}
