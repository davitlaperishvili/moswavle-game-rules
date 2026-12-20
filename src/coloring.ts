/**
 * The coloring pages (owner, 2026-10-30): a collection of line drawings a child
 * colours in, with no points and no rating. A page is its closed areas and a
 * transparent picture of its lines; a drawing is the list of what the child did,
 * so it is small enough to keep as text and is drawn the same on the site's
 * canvas and the app's Skia. What both must agree on is here: the crayons, the
 * shape of a drawing and how the screen is divided.
 *
 * The plugin reads a drawing back before it stores one
 * (`includes/api/classes/ColoringHandler.php`): change the two together.
 */

/** The box of crayons, four a row: the plain colours first, by the rainbow's order. */
export const COLORING_COLORS = [
  '#e53935',
  '#fb8c00',
  '#fdd835',
  '#aed63f',
  '#2e9e4f',
  '#00acc1',
  '#39b6f5',
  '#1e6fe5',
  '#3f3db5',
  '#8e24aa',
  '#ec407a',
  '#f8bbd0',
  '#ffd2a6',
  '#8d6e63',
  '#5d4037',
  '#90a4ae',
  '#212121',
  '#ffffff',
] as const;

/** The two magic crayons follow the plain ones: a picture for a colour, drawn the same way. */
export const COLORING_RAINBOW = COLORING_COLORS.length;
export const COLORING_GLITTER = COLORING_RAINBOW + 1;

/** The crayons every child has: the plain colours and the two magic ones. */
export const COLORING_FREE_CRAYON_COUNT = COLORING_GLITTER + 1;

/**
 * The crayons sold for a child's stars (owner, 2026-11-25), after the free ones and painted with a
 * picture as the magic ones are. A key is its tile's name in both clients (`gold.webp`) and what the
 * server sells it by; a crayon's number in a drawing is its place in the box, the first of them 20.
 * A new one goes at the end: a number once drawn with never changes.
 */
export const COLORING_STAR_CRAYONS = ['gold', 'silver', 'neon-pink', 'neon-green', 'neon-blue', 'hearts', 'stars'] as const;
export type ColoringStarCrayon = (typeof COLORING_STAR_CRAYONS)[number];

export const COLORING_FIRST_STAR_CRAYON = COLORING_FREE_CRAYON_COUNT;
export const COLORING_CRAYON_COUNT = COLORING_FIRST_STAR_CRAYON + COLORING_STAR_CRAYONS.length;

/** A star crayon's own colour: its toy's, its sparks', and what it paints with while its tile is not there. */
export const COLORING_STAR_CRAYON_TONES: Readonly<Record<ColoringStarCrayon, string>> = {
  gold: '#f2c02e',
  silver: '#c9d1d8',
  'neon-pink': '#ff1fc8',
  'neon-green': '#2bff2b',
  'neon-blue': '#00d5ff',
  hearts: '#ff3d7f',
  stars: '#2b3a99',
};

/** The star crayon of that number, or null for a free one (or none). */
export function coloringStarCrayonKey(crayon: number): ColoringStarCrayon | null {
  return COLORING_STAR_CRAYONS[crayon - COLORING_FIRST_STAR_CRAYON] ?? null;
}

/** The number of the star crayon of that key, or -1. */
export function coloringStarCrayonIndex(key: string): number {
  const place = (COLORING_STAR_CRAYONS as readonly string[]).indexOf(key);
  return place < 0 ? -1 : COLORING_FIRST_STAR_CRAYON + place;
}

/** The picture a crayon paints with — 'rainbow', 'glitter' or a star crayon's key — or null for a colour. */
export function coloringCrayonTile(crayon: number): 'rainbow' | 'glitter' | ColoringStarCrayon | null {
  if (crayon === COLORING_RAINBOW) return 'rainbow';
  if (crayon === COLORING_GLITTER) return 'glitter';
  return coloringStarCrayonKey(crayon);
}

