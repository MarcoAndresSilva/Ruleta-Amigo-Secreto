import type { AccessToken } from '../../domain/model/ids.js';

/** Puerto de salida: fabrica tokens secretos e ids públicos. */
export abstract class TokenGenerator {
  /** Token secreto de acceso (admin o participante). Nunca se loguea. */
  abstract newToken(): AccessToken;

  /** Id público (UUID v4) para juegos, participantes y deseos. */
  abstract newPublicId(): string;
}
