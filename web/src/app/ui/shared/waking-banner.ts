import { Component, inject } from '@angular/core';
import { ConnectionStatus } from '../../application/connection-status';

/** Aviso fijo arriba cuando la API tarda: en Render gratis, el servidor puede estar despertando. */
@Component({
  selector: 'app-waking-banner',
  template: `
    @if (connection.waking()) {
      <div class="waking" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        Despertando el servidor… puede tardar hasta un minuto
      </div>
    }
  `,
  styles: `
    .waking {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-4);
      background: var(--color-gold);
      color: var(--color-ink);
      font-weight: 600;
    }
  `,
})
export class WakingBanner {
  protected readonly connection = inject(ConnectionStatus);
}
