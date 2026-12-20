"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLORING_WEAR = void 0;
exports.bareColoringStamp = bareColoringStamp;
exports.wearColoringStamp = wearColoringStamp;
exports.fitColoringStamp = fitColoringStamp;
exports.coloringWornBefore = coloringWornBefore;
exports.coloringStampPicture = coloringStampPicture;
exports.layerColoringStamps = layerColoringStamps;
exports.coloringContoursHold = coloringContoursHold;
exports.coloringHeroTouched = coloringHeroTouched;
const coloring_js_1 = require("./coloring.js");
const coloringWorld_js_1 = require("./coloringWorld.js");
/** What can be worn, by the stamp's key. Its pictures are drawn by the platform's asset-sourcing/coloring/worn-stamps.cjs. */
exports.COLORING_WEAR = {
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
function bareColoringStamp(stamp) {
    const { u: _worn, f: _flipped, ...bare } = stamp;
    return bare;
}
/** The stamp put on the hero, or null when it is no such thing or the hero has no place for it. */
function wearColoringStamp(stamp, ratio, fit) {
    const wear = exports.COLORING_WEAR[stamp.k];
    if (!wear)
        return null;
    const front = wear.slot === 'eye' && !fit.eye;
    const line = front ? fit.eyes : fit[wear.slot];
    if (!line || (front && !wear.front))
        return null;
    const flipped = fit.faces < 0 && !front;
    const [ax, ay, bx, by] = front && wear.front ? wear.front : wear.seat;
    // Looking the other way the picture is turned over, and its line's ends change places.
    const seat = flipped ? [1 - bx, by, 1 - ax, ay] : [ax, ay, bx, by];
    const { width, height } = (0, coloring_js_1.coloringStampSize)({ s: 100 }, ratio);
    const from = [(seat[0] - 0.5) * width, (seat[1] - 0.5) * height];
    const to = [(seat[2] - 0.5) * width, (seat[3] - 0.5) * height];
    const grow = Math.hypot(line[2] - line[0], line[3] - line[1]) / Math.hypot(to[0] - from[0], to[1] - from[1]);
    const s = Math.max(coloring_js_1.COLORING_STAMP_SMALLEST, Math.min(coloring_js_1.COLORING_STAMP_BIGGEST, Math.round(grow * 100)));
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
        ...(flipped ? { f: 1 } : {}),
    };
}
/**
 * A stamp as it is let go, or on its way under the finger: on the hero when it is near its place — or
 * `anywhere`, for one just put with a tap on the hero — else itself, bare.
 */
function fitColoringStamp(stamp, ratio, fit, anywhere = false) {
    const bare = bareColoringStamp(stamp);
    const worn = fit ? wearColoringStamp(stamp, ratio, fit) : null;
    return worn && (anywhere || Math.hypot(stamp.x - worn.x, stamp.y - worn.y) <= REACH) ? worn : bare;
}
/** What has to come off for this one to be put on: one thing on the head, one on the eyes, one round the neck. */
function coloringWornBefore(stamps, stamp) {
    const slot = stamp.u ? exports.COLORING_WEAR[stamp.k]?.slot : undefined;
    return slot ? stamps.filter((other) => other.i !== stamp.i && other.u && exports.COLORING_WEAR[other.k]?.slot === slot) : [];
}
/** The picture a stamp is drawn with: `hat`, `hat-worn`, `glasses-front`. */
function coloringStampPicture(stamp) {
    return stamp.u === 1 ? `${stamp.k}-worn` : stamp.u === 2 ? `${stamp.k}-front` : stamp.k;
}
const LAYERS = { neck: 1, eye: 2, head: 3 };
/** Stamps in the order they are drawn: a brim over the glasses, the glasses over the scarf, whatever was put on first. */
function layerColoringStamps(stamps) {
    const layer = (stamp) => (stamp.u ? LAYERS[exports.COLORING_WEAR[stamp.k]?.slot ?? 'neck'] : 0);
    return stamps.map((stamp, at) => ({ stamp, at })).sort((a, b) => layer(a.stamp) - layer(b.stamp) || a.at - b.at).map(({ stamp }) => stamp);
}
/** Whether a point is on the hero, by its contours as the cutter writes them. */
function coloringContoursHold(contours) {
    const rings = contours.map((contour) => {
        const steps = (contour.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        const ring = [];
        for (let i = 0; i + 1 < steps.length; i += 2) {
            const last = ring[ring.length - 1];
            ring.push(last ? [last[0] + steps[i], last[1] + steps[i + 1]] : [steps[i], steps[i + 1]]);
        }
        return ring;
    });
    return (x, y) => rings.some((ring) => {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i];
            const [xj, yj] = ring[j];
            if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
                inside = !inside;
        }
        return inside;
    });
}
/**
 * Whether the hero itself was coloured or dressed, so it has something to live in its world with: a
 * hill drawn on beside it does not bring it there white. The drawing as it is on the page, unpacked.
 */
function coloringHeroTouched(page, ops) {
    const now = (0, coloring_js_1.compactColoringOps)(ops);
    if (now.some((op) => op.t === 'f' && page.hero.includes(op.a)) || (0, coloring_js_1.coloringStamps)(now).some((stamp) => stamp.u))
        return true;
    const onHero = coloringContoursHold((0, coloringWorld_js_1.coloringHeroContours)(page.areas, page.hero));
    const touches = (p) => p.some((x, i) => i % 2 === 0 && onHero(x, p[i + 1]));
    return now.some((op) => op.t === 's' && op.c !== coloring_js_1.COLORING_ERASER && (touches(op.p) || (op.m === 1 && touches((0, coloring_js_1.mirrorColoringPoints)(op.p, page.w, op.v)))));
}
