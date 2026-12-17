import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ParticipantStore } from '../../../application/participant.store';
import { ResultStore } from '../../../application/result.store';
import { MAX_WISHES, MAX_WISH_LENGTH } from '../../../domain/game-rules';
import { EventSummary } from '../../shared/event-summary';
import { Reveal } from '../reveal/reveal';
import { Wheel } from '../wheel/wheel';

/**
 * Pantalla del familiar (`/p/:token`): saludo, datos del evento y sus deseos con la UX
 * "Agregar un deseo". Después del sorteo suma la ruleta y la revelación, y sus propios
 * deseos quedan más abajo, plegados pero editables.
 */
@Component({
  selector: 'app-participant-page',
  imports: [ReactiveFormsModule, NgTemplateOutlet, EventSummary, Wheel, Reveal],
  providers: [ParticipantStore, ResultStore],
  templateUrl: './participant-page.html',
  styleUrl: './participant-page.scss',
})
export class ParticipantPage implements OnInit {
  /** Llega desde la ruta gracias a withComponentInputBinding. */
  readonly token = input.required<string>();

  protected readonly store = inject(ParticipantStore);
  protected readonly result = inject(ResultStore);
  protected readonly maxWishes = MAX_WISHES;
  protected readonly maxLength = MAX_WISH_LENGTH;

  protected readonly newWish = new FormControl('', { nonNullable: true });
  protected readonly editText = new FormControl('', { nonNullable: true });
  protected readonly editingIndex = signal<number | null>(null);

  ngOnInit(): void {
    void this.open();
  }

  /** Carga quién soy y, si ya se sorteó, mi resultado (con mi id público para recordar el giro). */
  protected async open(): Promise<void> {
    await this.store.load(this.token());
    if (this.store.isDrawn()) await this.result.load(this.token(), this.store.meId());
  }

  protected async add(): Promise<void> {
    if (await this.store.addWish(this.newWish.value)) this.newWish.reset();
  }

  protected startEdit(index: number): void {
    this.editText.setValue(this.store.wishes()[index]?.text ?? '');
    this.editingIndex.set(index);
  }

  protected cancelEdit(): void {
    this.editingIndex.set(null);
    this.store.error.set(null);
  }

  protected async saveEdit(index: number): Promise<void> {
    if (await this.store.editWish(index, this.editText.value)) this.editingIndex.set(null);
  }

  protected async remove(index: number): Promise<void> {
    if (await this.store.removeWish(index)) this.editingIndex.set(null);
  }
}
