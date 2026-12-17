import { TestBed } from '@angular/core/testing';
import { ApiError } from './api-error';
import { CreateGameStore } from './create-game.store';
import { GameApi } from './game-api';
import { FakeGameApi } from './testing/fake-game-api';

describe('CreateGameStore', () => {
  let api: FakeGameApi;
  let store: CreateGameStore;
  const details = {
    eventName: ' Navidad 2026 ',
    eventDate: '2026-12-24',
    budget: '20 lucas',
    message: '',
  };

  beforeEach(() => {
    api = new FakeGameApi();
    TestBed.configureTestingModule({
      providers: [CreateGameStore, { provide: GameApi, useValue: api }],
    });
    store = TestBed.inject(CreateGameStore);
  });

  const keyOf = (name: string) => store.people().find((p) => p.name === name)!.key;

  it('agrega nombres limpios y rechaza vacíos y duplicados', () => {
    expect(store.addPerson('  Marco  ')).toBeNull();
    expect(store.addPerson('   ')).toBe('Escribe un nombre.');
    expect(store.addPerson('marco')).toContain('ya está en la lista');
    expect(store.people().map((p) => p.name)).toEqual(['Marco']);
  });

  it('no deja pasar de 20 personas', () => {
    for (let i = 1; i <= 20; i++) store.addPerson(`P${i}`);
    expect(store.isFull()).toBe(true);
    expect(store.addPerson('Otro')).toContain('20');
  });

  it('el mínimo es 3, y sube a 4 al marcar una pareja', () => {
    ['Marco', 'Ana', 'Luis'].forEach((n) => store.addPerson(n));
    expect(store.hasEnoughPeople()).toBe(true);

    store.setPartner(keyOf('Marco'), keyOf('Ana'));
    expect(store.minRequired()).toBe(4);
    expect(store.missing()).toBe(1);
    expect(store.hasEnoughPeople()).toBe(false);
  });

  it('cada persona tiene como máximo una pareja', () => {
    ['Marco', 'Ana', 'Luis', 'Rosa'].forEach((n) => store.addPerson(n));
    store.setPartner(keyOf('Marco'), keyOf('Ana'));
    store.setPartner(keyOf('Luis'), keyOf('Ana'));

    expect(store.partnerOf(keyOf('Ana'))).toBe(keyOf('Luis'));
    expect(store.partnerOf(keyOf('Marco'))).toBeNull();
  });

  it('al quitar a alguien se deshace su pareja', () => {
    ['Marco', 'Ana', 'Luis', 'Rosa'].forEach((n) => store.addPerson(n));
    store.setPartner(keyOf('Marco'), keyOf('Ana'));
    store.removePerson(keyOf('Ana'));
    expect(store.couples()).toEqual([]);
  });

  it('al crear manda las parejas como índices, aunque se haya quitado a alguien antes', async () => {
    ['Marco', 'Pepe', 'Ana', 'Luis', 'Rosa'].forEach((n) => store.addPerson(n));
    store.removePerson(keyOf('Pepe'));
    store.setPartner(keyOf('Luis'), keyOf('Rosa'));

    const adminToken = await store.create(details);

    expect(adminToken).toBe('admin-token');
    const input = api.calls[0].args[0] as {
      participants: unknown;
      couples: unknown;
      eventName: string;
    };
    expect(input.participants).toEqual([
      { name: 'Marco' },
      { name: 'Ana' },
      { name: 'Luis' },
      { name: 'Rosa' },
    ]);
    expect(input.couples).toEqual([[2, 3]]);
    expect(input.eventName).toBe('Navidad 2026');
  });

  it('si la API rechaza, guarda su mensaje en español', async () => {
    api.failNext = new ApiError(
      422,
      'DUPLICATE_PARTICIPANT_NAME',
      'El nombre "Ana" está repetido.',
    );
    expect(await store.create(details)).toBeNull();
    expect(store.error()).toBe('El nombre "Ana" está repetido.');
    expect(store.saving()).toBe(false);
  });
});
