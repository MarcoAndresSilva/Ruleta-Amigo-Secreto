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

describe('RemoveParticipant', () => {
  it('quita a la persona, invalida su token, deshace su pareja y no cambia los demás links', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(
      f,
      ['Marco', 'Ana', 'Luis', 'Rosa', 'Pedro'],
      [[0, 1]],
    );
    const [marco, ana, ...rest] = created.participants;

    await f.removeParticipant.execute({
      adminToken: created.adminToken,
      participantId: ana.id,
    });

    const panel = await f.getAdminPanel.execute({
      adminToken: created.adminToken,
    });
    expect(panel.couples).toEqual([]);
    expect(panel.participants.map((p) => [p.id, p.token])).toEqual(
      [marco, ...rest].map((p) => [p.id, p.token]),
    );
    await expect(
      f.getMyGame.execute({ token: ana.token }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });

  it('id que no está en el juego → PARTICIPANT_NOT_FOUND', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f);
    await expect(
      f.removeParticipant.execute({
        adminToken: created.adminToken,
        participantId: 'otro',
      }),
    ).rejects.toBeInstanceOf(ParticipantNotFoundError);
  });

  it('quedaría bajo el mínimo → PARTICIPANT_COUNT_OUT_OF_RANGE', async () => {
    const f = useCaseFixture();
    const created = await createFamilyGame(f, ['Marco', 'Ana', 'Luis']);
    await expect(
      f.removeParticipant.execute({
        adminToken: created.adminToken,
        participantId: created.participants[0].id,
      }),
    ).rejects.toMatchObject({ code: 'PARTICIPANT_COUNT_OUT_OF_RANGE' });
  });

  it('después del sorteo → GAME_ALREADY_DRAWN', async () => {
    const f = useCaseFixture();
    const created = await createReadyGame(f);
    await f.drawGame.execute({ adminToken: created.adminToken });
    await expect(
      f.removeParticipant.execute({
        adminToken: created.adminToken,
        participantId: created.participants[0].id,
      }),
    ).rejects.toBeInstanceOf(GameAlreadyDrawnError);
  });

  it('token desconocido → GameNotFoundError', async () => {
    const f = useCaseFixture();
    await expect(
      f.removeParticipant.execute({ adminToken: 'nope', participantId: 'x' }),
    ).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
