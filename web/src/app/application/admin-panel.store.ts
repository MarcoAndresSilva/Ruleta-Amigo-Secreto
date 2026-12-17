import { Injectable, computed, inject, signal } from '@angular/core';
import { partnerOf, setPartner } from '../domain/couples';
import { AdminGameView } from '../domain/game.model';
import { INVALID_LINK_MESSAGE, isInvalidLink, userMessage } from './api-error';
import { ConnectionStatus } from './connection-status';
import { GameApi } from './game-api';
import { LoadState } from './load-state';

/**
 * Estado del panel del organizador: carga el juego con el adminToken y ejecuta
 * las acciones permitidas (agregar, quitar, parejas, sortear).
 *
 * Después de cada cambio vuelve a pedir el panel a la API, para que `canDraw`
 * y el ✅/⏳ siempre vengan del back y nunca se calculen aquí.
 */
@Injectable()
export class AdminPanelStore {
  private readonly api = inject(GameApi);
  private readonly connection = inject(ConnectionStatus);
  private adminToken = '';

  readonly state = signal<LoadState>('idle');
  readonly view = signal<AdminGameView | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  readonly isDrawn = computed(() => this.view()?.game.status === 'drawn');
  readonly canDraw = computed(() => this.view()?.canDraw === true);
  readonly completedCount = computed(
    () => this.view()?.participants.filter((p) => p.wishesComplete).length ?? 0,
  );
  /** Cuántos ya giraron su ruleta (solo tiene sentido después del sorteo). Dato del back. */
  readonly revealedCount = computed(
    () => this.view()?.participants.filter((p) => p.revealed).length ?? 0,
  );

  /**
   * Vuelve a pedir el panel sin pasar por "Cargando…": el organizador lo deja abierto
   * mientras la familia gira y pulsa "Actualizar" para ver el avance.
   */
  refresh(): Promise<boolean> {
    return this.run(() => this.api.getAdminGame(this.adminToken));
  }

  async load(adminToken: string): Promise<void> {
    this.adminToken = adminToken;
    this.state.set('loading');
    this.error.set(null);
    try {
      this.view.set(await this.connection.track(this.api.getAdminGame(adminToken)));
      this.state.set('ready');
    } catch (error) {
      if (isInvalidLink(error)) {
        this.state.set('invalid-link');
        this.error.set(INVALID_LINK_MESSAGE);
      } else {
        this.state.set('error');
        this.error.set(userMessage(error));
      }
    }
  }

  partnerOf(participantId: string): string | null {
    return partnerOf(this.view()?.couples ?? [], participantId);
  }

  addParticipant(name: string): Promise<boolean> {
    return this.run(async () => {
      await this.api.addParticipant(this.adminToken, name.trim());
      return this.api.getAdminGame(this.adminToken);
    });
  }

  removeParticipant(participantId: string): Promise<boolean> {
    return this.run(async () => {
      await this.api.removeParticipant(this.adminToken, participantId);
      return this.api.getAdminGame(this.adminToken);
    });
  }

  setPartner(participantId: string, partnerId: string | null): Promise<boolean> {
    const couples = setPartner(this.view()?.couples ?? [], participantId, partnerId);
    return this.run(() => this.api.replaceCouples(this.adminToken, couples));
  }

  draw(): Promise<boolean> {
    return this.run(async () => {
      await this.api.draw(this.adminToken);
      return this.api.getAdminGame(this.adminToken);
    });
  }

  /** Ejecuta una acción que termina con el panel actualizado; maneja `busy` y `error`. */
  private async run(action: () => Promise<AdminGameView>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set(null);
    try {
      this.view.set(await this.connection.track(action()));
      return true;
    } catch (error) {
      this.error.set(userMessage(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
