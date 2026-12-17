import {
  AdminGameView,
  AdminParticipant,
  Couple,
  CreatedGame,
  CreateGameInput,
  DrawOutcome,
  MyResult,
  ParticipantView,
  SavedWishes,
} from '../domain/game.model';

/**
 * Puerto de salida hacia el back. La capa de aplicación depende de esta abstracción;
 * `infrastructure/http-game-api.ts` la implementa con HttpClient.
 *
 * Es una abstract class (y no una interface) para que sirva también como token de DI de Angular.
 * Devuelve Promises para que los stores usen async/await sin depender de RxJS.
 * Ante cualquier fallo, las Promises se rechazan con `ApiError`.
 *
 * Los tokens se reciben como argumento: el adaptador decide cómo viajan (cabecera Authorization).
 */
export abstract class GameApi {
  abstract createGame(input: CreateGameInput): Promise<CreatedGame>;

  abstract getAdminGame(adminToken: string): Promise<AdminGameView>;
  abstract addParticipant(adminToken: string, name: string): Promise<AdminParticipant>;
  abstract removeParticipant(adminToken: string, participantId: string): Promise<void>;
  abstract replaceCouples(adminToken: string, couples: readonly Couple[]): Promise<AdminGameView>;
  abstract draw(adminToken: string): Promise<DrawOutcome>;

  abstract getMe(token: string): Promise<ParticipantView>;
  abstract saveWishes(token: string, texts: readonly string[]): Promise<SavedWishes>;
  /** Solo después del sorteo; antes se rechaza con `409 GAME_NOT_DRAWN`. */
  abstract getMyResult(token: string): Promise<MyResult>;
  /**
   * Avisa que esta persona ya giró su ruleta, para que el organizador lo vea en su panel.
   * Idempotente. Antes del sorteo se rechaza con `409 GAME_NOT_DRAWN`.
   */
  abstract markRevealed(token: string): Promise<void>;
}