/** A crayon's plain colour: its own, the magic ones' gold, a star crayon's tone. */
export function coloringCrayonTone(crayon: number): string {
  const star = coloringStarCrayonKey(crayon);
  if (star) return COLORING_STAR_CRAYON_TONES[star];
  return crayon >= 0 && crayon < COLORING_COLORS.length ? COLORING_COLORS[crayon] : '#f5b81f';
}

/**
 * The box's rows for so many crayons: four a row for the free twenty, five a row once star crayons
 * stand in it too, so a crayon stays big enough for a finger.
 */
export function coloringCrayonGrid(count: number): { columns: number; rows: number } {
  const columns = count > COLORING_FREE_CRAYON_COUNT ? 5 : 4;
  return { columns, rows: Math.max(1, Math.ceil(count / columns)) };
}

/** The colour of a stroke of the eraser: the paper's. */
export const COLORING_ERASER = -1;

/** A stroke's width, in the page's own units. */
export const COLORING_SIZES = [6, 12, 22, 36] as const;

/** Points of a stroke nearer than this are one: a slow finger leaves no pile of them. */
export const COLORING_STEP = 2;

/** A long scribble is cut into pieces of this many points: what is being drawn stays quick. */
export const COLORING_PIECE = 300;

/** How long the colour of a fill takes to run out from the finger. */
export const COLORING_SPREAD_MS = 420;

/** The size of the small picture of a drawing, and of its text. */
export const COLORING_PREVIEW_WIDTH = 240;
export const COLORING_PREVIEW_MAX_CHARS = 16_000;

/** The most text a drawing is kept in; past it the strokes give up every other point. */
export const COLORING_SAVE_MAX_CHARS = 1_200_000;

/** How often a drawing being changed is saved, besides when the child leaves it. */
export const COLORING_SAVE_EVERY_MS = 20_000;

/** An area filled with a crayon. */
export interface ColoringFill {
  t: 'f';
  /** The area, by its place in the page's list. */
  a: number;
  c: number;
}

/**
 * A stroke. `p` is x, y, x, y… in the page's units, or, saved, x and y of the
 * first point and then each one's step from the last. `a` keeps it inside that
 * area; `j` says this piece goes on from the one before. `m`: drawn in the mirror
 * too, the second line kept inside the area `b`; `v` is where its glass stands,
 * the sheet's middle when it is not said.
 */
export interface ColoringStroke {
  t: 's';
  c: number;
  w: number;
  p: number[];
  a?: number;
  j?: 1;
  m?: 1;
  b?: number;
  v?: number;
}

/**
 * A stamp (owner, 2026-12-20): a picture of the library put on the sheet, over its lines. Moved or
 * turned, it is put once more with the same `i`, and the last one counts; `d` throws it away. So
 * "back" takes back a move as it takes back a stroke. `x`, `y` is its middle in the page's units,
 * `s` its size in hundredths of COLORING_STAMP_SIDE, `r` its turn in degrees.
 */
export interface ColoringStamp {
  t: 'g';
  i: number;
  k: string;
  x: number;
  y: number;
  s: number;
  r: number;
  d?: 1;
  /** Worn by the page's hero (coloringWear.ts): 1 from the side, 2 on a face seen from the front. */
  u?: 1 | 2;
  /** Turned over: the hero looks to the left. */
  f?: 1;
}

/** A clean sheet. It is an action like the others, so "back" brings the drawing back. */
export interface ColoringClear {
  t: 'x';
}

/**
 * A line the child drew itself, of a page drawn by steps (coloringSteps.ts): the `n`th of the page. It
 * lies over the paint, as the lines of the other pages do. Saved as a stroke is, each point a step.
 */
export interface ColoringOwnLine {
  t: 'l';
  n: number;
  p: number[];
}

export type ColoringOp = ColoringFill | ColoringStroke | ColoringClear | ColoringStamp | ColoringOwnLine;

