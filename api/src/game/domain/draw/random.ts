/**
 * Fuente de azar que recibe el sorteo: devuelve un entero uniforme en
 * `[0, maxExclusive)`. El dominio no usa Math.random; la implementación real
 * (criptográfica) la inyecta la capa de infraestructura.
 */
export type RandomInt = (maxExclusive: number) => number;
