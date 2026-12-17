import { Injectable, computed, signal } from '@angular/core';

/** Pasado este tiempo sin respuesta, asumimos que Render está despertando. */
export const SLOW_REQUEST_MS = 3000;

/**
 * Sabe si hay alguna llamada a la API que está tardando más de lo normal.
 * Los stores envuelven cada llamada con `track()`; la UI solo lee `waking()`.
 *
 * Por qué existe: en el plan gratis, Render duerme la API y tarda ~50 s en despertar.
 * Sin este aviso, la app parece rota.
 */
@Injectable({ providedIn: 'root' })
export class ConnectionStatus {
  private readonly slowCount = signal(0);

  /** `true` mientras al menos una llamada lleva más de SLOW_REQUEST_MS esperando. */
  readonly waking = computed(() => this.slowCount() > 0);

  async track<T>(request: Promise<T>): Promise<T> {
    let slow = false;
    const timer = setTimeout(() => {
      slow = true;
      this.slowCount.update((n) => n + 1);
    }, SLOW_REQUEST_MS);
    try {
      return await request;
    } finally {
      clearTimeout(timer);
      if (slow) this.slowCount.update((n) => n - 1);
    }
  }
}
