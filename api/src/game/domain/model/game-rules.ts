/** Límites del juego. Un solo lugar para los números que define el producto. */
export const GAME_RULES = {
  minParticipants: 3,
  minParticipantsWithCouples: 4,
  maxParticipants: 20,
  participantName: { min: 1, max: 40 },
  eventName: { min: 1, max: 80 },
  budget: { min: 1, max: 60 },
  message: { min: 0, max: 500 },
  wishText: { min: 1, max: 120 },
  wishesPerParticipant: 3,
  maxDrawAttempts: 1000,
} as const;
