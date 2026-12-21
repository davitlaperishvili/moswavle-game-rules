/**
 * Drawing by steps (owner, 2026-12-20): a page shown line by line. A dot runs along the next line, the
 * child goes over it with a finger, and what the finger drew stays as it drew it — nothing is straightened
 * (owner, 2026-12-20: on paper nothing corrects itself), only the pale line under it goes. The last one
 * drawn, the picture is coloured in as any page, its areas fitted to the child's own lines. Nothing is
 * lost here: a finger that slips has only to go on.
 *
 * A step is one thing of the picture, "two ears", and is made of lines, each one move of the pen:
 * x, y, x, y… in the page's units, its points near one another. The child may draw a line in as many
 * strokes as it likes, each kept apart.
 */
import { type ColoringOp, type ColoringOwnLine } from './coloring.js';
import type { ColoringFit } from './coloringWear.js';
type Steps = ReadonlyArray<ReadonlyArray<readonly number[]>>;
/** How far from the line a finger may go, in the page's units. */
export declare const COLORING_STEP_REACH = 46;
/** So much of a line gone over, it is drawn — once the finger lifts, never under it. */
export declare const COLORING_STEP_DONE = 0.95;
/** How broad a child's own line is: the lines of the other pages. */
export declare const COLORING_OWN_LINE_WIDTH = 13;
/** The crayon it is drawn with: the colour of every page's lines. */
export declare const COLORING_OWN_LINE_COLOR = "#111111";
/** The strokes of the child's own lines so far, in their order. */
export declare function coloringOwnLines(ops: readonly ColoringOp[]): ColoringOwnLine[];
/** What the finger drew, as it is kept: its own points, the crowded ones left out. */
export declare function ownColoringStroke(drawn: readonly number[]): number[];
/**
 * What a finger drew as a stroke of line `n`, or null when it is none of it: a touch, a scribble away from
 * the line, a stroke that goes near it for less than STROKE_NEAR of its way, or one more time over what is drawn already.
 */
export declare function takeColoringStroke(place: Pick<ColoringStepPlace, 'n' | 'p'>, ops: readonly ColoringOp[], drawn: readonly number[]): ColoringOwnLine | null;
/**
 * After so many strokes in a row that were none of the line, the line draws itself (owner, 2026-12-21: «после 3
 * неудачных попыток… для 6–7+ после 5»): a child who cannot follow it is not left in front of it. By the child's age.
 */
export declare function coloringHelpAfter(age: number | null | undefined): number;
/** The stroke a line draws itself with: what is left of it, kept as a finger's stroke is. */
export declare function coloringHelpStroke(place: Pick<ColoringStepPlace, 'n' | 'left'>): ColoringOwnLine;
export interface ColoringStepPlace {
    /** The step it belongs to, the line within it, and the line counted from the first. */
    step: number;
    line: number;
    n: number;
    p: readonly number[];
    /** What of it is still to be drawn: the whole, or the longest piece the strokes left out. */
    left: readonly number[];
    /** The child has drawn a part of it. */
    begun: boolean;
}
/** The line to draw next, or null once every one is drawn. */
export declare function nextColoringLine(steps: Steps, ops: readonly ColoringOp[]): ColoringStepPlace | null;
/**
 * The page's areas as the child drew its lines: what the bucket fills goes to the child's own line, not to
 * the one that was shown. The same areas until every line is drawn. Written as the cutter writes them.
 */
export declare function coloringOwnAreas(areas: readonly string[], steps: Steps | null | undefined, ops: readonly ColoringOp[]): readonly string[];
/** Where the hero wears things, moved with the child's lines near each place. */
export declare function coloringOwnFit(fit: ColoringFit, steps: Steps | null | undefined, ops: readonly ColoringOp[]): ColoringFit;
/** How long the dot takes to run a line: a long one longer. */
export declare function coloringShowMs(p: readonly number[]): number;
/** A line as an SVG path, its points joined smoothly; `part` of it from its beginning. */
export declare function coloringLinePath(p: readonly number[], part?: number): string;
export {};
