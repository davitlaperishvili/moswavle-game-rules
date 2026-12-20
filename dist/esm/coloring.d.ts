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
export declare const COLORING_COLORS: readonly ["#e53935", "#fb8c00", "#fdd835", "#aed63f", "#2e9e4f", "#00acc1", "#39b6f5", "#1e6fe5", "#3f3db5", "#8e24aa", "#ec407a", "#f8bbd0", "#ffd2a6", "#8d6e63", "#5d4037", "#90a4ae", "#212121", "#ffffff"];
/** The two magic crayons follow the plain ones: a picture for a colour, drawn the same way. */
export declare const COLORING_RAINBOW: 18;
export declare const COLORING_GLITTER: number;
/** The crayons every child has: the plain colours and the two magic ones. */
export declare const COLORING_FREE_CRAYON_COUNT: number;
/**
 * The crayons sold for a child's stars (owner, 2026-11-25), after the free ones and painted with a
 * picture as the magic ones are. A key is its tile's name in both clients (`gold.webp`) and what the
 * server sells it by; a crayon's number in a drawing is its place in the box, the first of them 20.
 * A new one goes at the end: a number once drawn with never changes.
 */
export declare const COLORING_STAR_CRAYONS: readonly ["gold", "silver", "neon-pink", "neon-green", "neon-blue", "hearts", "stars"];
export type ColoringStarCrayon = (typeof COLORING_STAR_CRAYONS)[number];
export declare const COLORING_FIRST_STAR_CRAYON: number;
export declare const COLORING_CRAYON_COUNT: number;
/** A star crayon's own colour: its toy's, its sparks', and what it paints with while its tile is not there. */
export declare const COLORING_STAR_CRAYON_TONES: Readonly<Record<ColoringStarCrayon, string>>;
/** The star crayon of that number, or null for a free one (or none). */
export declare function coloringStarCrayonKey(crayon: number): ColoringStarCrayon | null;
/** The number of the star crayon of that key, or -1. */
export declare function coloringStarCrayonIndex(key: string): number;
/** The picture a crayon paints with — 'rainbow', 'glitter' or a star crayon's key — or null for a colour. */
export declare function coloringCrayonTile(crayon: number): 'rainbow' | 'glitter' | ColoringStarCrayon | null;
/** A crayon's plain colour: its own, the magic ones' gold, a star crayon's tone. */
export declare function coloringCrayonTone(crayon: number): string;
/**
 * The box's rows for so many crayons: four a row for the free twenty, five a row once star crayons
 * stand in it too, so a crayon stays big enough for a finger.
 */
export declare function coloringCrayonGrid(count: number): {
    columns: number;
    rows: number;
};
/** The colour of a stroke of the eraser: the paper's. */
export declare const COLORING_ERASER = -1;
/** A stroke's width, in the page's own units. */
export declare const COLORING_SIZES: readonly [6, 12, 22, 36];
/** Points of a stroke nearer than this are one: a slow finger leaves no pile of them. */
export declare const COLORING_STEP = 2;
/** A long scribble is cut into pieces of this many points: what is being drawn stays quick. */
export declare const COLORING_PIECE = 300;
/** How long the colour of a fill takes to run out from the finger. */
export declare const COLORING_SPREAD_MS = 420;
/** The size of the small picture of a drawing, and of its text. */
export declare const COLORING_PREVIEW_WIDTH = 240;
export declare const COLORING_PREVIEW_MAX_CHARS = 16000;
/** The most text a drawing is kept in; past it the strokes give up every other point. */
export declare const COLORING_SAVE_MAX_CHARS = 1200000;
/** How often a drawing being changed is saved, besides when the child leaves it. */
export declare const COLORING_SAVE_EVERY_MS = 20000;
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
export declare function compactColoringOps(ops: readonly ColoringOp[]): ColoringOp[];
/** The list with the last action taken back: a scribble of many pieces goes whole. */
export declare function undoColoringOp(ops: readonly ColoringOp[]): ColoringOp[];
/** Each point as its step from the one before: the numbers are small, so the text is. */
export declare function packColoringOps(ops: readonly ColoringOp[]): ColoringOp[];
/** What packColoringOps made, as points on the page again. */
export declare function unpackColoringOps(ops: readonly ColoringOp[]): ColoringOp[];
/**
 * The drawing as the server keeps it. Hours of scribbling would go past what is
 * kept: thinned, a stroke still looks the same, and nothing a child did is lost.
 */
