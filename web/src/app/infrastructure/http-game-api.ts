import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { GameApi } from '../application/game-api';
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
import { API_BASE_URL } from './api-base-url';
import { toApiError } from './http-error.mapper';

/**
 * Adaptador de salida: implementa el puerto `GameApi` con HttpClient contra la API v1.
 *
 * El token viaja siempre en `Authorization: Bearer <token>` y nunca en la ruta,
 * para que no quede en logs de acceso ni en proxies (ARCHITECTURE.md 3.4).
 */
@Injectable()
export class HttpGameApi extends GameApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  createGame(input: CreateGameInput): Promise<CreatedGame> {
    return this.send(this.http.post<CreatedGame>(`${this.baseUrl}/games`, input));
  }

  getAdminGame(adminToken: string): Promise<AdminGameView> {
    return this.send(
      this.http.get<AdminGameView>(`${this.baseUrl}/admin/game`, this.auth(adminToken)),
    );
  }

  addParticipant(adminToken: string, name: string): Promise<AdminParticipant> {
    return this.send(
      this.http.post<AdminParticipant>(
        `${this.baseUrl}/admin/game/participants`,
        { name },
        this.auth(adminToken),
      ),
    );
  }

  async removeParticipant(adminToken: string, participantId: string): Promise<void> {
    await this.send(
      this.http.delete<void>(
        `${this.baseUrl}/admin/game/participants/${encodeURIComponent(participantId)}`,
        this.auth(adminToken),
      ),
    );
  }

  replaceCouples(adminToken: string, couples: readonly Couple[]): Promise<AdminGameView> {
    return this.send(
      this.http.put<AdminGameView>(
        `${this.baseUrl}/admin/game/couples`,
        { couples },
        this.auth(adminToken),
      ),
    );
  }

  draw(adminToken: string): Promise<DrawOutcome> {
    return this.send(
      this.http.post<DrawOutcome>(`${this.baseUrl}/admin/game/draw`, null, this.auth(adminToken)),
    );
  }

  getMe(token: string): Promise<ParticipantView> {
    return this.send(this.http.get<ParticipantView>(`${this.baseUrl}/me`, this.auth(token)));
  }

  saveWishes(token: string, texts: readonly string[]): Promise<SavedWishes> {
    return this.send(
      this.http.put<SavedWishes>(
        `${this.baseUrl}/me/wishes`,
        { wishes: texts.map((text) => ({ text })) },
        this.auth(token),
      ),
    );
  }

  getMyResult(token: string): Promise<MyResult> {
    return this.send(this.http.get<MyResult>(`${this.baseUrl}/me/result`, this.auth(token)));
  }

  /** `POST /me/reveal` sin cuerpo; la API responde 204. */
  async markRevealed(token: string): Promise<void> {
    await this.send(this.http.post<void>(`${this.baseUrl}/me/reveal`, null, this.auth(token)));
  }

  private auth(token: string): { headers: HttpHeaders } {
    return { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) };
  }

  /** Convierte el Observable en Promise y cualquier error HTTP en `ApiError`. */
  private async send<T>(request: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(request);
    } catch (error) {
      throw toApiError(error);
    }
  }
}
