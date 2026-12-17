import { Component, input } from '@angular/core';
import { EventInfo } from '../../domain/game.model';
import { EventDatePipe } from './event-date-pipe';

/** Tarjeta con los datos del evento (nombre, fecha, presupuesto y mensaje). La usan ambos lados. */
@Component({
  selector: 'app-event-summary',
  imports: [EventDatePipe],
  template: `
    <section class="card event">
      <h2 class="event__name">{{ game().eventName }}</h2>
      <dl class="event__facts">
        <div>
          <dt>📅 Fecha</dt>
          <dd>{{ game().eventDate | eventDate }}</dd>
        </div>
        <div>
          <dt>🎁 Presupuesto</dt>
          <dd>{{ game().budget }}</dd>
        </div>
      </dl>
      @if (game().message) {
        <p class="event__message">{{ game().message }}</p>
      }
    </section>
  `,
  styles: `
    .event__name {
      margin: 0 0 var(--space-3);
      color: var(--color-green-dark);
    }
    .event__facts {
      display: grid;
      gap: var(--space-2);
      margin: 0;
    }
    .event__facts dt {
      font-size: var(--text-sm);
      color: var(--color-muted);
    }
    .event__facts dd {
      margin: 0;
      font-weight: 600;
    }
    .event__message {
      margin: var(--space-3) 0 0;
      padding: var(--space-3);
      border-left: 4px solid var(--color-gold);
      background: var(--color-cream);
      white-space: pre-line;
    }
  `,
})
export class EventSummary {
  readonly game = input.required<EventInfo>();
}
