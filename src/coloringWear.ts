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

import {
  COLORING_ERASER,
  COLORING_STAMP_BIGGEST,
  COLORING_STAMP_SMALLEST,
  coloringStampSize,
  coloringStamps,
  compactColoringOps,
  mirrorColoringPoints,
  type ColoringOp,
  type ColoringStamp,
} from './coloring.js';
import { coloringHeroContours } from './coloringWorld.js';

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
export const COLORING_WEAR: Readonly<Record<string, ColoringWear>> = {
  hat: { slot: 'head', seat: [0.22, 0.9, 0.8, 0.62] },
  cap: { slot: 'head', seat: [0.02, 0.86, 0.8, 0.74] },
  'party-hat': { slot: 'head', seat: [0.02, 0.95, 0.98, 0.8] },
  crown: { slot: 'head', seat: [0.1, 0.78, 0.9, 0.78] },
  glasses: { slot: 'eye', seat: [0.57, 0.5, 0.97, 0.5], front: [0.25, 0.5, 0.75, 0.5] },
  sunglasses: { slot: 'eye', seat: [0.57, 0.5, 0.97, 0.5], front: [0.25, 0.5, 0.75, 0.5] },
  scarf: { slot: 'neck', seat: [0.27, 0.2, 0.71, 0.2] },
};

/** Nearer than this to its place, in the page's units, a thing carried is drawn to it. */
const REACH = 70;

/** The stamp as it is when nobody wears it: its own picture, looking its own way. */
export function bareColoringStamp(stamp: ColoringStamp): ColoringStamp {
  const { u: _worn, f: _flipped, ...bare } = stamp;
  return bare;
}

/** The stamp put on the hero, or null when it is no such thing or the hero has no place for it. */
export function wearColoringStamp(stamp: ColoringStamp, ratio: number, fit: ColoringFit): ColoringStamp | null {
  const wear = COLORING_WEAR[stamp.k];
  if (!wear) return null;
  const front = wear.slot === 'eye' && !fit.eye;
  const line = front ? fit.eyes : fit[wear.slot];
  if (!line || (front && !wear.front)) return null;

  const flipped = fit.faces < 0 && !front;
  const [ax, ay, bx, by] = front && wear.front ? wear.front : wear.seat;
  // Looking the other way the picture is turned over, and its line's ends change places.
  const seat = flipped ? [1 - bx, by, 1 - ax, ay] : [ax, ay, bx, by];
  const { width, height } = coloringStampSize({ s: 100 }, ratio);
  const from = [(seat[0] - 0.5) * width, (seat[1] - 0.5) * height];
  const to = [(seat[2] - 0.5) * width, (seat[3] - 0.5) * height];

  const grow = Math.hypot(line[2] - line[0], line[3] - line[1]) / Math.hypot(to[0] - from[0], to[1] - from[1]);
  const s = Math.max(COLORING_STAMP_SMALLEST, Math.min(COLORING_STAMP_BIGGEST, Math.round(grow * 100)));
  const turn = Math.atan2(line[3] - line[1], line[2] - line[0]) - Math.atan2(to[1] - from[1], to[0] - from[0]);
  const mx = (((from[0] + to[0]) / 2) * s) / 100;
  const my = (((from[1] + to[1]) / 2) * s) / 100;
  const r = Math.round((turn * 180) / Math.PI);

  return {
    ...bareColoringStamp(stamp),
    x: Math.round((line[0] + line[2]) / 2 - (mx * Math.cos(turn) - my * Math.sin(turn))),
    y: Math.round((line[1] + line[3]) / 2 - (mx * Math.sin(turn) + my * Math.cos(turn))),
    s,
    r: ((r % 360) + 360) % 360,
    u: front ? 2 : 1,
    ...(flipped ? { f: 1 as const } : {}),
  };
}

/**
 * A stamp as it is let go, or on its way under the finger: on the hero when it is near its place — or
 * `anywhere`, for one just put with a tap on the hero — else itself, bare.
 */
export function fitColoringStamp(stamp: ColoringStamp, ratio: number, fit: ColoringFit | null | undefined, anywhere = false): ColoringStamp {
  const bare = bareColoringStamp(stamp);
  const worn = fit ? wearColoringStamp(stamp, ratio, fit) : null;
  return worn && (anywhere || Math.hypot(stamp.x - worn.x, stamp.y - worn.y) <= REACH) ? worn : bare;
}

/** What has to come off for this one to be put on: one thing on the head, one on the eyes, one round the neck. */
export function coloringWornBefore(stamps: readonly ColoringStamp[], stamp: ColoringStamp): ColoringStamp[] {
  const slot = stamp.u ? COLORING_WEAR[stamp.k]?.slot : undefined;
  return slot ? stamps.filter((other) => other.i !== stamp.i && other.u && COLORING_WEAR[other.k]?.slot === slot) : [];
}

/** The picture a stamp is drawn with: `hat`, `hat-worn`, `glasses-front`. */
export function coloringStampPicture(stamp: Pick<ColoringStamp, 'k' | 'u'>): string {
  return stamp.u === 1 ? `${stamp.k}-worn` : stamp.u === 2 ? `${stamp.k}-front` : stamp.k;
}

const LAYERS: Record<ColoringWearSlot, number> = { neck: 1, eye: 2, head: 3 };

/** Stamps in the order they are drawn: a brim over the glasses, the glasses over the scarf, whatever was put on first. */
export function layerColoringStamps(stamps: readonly ColoringStamp[]): ColoringStamp[] {
  const layer = (stamp: ColoringStamp) => (stamp.u ? LAYERS[COLORING_WEAR[stamp.k]?.slot ?? 'neck'] : 0);
  return stamps.map((stamp, at) => ({ stamp, at })).sort((a, b) => layer(a.stamp) - layer(b.stamp) || a.at - b.at).map(({ stamp }) => stamp);
}

/** Whether a point is on the hero, by its contours as the cutter writes them. */
export function coloringContoursHold(contours: readonly string[]): (x: number, y: number) => boolean {
  const rings = contours.map((contour) => {
    const steps = (contour.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    const ring: Array<[number, number]> = [];
    for (let i = 0; i + 1 < steps.length; i += 2) {
      const last = ring[ring.length - 1];
      ring.push(last ? [last[0] + steps[i], last[1] + steps[i + 1]] : [steps[i], steps[i + 1]]);
    }
    return ring;
  });

  return (x, y) =>
    rings.some((ring) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    });
}

/**
 * Whether the hero itself was coloured or dressed, so it has something to live in its world with: a
 * hill drawn on beside it does not bring it there white. The drawing as it is on the page, unpacked.
 */
export function coloringHeroTouched(page: { w: number; areas: readonly string[]; hero: readonly number[] }, ops: readonly ColoringOp[]): boolean {
  const now = compactColoringOps(ops);
  if (now.some((op) => op.t === 'f' && page.hero.includes(op.a)) || coloringStamps(now).some((stamp) => stamp.u)) return true;

  const onHero = coloringContoursHold(coloringHeroContours(page.areas, page.hero));
  const touches = (p: readonly number[]) => p.some((x, i) => i % 2 === 0 && onHero(x, p[i + 1]));
  return now.some((op) => op.t === 's' && op.c !== COLORING_ERASER && (touches(op.p) || (op.m === 1 && touches(mirrorColoringPoints(op.p, page.w, op.v)))));
}
