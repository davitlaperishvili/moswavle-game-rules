/**
 * The magic pencil (owner, 2026-12-22): letters, digits and shapes gone over with a finger, the collection beside
 * "Learn to draw". A page is a broad pale band along the pen's path; it fills with a rainbow behind the finger, stroke
 * after stroke, in the order and the direction of writing, as the copybook's letter does (letter_trace). Nothing is
 * lost here: off the band the ink stays where it was and the dot shows the way again, and a child whose finger will not
 * follow a stroke sees it draw itself (coloringHelpAfter). Everything is in the sheet's units, 1024 × 768.
 */

type Line = readonly number[];
type Steps = ReadonlyArray<ReadonlyArray<Line>>;

/** The tabs of the collection, in their order: the three alphabets, the digits, the shapes. */
export const COLORING_TRACE_TABS = ['ka', 'ru', 'en', 'digits', 'shapes'] as const;
export type ColoringTraceTab = (typeof COLORING_TRACE_TABS)[number];

/** The sheet, how broad the band is, how far apart the points of a path are, and the band's own colour. */
export const COLORING_TRACE_SHEET = { w: 1024, h: 768 } as const;
export const COLORING_TRACE_WIDTH = 76;
export const COLORING_TRACE_STEP = 12;
export const COLORING_TRACE_PALE = '#dfe8f4';

/**
 * How near the finger keeps: `reach` from the path to go along it, `off` to have left it, `touch` from where the ink
 * ends to take it up, `ahead` points it may gain in one look — it never jumps to another loop of the same stroke —
 * and `end` points from the stroke's last one it is done.
 */
export const COLORING_TRACE = { reach: 70, off: 125, touch: 110, ahead: 9, end: 3 } as const;

const RAINBOW = ['#ff5f6d', '#ff9a3c', '#ffd23b', '#5fd668', '#2fb8ff', '#8a6bff', '#ff6bc1'];
/** So long a way goes through the whole rainbow. */
const RAINBOW_LENGTH = 1150;
/** So many points of a path are of one colour. */
const PIECE = 2;

/** Where the tracing stands: the stroke gone over now, and the point of it the ink has reached. */
export type ColoringTraceAt = { stroke: number; point: number };

/** The strokes of a page in their order, whatever steps they are in. */
export function coloringTraceStrokes(steps: Steps): Line[] {
  return steps.flat();
}

const lastPoint = (p: Line) => p.length / 2 - 1;

/** A finger put down near where the ink ends takes the stroke up. */
export function coloringTraceTouch(strokes: readonly Line[], at: ColoringTraceAt, x: number, y: number): boolean {
  const p = strokes[at.stroke];
  if (!p) return false;
  const i = Math.min(at.point, lastPoint(p)) * 2;
  return Math.hypot(p[i] - x, p[i + 1] - y) <= COLORING_TRACE.touch;
}

/**
 * What a finger at x, y does in the middle of a stroke: the ink goes on to `point`, or the finger is off the band.
 * The ink goes to the point nearest the finger, never the furthest in its reach: at a sharp corner that one is
 * round it already, and a finger going into the corner would be left behind. A finger behind the ink is not off.
 */
export function coloringTraceMove(strokes: readonly Line[], at: ColoringTraceAt, x: number, y: number): { off: boolean; point: number; done: boolean } {
  const p = strokes[at.stroke] ?? [];
  const last = lastPoint(p);
  const far = (i: number) => Math.hypot(p[i * 2] - x, p[i * 2 + 1] - y);
  let point = Math.min(at.point, last);
  let nearest = Infinity;
  for (let i = Math.max(0, point - COLORING_TRACE.ahead); i < point; i++) nearest = Math.min(nearest, far(i));
  // A quick finger is followed in several looks.
  for (let from = -1; from !== point; ) {
    from = point;
    let best = far(from);
    for (let i = from + 1, to = Math.min(last, from + COLORING_TRACE.ahead); i <= to; i++) {
      if (far(i) < best) {
        best = far(i);
        if (best <= COLORING_TRACE.reach) point = i;
      }
    }
    nearest = Math.min(nearest, best);
  }
  return nearest > COLORING_TRACE.off ? { off: true, point: at.point, done: false } : { off: false, point, done: point >= last - COLORING_TRACE.end };
}

/**
 * What the pencil writes with (owner, 2026-12-22): the rainbow, which is first, and seven plain colours. A letter is of
 * one colour, whichever was picked last. The plugin keeps the number (Moswavle_ColoringHandler::TRACE_INKS): add at the end.
 */
