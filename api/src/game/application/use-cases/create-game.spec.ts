import { InvalidCoupleError } from '../../domain/errors/game-errors.js';
import { validDetails } from '../../domain/testing/game-fixtures.js';
import {
  createFamilyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('CreateGame', () => {
  it('crea el juego con token de admin, un id y token por persona y parejas por id', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f, undefined, [[0, 1]]);

    expect(created.game).toEqual({
      ...validDetails,
      status: 'open',
      drawnAt: null,
    });
    expect(created.participants.map((p) => p.name)).toEqual([
      'Marco',
      'Ana',
      'Luis',
      'Rosa',
    ]);
    const ids = created.participants.map((p) => p.id);
    const tokens = created.participants.map((p) => p.token);
    expect(new Set([...ids, ...tokens, created.adminToken]).size).toBe(9);
    expect(created.couples).toEqual([[ids[0], ids[1]]]);
  });

  it('guarda el juego: se puede leer con el token de admin', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(panel.participants.map((p) => p.id)).toEqual(
      created.participants.map((p) => p.id),
    );
  });

  it.each([[[0, 4]], [[-1, 0]], [[0, 1.5]]] as const)(
    'rechaza el índice de pareja %j',
    async (couple) => {
      const f = useCaseFixture();
      const promise = createFamilyGame(f, undefined, [couple]);
      await expect(promise).rejects.toBeInstanceOf(InvalidCoupleError);
      await expect(promise).rejects.toMatchObject({
        details: { reason: 'INDEX_OUT_OF_RANGE' },
      });
    },
  );

  it('propaga las reglas del dominio (mínimo 4 con parejas)', async () => {
    const f = useCaseFixture();
    await expect(
      createFamilyGame(f, ['Marco', 'Ana', 'Luis'], [[0, 1]]),
    ).rejects.toMatchObject({ code: 'PARTICIPANT_COUNT_OUT_OF_RANGE' });
  });
});
