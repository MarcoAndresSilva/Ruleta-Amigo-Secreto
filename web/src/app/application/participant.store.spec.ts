import { TestBed } from '@angular/core/testing';
import { ApiError } from './api-error';
import { GameApi } from './game-api';
import { ParticipantStore } from './participant.store';
import { FakeGameApi } from './testing/fake-game-api';

describe('ParticipantStore', () => {
  let api: FakeGameApi;
  let store: ParticipantStore;

  beforeEach(async () => {
    api = new FakeGameApi();
    TestBed.configureTestingModule({
      providers: [ParticipantStore, { provide: GameApi, useValue: api }],
    });
    store = TestBed.inject(ParticipantStore);
    await store.load('t-marco');
  });

  const texts = () => store.wishes().map((w) => w.text);

  it('carga nombre, evento y deseos guardados', () => {
    expect(store.state()).toBe('ready');
    expect(store.meId()).toBe('id-marco');
    expect(store.name()).toBe('Marco');
    expect(store.game()?.eventName).toBe('Navidad 2026');
    expect(texts()).toEqual(['Un libro']);
  });

  it('un link inválido muestra "Este link no es válido"', async () => {
    await store.load('no-existe');
    expect(store.state()).toBe('invalid-link');
    expect(store.error()).toBe('Este link no es válido');
  });

  it('agregar un deseo manda la lista completa con el token', async () => {
    await store.addWish('  Calcetines ');
    const call = api.calls.at(-1)!;
    expect(call).toEqual({
      method: 'saveWishes',
      token: 't-marco',
      args: [['Un libro', 'Calcetines']],
    });
    expect(texts()).toEqual(['Un libro', 'Calcetines']);
  });

  it('con 3 deseos queda completo y no deja agregar un cuarto', async () => {
    await store.addWish('Dos');
    await store.addWish('Tres');
    expect(store.isComplete()).toBe(true);

    const callsBefore = api.calls.length;
    expect(await store.addWish('Cuatro')).toBe(false);
    expect(api.calls.length).toBe(callsBefore);
  });

  it('edita y quita por posición', async () => {
    await store.addWish('Dos');
    await store.editWish(0, 'Un libro de cocina');
    expect(texts()).toEqual(['Un libro de cocina', 'Dos']);
    await store.removeWish(0);
    expect(texts()).toEqual(['Dos']);
  });

  it('no manda deseos vacíos ni demasiado largos', async () => {
    const callsBefore = api.calls.length;
    expect(await store.addWish('   ')).toBe(false);
    expect(store.error()).toContain('Escribe tu deseo');
    expect(await store.addWish('x'.repeat(121))).toBe(false);
    expect(store.error()).toContain('120');
    expect(api.calls.length).toBe(callsBefore);
  });

  it('si la API falla, conserva lo guardado y muestra su mensaje', async () => {
    api.failNext = new ApiError(422, 'INVALID_WISHES', 'El deseo 2 está vacío.');
    expect(await store.addWish('Dos')).toBe(false);
    expect(store.error()).toBe('El deseo 2 está vacío.');
    expect(texts()).toEqual(['Un libro']);
  });

  it('sabe si el juego ya se sorteó', async () => {
    api.game = { ...api.game, status: 'drawn', drawnAt: '2026-12-20T18:30:00.000Z' };
    await store.load('t-marco');
    expect(store.isDrawn()).toBe(true);
  });
});
