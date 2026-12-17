import { GameNotDrawnError } from '../../domain/errors/game-errors.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  REVEAL_INSTANT,
  createFamilyGame,
  createReadyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('RevealMyResult', () => {
  it('después del sorteo anota la hora del reloj solo para quien giró', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const [marco, ana] = created.participants;

    await f.revealMyResult.execute({ token: ana.token });

    const stored = f.repo.storedSnapshotByAdminToken(created.adminToken)!;
    const byId = new Map(stored.participants.map((p) => [p.id, p]));
    expect(byId.get(ana.id)?.revealedAt).toEqual(REVEAL_INSTANT);
    expect(byId.get(marco.id)?.revealedAt).toBeNull();
  });

  it('es idempotente: la segunda vez no cambia la hora de la primera', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const ana = created.participants[1];

    await f.revealMyResult.execute({ token: ana.token });
    f.revealClock.advanceTo(new Date('2026-12-23T22:00:00.000Z'));
    await f.revealMyResult.execute({ token: ana.token });

    const stored = f.repo.storedSnapshotByAdminToken(created.adminToken)!;
    expect(
      stored.participants.find((p) => p.id === ana.id)?.revealedAt,
    ).toEqual(REVEAL_INSTANT);
  });

  it('antes del sorteo → GAME_NOT_DRAWN y no guarda nada', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.revealMyResult.execute({ token: created.participants[0].token }),
    ).rejects.toBeInstanceOf(GameNotDrawnError);

    const stored = f.repo.storedSnapshotByAdminToken(created.adminToken)!;
    expect(stored.participants.every((p) => p.revealedAt === null)).toBe(true);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.revealMyResult.execute({ token: 'nope' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });

  it('el token de admin no sirve → GameNotFoundError', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    await expect(
      f.revealMyResult.execute({ token: created.adminToken }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