/** What was done before the last clean sheet is gone for good: nothing saves it. */
export function compactColoringOps(ops: readonly ColoringOp[]): ColoringOp[] {
  for (let i = ops.length - 1; i >= 0; i--) {
    if (ops[i].t === 'x') {
      return ops.slice(i + 1);
    }
  }

  return ops.slice();
}

/** The list with the last action taken back: a scribble of many pieces goes whole. */
export function undoColoringOp(ops: readonly ColoringOp[]): ColoringOp[] {
  let end = ops.length;

  while (end > 0) {
    const op = ops[end - 1];
    end--;
    if (!(op.t === 's' && op.j)) {
      break;
    }
  }

  return ops.slice(0, end);
}

/** Each point as its step from the one before: the numbers are small, so the text is. */
export function packColoringOps(ops: readonly ColoringOp[]): ColoringOp[] {
  return ops.map((op) => {
    if (op.t !== 's' && op.t !== 'l') {
      return op;
    }

    const p = op.p.slice();
    for (let i = p.length - 1; i >= 2; i--) {
      p[i] -= p[i - 2];
    }

    return { ...op, p };
  });
}

/** What packColoringOps made, as points on the page again. */
export function unpackColoringOps(ops: readonly ColoringOp[]): ColoringOp[] {
  return ops.map((op) => {
    if (op.t !== 's' && op.t !== 'l') {
      return op;
    }

    const p = op.p.slice();
    for (let i = 2; i < p.length; i++) {
      p[i] += p[i - 2];
    }

    return { ...op, p };
  });
}

/** Every stroke with every other point dropped, its first and last kept. */
function thinColoringOps(ops: readonly ColoringOp[]): ColoringOp[] {
  return ops.map((op) => {
    if (op.t !== 's' || op.p.length <= 4) {
      return op;
    }

    const last = op.p.length - 2;
    const p: number[] = [];
    for (let i = 0; i < last; i += 4) {
      p.push(op.p[i], op.p[i + 1]);
    }
    p.push(op.p[last], op.p[last + 1]);

    return { ...op, p };
  });
}

/**
 * The drawing as the server keeps it. Hours of scribbling would go past what is
 * kept: thinned, a stroke still looks the same, and nothing a child did is lost.
 */
export function coloringSavedOps(ops: readonly ColoringOp[]): ColoringOp[] {
  let kept = compactColoringStamps(compactColoringOps(ops));

  while (JSON.stringify(packColoringOps(kept)).length > COLORING_SAVE_MAX_CHARS) {
    const thinner = thinColoringOps(kept);
    if (JSON.stringify(thinner).length >= JSON.stringify(kept).length) {
      break;
    }
    kept = thinner;
  }

  return packColoringOps(kept);
}

/* ---------- stamps ---------- */

/** The longer side of a stamp just put, in the page's units, and how small and how big it may be made. */
export const COLORING_STAMP_SIDE = 190;
export const COLORING_STAMP_SMALLEST = 35;
export const COLORING_STAMP_BIGGEST = 320;

/** The most stamps a sheet holds: past it a tap puts no more. */
export const COLORING_STAMPS_MAX = 60;

/**
 * The sets of the box, four tabs of up to nine pictures, the first picture of each its tab's. A key is
 * its file's name in the plugin (`assets/coloring/stamps/<key>.webp`), and the server reads the keys
 * of its own copy of this list (`Moswavle_ColoringHandler::STAMP_SETS`): change the two together.
 */
export const COLORING_STAMP_SETS = [
  { key: 'hats', items: ['hat', 'cap', 'party-hat', 'crown', 'glasses', 'sunglasses', 'scarf', 'balloon'] },
  { key: 'sea', items: ['starfish', 'seashell', 'coral', 'seaweed', 'anchor', 'seahorse', 'pearl'] },
  { key: 'garden', items: ['flower', 'daisy', 'tulip', 'butterfly', 'heart-shape', 'star-shape', 'sun', 'cloud', 'rainbow'] },
  { key: 'gems', items: ['gem-ruby', 'gem-emerald', 'gem-amber', 'gem-turquoise', 'treasure-chest'] },
] as const;

