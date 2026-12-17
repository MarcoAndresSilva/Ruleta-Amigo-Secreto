import { CryptoRandomSource } from './crypto-random-source.js';

describe('CryptoRandomSource', () => {
  const random = new CryptoRandomSource();

  it.each([1, 2, 7, 20])('devuelve enteros dentro de [0, %i)', (n) => {
    for (let i = 0; i < 1000; i++) {
      const value = random.int(n);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(n);
    }
  });

  it('cubre todos los valores del rango', () => {
    const seen = new Set(Array.from({ length: 1000 }, () => random.int(5)));
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
  });
});
