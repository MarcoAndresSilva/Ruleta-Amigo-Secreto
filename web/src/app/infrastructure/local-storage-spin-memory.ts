import { DOCUMENT, Injectable, inject } from '@angular/core';
import { SpinMemory } from '../application/spin-memory';

const KEY_PREFIX = 'amigo-secreto:ruleta-girada:';

/**
 * Adaptador de `SpinMemory` sobre localStorage. La clave lleva el id público, no el token.
 * Si el navegador bloquea el almacenamiento (modo privado, cookies desactivadas), no falla:
 * simplemente olvida y la persona vuelve a ver la ruleta.
 */
@Injectable()
export class LocalStorageSpinMemory extends SpinMemory {
  // Se toma desde DOCUMENT (y no del global) para poder cambiarlo en los tests.
  private readonly window = inject(DOCUMENT).defaultView;

  hasSpun(participantId: string): boolean {
    try {
      return this.window?.localStorage.getItem(KEY_PREFIX + participantId) === '1';
    } catch {
      return false;
    }
  }

  markSpun(participantId: string): void {
    try {
      this.window?.localStorage.setItem(KEY_PREFIX + participantId, '1');
    } catch {
      // Sin almacenamiento disponible: no es grave, solo no se recuerda.
    }
  }
}
