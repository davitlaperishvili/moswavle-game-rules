/**
 * Things a hero wears (owner, 2026-12-20: a hat lay on the picture, it was not put on). A hat, glasses
 * or a scarf let go near its place on the page's hero sits there by itself, at the size and the slant
 * of that place, and looks worn: its picture is the one with the head in it (`<key>-worn`), and it
 * looks where the hero does. Carried away, it is a stamp like any other again.
 *
 * A place is a line across the hero, drawn in the admin from its left end to its right: where a hat's
 * rim goes, across an eye (or from eye to eye on a face seen from the front), across the neck. A
 * thing has the same line on its own picture. Putting one line on the other is the whole of it.
 */
import { type ColoringOp, type ColoringStamp } from './coloring.js';
export type ColoringWearSlot = 'head' | 'eye' | 'neck';
/** x and y of a line's left end, then of its right one, in the page's units. */
export type ColoringFitLine = readonly [number, number, number, number];
/** Where a page's hero wears things; a place it has not is not there. */
export interface ColoringFit {
    /** Where it looks: 1 to the right, -1 to the left. */
    faces: 1 | -1;
    head?: ColoringFitLine;
    /** Across the one eye seen from the side. */
    eye?: ColoringFitLine;
    /** From the middle of one eye to the other's, on a face seen from the front. */
    eyes?: ColoringFitLine;
    neck?: ColoringFitLine;
}
interface ColoringWear {
    slot: ColoringWearSlot;
    /** The same line on the worn picture, in shares of its width and height, as it looks to the right. */
    seat: ColoringFitLine;
    /** On the picture for a face seen from the front. */
    front?: ColoringFitLine;
}
/** What can be worn, by the stamp's key. Its pictures are drawn by the platform's asset-sourcing/coloring/worn-stamps.cjs. */
export declare const COLORING_WEAR: Readonly<Record<string, ColoringWear>>;
/** The stamp as it is when nobody wears it: its own picture, looking its own way. */
export declare function bareColoringStamp(stamp: ColoringStamp): ColoringStamp;
/** The stamp put on the hero, or null when it is no such thing or the hero has no place for it. */
export declare function wearColoringStamp(stamp: ColoringStamp, ratio: number, fit: ColoringFit): ColoringStamp | null;
/**
 * A stamp as it is let go, or on its way under the finger: on the hero when it is near its place — or
 * `anywhere`, for one just put with a tap on the hero — else itself, bare.
 */
export declare function fitColoringStamp(stamp: ColoringStamp, ratio: number, fit: ColoringFit | null | undefined, anywhere?: boolean): ColoringStamp;
/** What has to come off for this one to be put on: one thing on the head, one on the eyes, one round the neck. */
export declare function coloringWornBefore(stamps: readonly ColoringStamp[], stamp: ColoringStamp): ColoringStamp[];
/** The picture a stamp is drawn with: `hat`, `hat-worn`, `glasses-front`. */
export declare function coloringStampPicture(stamp: Pick<ColoringStamp, 'k' | 'u'>): string;
/** Stamps in the order they are drawn: a brim over the glasses, the glasses over the scarf, whatever was put on first. */
export declare function layerColoringStamps(stamps: readonly ColoringStamp[]): ColoringStamp[];
/** Whether a point is on the hero, by its contours as the cutter writes them. */
export declare function coloringContoursHold(contours: readonly string[]): (x: number, y: number) => boolean;
/**
 * Whether the hero itself was coloured or dressed, so it has something to live in its world with: a
 * hill drawn on beside it does not bring it there white. The drawing as it is on the page, unpacked.
 */
export declare function coloringHeroTouched(page: {
    w: number;
    areas: readonly string[];
    hero: readonly number[];
}, ops: readonly ColoringOp[]): boolean;
export {};
