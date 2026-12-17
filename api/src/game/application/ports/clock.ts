/** Puerto de salida: la hora actual. Así los tests controlan el tiempo. */
export abstract class Clock {
  abstract now(): Date;
}
