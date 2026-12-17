import { PrismaPg } from '@prisma/adapter-pg';
import {
  GameAlreadyDrawnError,
  GameNotDrawnError,
} from '../../domain/errors/game-errors.js';
import type { CouplePair } from '../../domain/model/couples.js';
import { Game } from '../../domain/model/game.js';
import {
  AccessToken,
  GameId,
  ParticipantId,
  WishId,
} from '../../domain/model/ids.js';
import { validDetails } from '../../domain/testing/game-fixtures.js';
import { seededRandom } from '../../domain/testing/random-fakes.js';
import { CryptoTokenGenerator } from '../crypto/crypto-token-generator.js';
import { PrismaClient } from './generated/prisma/client.js';
import { PrismaGameRepository } from './prisma-game-repository.js';

const tokens = new CryptoTokenGenerator();
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }),
});
const repo = new PrismaGameRepository(prisma);

const newWishId = () => WishId(tokens.newPublicId());
const threeWishes = [
  { text: 'Un libro' },
  { text: 'Una taza' },
  { text: 'Chocolates' },
];

function newGame(names: string[], couples: [number, number][] = []): Game {
  const participants = names.map((name) => ({
    id: ParticipantId(tokens.newPublicId()),
    token: tokens.newToken(),
    name,
  }));
  return Game.create({
    id: GameId(tokens.newPublicId()),
    adminToken: tokens.newToken(),
    details: validDetails,
    participants,
    couples: couples.map(([a, b]): CouplePair => [
      participants[a].id,
      participants[b].id,
    ]),
  });
}

