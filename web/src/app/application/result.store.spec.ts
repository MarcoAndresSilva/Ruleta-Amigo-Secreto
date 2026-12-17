import { TestBed } from '@angular/core/testing';
import { ApiError } from './api-error';
import { GameApi } from './game-api';
import { ResultStore } from './result.store';
import { SpinMemory } from './spin-memory';
import { FakeGameApi } from './testing/fake-game-api';
import { InMemorySpinMemory } from './testing/in-memory-spin-memory';

/** Deja terminar las promesas pendientes (el aviso silencioso no se espera desde `load`). */
const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('ResultStore', () => {
  let api: FakeGameApi;
  let memory: InMemorySpinMemory;
  let store: ResultStore;

  beforeEach(() => {
    api = new FakeGameApi();
    api.game = { ...api.game, status: 'drawn', drawnAt: '2026-12-20T18:30:00.000Z' };
    api.wishesByToken.set('t-ana', ['Una taza', 'Un puzzle', 'Chocolates']);
    memory = new InMemorySpinMemory();
    TestBed.configureTestingModule({
      providers: [
        ResultStore,
        { provide: GameApi, useValue: api },
        { provide: SpinMemory, useValue: memory },
      ],
    });
    store = TestBed.inject(ResultStore);
  });

  it('carga el resultado con el token y muestra la ruleta si nunca giró', async () => {
    await store.load('t-marco', 'id-marco');
    expect(api.calls.at(-1)).toEqual({ method: 'getMyResult', token: 't-marco', args: [] });
    expect(store.state()).toBe('ready');
    expect(store.result()?.receiver.name).toBe('Ana');
    expect(store.result()?.wheel.targetId).toBe('id-ana');
    expect(store.view()).toBe('wheel');
    expect(store.result()?.revealed).toBe(false);
  });

  it('al detenerse la ruleta lo recuerda por id público; al tocar la capa pasa a la lista', async () => {
    await store.load('t-marco', 'id-marco');
    store.spinStopped();
    expect([...memory.spun]).toEqual(['id-marco']);
    expect(store.view()).toBe('wheel');

    store.openList();
    expect(store.view()).toBe('list');
    expect(store.fromSpin()).toBe(true);
  });

  it('si ya giró en este dispositivo, va directo a la lista', async () => {
    memory.markSpun('id-marco');
    await store.load('t-marco', 'id-marco');
    expect(store.view()).toBe('list');
    expect(store.fromSpin()).toBe(false);
  });

  it('"ver la ruleta otra vez" vuelve a la ruleta sin olvidar que ya giró', async () => {
    memory.markSpun('id-marco');
    await store.load('t-marco', 'id-marco');
    store.replay();
    expect(store.view()).toBe('wheel');
    expect(memory.hasSpun('id-marco')).toBe(true);
  });

  it('los deseos se leen de nuevo en cada carga (en vivo)', async () => {
    await store.load('t-marco', 'id-marco');
    api.wishesByToken.set('t-ana', ['Un libro']);
    await store.load('t-marco', 'id-marco');
    expect(store.result()?.receiver.wishes.map((w) => w.text)).toEqual(['Un libro']);
  });

  it('al detenerse la ruleta avisa a la API con el token (POST /me/reveal)', async () => {
    await store.load('t-marco', 'id-marco');
    await store.spinStopped();
    expect(api.calls.at(-1)).toEqual({ method: 'markRevealed', token: 't-marco', args: [] });
    expect(api.participants[0].revealed).toBe(true);
    expect(store.result()?.revealed).toBe(true);
  });

  it('si el aviso falla, no muestra error ni cambia lo que se ve', async () => {
    await store.load('t-marco', 'id-marco');
    api.failNext = new ApiError(0, 'NETWORK', 'Sin conexión.');
    await store.spinStopped();
    expect(store.state()).toBe('ready');
    expect(store.error()).toBeNull();
    expect(store.result()?.receiver.name).toBe('Ana');
    expect(memory.hasSpun('id-marco')).toBe(true);
  });

  it('si giró en este dispositivo pero la API no lo sabe, reintenta el aviso al cargar', async () => {
    memory.markSpun('id-marco');
    await store.load('t-marco', 'id-marco');
    await flush(); // el aviso corre en segundo plano
    expect(api.calls.map((c) => c.method)).toEqual(['getMyResult', 'markRevealed']);
    expect(api.participants[0].revealed).toBe(true);
    expect(store.result()?.revealed).toBe(true);
  });

  it('si la API ya sabe que giró, no vuelve a avisar', async () => {
    memory.markSpun('id-marco');
    api.participants[0] = { ...api.participants[0], revealed: true };
    await store.load('t-marco', 'id-marco');
    await flush();
    expect(api.calls.map((c) => c.method)).toEqual(['getMyResult']);
  });

  it('si nunca giró, cargar no avisa nada', async () => {
    await store.load('t-marco', 'id-marco');
    await flush();
    expect(api.calls.map((c) => c.method)).toEqual(['getMyResult']);
  });

  it('si la API falla, queda en error con su mensaje', async () => {
    api.failNext = new ApiError(409, 'GAME_NOT_DRAWN', 'Todavía no se sortea.');
    await store.load('t-marco', 'id-marco');
    expect(store.state()).toBe('error');
    expect(store.error()).toBe('Todavía no se sortea.');
  });
});
