import {
  DrawFailedError,
  DuplicateParticipantNameError,
  GameAlreadyDrawnError,
  GameNotDrawnError,
  InvalidCoupleError,
  InvalidGameDetailsError,
  ParticipantCountOutOfRangeError,
  ParticipantNotFoundError,
  WishesIncompleteError,
} from '../errors/game-errors.js';
import {
  createGame,
  newParticipant,
  participants,
  pid,
  readyGame,
  threeWishes,
  validDetails,
  wishIdSequence,
} from '../testing/game-fixtures.js';
import { scriptedRandom, seededRandom } from '../testing/random-fakes.js';
import { Game } from './game.js';
import { AccessToken, GameId } from './ids.js';

const now = new Date('2026-12-20T18:30:00.000Z');

function expectCountError(fn: () => unknown, details: object): void {
  try {
    fn();
    expect.unreachable();
  } catch (error) {
    expect(error).toBeInstanceOf(ParticipantCountOutOfRangeError);
    expect((error as ParticipantCountOutOfRangeError).details).toEqual(details);
  }
}

describe('Game', () => {
  describe('create', () => {
    it('crea un juego abierto con participantes en orden de alta', () => {
      const game = createGame(3);
      expect(game.status).toBe('open');
      expect(game.drawnAt).toBeNull();
      expect(game.participants.map((p) => p.id)).toEqual([
        pid(1),
        pid(2),
        pid(3),
      ]);
    });

    it('rechaza menos de 3 participantes', () => {
      expectCountError(() => createGame(2), { min: 3, max: 20, actual: 2 });
    });

    it('rechaza más de 20 participantes', () => {
      expectCountError(() => createGame(21), { min: 3, max: 20, actual: 21 });
    });

    it('3 personas con una pareja da error (el mínimo sube a 4)', () => {
      expectCountError(() => createGame(3, [[pid(1), pid(2)]]), {
        min: 4,
        max: 20,
        actual: 3,
      });
    });

    it('4 personas con una pareja es válido', () => {
      const game = createGame(4, [[pid(1), pid(2)]]);
      expect(game.couples.areCouple(pid(1), pid(2))).toBe(true);
    });

    it('rechaza nombres duplicados sin importar mayúsculas ni espacios', () => {
      expect(() =>
        Game.create({
          id: GameId('g'),
          adminToken: AccessToken('a'),
          details: validDetails,
          participants: [
            newParticipant(1, 'Ana'),
            newParticipant(2, '  ANA '),
            newParticipant(3),
          ],
          couples: [],
        }),
      ).toThrow(DuplicateParticipantNameError);
    });

    it('rechaza parejas con personas que no están en el juego', () => {
      expect(() => createGame(4, [[pid(1), pid(99)]])).toThrow(
        ParticipantNotFoundError,
      );
    });

    it('rechaza una persona en dos parejas', () => {
      expect(() =>
        createGame(5, [
          [pid(1), pid(2)],
          [pid(2), pid(3)],
        ]),
      ).toThrow(InvalidCoupleError);
    });

    it.each([
      ['eventName', { eventName: '' }],
      ['eventDate', { eventDate: '2026-02-30' }],
      ['eventDate', { eventDate: '24-12-2026' }],
      ['budget', { budget: 'x'.repeat(61) }],
      ['message', { message: 'x'.repeat(501) }],
    ])('rechaza datos del evento inválidos (%s)', (field, override) => {
      try {
        Game.create({
          id: GameId('g'),
          adminToken: AccessToken('a'),
          details: { ...validDetails, ...override },
          participants: participants(3),
          couples: [],
        });
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(InvalidGameDetailsError);
        expect((error as InvalidGameDetailsError).details).toEqual({ field });
      }
    });

    it('acepta el 29 de febrero de un año bisiesto y un mensaje vacío', () => {
      const game = Game.create({
        id: GameId('g'),
        adminToken: AccessToken('a'),
        details: { ...validDetails, eventDate: '2028-02-29', message: '' },
        participants: participants(3),
        couples: [],
      });
      expect(game.details.eventDate).toBe('2028-02-29');
    });
  });

  describe('editar antes del sorteo', () => {
    it('agrega un participante sin cambiar a los demás', () => {
      const game = createGame(3);
      game.addParticipant(newParticipant(4));
      expect(game.participants.map((p) => p.token)).toEqual([
        't-1',
        't-2',
        't-3',
        't-4',
      ]);
    });

    it('no deja pasar de 20 participantes', () => {
      const game = createGame(20);
      expectCountError(() => game.addParticipant(newParticipant(21)), {
        min: 3,
        max: 20,
        actual: 21,
      });
      expect(game.participants).toHaveLength(20);
    });

    it('no agrega un nombre duplicado', () => {
      const game = createGame(3);
      expect(() => game.addParticipant(newParticipant(4, 'persona 1'))).toThrow(
        DuplicateParticipantNameError,
      );
    });

    it('quitar a alguien deshace su pareja', () => {
      const game = createGame(5, [
        [pid(1), pid(2)],
        [pid(3), pid(4)],
      ]);
      game.removeParticipant(pid(1));
      expect(game.participants.map((p) => p.id)).not.toContain(pid(1));
      expect(game.couples.partnerOf(pid(2))).toBeNull();
      expect(game.couples.toPairs()).toEqual([[pid(3), pid(4)]]);
    });

    it('quitar a alguien y quedar bajo el mínimo da error y no cambia nada', () => {
      const game = createGame(3);
      expectCountError(() => game.removeParticipant(pid(1)), {
        min: 3,
        max: 20,
        actual: 2,
      });
      expect(game.participants).toHaveLength(3);
    });

    it('el mínimo se calcula después de deshacer la pareja', () => {
      // 4 personas con dos parejas: al quitar a p1, su pareja se deshace pero
      // queda (p3, p4), así que el mínimo sigue siendo 4.
      const game = createGame(4, [
        [pid(1), pid(2)],
        [pid(3), pid(4)],
      ]);
      expectCountError(() => game.removeParticipant(pid(1)), {
        min: 4,
        max: 20,
        actual: 3,
      });

      // Con una sola pareja, al deshacerla el mínimo vuelve a 3.
      const single = createGame(4, [[pid(1), pid(2)]]);
      single.removeParticipant(pid(1));
      expect(single.participants).toHaveLength(3);
      expect(single.couples.isEmpty()).toBe(true);
    });

    it('quitar a alguien que no está da PARTICIPANT_NOT_FOUND', () => {
      expect(() => createGame(3).removeParticipant(pid(99))).toThrow(
        ParticipantNotFoundError,
      );
    });

    it('setCouples reemplaza todas las parejas y [] las borra', () => {
      const game = createGame(4, [[pid(1), pid(2)]]);
      game.setCouples([[pid(1), pid(3)]]);
      expect(game.couples.toPairs()).toEqual([[pid(1), pid(3)]]);
      game.setCouples([]);
      expect(game.couples.isEmpty()).toBe(true);
    });

    it('setCouples con 3 personas da error y no cambia nada', () => {
      const game = createGame(3);
      expectCountError(() => game.setCouples([[pid(1), pid(2)]]), {
        min: 4,
        max: 20,
        actual: 3,
      });
      expect(game.couples.isEmpty()).toBe(true);
    });
  });

  describe('deseos', () => {
    it('guarda deseos de a poco', () => {
      const game = createGame(3);
      const p = game.saveWishes(pid(1), [{ text: 'Libro' }], wishIdSequence());
      expect(p.wishes.count).toBe(1);
      expect(p.hasCompleteWishes()).toBe(false);
    });

    it('saveWishes de alguien que no está da PARTICIPANT_NOT_FOUND', () => {
      expect(() =>
        createGame(3).saveWishes(pid(99), [], wishIdSequence()),
      ).toThrow(ParticipantNotFoundError);
    });
  });

  describe('draw', () => {
    it('con deseos incompletos no se sortea e informa quiénes faltan', () => {
      const game = createGame(3);
      game.saveWishes(pid(1), threeWishes(), wishIdSequence());
      try {
        game.draw(seededRandom(1), now);
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(WishesIncompleteError);
        expect((error as WishesIncompleteError).details).toEqual({
          pendingParticipantIds: [pid(2), pid(3)],
        });
      }
      expect(game.status).toBe('open');
      expect(game.canDraw()).toBe(false);
    });

    it('sortea, marca la fecha y cada uno recibe a otra persona que no es su pareja', () => {
      const game = readyGame(6, [
        [pid(1), pid(2)],
        [pid(3), pid(4)],
      ]);
      expect(game.canDraw()).toBe(true);

      game.draw(seededRandom(7), now);

      expect(game.status).toBe('drawn');
      expect(game.drawnAt).toEqual(now);
      expect(game.canDraw()).toBe(false);
      const receivers = game.participants.map(
        (p) => game.resultFor(p.id).receiver.id,
      );
      expect(new Set(receivers).size).toBe(6);
      game.participants.forEach((p, i) => {
        expect(receivers[i]).not.toBe(p.id);
        expect(game.couples.areCouple(p.id, receivers[i])).toBe(false);
      });
    });

    it('no se sortea dos veces', () => {
      const game = readyGame(3);
      game.draw(seededRandom(1), now);
      const before = game.resultFor(pid(1)).receiver.id;
      expect(() => game.draw(seededRandom(2), now)).toThrow(
        GameAlreadyDrawnError,
      );
      expect(game.resultFor(pid(1)).receiver.id).toBe(before);
    });

    it('si el sorteo falla, el juego sigue abierto', () => {
      // 4 personas con dos parejas: randomInt siempre 0 da un ciclo inválido.
      const game = readyGame(4, [
        [pid(1), pid(2)],
        [pid(3), pid(4)],
      ]);
      expect(() => game.draw(scriptedRandom([0]), now)).toThrow(
        DrawFailedError,
      );
      expect(game.status).toBe('open');
    });
  });

  describe('después del sorteo', () => {
    function drawnGame(): Game {
      const game = readyGame(4);
      game.draw(seededRandom(3), now);
      return game;
    }

    it('no se agrega a nadie', () => {
      expect(() => drawnGame().addParticipant(newParticipant(5))).toThrow(
        GameAlreadyDrawnError,
      );
    });

    it('no se quita a nadie', () => {
      expect(() => drawnGame().removeParticipant(pid(1))).toThrow(
        GameAlreadyDrawnError,
      );
    });

    it('no se cambian las parejas', () => {
      expect(() => drawnGame().setCouples([[pid(1), pid(2)]])).toThrow(
        GameAlreadyDrawnError,
      );
    });

    it('sí se guardan deseos, conservando los ids por posición', () => {
      const game = drawnGame();
      const before = game.participant(pid(1)).wishes.items.map((w) => w.id);
      game.saveWishes(
        pid(1),
        [{ text: 'Otro libro' }, { text: 'Una taza' }, { text: 'Chocolates' }],
        wishIdSequence('nuevo'),
      );
      const after = game.participant(pid(1)).wishes.items;
      expect(after.map((w) => w.id)).toEqual(before);
      expect(after[0].text).toBe('Otro libro');
    });
  });

  describe('resultFor', () => {
    it('antes del sorteo da GAME_NOT_DRAWN', () => {
      expect(() => readyGame(3).resultFor(pid(1))).toThrow(GameNotDrawnError);
    });

    it('de alguien que no está da PARTICIPANT_NOT_FOUND', () => {
      const game = readyGame(3);
      game.draw(seededRandom(1), now);
      expect(() => game.resultFor(pid(99))).toThrow(ParticipantNotFoundError);
    });

    it('no expone el token de quien recibe', () => {
      const game = readyGame(3);
      game.draw(seededRandom(1), now);
      const { receiver } = game.resultFor(pid(1));
      expect(Object.keys(receiver).sort()).toEqual(['id', 'name', 'wishes']);
      expect(receiver.wishes).toHaveLength(3);
    });
  });

  describe('markRevealed', () => {
    const later = new Date('2026-12-21T09:00:00.000Z');
    const muchLater = new Date('2026-12-22T21:15:00.000Z');

    function drawnGame(): Game {
      const game = readyGame(4);
      game.draw(seededRandom(5), now);
      return game;
    }

    it('antes del sorteo da GAME_NOT_DRAWN y no anota nada', () => {
      const game = readyGame(4);
      expect(() => game.markRevealed(pid(1), later)).toThrow(GameNotDrawnError);
      expect(game.participant(pid(1)).revealedAt).toBeNull();
    });

    it('de alguien que no está da PARTICIPANT_NOT_FOUND', () => {
      expect(() => drawnGame().markRevealed(pid(99), later)).toThrow(
        ParticipantNotFoundError,
      );
    });

    it('anota la hora solo de quien giró', () => {
      const game = drawnGame();
      game.markRevealed(pid(2), later);
      expect(game.participant(pid(2)).revealedAt).toEqual(later);
      expect(game.participant(pid(2)).hasRevealed()).toBe(true);
      for (const id of [pid(1), pid(3), pid(4)]) {
        expect(game.participant(id).hasRevealed()).toBe(false);
      }
    });

    it('es idempotente: la segunda vez no cambia la hora de la primera', () => {
      const game = drawnGame();
      game.markRevealed(pid(1), later);
      game.markRevealed(pid(1), muchLater);
      expect(game.participant(pid(1)).revealedAt).toEqual(later);
    });

    it('no cambia la asignación', () => {
      const game = drawnGame();
      const before = game.resultFor(pid(1)).receiver.id;
      game.markRevealed(pid(1), later);
      expect(game.resultFor(pid(1)).receiver.id).toBe(before);
    });

    it('la hora guardada no se puede alterar desde afuera', () => {
      const game = drawnGame();
      const instant = new Date(later);
      game.markRevealed(pid(1), instant);
      instant.setFullYear(2000);
      game.participant(pid(1)).revealedAt?.setFullYear(2000);
      expect(game.participant(pid(1)).revealedAt).toEqual(later);
    });
  });

  describe('snapshot', () => {
    it('restore(toSnapshot()) reconstruye el mismo juego', () => {
      const game = readyGame(5, [[pid(1), pid(2)]]);
      game.draw(seededRandom(11), now);
      game.markRevealed(pid(3), new Date('2026-12-21T09:00:00.000Z'));

      const restored = Game.restore(game.toSnapshot());

      expect(restored.toSnapshot()).toEqual(game.toSnapshot());
      expect(restored.participant(pid(3)).revealedAt).toEqual(
        new Date('2026-12-21T09:00:00.000Z'),
      );
      expect(restored.participant(pid(1)).revealedAt).toBeNull();
      for (const p of game.participants) {
        expect(restored.resultFor(p.id).receiver.id).toBe(
          game.resultFor(p.id).receiver.id,
        );
      }
    });
  });
});
