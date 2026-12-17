import {
  GameAlreadyDrawnError,
  WishesIncompleteError,
} from '../../domain/errors/game-errors.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  DRAW_INSTANT,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('DrawGame', () => {
  it('sortea, guarda la asignación y devuelve solo estado y fecha', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f, undefined, [[0, 1]]);

    const view = await f.drawGame.execute({ adminToken: created.adminToken });

    expect(view).toEqual({
      status: 'drawn',
      drawnAt: DRAW_INSTANT.toISOString(),
    });
    const stored = f.repo.storedSnapshotByAdminToken(created.adminToken);
    expect(stored?.status).toBe('drawn');
    expect(stored?.assignment).toHaveLength(4);
    const [marco, ana] = created.participants.map((p) => p.id);
    for (const [giver, receiver] of stored?.assignment ?? []) {
      expect(giver).not.toBe(receiver);
      expect([giver, receiver].sort()).not.toEqual([marco, ana].sort());
    }
  });

  it('el segundo sorteo → GAME_ALREADY_DRAWN', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    await expect(
      f.drawGame.execute({ adminToken: created.adminToken }),
    ).rejects.toBeInstanceOf(GameAlreadyDrawnError);
  });

  it('con deseos incompletos → WISHES_INCOMPLETE y no guarda nada', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.drawGame.execute({ adminToken: created.adminToken }),
    ).rejects.toBeInstanceOf(WishesIncompleteError);
    expect(f.repo.storedSnapshotByAdminToken(created.adminToken)?.status).toBe(
      'open',
    );
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.drawGame.execute({ adminToken: 'nope' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
