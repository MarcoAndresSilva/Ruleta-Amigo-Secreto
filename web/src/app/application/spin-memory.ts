/**
 * Puerto de salida: recuerda si alguien ya giró su ruleta en este dispositivo.
 * `infrastructure/local-storage-spin-memory.ts` lo implementa con localStorage.
 *
 * Recibe el **id público** del participante (`me.id`), nunca su token: lo que se guarda
 * en el dispositivo no sirve para entrar al juego.
 */
export abstract class SpinMemory {
  abstract hasSpun(participantId: string): boolean;
  abstract markSpun(participantId: string): void;
}
