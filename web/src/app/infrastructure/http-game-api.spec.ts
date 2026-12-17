import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiError } from '../application/api-error';
import { GameApi } from '../application/game-api';
import { API_BASE_URL } from './api-base-url';
import { HttpGameApi } from './http-game-api';

describe('HttpGameApi', () => {
  const base = 'http://api.test/api/v1';
  const token = 'Zk3-secreto_123';
  let api: GameApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: base },
        { provide: GameApi, useClass: HttpGameApi },
      ],
    });
    api = TestBed.inject(GameApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Espera la request, revisa que el token vaya en la cabecera y nunca en la URL. */
  function expectAuthorized(method: string, path: string) {
    const req = http.expectOne((r) => r.method === method && r.url === `${base}${path}`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(req.request.urlWithParams).not.toContain(token);
    return req;
  }

  it('GET /me manda el token del participante en Authorization', async () => {
    const result = api.getMe(token);
    expectAuthorized('GET', '/me').flush({ me: { id: 'u1', name: 'Mamá' } });
    expect((await result).me.name).toBe('Mamá');
  });

  it('PUT /me/wishes manda la lista completa como { wishes: [{ text }] }', async () => {
    const result = api.saveWishes(token, ['Un libro', 'Calcetines']);
    const req = expectAuthorized('PUT', '/me/wishes');
    expect(req.request.body).toEqual({ wishes: [{ text: 'Un libro' }, { text: 'Calcetines' }] });
    req.flush({ wishes: [], wishesComplete: false });
    await result;
  });

  it('GET /me/result manda el token en Authorization y devuelve la ruleta tal cual', async () => {
    const result = api.getMyResult(token);
    expectAuthorized('GET', '/me/result').flush({
      revealed: false,
      receiver: { id: 'b3', name: 'Luis', wishes: [{ id: 'w1', text: 'Una taza' }] },
      game: { eventName: 'Navidad', eventDate: '2026-12-24', budget: '20 lucas', message: '' },
      wheel: { sectors: [{ id: 'b3', name: 'Luis' }], targetId: 'b3' },
    });
    const view = await result;
    expect(view.receiver.name).toBe('Luis');
    expect(view.wheel.targetId).toBe('b3');
    expect(view.revealed).toBe(false);
  });

  it('POST /me/reveal va sin cuerpo, con el token solo en la cabecera, y acepta el 204', async () => {
    const result = api.markRevealed(token);
    const req = expectAuthorized('POST', '/me/reveal');
    expect(req.request.body).toBeNull();
    req.flush(null, { status: 204, statusText: 'No Content' });
    await expect(result).resolves.toBeUndefined();
  });

  it('POST /me/reveal antes del sorteo se rechaza con ApiError GAME_NOT_DRAWN', async () => {
    const result = api.markRevealed(token);
    expectAuthorized('POST', '/me/reveal').flush(
      { error: { code: 'GAME_NOT_DRAWN', message: 'Todavía no se sortea.' } },
      { status: 409, statusText: 'Conflict' },
    );
    await expect(result).rejects.toMatchObject({ status: 409, code: 'GAME_NOT_DRAWN' });
  });

  it('todas las rutas de admin usan la cabecera y no ponen el token en la URL', async () => {
    const calls = [
      { run: () => api.getAdminGame(token), method: 'GET', path: '/admin/game', body: {} },
      {
        run: () => api.addParticipant(token, 'Rosa'),
        method: 'POST',
        path: '/admin/game/participants',
        body: {},
      },
      {
        run: () => api.removeParticipant(token, 'p-1'),
        method: 'DELETE',
        path: '/admin/game/participants/p-1',
        body: null,
      },
      {
        run: () => api.replaceCouples(token, [['a', 'b']]),
        method: 'PUT',
        path: '/admin/game/couples',
        body: {},
      },
      { run: () => api.draw(token), method: 'POST', path: '/admin/game/draw', body: {} },
    ];
    for (const call of calls) {
      const result = call.run();
      expectAuthorized(call.method, call.path).flush(call.body);
      await result;
    }
  });

  it('POST /games no lleva cabecera Authorization', async () => {
    const result = api.createGame({
      eventName: 'Navidad',
      eventDate: '2026-12-24',
      budget: '20 lucas',
      message: '',
      participants: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
      couples: [],
    });
    const req = http.expectOne(`${base}/games`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ adminToken: 'x' });
    await result;
  });

  it('traduce el error de la API a ApiError con su mensaje en español', async () => {
    const result = api.getMe(token);
    expectAuthorized('GET', '/me').flush(
      { error: { code: 'NOT_FOUND', message: 'No encontrado.' } },
      { status: 404, statusText: 'Not Found' },
    );
    const error = await result.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'No encontrado.' });
  });

  it('sin conexión, entrega un mensaje entendible', async () => {
    const result = api.getMe(token);
    expectAuthorized('GET', '/me').error(new ProgressEvent('error'), { status: 0 });
    await expect(result).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
