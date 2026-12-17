import { Assignment, type AssignmentPair } from '../draw/assignment.js';
import { drawAssignment } from '../draw/draw-assignment.js';
import type { RandomInt } from '../draw/random.js';
import {
  DuplicateParticipantNameError,
  GameAlreadyDrawnError,
  GameNotDrawnError,
  ParticipantCountOutOfRangeError,
  ParticipantNotFoundError,
  WishesIncompleteError,
} from '../errors/game-errors.js';
import { Couples, type CouplePair } from './couples.js';
import { GameDetails, type GameDetailsInput } from './game-details.js';
import { GAME_RULES } from './game-rules.js';
import type { AccessToken, GameId, ParticipantId, WishId } from './ids.js';
import { Participant } from './participant.js';
import { ParticipantName } from './participant-name.js';
import type { Wish, WishInput } from './wish.js';
import { WishList } from './wish-list.js';

export type GameStatus = 'open' | 'drawn';

/** Datos de un participante nuevo: id y token llegan ya generados desde afuera. */
export interface NewParticipant {
  readonly id: ParticipantId;
  readonly token: AccessToken;
  readonly name: string;
}

export interface CreateGameInput {
  readonly id: GameId;
  readonly adminToken: AccessToken;
  readonly details: GameDetailsInput;
  readonly participants: readonly NewParticipant[];
  readonly couples: readonly CouplePair[];
}

export interface ParticipantSnapshot {
  readonly id: ParticipantId;
  readonly token: AccessToken;
  readonly name: string;
  readonly wishes: readonly Wish[];
  readonly revealedAt: Date | null;
}

/** Forma plana del agregado, para persistirlo y reconstruirlo. */
export interface GameSnapshot {
  readonly id: GameId;
  readonly adminToken: AccessToken;
  readonly details: GameDetailsInput;
  readonly participants: readonly ParticipantSnapshot[];
  readonly couples: readonly CouplePair[];
  readonly status: GameStatus;
  readonly assignment: readonly AssignmentPair[] | null;
  readonly drawnAt: Date | null;
}

/**
 * Lo que ve quien regala sobre quien recibe. A propósito NO incluye el token:
 * si esto se serializa tal cual, no debe filtrar el acceso de otra persona.
 */
export interface DrawReceiver {
  readonly id: ParticipantId;
  readonly name: ParticipantName;
  readonly wishes: readonly Wish[];
}

export interface DrawResult {
  readonly receiver: DrawReceiver;
}

/**
 * Raíz del agregado. Guarda participantes (en orden de alta), parejas, estado
 * y, tras el sorteo, la asignación. Toda regla de composición pasa por
 * `assertComposition`.
 */
export class Game {
  readonly id: GameId;
  readonly adminToken: AccessToken;
  readonly details: GameDetails;
  private _participants: Participant[];
  private _couples: Couples;
  private _status: GameStatus;
  private _assignment: Assignment | null;
  private _drawnAt: Date | null;

  private constructor(state: {
    id: GameId;
    adminToken: AccessToken;
    details: GameDetails;
    participants: Participant[];
    couples: Couples;
    status: GameStatus;
    assignment: Assignment | null;
    drawnAt: Date | null;
  }) {
    this.id = state.id;
    this.adminToken = state.adminToken;
    this.details = state.details;
    this._participants = state.participants;
    this._couples = state.couples;
    this._status = state.status;
    this._assignment = state.assignment;
    this._drawnAt = state.drawnAt;
  }

  static create(input: CreateGameInput): Game {
    const details = GameDetails.create(input.details);
    const participants: Participant[] = [];
    for (const p of input.participants) {
      const name = ParticipantName.create(p.name);
      assertUniqueName(participants, name);
      participants.push(new Participant(p.id, p.token, name));
    }
    const couples = Couples.from(input.couples);

    const game = new Game({
      id: input.id,
      adminToken: input.adminToken,
      details,
      participants,
      couples,
      status: 'open',
      assignment: null,
      drawnAt: null,
    });
    game.assertComposition();
    return game;
  }

  /** Reconstruye desde persistencia sin volver a validar las reglas. */
  static restore(snapshot: GameSnapshot): Game {
    return new Game({
      id: snapshot.id,
      adminToken: snapshot.adminToken,
      details: GameDetails.restore(snapshot.details),
      participants: snapshot.participants.map(
        (p) =>
          new Participant(
            p.id,
            p.token,
            ParticipantName.restore(p.name),
            WishList.restore(p.wishes),
            p.revealedAt,
          ),
      ),
      couples: Couples.from(snapshot.couples),
      status: snapshot.status,
      assignment: snapshot.assignment
        ? Assignment.restore(snapshot.assignment)
        : null,
      drawnAt: snapshot.drawnAt ? new Date(snapshot.drawnAt) : null,
    });
  }

  toSnapshot(): GameSnapshot {
    return {
      id: this.id,
      adminToken: this.adminToken,
      details: {
        eventName: this.details.eventName,
        eventDate: this.details.eventDate,
        budget: this.details.budget,
        message: this.details.message,
      },
      participants: this._participants.map((p) => ({
        id: p.id,
        token: p.token,
        name: p.name.value,
        wishes: [...p.wishes.items],
        revealedAt: p.revealedAt,
      })),
      couples: this._couples.toPairs(),
      status: this._status,
      assignment: this._assignment ? this._assignment.toPairs() : null,
      drawnAt: this._drawnAt ? new Date(this._drawnAt) : null,
    };
  }

