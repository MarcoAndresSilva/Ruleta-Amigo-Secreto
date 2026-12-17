import type { Game } from '../../domain/model/game.js';
import type { AccessToken, ParticipantId } from '../../domain/model/ids.js';

/** Un juego cargado a través del token de uno de sus participantes. */
export interface ParticipantAccess {
  readonly game: Game;
  readonly participantId: ParticipantId;
}

/**
 * Puerto de salida: dónde se guardan los juegos. Es `abstract class` (y no
 * `interface`) para que sirva a la vez de contrato y de token de inyección;
 * no lleva decoradores de Nest.
 *
 * Todo método que recibe un token devuelve `null` si el token no existe o es
 * del tipo equivocado; el caso de uso lo traduce a GameNotFoundError.
 */
export abstract class GameRepository {
  abstract create(game: Game): Promise<void>;

  abstract findByAdminToken(token: AccessToken): Promise<Game | null>;

  abstract findByParticipantToken(
    token: AccessToken,
  ): Promise<ParticipantAccess | null>;

  /**
   * Carga el juego con bloqueo, aplica `change` (síncrono) y lo guarda, todo
   * o nada. Si `change` lanza, no se guarda nada y el error se propaga.
   */
  abstract updateByAdminToken<R>(
    token: AccessToken,
    change: (game: Game) => R,
  ): Promise<R | null>;

  /** Igual que `updateByAdminToken`, entrando por el token de un participante. */
  abstract updateByParticipantToken<R>(
    token: AccessToken,
    change: (access: ParticipantAccess) => R,
  ): Promise<R | null>;
}
