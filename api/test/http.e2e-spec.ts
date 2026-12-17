import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createE2eApp, truncateAll } from './e2e/e2e-app.js';

const WEB = 'http://localhost:4300';

describe('HTTP transversal: health, CORS, rutas (e2e)', () => {
  let app: INestApplication;
  let http: App;

  beforeAll(async () => {
    app = await createE2eApp();
    http = app.getHttpServer() as App;
    await truncateAll(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health responde ok', async () => {
    await request(http).get('/api/v1/health').expect(200, { status: 'ok' });
  });

  it('una ruta inexistente → 404 NOT_FOUND con la forma del contrato', async () => {
    const res = await request(http).get('/api/v1/nada').expect(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    });
  });

  it('el prefijo es obligatorio: /games sin /api/v1 no existe', async () => {
    await request(http).post('/games').send({}).expect(404);
  });

  it('preflight desde el origen permitido: permite Authorization y los 4 métodos', async () => {
    const res = await request(http)
      .options('/api/v1/admin/game/draw')
      .set('Origin', WEB)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type')
      .expect(204);
    expect(res.headers['access-control-allow-origin']).toBe(WEB);
    expect(res.headers['access-control-allow-headers']).toMatch(
      /Authorization/i,
    );
    expect(res.headers['access-control-allow-methods']).toBe(
      'GET,POST,PUT,DELETE',
    );
  });

  it('una petición real desde el origen permitido lleva Access-Control-Allow-Origin', async () => {
    const res = await request(http)
      .get('/api/v1/me')
      .set('Origin', WEB)
      .expect(401);
    expect(res.headers['access-control-allow-origin']).toBe(WEB);
  });

  it('un origen no permitido no recibe cabeceras CORS', async () => {
    const res = await request(http)
      .options('/api/v1/games')
      .set('Origin', 'https://malicioso.example')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('Rate limit (e2e)', () => {
  let app: INestApplication;
  let http: App;
  const previous = process.env.RATE_LIMIT_PER_MINUTE;

  beforeAll(async () => {
    process.env.RATE_LIMIT_PER_MINUTE = '3';
    app = await createE2eApp();
    http = app.getHttpServer() as App;
  });

  afterAll(async () => {
    await app.close();
    process.env.RATE_LIMIT_PER_MINUTE = previous;
  });

  it('pasado el límite por IP responde 429 RATE_LIMITED; otra IP (vía proxy) sigue pasando', async () => {
    const fromIp = (ip: string) =>
      request(http).get('/api/v1/me').set('X-Forwarded-For', ip);

    for (let i = 0; i < 3; i++) await fromIp('203.0.113.7').expect(401);
    const limited = await fromIp('203.0.113.7').expect(429);
    expect(limited.body).toEqual({
      error: { code: 'RATE_LIMITED', message: expect.any(String) },
    });

    // trust proxy: la IP real sale de X-Forwarded-For, no del proxy.
    await fromIp('198.51.100.20').expect(401);
  });

  it('el health check no cuenta para el límite', async () => {
    for (let i = 0; i < 5; i++) {
      await request(http)
        .get('/api/v1/health')
        .set('X-Forwarded-For', '203.0.113.99')
        .expect(200);
    }
  });
});
