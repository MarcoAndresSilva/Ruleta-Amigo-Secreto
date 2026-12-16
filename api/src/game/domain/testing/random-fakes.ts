import type { RandomInt } from '../draw/random.js';

/**
 * Azar determinista para tests: mulberry32 con semilla. Mismo seed, misma
 * secuencia, así un test que falla se puede reproducir.
 */
export function seededRandom(seed: number): RandomInt {
  let state = seed >>> 0;
  return (maxExclusive: number) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(unit * maxExclusive);
  };
}

/**
 * Devuelve los valores dados en orden, de forma cíclica. Sirve para forzar
 * un sorteo concreto (por ejemplo, uno que siempre choca con una pareja).
 */
export function scriptedRandom(values: readonly number[]): RandomInt {
  if (values.length === 0) throw new Error('scriptedRandom necesita valores.');
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index++;
    return value;
  };
}
