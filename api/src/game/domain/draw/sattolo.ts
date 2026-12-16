import type { RandomInt } from './random.js';

/**
 * Algoritmo de Sattolo: permutación cíclica uniforme de `[0, n)`.
 * `result[i]` es el índice al que apunta `i`. Forma un solo ciclo de largo n,
 * así que no hay puntos fijos (nadie se saca a sí mismo) por construcción.
 */
export function sattolo(n: number, randomInt: RandomInt): number[] {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError('Sattolo necesita al menos 2 elementos.');
  }
  const result = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i >= 1; i--) {
    const j = randomInt(i); // j en [0, i): nunca i, por eso no quedan fijos
    if (!Number.isInteger(j) || j < 0 || j >= i) {
      throw new RangeError(
        `randomInt(${i}) devolvió ${j}, fuera de [0, ${i}).`,
      );
    }
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
