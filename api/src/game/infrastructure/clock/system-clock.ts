import type { Clock } from '../../application/ports/clock.js';

/** Adaptador de Clock: la hora real del sistema. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