export const COLORING_TRACE_INKS: ReadonlyArray<string | null> = [null, '#ff4d5e', '#ff9226', '#ffc61a', '#3ecf6a', '#2f9bff', '#8b5cf6', '#ff62b8'];

/** The rainbow in short, for its swatch. */
export const COLORING_TRACE_RAINBOW: readonly string[] = RAINBOW;

/** The rainbow's colour so far along the way. */
export function coloringTraceColor(length: number): string {
  const at = ((length / RAINBOW_LENGTH) % 1) * RAINBOW.length;
  const i = Math.floor(at);
  const part = (hex: string, k: number) => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16);
  const [a, b] = [RAINBOW[i % RAINBOW.length], RAINBOW[(i + 1) % RAINBOW.length]];
  return `#${[0, 1, 2].map((k) => Math.round(part(a, k) + (part(b, k) - part(a, k)) * (at - i)).toString(16).padStart(2, '0')).join('')}`;
}

/** A path of points, corners as they are. */
export function coloringTracePath(p: Line): string {
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i + 1 < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
  return p.length < 4 ? `${d}l0.1 0` : d;
}

/**
 * What is left of a stroke, dotted along its middle, as one path of dots to be drawn with round ends. They are the
 * stroke's own points, so none moves as the ink goes on: the ink only covers them (owner, 2026-12-22: a dash
 * measured from the ink's end ran along with it).
 */
export function coloringTraceDots(p: Line, from: number): string {
  let d = '';
  for (let i = 0; i * 2 < p.length; i += 2) if (i > from) d += `M${p[i * 2]} ${p[i * 2 + 1]}l0.1 0`;
  return d;
}

/** The ink as it is now, in pieces, each its colour: every stroke before `at` whole, its own as far as it went. All of it with no `at`. */
export function coloringTraceInk(steps: Steps, at?: ColoringTraceAt, ink = 0): Array<{ d: string; color: string }> {
  const pieces: Array<{ d: string; color: string }> = [];
  const plain = COLORING_TRACE_INKS[ink];
  let length = 0;
  coloringTraceStrokes(steps).forEach((p, stroke) => {
    if (at && (stroke > at.stroke || (stroke === at.stroke && at.point < 1))) return;
    const last = at && stroke === at.stroke ? Math.min(at.point, lastPoint(p)) : lastPoint(p);
    if (plain) {
      pieces.push({ d: coloringTracePath(p.slice(0, (last + 1) * 2)), color: plain });
      return;
    }
    for (let i = 0; i < last; i += PIECE) {
      const to = Math.min(last, i + PIECE);
      pieces.push({ d: coloringTracePath(p.slice(i * 2, (to + 1) * 2)), color: coloringTraceColor(length) });
      for (let k = i; k < to; k++) length += Math.hypot(p[k * 2 + 2] - p[k * 2], p[k * 2 + 3] - p[k * 2 + 1]);
    }
  });
  return pieces;
}

export type ColoringTraceLayout = {
  /** Pixels a unit of the screen's furniture: a round button is 50. */
  unit: number;
  paper: { x: number; y: number; width: number; height: number };
  /** The columns of buttons at the sheet's two sides. */
  left: { x: number; y: number; width: number; height: number };
  right: { x: number; y: number; width: number; height: number };
};

/** The sheet in the middle, as big as it goes, and a column of buttons at each side of it. */
export function layoutColoringTrace(width: number, height: number, insets: { left?: number; right?: number; top?: number; bottom?: number } = {}): ColoringTraceLayout {
  const [l, r, t, b] = [insets.left ?? 0, insets.right ?? 0, insets.top ?? 0, insets.bottom ?? 0];
  const [w, h] = [Math.max(0, width - l - r), Math.max(0, height - t - b)];
  const unit = Math.max(0.6, Math.min(1.7, Math.min(w / 844, h / 390)));
  const side = 78 * unit;
  const pad = 16 * unit;
  const scale = Math.max(0, Math.min((w - side * 2) / COLORING_TRACE_SHEET.w, (h - pad * 2) / COLORING_TRACE_SHEET.h));
  const paper = { width: COLORING_TRACE_SHEET.w * scale, height: COLORING_TRACE_SHEET.h * scale };
  const x = l + (w - paper.width) / 2;
  const y = t + (h - paper.height) / 2;
  // On a wide screen the buttons stay beside the sheet, not at the screen's far edges.
  const gap = Math.min(24 * unit, Math.max(0, x - l - side));
  return {
    unit,
    paper: { x, y, ...paper },
    left: { x: x - gap - side, y, width: side, height: paper.height },
    right: { x: x + paper.width + gap, y, width: side, height: paper.height },
  };
}
