import { randomInt } from 'node:crypto';
import type { RandomSource } from '../../application/ports/random-source.js';

/** Adaptador de RandomSource con `crypto.randomInt`: uniforme y sin sesgo. */
export class CryptoRandomSource implements RandomSource {
  int(maxExclusive: number): number {
    return randomInt(maxExclusive);
  }
}
