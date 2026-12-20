/**
 * Drawing by steps (owner, 2026-12-20): a page shown line by line. A dot runs along the next line, the
 * child goes over it with a finger, and the line stays as the child's own; the last one drawn, the
 * picture is coloured in as any page. Nothing is lost here: a finger that slips has only to go on.
 *
 * A step is one thing of the picture, "two ears", and is made of lines, each one move of the pen:
 * x, y, x, y… in the page's units, its points near one another.
 */
import { type ColoringOp, type ColoringOwnLine } from './coloring.js';
/** How far from the line a finger may go, in the page's units. */
export declare const COLORING_STEP_REACH = 46;
/** So much of a line gone over, it is drawn once the finger lifts; so much, at once. */
export declare const COLORING_STEP_DONE = 0.86;
export declare const COLORING_STEP_WHOLE = 0.985;
/** How broad a child's own line is: the lines of the other pages. */
export declare const COLORING_OWN_LINE_WIDTH = 13;
/** The crayon it is drawn with: the colour of every page's lines. */
export declare const COLORING_OWN_LINE_COLOR = "#111111";
/** The lines drawn so far, in their order. */
export declare function coloringOwnLines(ops: readonly ColoringOp[]): ColoringOwnLine[];
export interface ColoringStepPlace {
    /** The step it belongs to, the line within it, and the line counted from the first. */
    step: number;
    line: number;
    n: number;
    p: readonly number[];
}
/** The line to draw next, or null once every one is drawn. */
export declare function nextColoringLine(steps: ReadonlyArray<ReadonlyArray<readonly number[]>>, ops: readonly ColoringOp[]): ColoringStepPlace | null;
/** Marks the points of a line a finger at x, y goes over; answers how much of the line is gone over by now. */
export declare function coverColoringLine(p: readonly number[], covered: boolean[], x: number, y: number): number;
/**
 * The child's line: the true one, pulled a little to where the finger went, so it is the child's own
 * hand and still closes what is to be filled. `drawn` is every point of the finger, x, y, x, y…
 */
export declare function ownColoringLine(p: readonly number[], drawn: readonly number[]): number[];
/** How long the dot takes to run a line: a long one longer. */
export declare function coloringShowMs(p: readonly number[]): number;
/** A line as an SVG path, its points joined smoothly; `part` of it from its beginning. */
export declare function coloringLinePath(p: readonly number[], part?: number): string;
