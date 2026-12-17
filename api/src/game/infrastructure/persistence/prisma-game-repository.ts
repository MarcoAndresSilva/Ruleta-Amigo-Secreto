import { Game } from '../../domain/model/game.js';
import { ParticipantId, type AccessToken } from '../../domain/model/ids.js';
import type {
  GameRepository,
  ParticipantAccess,
} from '../../application/ports/game-repository.js';
import type { Prisma, PrismaClient } from './generated/prisma/client.js';
import {
  gameInclude,
  rowToSnapshot,
  snapshotToAssignmentRows,
  snapshotToCoupleRows,
  snapshotToGameRow,
  snapshotToParticipantRows,
  snapshotToWishRows,
} from './game-rows.js';

type Tx = Prisma.TransactionClient;

/** Holgura para transacciones con bloqueo (Neon puede tener latencia). */
const TX_OPTIONS = { maxWait: 5_000, timeout: 10_000 } as const;

/**
 * Adaptador de GameRepository sobre Postgres con Prisma. Cada update corre en
 * una transacción interactiva que primero bloquea la fila del juego
 * (`SELECT ... FOR UPDATE`): dos cambios simultáneos sobre el mismo juego
 * (por ejemplo, dos "¡Sortear!") se ejecutan uno detrás del otro.
 */
export class PrismaGameRepository implements GameRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(game: Game): Promise<void> {
    const snapshot = game.toSnapshot();
    await this.prisma.$transaction(async (tx) => {
      await tx.game.create({ data: snapshotToGameRow(snapshot) });
      await tx.participant.createMany({
        data: snapshotToParticipantRows(snapshot),
      });
      await tx.wish.createMany({ data: snapshotToWishRows(snapshot) });
      await tx.couple.createMany({ data: snapshotToCoupleRows(snapshot) });
      await tx.assignment.createMany({
        data: snapshotToAssignmentRows(snapshot),
      });
    }, TX_OPTIONS);
  }

  async findByAdminToken(token: AccessToken): Promise<Game | null> {
    const row = await this.prisma.game.findUnique({
      where: { adminToken: token },
      include: gameInclude,
    });
    return row ? Game.restore(rowToSnapshot(row)) : null;
  }

  async findByParticipantToken(
    token: AccessToken,
  ): Promise<ParticipantAccess | null> {
    const participant = await this.prisma.participant.findUnique({
      where: { token },
      select: { id: true, gameId: true },
    });
    if (!participant) return null;
    const game = await loadGame(this.prisma, participant.gameId);
    return game ? { game, participantId: ParticipantId(participant.id) } : null;
  }

  async updateByAdminToken<R>(
    token: AccessToken,
    change: (game: Game) => R,
  ): Promise<R | null> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM games WHERE admin_token = ${token} FOR UPDATE`;
      if (locked.length === 0) return null;
      const game = await loadGame(tx, locked[0].id);
      if (!game) return null;
      const result = change(game);
      await saveGame(tx, game);
      return result;
    }, TX_OPTIONS);
  }

  async updateByParticipantToken<R>(
    token: AccessToken,
    change: (access: ParticipantAccess) => R,
  ): Promise<R | null> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { game_id: string; participant_id: string }[]
      >`
        SELECT g.id AS game_id, p.id AS participant_id
        FROM participants p
        JOIN games g ON g.id = p.game_id
        WHERE p.token = ${token}
        FOR UPDATE OF g`;
      if (locked.length === 0) return null;
      const game = await loadGame(tx, locked[0].game_id);
      if (!game) return null;
      const result = change({
        game,
        participantId: ParticipantId(locked[0].participant_id),
      });
      await saveGame(tx, game);
      return result;
    }, TX_OPTIONS);
  }
}

async function loadGame(db: Tx, gameId: string): Promise<Game | null> {
  const row = await db.game.findUnique({
    where: { id: gameId },
    include: gameInclude,
  });
  return row ? Game.restore(rowToSnapshot(row)) : null;
}

/**
 * Escribe el agregado completo sobre las filas existentes. Corre dentro de la
 * transacción que ya tiene bloqueado el juego.
 */
async function saveGame(tx: Tx, game: Game): Promise<void> {
  const snapshot = game.toSnapshot();
  const gameRow = snapshotToGameRow(snapshot);
  const participantRows = snapshotToParticipantRows(snapshot);
  const keptIds = participantRows.map((p) => p.id);

  await tx.game.update({
    where: { id: snapshot.id },
    data: {
      eventName: gameRow.eventName,
      eventDate: gameRow.eventDate,
      budget: gameRow.budget,
      message: gameRow.message,
      status: gameRow.status,
      drawnAt: gameRow.drawnAt,
    },
  });

  // Parejas: se reescriben enteras. Se borran antes que los participantes.
  await tx.couple.deleteMany({ where: { gameId: snapshot.id } });

  // Quien ya no está se borra; su token y sus deseos se van en cascada.
  await tx.participant.deleteMany({
    where: { gameId: snapshot.id, id: { notIn: keptIds } },
  });
  for (const p of participantRows) {
    await tx.participant.upsert({
      where: { id: p.id },
      create: p,
      // El token nunca cambia. revealedAt se escribe tal cual viene del
      // dominio, que ya garantiza que solo se fija la primera vez.
      update: { name: p.name, position: p.position, revealedAt: p.revealedAt },
    });
  }

  // Deseos: se reescriben enteros; los ids viajan en el snapshot.
  await tx.wish.deleteMany({ where: { participantId: { in: keptIds } } });
  await tx.wish.createMany({ data: snapshotToWishRows(snapshot) });

  await tx.couple.createMany({ data: snapshotToCoupleRows(snapshot) });

  // Asignación: se inserta una sola vez y nunca se toca después.
  const assignmentRows = snapshotToAssignmentRows(snapshot);
  if (assignmentRows.length > 0) {
    const existing = await tx.assignment.count({
      where: { gameId: snapshot.id },
    });
    if (existing === 0) {
      await tx.assignment.createMany({ data: assignmentRows });
    }
  }
}
