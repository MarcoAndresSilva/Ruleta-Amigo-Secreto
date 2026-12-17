import {
  GameAlreadyDrawnError,
  ParticipantNotFoundError,
} from '../../domain/errors/game-errors.js';
import { GameNotFoundError } from '../errors/game-not-found.error.js';
import {
  createFamilyGame,
  createReadyGame,
  useCaseFixture,
} from '../testing/use-case-fixture.js';

describe('ReplaceCouples', () => {
  it('reemplaza todas las parejas y devuelve el panel', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f, undefined, [[0, 1]]);
    const [marco, ana, luis, rosa] = created.participants.map((p) => p.id);

    const panel = await f.replaceCouples.execute({
      adminToken: created.adminToken,
      couples: [
        [marco, rosa],
        [ana, luis],
      ],
    });

    expect(panel.couples).toEqual([
      [marco, rosa],
      [ana, luis],
    ]);
  });

  it('[] borra las parejas', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f, undefined, [[0, 1]]);
    const panel = await f.replaceCouples.execute({
      adminToken: created.adminToken,
      couples: [],
    });
    expect(panel.couples).toEqual([]);
  });

  it('persona que no está en el juego → PARTICIPANT_NOT_FOUND', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.replaceCouples.execute({
        adminToken: created.adminToken,
        couples: [[created.participants[0].id, 'otro']],
      }),
    ).rejects.toBeInstanceOf(ParticipantNotFoundError);
  });

  it('pareja consigo mismo → INVALID_COUPLE', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    const marco = created.participants[0].id;
    await expect(
      f.replaceCouples.execute({
        adminToken: created.adminToken,
        couples: [[marco, marco]],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_COUPLE' });
  });

  it('después del sorteo → GAME_ALREADY_DRAWN', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    await expect(
      f.replaceCouples.execute({ adminToken: created.adminToken, couples: [] }),
    ).rejects.toBeInstanceOf(GameAlreadyDrawnError);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.replaceCouples.execute({ adminToken: 'nope', couples: [] }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
