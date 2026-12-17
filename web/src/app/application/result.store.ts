import { Injectable, inject, signal } from '@angular/core';
import { MyResult } from '../domain/game.model';
import { userMessage } from './api-error';
import { ConnectionStatus } from './connection-status';
import { GameApi } from './game-api';
import { LoadState } from './load-state';
import { SpinMemory } from './spin-memory';

/**
 * Estado de la ruleta y la revelación, una vez sorteado el juego.
 *
 * Pide `GET /me/result` cada vez que se abre la pantalla (así los deseos se ven en vivo)
 * y decide qué se muestra: la ruleta para girar o, si ya giró en este dispositivo,
 * la revelación directa. El resultado nunca se calcula aquí: viene de la API.
 *
 * También avisa a la API cuando la persona giró (`markRevealed`), para que el organizador
 * vea en su panel quién ya sabe a quién le tocó. Ese aviso es silencioso: si falla,
 * no se muestra error (la persona ya vio su resultado) y se reintenta en la próxima carga.
 */
@Injectable()
export class ResultStore {
  private readonly api = inject(GameApi);
  private readonly connection = inject(ConnectionStatus);
  private readonly memory = inject(SpinMemory);
  private participantId = '';
  private token = '';

  readonly state = signal<LoadState>('idle');
  readonly result = signal<MyResult | null>(null);
  readonly error = signal<string | null>(null);
  /**
   * Qué se ve: la ruleta (con su capa "¡Te tocó!" al detenerse) o la lista de regalos.
   * Al entrar, la lista directa si ya giró en este dispositivo.
   */
  readonly view = signal<'wheel' | 'list'>('wheel');
  /** `true` si la lista llegó recién desde la ruleta (anima su entrada). */
  readonly fromSpin = signal(false);

  /** `participantId` es el id público (`me.id`), que es lo único que se guarda en el dispositivo. */
  async load(token: string, participantId: string): Promise<void> {
    this.participantId = participantId;
    this.token = token;
    this.state.set('loading');
    this.error.set(null);
    try {
      const result = await this.connection.track(this.api.getMyResult(token));
      const hasSpun = this.memory.hasSpun(participantId);
      this.result.set(result);
      this.view.set(hasSpun ? 'list' : 'wheel');
      this.fromSpin.set(false);
      this.state.set('ready');
      // Giró en este dispositivo pero el aviso anterior no llegó a la API: se reintenta.
      if (hasSpun && !result.revealed) void this.notifyRevealed();
    } catch (error) {
      this.state.set('error');
      this.error.set(userMessage(error));
    }
  }

  /**
   * La ruleta se detuvo y ya se vio el nombre: se recuerda en este dispositivo
   * y se avisa a la API (sin esperar y sin mostrar error si falla).
   */
  spinStopped(): Promise<void> {
    this.memory.markSpun(this.participantId);
    return this.notifyRevealed();
  }

  /** Tocó la capa "¡Te tocó!": pasa a la lista de regalos. */
  openList(): void {
    this.fromSpin.set(true);
    this.view.set('list');
  }

  /** "Ver la ruleta otra vez": vuelve a la ruleta lista para girar. */
  replay(): void {
    this.fromSpin.set(false);
    this.view.set('wheel');
  }

  /** `POST /me/reveal` en silencio: es idempotente, así que repetirlo no hace daño. */
  private async notifyRevealed(): Promise<void> {
    try {
      await this.api.markRevealed(this.token);
      this.result.update((r) => (r ? { ...r, revealed: true } : r));
    } catch {
      // Sin error visible: la persona ya vio su resultado. Se reintenta en la próxima carga.
    }
  }
}
