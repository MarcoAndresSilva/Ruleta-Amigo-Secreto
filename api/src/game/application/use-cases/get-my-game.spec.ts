import { validDetails } from '../../domain/testing/game-fixtures.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('GetMyGame', () => {
  it('devuelve quién soy, el evento y mis deseos', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const ana = created.participants[1];

    const view = await f.getMyGame.execute({ token: ana.token });

    expect(view).toEqual({
      me: { id: ana.id, name: 'Ana' },
      game: { ...validDetails, status: 'open', drawnAt: null },
      wishes: [],
      wishesComplete: false,
    });
  });

  it('privacidad: no contiene ningún token', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const view = await f.getMyGame.execute({
      token: created.participants[0].token,
    });
    const json = JSON.stringify(view);
    for (const token of [
      created.adminToken,
      ...created.participants.map((p) => p.token),
    ]) {
      expect(json).not.toContain(token);
    }
  });

  it('token desconocido o de admin → GameNotFoundError', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(f.getMyGame.execute({ token: 'nope' })).rejects.toBeInstanceOf(
      GameNotFoundError,
    );
    await expect(
      f.getMyGame.execute({ token: created.adminToken }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
