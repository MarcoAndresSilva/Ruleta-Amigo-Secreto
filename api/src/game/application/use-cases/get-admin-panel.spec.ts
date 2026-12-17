import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('GetAdminPanel', () => {
  it('muestra avance, tokens y canDraw en orden de alta', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const [marco] = created.participants;
    await f.saveMyWishes.execute({
      token: marco.token,
      wishes: [{ text: 'a' }, { text: 'b' }, { text: 'c' }],
    });

    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });

    expect(panel.participants.map((p) => [p.name, p.wishesComplete])).toEqual([
      ['Marco', true],
      ['Ana', false],
      ['Luis', false],
      ['Rosa', false],
    ]);
    expect(panel.participants.map((p) => p.token)).toEqual(
      created.participants.map((p) => p.token),
    );
    expect(panel.canDraw).toBe(false);
  });

  it('canDraw es true cuando todos completaron', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(panel.canDraw).toBe(true);
  });

  it('revealed es false antes del sorteo y marca solo a quien ya giró', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    const [, ana] = created.participants;

    const open = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(open.participants.every((p) => p.revealed === false)).toBe(true);

    await f.drawGame.execute({ adminToken: created.adminToken });
    await f.revealMyResult.execute({ token: ana.token });

    const drawn = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(drawn.participants.map((p) => [p.name, p.revealed])).toEqual([
      ['Marco', false],
      ['Ana', true],
      ['Luis', false],
      ['Rosa', false],
    ]);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.getAdminPanel.execute({ adminToken: 'no-existe' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });

  it('el token de un participante no abre el panel', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.getAdminPanel.execute({ adminToken: created.participants[0].token }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });

  it('privacidad: el panel de un juego sorteado no contiene asignaciones ni la hora de giro', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    for (const p of created.participants) {
      await f.revealMyResult.execute({ token: p.token });
    }

    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    const json = JSON.stringify(panel);

    expect(Object.keys(panel).sort()).toEqual(
      ['canDraw', 'couples', 'game', 'participants'].sort(),
    );
    expect(json).not.toMatch(/assignment|receiver|giver|target/i);
    for (const p of panel.participants) {
      expect(Object.keys(p).sort()).toEqual(
        ['id', 'name', 'revealed', 'token', 'wishesComplete'].sort(),
      );
      expect(p.revealed).toBe(true);
    }
    expect(json).not.toMatch(/revealedAt|2026-12-21/);
    expect(panel.game.status).toBe('drawn');
    expect(panel.canDraw).toBe(false);
  });
});
