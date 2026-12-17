import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CreateGameStore } from '../../../application/create-game.store';
import {
  MAX_BUDGET_LENGTH,
  MAX_EVENT_NAME_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PARTICIPANTS,
} from '../../../domain/game-rules';

/**
 * Pantalla "Crear juego" (`/`). Los datos del evento van en un formulario reactivo;
 * la lista de nombres y las parejas viven en `CreateGameStore`.
 */
@Component({
  selector: 'app-create-game-page',
  imports: [ReactiveFormsModule],
  providers: [CreateGameStore],
  templateUrl: './create-game-page.html',
  styleUrl: './create-game-page.scss',
})
export class CreateGamePage {
  protected readonly store = inject(CreateGameStore);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly limits = {
    eventName: MAX_EVENT_NAME_LENGTH,
    budget: MAX_BUDGET_LENGTH,
    message: MAX_MESSAGE_LENGTH,
    name: MAX_NAME_LENGTH,
    participants: MAX_PARTICIPANTS,
  };

  protected readonly form = this.fb.group({
    eventName: ['', [Validators.required, Validators.maxLength(MAX_EVENT_NAME_LENGTH)]],
    eventDate: ['', Validators.required],
    budget: ['', [Validators.required, Validators.maxLength(MAX_BUDGET_LENGTH)]],
    message: ['', Validators.maxLength(MAX_MESSAGE_LENGTH)],
  });

  protected readonly newName = this.fb.control('');
  protected readonly nameError = signal<string | null>(null);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected addName(): void {
    const error = this.store.addPerson(this.newName.value);
    this.nameError.set(error);
    if (!error) this.newName.reset();
    this.nameInput()?.nativeElement.focus();
  }

  protected onPartnerChange(key: number, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.setPartner(key, value ? Number(value) : null);
  }

  protected showError(field: 'eventName' | 'eventDate' | 'budget' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || !this.store.hasEnoughPeople()) {
      this.form.markAllAsTouched();
      return;
    }
    const adminToken = await this.store.create(this.form.getRawValue());
    if (adminToken) await this.router.navigate(['/admin', adminToken]);
  }
}
