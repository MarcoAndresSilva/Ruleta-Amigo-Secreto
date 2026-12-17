import { Injectable, computed, inject, signal } from '@angular/core';
import { MAX_WISHES, MAX_WISH_LENGTH } from '../domain/game-rules';
import { GameDetails, Wish } from '../domain/game.model';
import { INVALID_LINK_MESSAGE, isInvalidLink, userMessage } from './api-error';
import { ConnectionStatus } from './connection-status';
import { GameApi } from './game-api';
import { LoadState } from './load-state';

/**
 * Estado de la pantalla del participante: quién soy, el evento y mis deseos.
 *
 * Cada cambio (agregar, editar, quitar) manda la lista completa con `PUT /me/wishes`
 * y la lista que se muestra es siempre la que devolvió la API. Si falla, no se pierde
 * lo que ya estaba guardado.
 */
@Injectable()
export class ParticipantStore {
  private readonly api = inject(GameApi);
  private readonly connection = inject(ConnectionStatus);
  private token = '';

  readonly state = signal<LoadState>('idle');
  /** Id público (no el token): sirve para recordar cosas en el dispositivo sin guardar la llave. */
  readonly meId = signal('');
  readonly name = signal('');
  readonly game = signal<GameDetails | null>(null);
  readonly wishes = signal<readonly Wish[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly isComplete = computed(() => this.wishes().length >= MAX_WISHES);
  readonly isDrawn = computed(() => this.game()?.status === 'drawn');

  async load(token: string): Promise<void> {
    this.token = token;
    this.state.set('loading');
    this.error.set(null);
    try {
      const view = await this.connection.track(this.api.getMe(token));
      this.meId.set(view.me.id);
      this.name.set(view.me.name);
      this.game.set(view.game);
      this.wishes.set(view.wishes);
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

  addWish(text: string): Promise<boolean> {
    if (this.isComplete()) return Promise.resolve(false);
    return this.save([...this.texts(), text]);
  }

  editWish(index: number, text: string): Promise<boolean> {
    return this.save(this.texts().map((current, i) => (i === index ? text : current)));
  }

  removeWish(index: number): Promise<boolean> {
    return this.save(this.texts().filter((_, i) => i !== index));
  }

  private texts(): string[] {
    return this.wishes().map((w) => w.text);
  }

  private async save(rawTexts: string[]): Promise<boolean> {
    if (this.saving()) return false;
    const texts = rawTexts.map((t) => t.trim());
    const invalid = this.validate(texts);
    if (invalid) {
      this.error.set(invalid);
      return false;
    }

    this.saving.set(true);
    this.error.set(null);
    try {
      const saved = await this.connection.track(this.api.saveWishes(this.token, texts));
      this.wishes.set(saved.wishes);
      return true;
    } catch (error) {
      this.error.set(userMessage(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  private validate(texts: string[]): string | null {
    if (texts.some((t) => t.length === 0)) return 'Escribe tu deseo antes de guardarlo.';
    if (texts.some((t) => t.length > MAX_WISH_LENGTH))
      return `Cada deseo puede tener hasta ${MAX_WISH_LENGTH} caracteres.`;
    return null;
  }
}
