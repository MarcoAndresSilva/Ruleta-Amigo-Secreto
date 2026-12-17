import { seededRandom } from '../../domain/testing/random-fakes.js';
import { AccessToken } from '../../domain/model/ids.js';
import type { Clock } from '../ports/clock.js';
import type { RandomSource } from '../ports/random-source.js';
import type { TokenGenerator } from '../ports/token-generator.js';

/** Tokens e ids predecibles (`token-1`, `id-1`, ...) para leer los tests fácil. */
export class SequentialTokenGenerator implements TokenGenerator {
  private nextToken = 1;
  private nextId = 1;

  newToken(): AccessToken {
    return AccessToken(`token-${this.nextToken++}`);
  }

  newPublicId(): string {
    return `id-${this.nextId++}`;
  }
}

/** Reloj detenido en un instante fijo; el test lo mueve con `advanceTo`. */
export class FixedClock implements Clock {
  constructor(private instant: Date) {}

  now(): Date {
    return new Date(this.instant);
  }

  advanceTo(instant: Date): void {
    this.instant = new Date(instant);
  }
}

/** Azar con semilla: el mismo seed da el mismo sorteo. */
export class SeededRandomSource implements RandomSource {
  private readonly random: (max: number) => number;

  constructor(seed: number) {
    this.random = seededRandom(seed);
  }

  int(maxExclusive: number): number {
    return this.random(maxExclusive);
  }
}