async function createReadyGame(names = ['Marco', 'Ana', 'Luis', 'Rosa']) {
  const game = newGame(names, [[0, 1]]);
  for (const p of game.participants)
    game.saveWishes(p.id, threeWishes, newWishId);
  await repo.create(game);
  return game;
}

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE games, participants, wishes, couples, assignments CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('PrismaGameRepository (Postgres)', () => {
  it('ida y vuelta por token de admin: el juego vuelve igual', async () => {
    const game = await createReadyGame();
    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.toSnapshot()).toEqual(game.toSnapshot());
  });

  it('ida y vuelta por token de participante', async () => {
    const game = await createReadyGame();
    const ana = game.participants[1];
    const access = await repo.findByParticipantToken(ana.token);
    expect(access?.participantId).toBe(ana.id);
    expect(access?.game.toSnapshot()).toEqual(game.toSnapshot());
  });

  it('la fecha del evento vuelve exacta, sin correrse por zona horaria', async () => {
    const game = await createReadyGame();
    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.details.eventDate).toBe('2026-12-24');
    const [raw] = await prisma.$queryRaw<{ d: string }[]>`
      SELECT event_date::text AS d FROM games WHERE id = ${game.id}::uuid`;
    expect(raw.d).toBe('2026-12-24');
  });

  it('un token del tipo equivocado o desconocido → null', async () => {
    const game = await createReadyGame();
    const participantToken = game.participants[0].token;
    expect(await repo.findByAdminToken(participantToken)).toBeNull();
    expect(await repo.findByParticipantToken(game.adminToken)).toBeNull();
    expect(await repo.findByAdminToken(AccessToken('nope'))).toBeNull();
    expect(
      await repo.updateByAdminToken(participantToken, () => 'cambio'),
    ).toBeNull();
    expect(
      await repo.updateByParticipantToken(game.adminToken, () => 'cambio'),
    ).toBeNull();
  });

  it('quitar a alguien invalida su token y deshace su pareja', async () => {
    const game = newGame(['Marco', 'Ana', 'Luis', 'Rosa', 'Pedro'], [[0, 1]]);
    await repo.create(game);
    const ana = game.participants[1];

    await repo.updateByAdminToken(game.adminToken, (g) =>
      g.removeParticipant(ana.id),
    );

    expect(await repo.findByParticipantToken(ana.token)).toBeNull();
    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.couples.isEmpty()).toBe(true);
    expect(loaded?.participants.map((p) => p.name.value)).toEqual([
      'Marco',
      'Luis',
      'Rosa',
      'Pedro',
    ]);
  });

  it('conserva el orden de alta al agregar', async () => {
    const game = newGame(['Zoe', 'Ana', 'Marco']);
    await repo.create(game);
    await repo.updateByAdminToken(game.adminToken, (g) =>
      g.addParticipant({
        id: ParticipantId(tokens.newPublicId()),
        token: tokens.newToken(),
        name: 'Beto',
      }),
    );
    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.participants.map((p) => p.name.value)).toEqual([
      'Zoe',
      'Ana',
      'Marco',
      'Beto',
    ]);
  });

  it('los ids de deseo se conservan por posición', async () => {
    const game = newGame(['Marco', 'Ana', 'Luis']);
    await repo.create(game);
    const token = game.participants[0].token;

    const first = await repo.updateByParticipantToken(
      token,
      ({ game: g, participantId }) =>
        g.saveWishes(participantId, [{ text: 'Uno' }], newWishId).wishes.items,
    );
    const second = await repo.updateByParticipantToken(
      token,
      ({ game: g, participantId }) =>
        g.saveWishes(
          participantId,
          [{ text: 'Uno editado' }, { text: 'Dos' }],
          newWishId,
        ).wishes.items,
    );

    const loaded = await repo.findByParticipantToken(token);
    const stored = loaded?.game.participant(loaded.participantId).wishes.items;
    expect(stored).toEqual(second);
    expect(stored?.[0].id).toBe(first?.[0].id);
    expect(stored?.map((w) => w.text)).toEqual(['Uno editado', 'Dos']);
  });

  it('si el cambio lanza, no se guarda nada', async () => {
    const game = newGame(['Marco', 'Ana', 'Luis']);
    await repo.create(game);
    await expect(
      repo.updateByAdminToken(game.adminToken, (g) => {
        g.addParticipant({
          id: ParticipantId(tokens.newPublicId()),
          token: tokens.newToken(),
          name: 'Beto',
        });
        throw new Error('falla después de cambiar');
      }),
    ).rejects.toThrow('falla después de cambiar');
    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.participants).toHaveLength(3);
  });

  it('persiste el sorteo: estado, fecha y una fila de asignación por persona', async () => {
    const game = await createReadyGame();
    const now = new Date('2026-12-20T18:30:00.000Z');
    await repo.updateByAdminToken(game.adminToken, (g) =>
      g.draw(seededRandom(7), now),
    );

    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.status).toBe('drawn');
    expect(loaded?.drawnAt?.toISOString()).toBe(now.toISOString());
    expect(await prisma.assignment.count()).toBe(4);
    for (const p of game.participants) {
      expect(loaded?.resultFor(p.id).receiver.id).not.toBe(p.id);
    }
  });

  it('persiste revealedAt de la primera vez y no lo pisa al repetir', async () => {
    const game = await createReadyGame();
    const ana = game.participants[1];
    const drawnAt = new Date('2026-12-20T18:30:00.000Z');
    const first = new Date('2026-12-21T09:00:00.123Z');
    await repo.updateByAdminToken(game.adminToken, (g) =>
      g.draw(seededRandom(7), drawnAt),
    );

    await repo.updateByParticipantToken(
      ana.token,
      ({ game: g, participantId }) => g.markRevealed(participantId, first),
    );
    await repo.updateByParticipantToken(
      ana.token,
      ({ game: g, participantId }) =>
        g.markRevealed(participantId, new Date('2026-12-23T22:00:00.000Z')),
    );

    const loaded = await repo.findByAdminToken(game.adminToken);
    expect(loaded?.participant(ana.id).revealedAt?.toISOString()).toBe(
      first.toISOString(),
    );
    for (const p of game.participants.filter((o) => o.id !== ana.id)) {
      expect(loaded?.participant(p.id).revealedAt).toBeNull();
    }
    const rows = await prisma.participant.findMany({
      where: { revealedAt: { not: null } },
      select: { id: true },
    });
    expect(rows).toEqual([{ id: ana.id }]);
  });

  it('marcar antes del sorteo lanza GAME_NOT_DRAWN y no escribe nada', async () => {
    const game = await createReadyGame();
    const marco = game.participants[0];
    await expect(
      repo.updateByParticipantToken(marco.token, ({ game: g, participantId }) =>
        g.markRevealed(participantId, new Date()),
      ),
    ).rejects.toBeInstanceOf(GameNotDrawnError);
    expect(
      await prisma.participant.count({ where: { revealedAt: { not: null } } }),
    ).toBe(0);
  });

  it('carrera: dos sorteos simultáneos → uno OK y otro GAME_ALREADY_DRAWN', async () => {
    const game = await createReadyGame();
    const draw = () =>
      repo.updateByAdminToken(game.adminToken, (g) =>
        g.draw(seededRandom(Math.floor(Math.random() * 1e9)), new Date()),
      );

    const results = await Promise.allSettled([draw(), draw()]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(GameAlreadyDrawnError);
    expect(await prisma.assignment.count()).toBe(4);
  });
});
