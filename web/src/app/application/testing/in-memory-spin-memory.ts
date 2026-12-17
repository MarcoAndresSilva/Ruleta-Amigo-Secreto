import { SpinMemory } from '../spin-memory';

/** Doble de prueba de `SpinMemory`: un Set en memoria. Solo lo importan los specs. */
export class InMemorySpinMemory extends SpinMemory {
  readonly spun = new Set<string>();

  hasSpun(participantId: string): boolean {
    return this.spun.has(participantId);
  }

  markSpun(participantId: string): void {
    this.spun.add(participantId);
  }
}
