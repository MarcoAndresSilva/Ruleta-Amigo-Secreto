import type { INestApplication } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaClient } from '../src/game/infrastructure/persistence/generated/prisma/client.js';
import { bearer, createE2eApp, truncateAll } from './e2e/e2e-app.js';

interface Link {
  id: string;
  name: string;
  token: string;
}

const NAMES = ['Marco', 'Ana', 'Luis', 'Rosa'];
const BASE64URL_128 = /^[A-Za-z0-9_-]{22,}$/;

const newGameBody = {
  eventName: 'Navidad familia 2026',
  eventDate: '2026-12-24',
  budget: '20 lucas máximo',
  message: '¡Nos vemos en la casa de la abuela!',
  participants: NAMES.map((name) => ({ name })),
  couples: [[0, 1]],
};

const threeWishes = (name: string) => [
  { text: `Libro para ${name}` },
  { text: 'Una taza' },
  { text: 'Chocolates' },
];

/** Shape de error del contrato. */
function expectContractError(body: unknown, code: string): void {
  expect(body).toEqual({
    error: expect.objectContaining({ code, message: expect.any(String) }),
  });
}

describe('Flujo completo del juego (e2e)', () => {
  let app: INestApplication;
  let http: App;
  let adminToken: string;
  let participants: Link[];
  let allTokens: string[];

  beforeAll(async () => {
    app = await createE2eApp();
    http = app.getHttpServer() as App;
    await truncateAll(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('crea un juego con una pareja: 201 con tokens e ids públicos', async () => {
    const res = await request(http)
      .post('/api/v1/games')
      .send(newGameBody)
      .expect(201);

    adminToken = res.body.adminToken;
    participants = res.body.participants;
    allTokens = [adminToken, ...participants.map((p) => p.token)];

    expect(adminToken).toMatch(BASE64URL_128);
    expect(res.body.game).toEqual({
      eventName: 'Navidad familia 2026',
      eventDate: '2026-12-24',
      budget: '20 lucas máximo',
      message: '¡Nos vemos en la casa de la abuela!',
      status: 'open',
      drawnAt: null,
    });
    expect(participants.map((p) => p.name)).toEqual(NAMES);
    for (const p of participants) {
      expect(p.token).toMatch(BASE64URL_128);
      expect(p.id).not.toBe(p.token);
    }
    expect(new Set(allTokens).size).toBe(allTokens.length);
    expect(res.body.couples).toEqual([
      [participants[0].id, participants[1].id],
    ]);
  });

  it('el panel del organizador no trae asignaciones', async () => {
    const res = await request(http)
      .get('/api/v1/admin/game')
      .set(bearer(adminToken))
      .expect(200);

    expect(Object.keys(res.body).sort()).toEqual(
      ['canDraw', 'couples', 'game', 'participants'].sort(),
    );
    expect(res.body.canDraw).toBe(false);
    for (const p of res.body.participants) {
      expect(Object.keys(p).sort()).toEqual(
        ['id', 'name', 'revealed', 'token', 'wishesComplete'].sort(),
      );
    }
  });

  it('agrega y quita a una persona; su token deja de servir', async () => {
    const added = await request(http)
      .post('/api/v1/admin/game/participants')
      .set(bearer(adminToken))
      .send({ name: 'Pedro' })
      .expect(201);
    expect(added.body).toMatchObject({ name: 'Pedro', wishesComplete: false });

    await request(http)
      .get('/api/v1/me')
      .set(bearer(added.body.token))
      .expect(200);

    await request(http)
      .delete(`/api/v1/admin/game/participants/${added.body.id}`)
      .set(bearer(adminToken))
      .expect(204)
      .expect((res) => expect(res.text).toBe(''));

    const gone = await request(http)
      .get('/api/v1/me')
      .set(bearer(added.body.token))
      .expect(404);
    expectContractError(gone.body, 'NOT_FOUND');

    const panel = await request(http)
      .get('/api/v1/admin/game')
      .set(bearer(adminToken))
      .expect(200);
    expect(panel.body.participants.map((p: Link) => p.id)).toEqual(
      participants.map((p) => p.id),
    );
  });

  it('quitar un id que no está en el juego da 404 PARTICIPANT_NOT_FOUND', async () => {
    const res = await request(http)
      .delete('/api/v1/admin/game/participants/no-existe')
      .set(bearer(adminToken))
      .expect(404);
    expectContractError(res.body, 'PARTICIPANT_NOT_FOUND');
  });

  it('reemplaza las parejas con PUT y devuelve el panel', async () => {
    const [marco, ana] = participants;
    const res = await request(http)
      .put('/api/v1/admin/game/couples')
      .set(bearer(adminToken))
      .send({ couples: [[marco.id, ana.id]] })
      .expect(200);
    expect(res.body.couples).toEqual([[marco.id, ana.id]]);
    expect(res.body).toHaveProperty('canDraw');
  });

  it('sortear con deseos incompletos da 409 WISHES_INCOMPLETE', async () => {
    const res = await request(http)
      .post('/api/v1/admin/game/draw')
      .set(bearer(adminToken))
      .expect(409);
    expectContractError(res.body, 'WISHES_INCOMPLETE');
    expect(res.body.error.details.pendingParticipantIds).toHaveLength(4);
  });

  it('marcar la ruleta antes del sorteo da 409 GAME_NOT_DRAWN', async () => {
    const res = await request(http)
      .post('/api/v1/me/reveal')
      .set(bearer(participants[0].token))
      .expect(409);
    expectContractError(res.body, 'GAME_NOT_DRAWN');

    const panel = await request(http)
      .get('/api/v1/admin/game')
      .set(bearer(adminToken))
      .expect(200);
    expect(
      panel.body.participants.map((p: { revealed: boolean }) => p.revealed),
    ).toEqual([false, false, false, false]);
  });

  it('pedir el resultado antes del sorteo da 409 GAME_NOT_DRAWN', async () => {
    const res = await request(http)
      .get('/api/v1/me/result')
      .set(bearer(participants[0].token))
      .expect(409);
    expectContractError(res.body, 'GAME_NOT_DRAWN');
  });

  it('cada participante guarda sus 3 deseos', async () => {
    for (const p of participants) {
      const res = await request(http)
        .put('/api/v1/me/wishes')
        .set(bearer(p.token))
        .send({ wishes: threeWishes(p.name) })
        .expect(200);
      expect(res.body.wishesComplete).toBe(true);
      expect(res.body.wishes.map((w: { text: string }) => w.text)).toEqual(
        threeWishes(p.name).map((w) => w.text),
      );
    }

    const me = await request(http)
      .get('/api/v1/me')
      .set(bearer(participants[2].token))
      .expect(200);
    expect(me.body.me).toEqual({
      id: participants[2].id,
      name: participants[2].name,
    });
    expect(me.body.wishesComplete).toBe(true);
    expect(JSON.stringify(me.body)).not.toContain(participants[2].token);

    const panel = await request(http)
      .get('/api/v1/admin/game')
      .set(bearer(adminToken))
      .expect(200);
    expect(panel.body.canDraw).toBe(true);
  });

  it('un deseo de más de 120 caracteres da 422 INVALID_WISHES con la forma del contrato', async () => {
    const res = await request(http)
      .put('/api/v1/me/wishes')
      .set(bearer(participants[0].token))
      .send({ wishes: [{ text: 'x'.repeat(121) }] })
      .expect(422);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_WISHES',
        message: expect.any(String),
        details: { index: 0 },
      },
    });
  });

  it('sortea: 200 con status y drawnAt, sin asignaciones', async () => {
    const res = await request(http)
      .post('/api/v1/admin/game/draw')
      .set(bearer(adminToken))
      .expect(200);
    expect(Object.keys(res.body).sort()).toEqual(['drawnAt', 'status']);
    expect(res.body.status).toBe('drawn');
    expect(new Date(res.body.drawnAt).toISOString()).toBe(res.body.drawnAt);
  });

  it('un segundo sorteo da 409 GAME_ALREADY_DRAWN', async () => {
    const res = await request(http)
      .post('/api/v1/admin/game/draw')
      .set(bearer(adminToken))
      .expect(409);
    expectContractError(res.body, 'GAME_ALREADY_DRAWN');
  });

  it('después del sorteo no se pueden agregar personas', async () => {
    const res = await request(http)
      .post('/api/v1/admin/game/participants')
      .set(bearer(adminToken))
      .send({ name: 'Tardío' })
      .expect(409);
    expectContractError(res.body, 'GAME_ALREADY_DRAWN');
  });

  it('el panel después del sorteo sigue sin asignaciones', async () => {
    const res = await request(http)
      .get('/api/v1/admin/game')
      .set(bearer(adminToken))
      .expect(200);
    expect(res.body.game.status).toBe('drawn');
    expect(Object.keys(res.body).sort()).toEqual(
      ['canDraw', 'couples', 'game', 'participants'].sort(),
    );
    expect(res.body.canDraw).toBe(false);
  });

  it('/me/result: nadie se saca a sí mismo ni a su pareja, y no hay tokens', async () => {
    const [marco, ana] = participants;
    const partnerOf = new Map([
      [marco.id, ana.id],
      [ana.id, marco.id],
    ]);
    const receivers: string[] = [];

    for (const p of participants) {
      const res = await request(http)
        .get('/api/v1/me/result')
        .set(bearer(p.token))
        .expect(200);
      const { receiver, wheel } = res.body;

      expect(receiver.id).not.toBe(p.id);
      expect(receiver.id).not.toBe(partnerOf.get(p.id));
      expect(receiver.wishes).toHaveLength(3);
      expect(wheel.targetId).toBe(receiver.id);
      expect(wheel.sectors.map((s: Link) => s.id)).toEqual(
        participants.filter((o) => o.id !== p.id).map((o) => o.id),
      );

      const raw = JSON.stringify(res.body);
      for (const token of allTokens) expect(raw).not.toContain(token);
      receivers.push(receiver.id);
    }

    // Cada persona recibe exactamente un regalo.
    expect(new Set(receivers).size).toBe(participants.length);
  });

  describe('ruleta girada (POST /me/reveal)', () => {
    it('sin cabecera Authorization → 401, y el token de admin → 404', async () => {
      const noAuth = await request(http).post('/api/v1/me/reveal').expect(401);
      expectContractError(noAuth.body, 'UNAUTHORIZED');
      const admin = await request(http)
        .post('/api/v1/me/reveal')
        .set(bearer(adminToken))
        .expect(404);
      expectContractError(admin.body, 'NOT_FOUND');
    });

    it('antes de girar, /me/result trae revealed: false', async () => {
      const res = await request(http)
        .get('/api/v1/me/result')
        .set(bearer(participants[2].token))
        .expect(200);
      expect(res.body.revealed).toBe(false);
    });

    it('después del sorteo responde 204 sin cuerpo, y repetirlo también', async () => {
      for (let i = 0; i < 2; i++) {
        await request(http)
          .post('/api/v1/me/reveal')
          .set(bearer(participants[2].token))
          .expect(204)
          .expect((res) => expect(res.text).toBe(''));
      }
      const res = await request(http)
        .get('/api/v1/me/result')
        .set(bearer(participants[2].token))
        .expect(200);
      expect(res.body.revealed).toBe(true);
    });

    it('es idempotente: la hora guardada es la de la primera vez', async () => {
      const prisma = app.get(PrismaClient);
      const before = await prisma.participant.findUniqueOrThrow({
        where: { id: participants[2].id },
        select: { revealedAt: true },
      });
      expect(before.revealedAt).toBeInstanceOf(Date);

      await request(http)
        .post('/api/v1/me/reveal')
        .set(bearer(participants[2].token))
        .expect(204);

      const after = await prisma.participant.findUniqueOrThrow({
        where: { id: participants[2].id },
        select: { revealedAt: true },
      });
      expect(after.revealedAt).toEqual(before.revealedAt);
    });

    it('el admin ve revealed: true solo en quien giró, sin hora, asignaciones ni otros datos', async () => {
      const res = await request(http)
        .get('/api/v1/admin/game')
        .set(bearer(adminToken))
        .expect(200);

      expect(Object.keys(res.body).sort()).toEqual(
        ['canDraw', 'couples', 'game', 'participants'].sort(),
      );
      expect(
        res.body.participants.map((p: { id: string; revealed: boolean }) => [
          p.id,
          p.revealed,
        ]),
      ).toEqual(participants.map((p, i) => [p.id, i === 2]));
      for (const p of res.body.participants) {
        expect(Object.keys(p).sort()).toEqual(
          ['id', 'name', 'revealed', 'token', 'wishesComplete'].sort(),
        );
      }

      const raw = JSON.stringify(res.body);
      expect(raw).not.toMatch(/revealedAt|assignment|receiver|giver|target/i);
      // Ningún otro instante aparte de drawnAt.
      const instants = raw.match(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g) ?? [];
      expect(instants).toEqual([res.body.game.drawnAt]);
    });
  });

  it('los deseos se pueden editar después del sorteo y el resultado los lee en vivo', async () => {
    const giver = await request(http)
      .get('/api/v1/me/result')
      .set(bearer(participants[0].token))
      .expect(200);
    const receiver = participants.find((p) => p.id === giver.body.receiver.id)!;

    await request(http)
      .put('/api/v1/me/wishes')
      .set(bearer(receiver.token))
      .send({ wishes: [{ text: 'Cambié de idea' }] })
      .expect(200);

    const again = await request(http)
      .get('/api/v1/me/result')
      .set(bearer(participants[0].token))
      .expect(200);
    expect(
      again.body.receiver.wishes.map((w: { text: string }) => w.text),
    ).toEqual(['Cambié de idea']);
  });

  describe('token', () => {
    it.each(['/api/v1/me', '/api/v1/admin/game'])(
      '%s sin cabecera Authorization → 401 UNAUTHORIZED',
      async (path) => {
        const res = await request(http).get(path).expect(401);
        expectContractError(res.body, 'UNAUTHORIZED');
      },
    );

    it('cabecera mal formada → 401 UNAUTHORIZED', async () => {
      const res = await request(http)
        .get('/api/v1/me')
        .set('Authorization', `Token ${participants[0].token}`)
        .expect(401);
      expectContractError(res.body, 'UNAUTHORIZED');
    });

    it.each(['/api/v1/me', '/api/v1/admin/game'])(
      '%s con un token inventado → 404 NOT_FOUND',
      async (path) => {
        const invented = randomBytes(16).toString('base64url');
        const res = await request(http)
          .get(path)
          .set(bearer(invented))
          .expect(404);
        expectContractError(res.body, 'NOT_FOUND');
      },
    );

    it('el token de un participante en /admin → 404 NOT_FOUND (igual que uno inventado)', async () => {
      const invented = await request(http)
        .get('/api/v1/admin/game')
        .set(bearer(randomBytes(16).toString('base64url')));
      const res = await request(http)
        .get('/api/v1/admin/game')
        .set(bearer(participants[0].token))
        .expect(404);
      expect(res.body).toEqual(invented.body);
    });

    it('el token de admin en /me → 404 NOT_FOUND', async () => {
      const res = await request(http)
        .get('/api/v1/me')
        .set(bearer(adminToken))
        .expect(404);
      expectContractError(res.body, 'NOT_FOUND');
    });
  });

  describe('validación', () => {
    it('cuerpo con forma inválida → 400 VALIDATION_ERROR con los campos', async () => {
      const res = await request(http)
        .post('/api/v1/games')
        .send({
          ...newGameBody,
          participants: [{ name: 42 }],
          budget: undefined,
        })
        .expect(400);
      expect(res.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: expect.any(String),
          details: {
            fields: expect.arrayContaining([
              { path: 'budget', message: expect.any(String) },
              { path: 'participants.0.name', message: expect.any(String) },
            ]),
          },
        },
      });
    });

    it('JSON roto → 400 VALIDATION_ERROR', async () => {
      const res = await request(http)
        .post('/api/v1/games')
        .set('Content-Type', 'application/json')
        .send('{"eventName": ')
        .expect(400);
      expectContractError(res.body, 'VALIDATION_ERROR');
    });

    it('sin token, la falta de cabecera gana a la validación del cuerpo (401)', async () => {
      await request(http)
        .put('/api/v1/me/wishes')
        .send({ wishes: 'x' })
        .expect(401);
    });

    it('regla de negocio → 422 PARTICIPANT_COUNT_OUT_OF_RANGE con details', async () => {
      const res = await request(http)
        .post('/api/v1/games')
        .send({
          ...newGameBody,
          participants: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
          couples: [[0, 1]],
        })
        .expect(422);
      expect(res.body).toEqual({
        error: {
          code: 'PARTICIPANT_COUNT_OUT_OF_RANGE',
          message: 'El juego necesita entre 4 y 20 participantes.',
          details: { min: 4, max: 20, actual: 3 },
        },
      });
    });
  });
});