export declare function coloringSavedOps(ops: readonly ColoringOp[]): ColoringOp[];
/** The longer side of a stamp just put, in the page's units, and how small and how big it may be made. */
export declare const COLORING_STAMP_SIDE = 190;
export declare const COLORING_STAMP_SMALLEST = 35;
export declare const COLORING_STAMP_BIGGEST = 320;
/** The most stamps a sheet holds: past it a tap puts no more. */
export declare const COLORING_STAMPS_MAX = 60;
/**
 * The sets of the box, four tabs of up to nine pictures, the first picture of each its tab's. A key is
 * its file's name in the plugin (`assets/coloring/stamps/<key>.webp`), and the server reads the keys
 * of its own copy of this list (`Moswavle_ColoringHandler::STAMP_SETS`): change the two together.
 */
export declare const COLORING_STAMP_SETS: readonly [{
    readonly key: "hats";
    readonly items: readonly ["hat", "cap", "party-hat", "crown", "glasses", "sunglasses", "scarf", "balloon"];
}, {
    readonly key: "sea";
    readonly items: readonly ["starfish", "seashell", "coral", "seaweed", "anchor", "seahorse", "pearl"];
}, {
    readonly key: "garden";
    readonly items: readonly ["flower", "daisy", "tulip", "butterfly", "heart-shape", "star-shape", "sun", "cloud", "rainbow"];
}, {
    readonly key: "gems";
    readonly items: readonly ["gem-ruby", "gem-emerald", "gem-amber", "gem-turquoise", "treasure-chest"];
}];
/** The stamps on the sheet now, the one put or moved last on top. */
export declare function coloringStamps(ops: readonly ColoringOp[]): ColoringStamp[];
/** Every stamp once, where it stands now: a saved drawing has no need of how it got there. */
export declare function compactColoringStamps(ops: readonly ColoringOp[]): ColoringOp[];
/** The number of the next stamp put. */
export declare function nextColoringStampId(ops: readonly ColoringOp[]): number;
/** A stamp's width and height in the page's units; `ratio` is its picture's width over its height. */
export declare function coloringStampSize(stamp: Pick<ColoringStamp, 's'>, ratio: number): {
    width: number;
    height: number;
};
/**
 * What of a stamp the finger is on: the one picked has a bin at its top left corner and a handle that
 * turns and grows it at its bottom right one, `reach` their radius in the page's units.
 */
export declare function coloringStampPart(stamp: ColoringStamp, ratio: number, x: number, y: number, picked: boolean, reach: number): 'bin' | 'turn' | 'body' | null;
/** The stamp on top under a point, or null. */
export declare function coloringStampAt(stamps: readonly ColoringStamp[], ratioOf: (key: string) => number, x: number, y: number): ColoringStamp | null;
/** A stamp after the finger went from one point to another: carried by its body, or turned and grown by its handle. */
export declare function dragColoringStamp(stamp: ColoringStamp, way: 'body' | 'turn', from: readonly [number, number], to: readonly [number, number], page: {
    w: number;
    h: number;
}): ColoringStamp;
/**
 * Where the mirror's glass stands when the child puts it at `x` (owner, 2026-12-20: a butterfly
 * anywhere, not in the sheet's middle alone): under the finger that begins the first line, and then
 * wherever its handle is carried.
 */
export declare function coloringAxisAt(x: number, w: number): number;
/**
 * Where the glass stands for a line that begins at x, y (owner, 2026-12-20: with the mirror on, whatever is
 * drawn is mirrored at once — a figure begun aside was mirrored past the sheet's edge, round the first one's
 * glass). By the figure drawn at it the glass stays, so a wing gets its spots; a line begun away from that
 * figure is a new one, with its own glass under the finger. `held`: its handle was carried there by the child,
 * and waits for the first line.
 */
export declare function coloringAxisFor(ops: readonly ColoringOp[], axis: number | null, held: boolean, x: number, y: number, w: number): number;
/** A point's other side in a glass at `axis`. */
export declare function mirrorColoringX(x: number, axis: number): number;
/** A stroke's points on the other side of its glass; `axis` none is the sheet's middle. */
export declare function mirrorColoringPoints(p: readonly number[], w: number, axis?: number): number[];
/** The longest a drawing takes to draw itself, and the shortest. */
export declare const COLORING_MOVIE_MS = 9000;
export declare const COLORING_MOVIE_SHORTEST_MS = 1500;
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
export declare function coloringMovie(ops: readonly ColoringOp[]): {
    steps: ColoringMovieStep[];
    duration: number;
};
/** The points of a stroke drawn so far, `part` from 0 to 1: one at least. */
export declare function coloringStrokeSoFar(p: readonly number[], part: number): number[];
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
/**
 * How the screen is divided, from the room the page has: the toys grow with it
 * up to a limit and the sheet takes the rest, whole. A game measures its stage,
 * never the screen, and so does this.
 */
export declare function layoutColoringScreen(width: number, height: number, page: {
    w: number;
    h: number;
}, insets?: ColoringInsets, 
/** How many crayons the box holds: a fifth column makes it wider. */
crayons?: number): ColoringLayout;