/** The stamps on the sheet now, the one put or moved last on top. */
export function coloringStamps(ops: readonly ColoringOp[]): ColoringStamp[] {
  const now = new Map<number, ColoringStamp>();
  compactColoringOps(ops).forEach((op) => {
    if (op.t !== 'g') return;
    now.delete(op.i);
    if (!op.d) now.set(op.i, op);
  });

  return [...now.values()];
}

/** Every stamp once, where it stands now: a saved drawing has no need of how it got there. */
export function compactColoringStamps(ops: readonly ColoringOp[]): ColoringOp[] {
  const standing = new Set<ColoringOp>(coloringStamps(ops));
  return ops.filter((op) => op.t !== 'g' || standing.has(op));
}

/** The number of the next stamp put. */
export function nextColoringStampId(ops: readonly ColoringOp[]): number {
  return ops.reduce((most, op) => (op.t === 'g' ? Math.max(most, op.i) : most), 0) + 1;
}

/** A stamp's width and height in the page's units; `ratio` is its picture's width over its height. */
export function coloringStampSize(stamp: Pick<ColoringStamp, 's'>, ratio: number): { width: number; height: number } {
  const side = (COLORING_STAMP_SIDE * stamp.s) / 100;
  return ratio >= 1 ? { width: side, height: side / ratio } : { width: side * ratio, height: side };
}

