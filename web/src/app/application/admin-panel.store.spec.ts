import { TestBed } from '@angular/core/testing';
import { AdminPanelStore } from './admin-panel.store';
import { ApiError } from './api-error';
import { GameApi } from './game-api';
import { FakeGameApi } from './testing/fake-game-api';

describe('AdminPanelStore', () => {
  let api: FakeGameApi;
  let store: AdminPanelStore;

  beforeEach(() => {
    api = new FakeGameApi();
    TestBed.configureTestingModule({
      providers: [AdminPanelStore, { provide: GameApi, useValue: api }],
    });
    store = TestBed.inject(AdminPanelStore);
  });

  it('carga el panel con el adminToken', async () => {
    await store.load('admin-token');
    expect(store.state()).toBe('ready');
    expect(store.view()?.participants).toHaveLength(3);
    expect(store.completedCount()).toBe(3);
    expect(store.canDraw()).toBe(true);
  });

  it('un token que no existe muestra "Este link no es válido"', async () => {
    await store.load('otro-token');
    expect(store.state()).toBe('invalid-link');
    expect(store.error()).toBe('Este link no es válido');
  });

  it('un error que no es 404 muestra el mensaje de la API', async () => {
    api.failNext = new ApiError(429, 'RATE_LIMITED', 'Demasiadas peticiones.');
    await store.load('admin-token');
    expect(store.state()).toBe('error');
    expect(store.error()).toBe('Demasiadas peticiones.');
  });

  it('al agregar a alguien vuelve a pedir el panel (canDraw viene del back)', async () => {
    await store.load('admin-token');
    expect(await store.addParticipant(' Rosa ')).toBe(true);

    expect(api.calls.map((c) => c.method)).toEqual([
      'getAdminGame',
      'addParticipant',
      'getAdminGame',
    ]);
    expect(api.calls[1].args).toEqual(['Rosa']);
    expect(store.view()?.participants.map((p) => p.name)).toContain('Rosa');
    expect(store.canDraw()).toBe(false);
  });

  it('al quitar a alguien, desaparece del panel', async () => {
    await store.load('admin-token');
    await store.removeParticipant('id-luis');
    expect(store.view()?.participants.map((p) => p.id)).toEqual(['id-marco', 'id-ana']);
  });

  it('editar una pareja manda todas las parejas, con máximo una por persona', async () => {
    api.couples = [['id-marco', 'id-ana']];
    await store.load('admin-token');

    await store.setPartner('id-luis', 'id-ana');

    const sent = api.calls.at(-1)!;
    expect(sent.method).toBe('replaceCouples');
    expect(sent.args[0]).toEqual([['id-luis', 'id-ana']]);
    expect(store.partnerOf('id-ana')).toBe('id-luis');
    expect(store.partnerOf('id-marco')).toBeNull();
  });

  it('sortear deja el juego en "drawn" y sin asignaciones a la vista', async () => {
    await store.load('admin-token');
    expect(await store.draw()).toBe(true);
    expect(store.isDrawn()).toBe(true);
    expect(store.canDraw()).toBe(false);
    expect(Object.keys(store.view()!)).toEqual(['game', 'participants', 'couples', 'canDraw']);
  });

  it('después del sorteo cuenta cuántos ya giraron, sin exponer a quién le tocó', async () => {
    await store.load('admin-token');
    await store.draw();
    expect(store.revealedCount()).toBe(0);

    await api.markRevealed('t-ana');
    expect(await store.refresh()).toBe(true);
    expect(store.revealedCount()).toBe(1);
    expect(store.view()?.participants.map((p) => p.revealed)).toEqual([false, true, false]);
    expect(api.calls.at(-1)).toEqual({ method: 'getAdminGame', token: 'admin-token', args: [] });
  });

  it('actualizar no pasa por "Cargando…": el panel sigue a la vista', async () => {
    await store.load('admin-token');
    const pending = store.refresh();
    expect(store.state()).toBe('ready');
    expect(store.busy()).toBe(true);
    await pending;
    expect(store.busy()).toBe(false);
  });

  it('si una acción falla, muestra el mensaje y no cambia el panel', async () => {
    await store.load('admin-token');
    const before = store.view();
    api.failNext = new ApiError(409, 'GAME_ALREADY_DRAWN', 'El juego ya fue sorteado.');

    expect(await store.addParticipant('Rosa')).toBe(false);
    expect(store.error()).toBe('El juego ya fue sorteado.');
    expect(store.view()).toBe(before);
    expect(store.busy()).toBe(false);
  });
});
