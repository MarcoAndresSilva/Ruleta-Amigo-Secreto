/** Puerto de salida: azar para el sorteo. Así los tests usan una semilla. */
export abstract class RandomSource {
  /** Entero uniforme en `[0, maxExclusive)`. */
  abstract int(maxExclusive: number): number;
}