/** A point of the page seen from a stamp: its middle 0, 0, its turn taken away. */
function fromStamp(stamp: ColoringStamp, x: number, y: number): [number, number] {
  const turn = (-stamp.r * Math.PI) / 180;
  const dx = x - stamp.x;
  const dy = y - stamp.y;
  return [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
}

/**
 * What of a stamp the finger is on: the one picked has a bin at its top left corner and a handle that
 * turns and grows it at its bottom right one, `reach` their radius in the page's units.
 */
export function coloringStampPart(
  stamp: ColoringStamp,
  ratio: number,
  x: number,
  y: number,
  picked: boolean,
  reach: number,
): 'bin' | 'turn' | 'body' | null {
  const { width, height } = coloringStampSize(stamp, ratio);
  const [dx, dy] = fromStamp(stamp, x, y);
  if (picked) {
    if (Math.hypot(dx - width / 2, dy - height / 2) <= reach) return 'turn';
    if (Math.hypot(dx + width / 2, dy + height / 2) <= reach) return 'bin';
  }

  return Math.abs(dx) <= width / 2 + 10 && Math.abs(dy) <= height / 2 + 10 ? 'body' : null;
}

/** The stamp on top under a point, or null. */
export function coloringStampAt(
  stamps: readonly ColoringStamp[],
  ratioOf: (key: string) => number,
  x: number,
  y: number,
): ColoringStamp | null {
  for (let i = stamps.length - 1; i >= 0; i--) {
    if (coloringStampPart(stamps[i], ratioOf(stamps[i].k), x, y, false, 0)) return stamps[i];
  }

  return null;
}

/** A stamp after the finger went from one point to another: carried by its body, or turned and grown by its handle. */
export function dragColoringStamp(
  stamp: ColoringStamp,
  way: 'body' | 'turn',
  from: readonly [number, number],
  to: readonly [number, number],
  page: { w: number; h: number },
): ColoringStamp {
  if (way === 'body') {
    const within = (value: number, most: number) => Math.round(Math.max(0, Math.min(most, value)));
    return { ...stamp, x: within(stamp.x + to[0] - from[0], page.w), y: within(stamp.y + to[1] - from[1], page.h) };
  }

  const before = Math.hypot(from[0] - stamp.x, from[1] - stamp.y) || 1;
  const after = Math.hypot(to[0] - stamp.x, to[1] - stamp.y);
  const turned = Math.atan2(to[1] - stamp.y, to[0] - stamp.x) - Math.atan2(from[1] - stamp.y, from[0] - stamp.x);
  const r = Math.round(stamp.r + (turned * 180) / Math.PI);
  return {
    ...stamp,
    s: Math.round(Math.max(COLORING_STAMP_SMALLEST, Math.min(COLORING_STAMP_BIGGEST, (stamp.s * after) / before))),
    r: ((r % 360) + 360) % 360,
  };
}

/* ---------- the mirror ---------- */

/** Nearer than this to the sheet's middle, the glass stands in the middle: a page's hero is drawn round it. */
const AXIS_SNAP = 16;

/**
 * Where the mirror's glass stands when the child puts it at `x` (owner, 2026-12-20: a butterfly
 * anywhere, not in the sheet's middle alone): under the finger that begins the first line, and then
 * wherever its handle is carried.
 */
export function coloringAxisAt(x: number, w: number): number {
  const at = Math.round(Math.max(0, Math.min(w, x)));
  return Math.abs(at - w / 2) <= AXIS_SNAP ? Math.round(w / 2) : at;
}

/** So near what was drawn at the glass a new line is one more of the same figure. */
const SAME_FIGURE = 90;

/**
 * Where the glass stands for a line that begins at x, y (owner, 2026-12-20: with the mirror on, whatever is
 * drawn is mirrored at once — a figure begun aside was mirrored past the sheet's edge, round the first one's
 * glass). By the figure drawn at it the glass stays, so a wing gets its spots; a line begun away from that
 * figure is a new one, with its own glass under the finger. `held`: its handle was carried there by the child,
 * and waits for the first line.
 */
export function coloringAxisFor(ops: readonly ColoringOp[], axis: number | null, held: boolean, x: number, y: number, w: number): number {
  if (axis === null) return coloringAxisAt(x, w);

  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  compactColoringOps(ops).forEach((op) => {
    if (op.t !== 's' || !op.m || (op.v ?? w / 2) !== axis) return;
    for (let i = 0; i + 1 < op.p.length; i += 2) {
      const other = mirrorColoringX(op.p[i], axis);
      left = Math.min(left, op.p[i], other);
      right = Math.max(right, op.p[i], other);
      top = Math.min(top, op.p[i + 1]);
      bottom = Math.max(bottom, op.p[i + 1]);
    }
  });

  if (right < left) return held ? axis : coloringAxisAt(x, w);
  const by = x >= left - SAME_FIGURE && x <= right + SAME_FIGURE && y >= top - SAME_FIGURE && y <= bottom + SAME_FIGURE;
  const other = mirrorColoringX(x, axis);
  return by && other >= 0 && other <= w ? axis : coloringAxisAt(x, w);
}

/** A point's other side in a glass at `axis`. */
export function mirrorColoringX(x: number, axis: number): number {
  return 2 * axis - x;
}

/** A stroke's points on the other side of its glass; `axis` none is the sheet's middle. */
export function mirrorColoringPoints(p: readonly number[], w: number, axis: number = w / 2): number[] {
  return p.map((value, i) => (i % 2 === 0 ? mirrorColoringX(value, axis) : value));
}

/* ---------- the movie ---------- */

/** The longest a drawing takes to draw itself, and the shortest. */
export const COLORING_MOVIE_MS = 9000;
export const COLORING_MOVIE_SHORTEST_MS = 1500;

export interface ColoringMovieStep {
  op: ColoringFill | ColoringStroke | ColoringStamp | ColoringOwnLine;
  /** When it begins and is done, from the movie's start. */
  from: number;
  to: number;
}

/**
 * A drawing as the movie of itself: every action in its order, a long line longer, all of it in
 * COLORING_MOVIE_MS however much was done. `ops` as they are on the page, unpacked.
 */
export function coloringMovie(ops: readonly ColoringOp[]): { steps: ColoringMovieStep[]; duration: number } {
  const acts = compactColoringStamps(compactColoringOps(ops)).filter(
    (op): op is ColoringMovieStep['op'] => op.t !== 'x' && !(op.t === 's' && op.c === COLORING_ERASER && op.p.length < 2),
  );
  const weights = acts.map((op) => (op.t === 's' || op.t === 'l' ? 150 + Math.sqrt(op.p.length / 2) * 90 : 420));
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  if (whole === 0) return { steps: [], duration: 0 };

  const duration = Math.max(COLORING_MOVIE_SHORTEST_MS, Math.min(COLORING_MOVIE_MS, whole));
  let at = 0;
  const steps = acts.map((op, i) => {
    const from = (at / whole) * duration;
    at += weights[i];
    return { op, from, to: (at / whole) * duration };
  });

  return { steps, duration };
}

/** The points of a stroke drawn so far, `part` from 0 to 1: one at least. */
export function coloringStrokeSoFar(p: readonly number[], part: number): number[] {
  return p.slice(0, Math.max(1, Math.ceil((p.length / 2) * Math.max(0, Math.min(1, part)))) * 2);
}

export interface ColoringInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ColoringRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ColoringLayout {
  /** What a unit of the drawn toys measures here: 1 on a phone 740 by 360. */
  unit: number;
  /** The column of toys at the left. */
  tools: ColoringRect;
  /** The box of crayons at the right. */
  box: ColoringRect;
  /** What is left between them, where the sheet stands. */
  stage: ColoringRect;
  /** The paper itself, its rim of white around it. */
  paper: ColoringRect;
}

const COLORING_ROOM = { width: 740, height: 360, gap: 8, tools: 54, box: 170, column: 37, rim: 5, maxUnit: 1.8 };

/**
 * How the screen is divided, from the room the page has: the toys grow with it
 * up to a limit and the sheet takes the rest, whole. A game measures its stage,
 * never the screen, and so does this.
 */
export function layoutColoringScreen(
  width: number,
  height: number,
  page: { w: number; h: number },
  insets: ColoringInsets = { top: 0, right: 0, bottom: 0, left: 0 },
  /** How many crayons the box holds: a fifth column makes it wider. */
  crayons: number = COLORING_FREE_CRAYON_COUNT,
): ColoringLayout {
  const { gap, tools, rim } = COLORING_ROOM;
  const box = COLORING_ROOM.box + (coloringCrayonGrid(crayons).columns - 4) * COLORING_ROOM.column;
  const unit = Math.max(
    0.1,
    Math.min(
      COLORING_ROOM.maxUnit,
      (width - insets.left - insets.right) / COLORING_ROOM.width,
      (height - insets.top - insets.bottom) / COLORING_ROOM.height,
    ),
  );

  const left = Math.max(insets.left, gap * unit);
  const right = Math.max(insets.right, gap * unit);
  const top = Math.max(insets.top, gap * unit);
  const bottom = Math.max(insets.bottom, gap * unit);
  const across = Math.max(0, height - top - bottom);

  const toolRect = { x: left, y: top, width: tools * unit, height: across };
  const boxRect = { x: width - right - box * unit, y: top, width: box * unit, height: across };

  const stageX = toolRect.x + toolRect.width + gap * unit;
  const stage = { x: stageX, y: top, width: Math.max(0, boxRect.x - gap * unit - stageX), height: across };

  const room = rim * unit * 2;
  const scale = Math.max(0, Math.min((stage.width - room) / page.w, (stage.height - room) / page.h));
  const paperWidth = Math.floor(page.w * scale);
  const paperHeight = Math.floor(page.h * scale);

  return {
    unit,
    tools: toolRect,
    box: boxRect,
    stage,
    paper: {
      x: stage.x + (stage.width - paperWidth) / 2,
      y: stage.y + (stage.height - paperHeight) / 2,
      width: paperWidth,
      height: paperHeight,
    },
  };
}
