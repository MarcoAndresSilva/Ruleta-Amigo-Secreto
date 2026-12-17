/**
 * Modelos del juego tal como los define el contrato `api/docs/api-v1.md`.
 * TypeScript puro: sin Angular, sin HTTP. Las demás capas dependen de estos tipos.
 */

export type GameStatus = 'open' | 'drawn';

/** Lo que se muestra del evento. `eventDate` es "YYYY-MM-DD" sin zona horaria. */
export interface EventInfo {
  readonly eventName: string;
  readonly eventDate: string;
  readonly budget: string;
  readonly message: string;
}

/** Datos del evento más su estado. `drawnAt` es ISO 8601 UTC. */
export interface GameDetails extends EventInfo {
  readonly status: GameStatus;
  readonly drawnAt: string | null;
}

/** Una pareja real (no una asignación del sorteo): dos ids públicos de participante. */
export type Couple = readonly [string, string];

/**
 * Participante visto por el organizador. Incluye su token para armar el link `/p/:token`.
 * `revealed` dice si ya giró su ruleta (siempre `false` antes del sorteo); nunca a quién le tocó.
 */
export interface AdminParticipant {
  readonly id: string;
  readonly name: string;
  readonly wishesComplete: boolean;
  readonly revealed: boolean;
  readonly token: string;
}

/** Respuesta de `GET /admin/game`. Nunca trae asignaciones. */
export interface AdminGameView {
  readonly game: GameDetails;
  readonly participants: readonly AdminParticipant[];
  readonly couples: readonly Couple[];
  readonly canDraw: boolean;
}

/** Cuerpo de `POST /games`. Las parejas van como índices del arreglo `participants`. */
export interface CreateGameInput {
  readonly eventName: string;
  readonly eventDate: string;
  readonly budget: string;
  readonly message: string;
  readonly participants: readonly { readonly name: string }[];
  readonly couples: readonly (readonly [number, number])[];
}

/** Respuesta de `POST /games`. */
export interface CreatedGame {
  readonly adminToken: string;
  readonly game: GameDetails;
  readonly participants: readonly {
    readonly id: string;
    readonly name: string;
    readonly token: string;
  }[];
  readonly couples: readonly Couple[];
}

/** Respuesta de `POST /admin/game/draw`. Sin asignaciones. */
export interface DrawOutcome {
  readonly status: 'drawn';
  readonly drawnAt: string;
}

export interface Wish {
  readonly id: string;
  readonly text: string;
}

/** Respuesta de `GET /me`. */
export interface ParticipantView {
  readonly me: { readonly id: string; readonly name: string };
  readonly game: GameDetails;
  readonly wishes: readonly Wish[];
  readonly wishesComplete: boolean;
}

/** Respuesta de `PUT /me/wishes`. */
export interface SavedWishes {
  readonly wishes: readonly Wish[];
  readonly wishesComplete: boolean;
}

/** Una persona en la ruleta: solo su id público y su nombre, nunca su token. */
export interface WheelSector {
  readonly id: string;
  readonly name: string;
}

/**
 * Respuesta de `GET /me/result`: a quién le regalo, sus deseos (leídos en vivo),
 * el evento y la ruleta. `wheel.targetId` es el sector donde debe detenerse: lo decidió el back.
 * `revealed` dice si la API ya registró que esta persona giró (`POST /me/reveal`).
 */
export interface MyResult {
  readonly revealed: boolean;
  readonly receiver: {
    readonly id: string;
    readonly name: string;
    readonly wishes: readonly Wish[];
  };
  readonly game: EventInfo;
  readonly wheel: {
    readonly sectors: readonly WheelSector[];
    readonly targetId: string;
  };
}
