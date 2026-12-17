import { GameNotDrawnError } from '../../domain/errors/game-errors.js';
import { validDetails } from '../../domain/testing/game-fixtures.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('GetMyResult', () => {
  it('devuelve a quién le regalo, sus deseos, el evento y la ruleta sin mí', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const [marco, ...others] = created.participants;

    const view = await f.getMyResult.execute({ token: marco.token });

    expect(view.game).toEqual(validDetails);
    expect(view.wheel.sectors).toEqual(
      others.map((p) => ({ id: p.id, name: p.name })),
    );
    expect(view.wheel.targetId).toBe(view.receiver.id);
    expect(view.receiver.id).not.toBe(marco.id);
    expect(view.receiver.wishes).toHaveLength(3);
  });

  it('cada persona regala a alguien distinto (biyección)', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const receivers = await Promise.all(
      created.participants.map((p) =>
        f.getMyResult.execute({ token: p.token }).then((r) => r.receiver.id),
      ),
    );
    expect(new Set(receivers).size).toBe(created.participants.length);
  });

  it('los deseos del receptor se leen en vivo', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const marco = created.participants[0];
    const { receiver } = await f.getMyResult.execute({ token: marco.token });
    const receiverToken = created.participants.find(
      (p) => p.id === receiver.id,
    )!.token;

    await f.saveMyWishes.execute({
      token: receiverToken,
      wishes: [{ text: 'Nuevo 1' }, { text: 'Nuevo 2' }, { text: 'Nuevo 3' }],
    });

    const again = await f.getMyResult.execute({ token: marco.token });
    expect(again.receiver.wishes.map((w) => w.text)).toEqual([
      'Nuevo 1',
      'Nuevo 2',
      'Nuevo 3',
    ]);
  });

  it('revealed es false hasta que giro mi ruleta, y después true', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const [marco, ana] = created.participants;

    const before = await f.getMyResult.execute({ token: marco.token });
    expect(before.revealed).toBe(false);

    await f.revealMyResult.execute({ token: marco.token });

    const after = await f.getMyResult.execute({ token: marco.token });
    expect(after.revealed).toBe(true);
    expect(after.receiver.id).toBe(before.receiver.id);
    const other = await f.getMyResult.execute({ token: ana.token });
    expect(other.revealed).toBe(false);
  });

  it('antes del sorteo → GAME_NOT_DRAWN', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.getMyResult.execute({ token: created.participants[0].token }),
    ).rejects.toBeInstanceOf(GameNotDrawnError);
  });

  it('privacidad: no contiene ningún token', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    const view = await f.getMyResult.execute({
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

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.getMyResult.execute({ token: 'nope' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
