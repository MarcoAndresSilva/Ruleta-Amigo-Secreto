import { InvalidCoupleError } from '../errors/game-errors.js';
import { Couples } from './couples.js';
import { ParticipantId } from './ids.js';

const a = ParticipantId('a');
const b = ParticipantId('b');
const c = ParticipantId('c');
const d = ParticipantId('d');

describe('Couples', () => {
  it('es simétrico', () => {
    const couples = Couples.from([[a, b]]);
    expect(couples.partnerOf(a)).toBe(b);
    expect(couples.partnerOf(b)).toBe(a);
    expect(couples.areCouple(a, b)).toBe(true);
    expect(couples.areCouple(b, a)).toBe(true);
  });

  it('quien no tiene pareja devuelve null', () => {
    const couples = Couples.from([[a, b]]);
    expect(couples.partnerOf(c)).toBeNull();
    expect(couples.areCouple(a, c)).toBe(false);
  });

  it('rechaza a alguien en pareja consigo mismo', () => {
    expect(() => Couples.from([[a, a]])).toThrow(InvalidCoupleError);
  });

  it('rechaza a una persona en dos parejas', () => {
    try {
      Couples.from([
        [a, b],
        [b, c],
      ]);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidCoupleError);
      expect((error as InvalidCoupleError).details).toEqual({
        reason: 'ALREADY_IN_COUPLE',
      });
    }
  });

  it('rechaza la misma pareja repetida', () => {
    expect(() =>
      Couples.from([
        [a, b],
        [b, a],
      ]),
    ).toThrow(InvalidCoupleError);
  });

  it('without deshace la pareja de esa persona y deja las demás', () => {
    const couples = Couples.from([
      [a, b],
      [c, d],
    ]).without(a);
    expect(couples.partnerOf(b)).toBeNull();
    expect(couples.areCouple(c, d)).toBe(true);
    expect(couples.toPairs()).toEqual([[c, d]]);
  });

  it('isEmpty y toPairs', () => {
    expect(Couples.empty().isEmpty()).toBe(true);
    expect(Couples.from([]).isEmpty()).toBe(true);
    const pairs = Couples.from([
      [a, b],
      [c, d],
    ]).toPairs();
    expect(pairs).toEqual([
      [a, b],
      [c, d],
    ]);
  });
});
