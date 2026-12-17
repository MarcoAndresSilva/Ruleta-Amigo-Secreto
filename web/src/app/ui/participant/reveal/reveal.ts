import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { MyResult } from '../../../domain/game.model';
import { EventDatePipe } from '../../shared/event-date-pipe';

/**
 * Lista de regalos (segundo tiempo de la revelación): a quién le regalo, sus deseos
 * leídos en vivo, el presupuesto máximo destacado, la fecha y el mensaje del evento.
 * Solo muestra lo que llegó de `GET /me/result`.
 */
@Component({
  selector: 'app-reveal',
  imports: [EventDatePipe],
  templateUrl: './reveal.html',
  styleUrl: './reveal.scss',
})
export class Reveal {
  readonly result = input.required<MyResult>();
  /** Llega recién desde la ruleta: anima la entrada y le pasa el foco al título. */
  readonly fromSpin = input(false);
  readonly replay = output<void>();

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    afterNextRender(() => {
      if (!this.fromSpin()) return;
      const heading = this.heading().nativeElement;
      heading.scrollIntoView?.({ block: 'start' });
      heading.focus({ preventScroll: true });
    });
  }
}
