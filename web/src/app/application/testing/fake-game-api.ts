import {
  AdminGameView,
  AdminParticipant,
  Couple,
  CreatedGame,
  CreateGameInput,
  DrawOutcome,
  GameDetails,
  MyResult,
  ParticipantView,
  SavedWishes,
} from '../../domain/game.model';
import { ApiError } from '../api-error';
import { GameApi } from '../game-api';

/**
 * Doble de prueba del puerto `GameApi`: un juego en memoria, sin HTTP.
 * Demuestra la idea del hexágono: los stores funcionan igual con este adaptador que con el real.
 * Solo lo importan los specs.
 */
export class FakeGameApi extends GameApi {
  readonly calls: { method: string; token?: string; args: unknown[] }[] = [];
  /** Si se asigna, la próxima llamada falla con este error. */
  failNext: ApiError | null = null;

  game: GameDetails = {
    eventName: 'Navidad 2026',
    eventDate: '2026-12-24',
    budget: '20 lucas máximo',
    message: '¡En la casa de la abuela!',
    status: 'open',
    drawnAt: null,
  };
  participants: AdminParticipant[] = [
    { id: 'id-marco', name: 'Marco', wishesComplete: true, revealed: false, token: 't-marco' },
    { id: 'id-ana', name: 'Ana', wishesComplete: true, revealed: false, token: 't-ana' },
    { id: 'id-luis', name: 'Luis', wishesComplete: true, revealed: false, token: 't-luis' },
  ];
  couples: Couple[] = [];
  wishesByToken = new Map<string, string[]>([['t-marco', ['Un libro']]]);
  readonly adminToken = 'admin-token';
  private seq = 0;

  private record(method: string, token: string | undefined, ...args: unknown[]): void {
    this.calls.push({ method, token, args });
    const error = this.failNext;
    if (error) {
      this.failNext = null;
      throw error;
    }
  }

  private checkAdmin(token: string): void {
    if (token !== this.adminToken) throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
  }

  private view(): AdminGameView {
    return {
      game: this.game,
      participants: [...this.participants],
      couples: [...this.couples],
      canDraw: this.game.status === 'open' && this.participants.every((p) => p.wishesComplete),
    };
  }

  async createGame(input: CreateGameInput): Promise<CreatedGame> {
    this.record('createGame', undefined, input);
    return {
      adminToken: this.adminToken,
      game: this.game,
      participants: input.participants.map((p, i) => ({
        id: `id-${i}`,
        name: p.name,
        token: `t-${i}`,
      })),
      couples: input.couples.map(([a, b]) => [`id-${a}`, `id-${b}`] as const),
    };
  }

  async getAdminGame(adminToken: string): Promise<AdminGameView> {
    this.record('getAdminGame', adminToken);
    this.checkAdmin(adminToken);
    return this.view();
  }

  async addParticipant(adminToken: string, name: string): Promise<AdminParticipant> {
    this.record('addParticipant', adminToken, name);
    this.checkAdmin(adminToken);
    const p = {
      id: `id-new-${++this.seq}`,
      name,
      wishesComplete: false,
      revealed: false,
      token: `t-new-${this.seq}`,
    };
    this.participants.push(p);
    return p;
  }

  async removeParticipant(adminToken: string, participantId: string): Promise<void> {
    this.record('removeParticipant', adminToken, participantId);
    this.checkAdmin(adminToken);
    this.participants = this.participants.filter((p) => p.id !== participantId);
    this.couples = this.couples.filter(([a, b]) => a !== participantId && b !== participantId);
  }

  async replaceCouples(adminToken: string, couples: readonly Couple[]): Promise<AdminGameView> {
    this.record('replaceCouples', adminToken, couples);
    this.checkAdmin(adminToken);
    this.couples = [...couples];
    return this.view();
  }

  async draw(adminToken: string): Promise<DrawOutcome> {
    this.record('draw', adminToken);
    this.checkAdmin(adminToken);
    const drawnAt = '2026-12-20T18:30:00.000Z';
    this.game = { ...this.game, status: 'drawn', drawnAt };
    return { status: 'drawn', drawnAt };
  }

  async getMe(token: string): Promise<ParticipantView> {
    this.record('getMe', token);
    const me = this.participants.find((p) => p.token === token);
    if (!me) throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
    const wishes = this.wishesByToken.get(token) ?? [];
    return {
      me: { id: me.id, name: me.name },
      game: this.game,
      wishes: wishes.map((text, i) => ({ id: `w-${i}`, text })),
      wishesComplete: wishes.length === 3,
    };
  }

  async saveWishes(token: string, texts: readonly string[]): Promise<SavedWishes> {
    this.record('saveWishes', token, texts);
    this.wishesByToken.set(token, [...texts]);
    return {
      wishes: texts.map((text, i) => ({ id: `w-${i}`, text })),
      wishesComplete: texts.length === 3,
    };
  }

  /**
   * Resultado de mentira: a cada uno le toca el siguiente de la lista (en círculo).
   * Es solo un dato de prueba; el sorteo real vive en el back.
   */
  async getMyResult(token: string): Promise<MyResult> {
    this.record('getMyResult', token);
    const index = this.participants.findIndex((p) => p.token === token);
    if (index < 0) throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
    if (this.game.status !== 'drawn') {
      throw new ApiError(409, 'GAME_NOT_DRAWN', 'Todavía no se sortea.');
    }
    const receiver = this.participants[(index + 1) % this.participants.length];
    const { eventName, eventDate, budget, message } = this.game;
    return {
      revealed: this.participants[index].revealed,
      receiver: {
        id: receiver.id,
        name: receiver.name,
        wishes: (this.wishesByToken.get(receiver.token) ?? []).map((text, i) => ({
          id: `w-${i}`,
          text,
        })),
      },
      game: { eventName, eventDate, budget, message },
      wheel: {
        sectors: this.participants
          .filter((p) => p.token !== token)
          .map((p) => ({ id: p.id, name: p.name })),
        targetId: receiver.id,
      },
    };
  }

  /** Idempotente, como el back: marcar dos veces deja a la persona igual de "revelada". */
  async markRevealed(token: string): Promise<void> {
    this.record('markRevealed', token);
    const index = this.participants.findIndex((p) => p.token === token);
    if (index < 0) throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
    if (this.game.status !== 'drawn') {
      throw new ApiError(409, 'GAME_NOT_DRAWN', 'Todavía no se sortea.');
    }
    this.participants[index] = { ...this.participants[index], revealed: true };
  }
}
