import { DrawFailedError } from '../errors/game-errors.js';
import { Couples, type CouplePair } from '../model/couples.js';
import { ParticipantId } from '../model/ids.js';
import { seededRandom, scriptedRandom } from '../testing/random-fakes.js';
import type { Assignment } from './assignment.js';
import { drawAssignment } from './draw-assignment.js';

function ids(n: number): ParticipantId[] {
  return Array.from({ length: n }, (_, i) => ParticipantId(`p-${i + 1}`));
}

/** Parejas (p1,p2), (p3,p4), ... hasta `count`. */
function pairsOf(
  people: readonly ParticipantId[],
  count: number,
): CouplePair[] {
  return Array.from({ length: count }, (_, i) => [
    people[2 * i],
    people[2 * i + 1],
  ]);
}

function expectValid(
  assignment: Assignment,
  people: readonly ParticipantId[],
  couples: Couples,
): void {
  const n = people.length;
  expect(assignment.size).toBe(n);

  const receivers = people.map((giver) => assignment.receiverOf(giver));
  // biyectivo: cada persona recibe exactamente una vez
  expect(new Set(receivers).size).toBe(n);
  receivers.forEach((receiver) => expect(people).toContain(receiver));

  people.forEach((giver, i) => {
    const receiver = receivers[i]!;
    expect(receiver).not.toBe(giver);
    expect(couples.areCouple(giver, receiver)).toBe(false);
  });

  // un solo ciclo de largo n
  let current = people[0];
  let steps = 0;
  do {
    current = assignment.receiverOf(current)!;
    steps++;
  } while (current !== people[0] && steps <= n);
  expect(steps).toBe(n);
}

describe('drawAssignment', () => {
  const scenarios = [
    { n: 20, couples: 10 },
    { n: 4, couples: 2 },
    { n: 4, couples: 1 },
    { n: 3, couples: 0 },
  ];

  it.each(scenarios)(
    'n=$n con $couples parejas: 1000 sorteos válidos',
    ({ n, couples: coupleCount }) => {
      const people = ids(n);
      const couples = Couples.from(pairsOf(people, coupleCount));
      const random = seededRandom(n * 1000 + coupleCount);
      for (let run = 0; run < 1000; run++) {
        expectValid(drawAssignment(people, couples, random), people, couples);
      }
    },
  );

  it('lanza DrawFailedError si se agotan los intentos', () => {
    // Con randomInt siempre 0, Sattolo da p1→p2→p3→p4→p1: p1 le regala a su pareja.
    const people = ids(4);
    const couples = Couples.from([[people[0], people[1]]]);
    const random = vi.fn(scriptedRandom([0]));

    expect(() => drawAssignment(people, couples, random, 5)).toThrow(
      DrawFailedError,
    );
    expect(random).toHaveBeenCalledTimes(5 * 3);
  });

  it('reintenta hasta encontrar un ciclo válido', () => {
    // Primer intento [0,0,0] choca con la pareja; el segundo [0,1,0] da p1→p3→p2→p4→p1.
    const people = ids(4);
    const couples = Couples.from([[people[0], people[1]]]);
    const random = scriptedRandom([0, 0, 0, 0, 1, 0]);

    const assignment = drawAssignment(people, couples, random, 2);
    expectValid(assignment, people, couples);
    expect(assignment.receiverOf(people[0])).toBe(people[2]);
  });
});
