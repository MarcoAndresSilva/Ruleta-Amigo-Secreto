import { Couples } from '../model/couples.js';
import { ParticipantId } from '../model/ids.js';
import { canGiftTo } from './gifting-rule.js';

const ana = ParticipantId('ana');
const beto = ParticipantId('beto');
const carla = ParticipantId('carla');
const couples = Couples.from([[ana, beto]]);

describe('canGiftTo', () => {
  it('nadie se regala a sí mismo', () => {
    expect(canGiftTo(ana, ana, Couples.empty())).toBe(false);
  });

  it('nadie le regala a su pareja, en ninguno de los dos sentidos', () => {
    expect(canGiftTo(ana, beto, couples)).toBe(false);
    expect(canGiftTo(beto, ana, couples)).toBe(false);
  });

  it('se puede regalar a cualquier otra persona', () => {
    expect(canGiftTo(ana, carla, couples)).toBe(true);
    expect(canGiftTo(carla, beto, couples)).toBe(true);
  });
});
