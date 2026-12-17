/**
 * El token no corresponde a ningún juego (no existe, es de un participante
 * eliminado o es del tipo equivocado). Es de la capa application, no del
 * dominio: el dominio no sabe de tokens que no encuentran nada.
 */
export class GameNotFoundError extends Error {
  readonly code = 'NOT_FOUND';

  constructor() {
    super('No encontramos ese juego. Revisa que el link esté completo.');
    this.name = 'GameNotFoundError';
  }
}
