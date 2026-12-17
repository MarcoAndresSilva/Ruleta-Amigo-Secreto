/**
 * Reglas del juego que el front necesita conocer para guiar al usuario
 * (habilitar botones, avisar antes de mandar). La API las vuelve a validar siempre:
 * esto es solo UX, nunca la fuente de verdad.
 */

export const MIN_PARTICIPANTS = 3;
export const MIN_PARTICIPANTS_WITH_COUPLES = 4;
export const MAX_PARTICIPANTS = 20;
export const MAX_NAME_LENGTH = 40;

export const MAX_WISHES = 3;
export const MAX_WISH_LENGTH = 120;

export const MAX_EVENT_NAME_LENGTH = 80;
export const MAX_BUDGET_LENGTH = 60;
export const MAX_MESSAGE_LENGTH = 500;

/** Mínimo de participantes: sube a 4 si hay alguna pareja. */
export function minParticipants(hasCouples: boolean): number {
  return hasCouples ? MIN_PARTICIPANTS_WITH_COUPLES : MIN_PARTICIPANTS;
}

/** Recorta los extremos y colapsa espacios repetidos, igual que la API. */
export function cleanName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/** Clave para detectar nombres repetidos: NFC e ignorando mayúsculas con reglas del español. */
export function nameKey(raw: string): string {
  return cleanName(raw).normalize('NFC').toLocaleLowerCase('es');
}

export function isDuplicateName(candidate: string, existing: readonly string[]): boolean {
  const key = nameKey(candidate);
  return existing.some((name) => nameKey(name) === key);
}