  get participants(): readonly Participant[] {
    return [...this._participants];
  }

  get couples(): Couples {
    return this._couples;
  }

  get status(): GameStatus {
    return this._status;
  }

  get drawnAt(): Date | null {
    return this._drawnAt ? new Date(this._drawnAt) : null;
  }

  participant(id: ParticipantId): Participant {
    const found = this._participants.find((p) => p.id === id);
    if (!found) throw new ParticipantNotFoundError(id);
    return found;
  }

  /** Ids de quienes todavía no tienen sus 3 deseos, en orden de alta. */
  pendingParticipantIds(): ParticipantId[] {
    return this._participants
      .filter((p) => !p.hasCompleteWishes())
      .map((p) => p.id);
  }

  /** true si el organizador puede sortear ahora mismo. */
  canDraw(): boolean {
    if (this._status !== 'open' || this.pendingParticipantIds().length > 0) {
      return false;
    }
    try {
      this.assertComposition();
      return true;
    } catch {
      return false;
    }
  }

  addParticipant(input: NewParticipant): Participant {
    this.assertOpen();
    const name = ParticipantName.create(input.name);
    assertUniqueName(this._participants, name);
    const participant = new Participant(input.id, input.token, name);
    const participants = [...this._participants, participant];
    this.assertComposition(participants, this._couples);
    this._participants = participants;
    return participant;
  }

  /** Quita a la persona y deshace su pareja, si tenía. Su token deja de servir. */
  removeParticipant(id: ParticipantId): void {
    this.assertOpen();
    this.participant(id);
    const participants = this._participants.filter((p) => p.id !== id);
    const couples = this._couples.without(id);
    this.assertComposition(participants, couples);
    this._participants = participants;
    this._couples = couples;
  }

  /** Reemplaza todas las parejas; `[]` las borra. */
  setCouples(pairs: readonly CouplePair[]): void {
    this.assertOpen();
    const couples = Couples.from(pairs);
    this.assertComposition(this._participants, couples);
    this._couples = couples;
  }

  /** Guarda los deseos de alguien. Se permite antes y después del sorteo. */
  saveWishes(
    participantId: ParticipantId,
    inputs: readonly WishInput[],
    newWishId: () => WishId,
  ): Participant {
    const participant = this.participant(participantId);
    participant.replaceWishes(inputs, newWishId);
    return participant;
  }

  /** Sortea una sola vez. Exige juego abierto, 3 deseos por persona y composición válida. */
  draw(randomInt: RandomInt, now: Date): void {
    this.assertOpen();
    const pending = this.pendingParticipantIds();
    if (pending.length > 0) throw new WishesIncompleteError(pending);
    this.assertComposition();

    this._assignment = drawAssignment(
      this._participants.map((p) => p.id),
      this._couples,
      randomInt,
      GAME_RULES.maxDrawAttempts,
    );
    this._status = 'drawn';
    this._drawnAt = new Date(now);
  }

  /** A quién le regala `participantId`. Solo después del sorteo. */
  resultFor(participantId: ParticipantId): DrawResult {
    const giver = this.participant(participantId);
    if (this._status !== 'drawn' || !this._assignment)
      throw new GameNotDrawnError();
    const receiverId = this._assignment.receiverOf(giver.id);
    if (!receiverId) throw new ParticipantNotFoundError(giver.id);
    const receiver = this.participant(receiverId);
    return {
      receiver: {
        id: receiver.id,
        name: receiver.name,
        wishes: receiver.wishes.items,
      },
    };
  }

  /**
   * Anota que `participantId` ya giró su ruleta y sabe a quién le regala.
   * Solo después del sorteo; es idempotente: la hora es la de la primera vez.
   */
  markRevealed(participantId: ParticipantId, now: Date): void {
    const participant = this.participant(participantId);
    if (this._status !== 'drawn') throw new GameNotDrawnError();
    participant.markRevealed(now);
  }

  private assertOpen(): void {
    if (this._status !== 'open') throw new GameAlreadyDrawnError();
  }

  /**
   * Única validación de composición: cantidad de personas (3 a 20, o 4 si hay
   * parejas) y parejas formadas por personas del juego.
   */
  private assertComposition(
    participants: readonly Participant[] = this._participants,
    couples: Couples = this._couples,
  ): void {
    const ids = new Set(participants.map((p) => p.id));
    for (const member of couples.members()) {
      if (!ids.has(member)) throw new ParticipantNotFoundError(member);
    }
    const min = couples.isEmpty()
      ? GAME_RULES.minParticipants
      : GAME_RULES.minParticipantsWithCouples;
    const max = GAME_RULES.maxParticipants;
    if (participants.length < min || participants.length > max) {
      throw new ParticipantCountOutOfRangeError(min, max, participants.length);
    }
  }
}

function assertUniqueName(
  existing: readonly Participant[],
  name: ParticipantName,
): void {
  if (existing.some((p) => p.name.sameAs(name))) {
    throw new DuplicateParticipantNameError(name.value);
  }
}
