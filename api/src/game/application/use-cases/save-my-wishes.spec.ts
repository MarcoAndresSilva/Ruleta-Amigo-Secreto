import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  THREE_WISHES,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('SaveMyWishes', () => {
  it('guarda de a poco y conserva los ids por posición', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const token = created.participants[0].token;

    const first = await f.saveMyWishes.execute({
      token,
      wishes: [{ text: '  Un libro ' }],
    });
    expect(first.wishes.map((w) => w.text)).toEqual(['Un libro']);
    expect(first.wishesComplete).toBe(false);

    const second = await f.saveMyWishes.execute({
      token,
      wishes: [
        { text: 'Un libro de cocina' },
        { text: 'Una taza' },
        { text: 'Café' },
      ],
    });
    expect(second.wishes[0].id).toBe(first.wishes[0].id);
    expect(second.wishesComplete).toBe(true);

    const me = await f.getMyGame.execute({ token });
    expect(me.wishes).toEqual(second.wishes);
  });

  it('se pueden editar después del sorteo', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });

    const view = await f.saveMyWishes.execute({
      token: created.participants[0].token,
      wishes: [...THREE_WISHES.slice(0, 2), { text: 'Un puzzle' }],
    });
    expect(view.wishes[2].text).toBe('Un puzzle');
  });

  it('deseo inválido → INVALID_WISHES y no guarda nada', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const token = created.participants[0].token;
    await expect(
      f.saveMyWishes.execute({
        token,
        wishes: [{ text: 'ok' }, { text: '  ' }],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_WISHES', details: { index: 1 } });
    const me = await f.getMyGame.execute({ token });
    expect(me.wishes).toEqual([]);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.saveMyWishes.execute({ token: 'nope', wishes: [] }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
