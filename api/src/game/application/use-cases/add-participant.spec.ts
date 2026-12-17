import { GameAlreadyDrawnError } from '../../domain/errors/game-errors.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('AddParticipant', () => {
  it('agrega al final con id y token nuevos; los links de los demás no cambian', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);

    const pedro = await f.addParticipant.execute({
      adminToken: created.adminToken,
      name: 'Pedro',
    });

    expect(pedro).toMatchObject({ name: 'Pedro', wishesComplete: false });
    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(panel.participants.map((p) => [p.id, p.token])).toEqual([
      ...created.participants.map((p) => [p.id, p.token]),
      [pedro.id, pedro.token],
    ]);
    const me = await f.getMyGame.execute({ token: pedro.token });
    expect(me.me.name).toBe('Pedro');
  });

  it('nombre duplicado → DUPLICATE_PARTICIPANT_NAME y no guarda nada', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.addParticipant.execute({
        adminToken: created.adminToken,
        name: ' ana ',
      }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_PARTICIPANT_NAME' });
    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(panel.participants).toHaveLength(4);
  });

  it('después del sorteo → GAME_ALREADY_DRAWN', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    await expect(
      f.addParticipant.execute({
        adminToken: created.adminToken,
        name: 'Pedro',
      }),
    ).rejects.toBeInstanceOf(GameAlreadyDrawnError);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.addParticipant.execute({ adminToken: 'nope', name: 'Pedro' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
