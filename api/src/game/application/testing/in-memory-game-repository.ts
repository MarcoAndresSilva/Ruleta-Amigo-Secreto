import { Game, type GameSnapshot } from '../../domain/model/game.js';
import type { AccessToken } from '../../domain/model/ids.js';
import {
  GameRepository,
  type ParticipantAccess,
} from '../ports/game-repository.js';

/**
 * Repositorio en memoria para los tests de casos de uso. Guarda copias de
 * snapshots y reconstruye con `Game.restore` al leer, igual que haría una
 * base de datos: lo que no se guardó explícitamente, no persiste.
 */
export class InMemoryGameRepository implements GameRepository {
  private readonly snapshots = new Map<string, GameSnapshot>();

  create(game: Game): Promise<void> {
    this.save(game);
    return Promise.resolve();
  }

  findByAdminToken(token: AccessToken): Promise<Game | null> {
    const snapshot = this.byAdminToken(token);
    return Promise.resolve(snapshot ? Game.restore(clone(snapshot)) : null);
  }

  findByParticipantToken(
    token: AccessToken,
  ): Promise<ParticipantAccess | null> {
    return Promise.resolve(this.accessByParticipantToken(token));
  }

  updateByAdminToken<R>(
    token: AccessToken,
    change: (game: Game) => R,
  ): Promise<R | null> {
    try {
      const snapshot = this.byAdminToken(token);
      if (!snapshot) return Promise.resolve(null);
      const game = Game.restore(clone(snapshot));
      const result = change(game);
      this.save(game);
      return Promise.resolve(result);
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  updateByParticipantToken<R>(
    token: AccessToken,
    change: (access: ParticipantAccess) => R,
  ): Promise<R | null> {
    try {
      const access = this.accessByParticipantToken(token);
      if (!access) return Promise.resolve(null);
      const result = change(access);
      this.save(access.game);
      return Promise.resolve(result);
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  /** Solo para tests: el snapshot tal como quedó guardado. */
  storedSnapshotByAdminToken(token: string): GameSnapshot | undefined {
    return this.byAdminToken(token);
  }

  private save(game: Game): void {
    this.snapshots.set(game.id, clone(game.toSnapshot()));
  }

  private byAdminToken(token: string): GameSnapshot | undefined {
    return [...this.snapshots.values()].find((s) => s.adminToken === token);
  }

  private accessByParticipantToken(token: string): ParticipantAccess | null {
    for (const snapshot of this.snapshots.values()) {
      const participant = snapshot.participants.find((p) => p.token === token);
      if (participant) {
        return {
          game: Game.restore(clone(snapshot)),
          participantId: participant.id,
        };
      }
    }
    return null;
  }
}

function clone(snapshot: GameSnapshot): GameSnapshot {
  return structuredClone(snapshot);
}
