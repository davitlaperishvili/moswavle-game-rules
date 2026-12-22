/**
 * The magic pencil (owner, 2026-12-22): letters, digits and shapes gone over with a finger, the collection beside
 * "Learn to draw". A page is a broad pale band along the pen's path; it fills with a rainbow behind the finger, stroke
 * after stroke, in the order and the direction of writing, as the copybook's letter does (letter_trace). Nothing is
 * lost here: off the band the ink stays where it was and the dot shows the way again, and a child whose finger will not
 * follow a stroke sees it draw itself (coloringHelpAfter). Everything is in the sheet's units, 1024 × 768.
 *
 * A page is gone over three times (owner, the same day), each a little harder — over the band, by dots, from memory —
 * and each time another picture comes alive out of it: a thing whose name begins with the letter, as many things as the
 * digit says, a thing of that shape. A path is gone over by the one who walks it, to what waits at its end.
 */
type Line = readonly number[];
type Steps = ReadonlyArray<ReadonlyArray<Line>>;
/** The tabs of the collection, in their order: the three alphabets, the digits, the shapes, the paths. */
export declare const COLORING_TRACE_TABS: readonly ["ka", "ru", "en", "digits", "shapes", "paths"];
export type ColoringTraceTab = (typeof COLORING_TRACE_TABS)[number];
/** The sheet, how broad the band is, how far apart the points of a path are, and the band's own colour. */
export declare const COLORING_TRACE_SHEET: {
    readonly w: 1024;
    readonly h: 768;
};
/** The broad band; a page of the copybook's letters says its own, thinner. */
export declare const COLORING_TRACE_WIDTH = 76;
export declare const COLORING_TRACE_STEP = 12;
export declare const COLORING_TRACE_PALE = "#dfe8f4";
/**
 * How near the finger keeps: `reach` from the path to go along it, `off` to have left it, `touch` from where the ink
 * ends to take it up, `ahead` points it may gain in one look — it never jumps to another loop of the same stroke —
 * and `end` points from the stroke's last one it is done.
 */
export declare const COLORING_TRACE: {
    readonly reach: 70;
    readonly off: 125;
    readonly touch: 110;
    readonly ahead: 9;
    readonly end: 3;
};
/** How many times a page is gone over. */
export declare const COLORING_TRACE_ROUNDS = 3;
/** The round a page opens on, by how many of it the child has done: the next one, and from the first again after the last. */
export declare const coloringTraceRoundAt: (stars: number) => number;
/** How big what shows the way is beside a band: the start, the dots, the pencil. */
export declare const coloringTraceMark: (band: number) => number;
/** Where the tracing stands: the stroke gone over now, and the point of it the ink has reached. */
export type ColoringTraceAt = {
    stroke: number;
    point: number;
};
/** The strokes of a page in their order, whatever steps they are in. */
export declare function coloringTraceStrokes(steps: Steps): Line[];
/** A finger put down near where the ink ends takes the stroke up. */
export declare function coloringTraceTouch(strokes: readonly Line[], at: ColoringTraceAt, x: number, y: number, band?: number): boolean;
/**
 * What a finger at x, y does in the middle of a stroke: the ink goes on to `point`, or the finger is off the band.
 * The ink goes to the point nearest the finger, never the furthest in its reach: at a sharp corner that one is
 * round it already, and a finger going into the corner would be left behind. A finger behind the ink is not off.
 */
export declare function coloringTraceMove(strokes: readonly Line[], at: ColoringTraceAt, x: number, y: number, band?: number): {
    off: boolean;
    point: number;
    done: boolean;
};
/**
 * What the pencil writes with (owner, 2026-12-22): the rainbow, which is first, and seven plain colours. A letter is of
 * one colour, whichever was picked last. The plugin keeps the number (Moswavle_ColoringHandler::TRACE_INKS): add at the end.
 */
export declare const COLORING_TRACE_INKS: ReadonlyArray<string | null>;
/** The rainbow in short, for its swatch. */
export declare const COLORING_TRACE_RAINBOW: readonly string[];
/** The rainbow's colour so far along the way. */
export declare function coloringTraceColor(length: number): string;
/** A path of points, corners as they are. */
export declare function coloringTracePath(p: Line): string;
/**
 * What is left of a stroke, dotted along its middle, as one path of dots to be drawn with round ends. They are the
 * stroke's own points, so none moves as the ink goes on: the ink only covers them (owner, 2026-12-22: a dash
 * measured from the ink's end ran along with it).
 */
export declare function coloringTraceDots(p: Line, from: number): string;
/** The ink as it is now, in pieces, each its colour: every stroke before `at` whole, its own as far as it went. All of it with no `at`. */
export declare function coloringTraceInk(steps: Steps, at?: ColoringTraceAt, ink?: number): Array<{
    d: string;
    color: string;
}>;
export type ColoringAliveBox = {
    x: number;
    y: number;
    size: number;
};
/** Where a page gone over goes, and the pictures that come out of it: middles and sizes in the sheet's units. */
export type ColoringAlive = {
    /** The letter itself: its middle moves by x, y and it shrinks to `scale`; a shape gives its place to the thing and is `gone`. */
    letter: {
        x: number;
        y: number;
        scale: number;
        gone: boolean;
    };
    things: ColoringAliveBox[];
    /** The thing's name under it. */
    word: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
};
/** The sheet once a page is gone over: `count` pictures for a digit (none is one empty thing), one for all else. */
export declare function layoutColoringAlive(tab: ColoringTraceTab, count?: number): ColoringAlive;
/** What came alive stands so long to be looked at, then goes to its corner, and the next round begins by itself (owner, 2026-12-22). */
export declare const COLORING_ALIVE_LEAVE_MS = 700;
export declare const coloringAliveStayMs: (tab: ColoringTraceTab, count?: number) => number;
/**
 * Where the pictures of the rounds done stand while the page is gone over again: for each of the two, a box for every
 * thing of it. They take the two corners of the sheet with the most room beside the strokes, the left ones first.
 */
export declare function layoutColoringKept(tab: ColoringTraceTab, count: number, steps: Steps, band?: number): ColoringAliveBox[][];
export type ColoringTraceLayout = {
    /** Pixels a unit of the screen's furniture: a round button is 50. */
    unit: number;
    paper: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /** The columns of buttons at the sheet's two sides. */
    left: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    right: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
};
/** The sheet in the middle, as big as it goes, and a column of buttons at each side of it. */
export declare function layoutColoringTrace(width: number, height: number, insets?: {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
}): ColoringTraceLayout;
export {};
