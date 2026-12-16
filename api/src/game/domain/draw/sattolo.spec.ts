import { seededRandom, scriptedRandom } from '../testing/random-fakes.js';
import { sattolo } from './sattolo.js';

function cycleLength(perm: readonly number[]): number {
  let length = 0;
  let current = 0;
  do {
    current = perm[current];
    length++;
  } while (current !== 0 && length <= perm.length);
  return length;
}

describe('sattolo', () => {
  it.each([2, 3, 4, 7, 20])(
    'con n=%i da un solo ciclo sin puntos fijos (1000 sorteos)',
    (n) => {
      const random = seededRandom(n * 7919);
      for (let run = 0; run < 1000; run++) {
        const perm = sattolo(n, random);
        expect([...perm].sort((x, y) => x - y)).toEqual([...Array(n).keys()]);
        perm.forEach((target, i) => expect(target).not.toBe(i));
        expect(cycleLength(perm)).toBe(n);
      }
    },
  );

  it('pide j en [0, i) recorriendo i desde n-1 hasta 1', () => {
    const random = vi.fn(scriptedRandom([0]));
    sattolo(4, random);
    expect(random.mock.calls.map(([max]) => max)).toEqual([3, 2, 1]);
  });

  it('con n=3 produce los dos ciclos posibles', () => {
    const random = seededRandom(42);
    const seen = new Set<string>();
    for (let run = 0; run < 200; run++) seen.add(sattolo(3, random).join(','));
    expect([...seen].sort()).toEqual(['1,2,0', '2,0,1']);
  });

  it('rechaza menos de 2 elementos', () => {
    expect(() => sattolo(1, seededRandom(1))).toThrow(RangeError);
  });

  it('rechaza un randomInt fuera de rango', () => {
    expect(() => sattolo(3, () => 5)).toThrow(RangeError);
  });
});
