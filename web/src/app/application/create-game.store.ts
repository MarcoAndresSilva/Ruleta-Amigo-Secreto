import { Injectable, computed, inject, signal } from '@angular/core';
import { Pair, partnerOf, setPartner, withoutPerson } from '../domain/couples';
import {
  MAX_NAME_LENGTH,
  MAX_PARTICIPANTS,
  cleanName,
  isDuplicateName,
  minParticipants,
} from '../domain/game-rules';
import { userMessage } from './api-error';
import { ConnectionStatus } from './connection-status';
import { GameApi } from './game-api';

/** Persona en el borrador. `key` es local al formulario: la API todavía no le dio id. */
export interface DraftPerson {
  readonly key: number;
  readonly name: string;
}

export interface EventDetailsInput {
  readonly eventName: string;
  readonly eventDate: string;
  readonly budget: string;
  readonly message: string;
}

/**
 * Estado del formulario "Crear juego": la lista de nombres y las parejas.
 * Las parejas se guardan por `key` (no por índice) para que quitar a alguien
 * no desordene las demás; recién al enviar se traducen a índices, como pide el contrato.
 *
 * Se provee en el componente (no en root): cada visita a la pantalla parte de cero.
 */
@Injectable()
export class CreateGameStore {
  private readonly api = inject(GameApi);
  private readonly connection = inject(ConnectionStatus);
  private nextKey = 1;

  readonly people = signal<readonly DraftPerson[]>([]);
  readonly couples = signal<readonly Pair<number>[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly minRequired = computed(() => minParticipants(this.couples().length > 0));
  readonly missing = computed(() => Math.max(0, this.minRequired() - this.people().length));
  readonly isFull = computed(() => this.people().length >= MAX_PARTICIPANTS);
  readonly hasEnoughPeople = computed(() => this.missing() === 0);

  /** Agrega un nombre. Devuelve un mensaje si no se pudo, o `null` si se agregó. */
  addPerson(raw: string): string | null {
    const name = cleanName(raw);
    if (!name) return 'Escribe un nombre.';
    if (name.length > MAX_NAME_LENGTH)
      return `El nombre puede tener hasta ${MAX_NAME_LENGTH} caracteres.`;
    if (this.isFull()) return `El máximo es ${MAX_PARTICIPANTS} personas.`;
    const names = this.people().map((p) => p.name);
    if (isDuplicateName(name, names)) return `"${name}" ya está en la lista.`;

    this.people.update((list) => [...list, { key: this.nextKey++, name }]);
    return null;
  }

  /** Quita a la persona y, si tenía pareja, esa pareja se deshace. */
  removePerson(key: number): void {
    this.people.update((list) => list.filter((p) => p.key !== key));
    this.couples.update((couples) => withoutPerson(couples, key));
  }

  setPartner(key: number, partnerKey: number | null): void {
    this.couples.update((couples) => setPartner(couples, key, partnerKey));
  }

  partnerOf(key: number): number | null {
    return partnerOf(this.couples(), key);
  }

  /** Crea el juego en la API. Devuelve el adminToken, o `null` si falló (el motivo queda en `error`). */
  async create(details: EventDetailsInput): Promise<string | null> {
    const people = this.people();
    const indexOf = new Map(people.map((p, index) => [p.key, index]));

    this.saving.set(true);
    this.error.set(null);
    try {
      const created = await this.connection.track(
        this.api.createGame({
          eventName: details.eventName.trim(),
          eventDate: details.eventDate,
          budget: details.budget.trim(),
          message: details.message.trim(),
          participants: people.map((p) => ({ name: p.name })),
          couples: this.couples().map(([a, b]) => [indexOf.get(a)!, indexOf.get(b)!] as const),
        }),
      );
      return created.adminToken;
    } catch (error) {
      this.error.set(userMessage(error));
      return null;
    } finally {
      this.saving.set(false);
    }
  }
}
