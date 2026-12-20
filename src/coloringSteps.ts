/**
 * Drawing by steps (owner, 2026-12-20): a page shown line by line. A dot runs along the next line, the
 * child goes over it with a finger, and the line stays as the child's own; the last one drawn, the
 * picture is coloured in as any page. Nothing is lost here: a finger that slips has only to go on.
 *
 * A step is one thing of the picture, "two ears", and is made of lines, each one move of the pen:
 * x, y, x, y… in the page's units, its points near one another.
 */

import { compactColoringOps, type ColoringOp, type ColoringOwnLine } from './coloring.js';

/** How far from the line a finger may go, in the page's units. */
export const COLORING_STEP_REACH = 46;
/** So much of a line gone over, it is drawn once the finger lifts; so much, at once. */
export const COLORING_STEP_DONE = 0.86;
export const COLORING_STEP_WHOLE = 0.985;
/** How broad a child's own line is: the lines of the other pages. */
export const COLORING_OWN_LINE_WIDTH = 13;
/** The crayon it is drawn with: the colour of every page's lines. */
export const COLORING_OWN_LINE_COLOR = '#111111';

/** How much of the child's own hand stays in its line, and the most of it: the areas to fill are the true line's. */
const HAND = 0.35;
const HAND_MOST = 13;

/** The lines drawn so far, in their order. */
export function coloringOwnLines(ops: readonly ColoringOp[]): ColoringOwnLine[] {
  return compactColoringOps(ops).filter((op): op is ColoringOwnLine => op.t === 'l');
}

export interface ColoringStepPlace {
  /** The step it belongs to, the line within it, and the line counted from the first. */
  step: number;
  line: number;
  n: number;
  p: readonly number[];
}

/** The line to draw next, or null once every one is drawn. */
export function nextColoringLine(steps: ReadonlyArray<ReadonlyArray<readonly number[]>>, ops: readonly ColoringOp[]): ColoringStepPlace | null {
  const drawn = new Set(coloringOwnLines(ops).map((line) => line.n));
  let n = 0;
  for (let step = 0; step < steps.length; step++) {
    for (let line = 0; line < steps[step].length; line++, n++) {
      if (!drawn.has(n)) return { step, line, n, p: steps[step][line] };
    }
  }
  return null;
}

/** Marks the points of a line a finger at x, y goes over; answers how much of the line is gone over by now. */
export function coverColoringLine(p: readonly number[], covered: boolean[], x: number, y: number): number {
  const count = p.length / 2;
  let sum = 0;
  for (let i = 0; i < count; i++) {
    if (!covered[i] && Math.hypot(p[i * 2] - x, p[i * 2 + 1] - y) <= COLORING_STEP_REACH) covered[i] = true;
    if (covered[i]) sum++;
  }
  return count > 0 ? sum / count : 1;
}

/**
 * The child's line: the true one, pulled a little to where the finger went, so it is the child's own
 * hand and still closes what is to be filled. `drawn` is every point of the finger, x, y, x, y…
 */
export function ownColoringLine(p: readonly number[], drawn: readonly number[]): number[] {
  const count = p.length / 2;
  const closed = count > 2 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) < 2;
  let pull: Array<[number, number]> = [];

  for (let i = 0; i < count; i++) {
    let best = COLORING_STEP_REACH;
    let at: [number, number] = [0, 0];
    for (let j = 0; j + 1 < drawn.length; j += 2) {
      const dx = drawn[j] - p[i * 2];
      const dy = drawn[j + 1] - p[i * 2 + 1];
      const far = Math.hypot(dx, dy);
      if (far < best) {
        best = far;
        at = [dx, dy];
      }
    }
    pull.push(at);
  }

  // A hand goes smoothly: each point follows its neighbours. An open line ends on the line it comes to.
  for (let round = 0; round < 3; round++) {
    pull = pull.map((_, i) => {
      let x = 0;
      let y = 0;
      let parts = 0;
      for (let near = -4; near <= 4; near++) {
        const j = closed ? (i + near + (count - 1) * 2) % (count - 1) : i + near;
        const [dx, dy] = j >= 0 && j < count ? pull[j] : [0, 0];
        x += dx;
        y += dy;
        parts++;
      }
      return [x / parts, y / parts];
    });
  }

  const own: number[] = [];
  pull.forEach(([dx, dy], i) => {
    const ends = closed ? 1 : Math.min(1, i / 4, (count - 1 - i) / 4);
    const far = Math.hypot(dx, dy) * HAND;
    const keep = far > HAND_MOST ? (HAND * HAND_MOST) / far : HAND;
    own.push(Math.round(p[i * 2] + dx * keep * ends), Math.round(p[i * 2 + 1] + dy * keep * ends));
  });
  return own;
}

/** How long the dot takes to run a line: a long one longer. */
export function coloringShowMs(p: readonly number[]): number {
  let length = 0;
  for (let i = 2; i + 1 < p.length; i += 2) length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return Math.round(Math.max(650, Math.min(2600, length * 2)));
}

/** A line as an SVG path, its points joined smoothly; `part` of it from its beginning. */
export function coloringLinePath(p: readonly number[], part = 1): string {
  const count = Math.max(1, Math.ceil((p.length / 2) * Math.max(0, Math.min(1, part))));
  let d = `M${p[0]} ${p[1]}`;
  if (count === 1) return `${d}l0.1 0`;
  for (let i = 1; i < count - 1; i++) {
    d += `Q${p[i * 2]} ${p[i * 2 + 1]} ${(p[i * 2] + p[i * 2 + 2]) / 2} ${(p[i * 2 + 1] + p[i * 2 + 3]) / 2}`;
  }
  return `${d}L${p[count * 2 - 2]} ${p[count * 2 - 1]}`;
}
