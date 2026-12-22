"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.coloringAliveStayMs = exports.COLORING_ALIVE_LEAVE_MS = exports.COLORING_TRACE_RAINBOW = exports.COLORING_TRACE_INKS = exports.coloringTraceMark = exports.coloringTraceRoundAt = exports.COLORING_TRACE_ROUNDS = exports.COLORING_TRACE = exports.COLORING_TRACE_PALE = exports.COLORING_TRACE_STEP = exports.COLORING_TRACE_WIDTH = exports.COLORING_TRACE_SHEET = exports.COLORING_TRACE_TABS = void 0;
exports.coloringTraceStrokes = coloringTraceStrokes;
exports.coloringTraceTouch = coloringTraceTouch;
exports.coloringTraceMove = coloringTraceMove;
exports.coloringTraceColor = coloringTraceColor;
exports.coloringTracePath = coloringTracePath;
exports.coloringTraceDots = coloringTraceDots;
exports.coloringTraceInk = coloringTraceInk;
exports.layoutColoringAlive = layoutColoringAlive;
exports.layoutColoringKept = layoutColoringKept;
exports.layoutColoringTrace = layoutColoringTrace;
/** The tabs of the collection, in their order: the three alphabets, the digits, the shapes, the paths. */
exports.COLORING_TRACE_TABS = ['ka', 'ru', 'en', 'digits', 'shapes', 'paths'];
/** The sheet, how broad the band is, how far apart the points of a path are, and the band's own colour. */
exports.COLORING_TRACE_SHEET = { w: 1024, h: 768 };
/** The broad band; a page of the copybook's letters says its own, thinner. */
exports.COLORING_TRACE_WIDTH = 76;
exports.COLORING_TRACE_STEP = 12;
exports.COLORING_TRACE_PALE = '#dfe8f4';
/**
 * How near the finger keeps: `reach` from the path to go along it, `off` to have left it, `touch` from where the ink
 * ends to take it up, `ahead` points it may gain in one look — it never jumps to another loop of the same stroke —
 * and `end` points from the stroke's last one it is done.
 */
exports.COLORING_TRACE = { reach: 70, off: 125, touch: 110, ahead: 9, end: 3 };
const RAINBOW = ['#ff5f6d', '#ff9a3c', '#ffd23b', '#5fd668', '#2fb8ff', '#8a6bff', '#ff6bc1'];
/** So long a way goes through the whole rainbow. */
const RAINBOW_LENGTH = 1150;
/** So many points of a path are of one colour. */
const PIECE = 2;
/** How many times a page is gone over. */
exports.COLORING_TRACE_ROUNDS = 3;
/** The round a page opens on, by how many of it the child has done: the next one, and from the first again after the last. */
const coloringTraceRoundAt = (stars) => (stars >= exports.COLORING_TRACE_ROUNDS ? 0 : Math.max(0, stars));
exports.coloringTraceRoundAt = coloringTraceRoundAt;
/** How big what shows the way is beside a band: the start, the dots, the pencil. */
const coloringTraceMark = (band) => Math.max(0.62, Math.min(1, band / exports.COLORING_TRACE_WIDTH));
exports.coloringTraceMark = coloringTraceMark;
/** On a thinner band the finger keeps a little nearer. */
const near = (most, band) => most - (exports.COLORING_TRACE_WIDTH - Math.min(exports.COLORING_TRACE_WIDTH, band)) * 0.4;
/** The strokes of a page in their order, whatever steps they are in. */
function coloringTraceStrokes(steps) {
    return steps.flat();
}
const lastPoint = (p) => p.length / 2 - 1;
/** A finger put down near where the ink ends takes the stroke up. */
function coloringTraceTouch(strokes, at, x, y, band = exports.COLORING_TRACE_WIDTH) {
    const p = strokes[at.stroke];
    if (!p)
        return false;
    const i = Math.min(at.point, lastPoint(p)) * 2;
    return Math.hypot(p[i] - x, p[i + 1] - y) <= near(exports.COLORING_TRACE.touch, band);
}
/**
 * What a finger at x, y does in the middle of a stroke: the ink goes on to `point`, or the finger is off the band.
 * The ink goes to the point nearest the finger, never the furthest in its reach: at a sharp corner that one is
 * round it already, and a finger going into the corner would be left behind. A finger behind the ink is not off.
 */
function coloringTraceMove(strokes, at, x, y, band = exports.COLORING_TRACE_WIDTH) {
    const p = strokes[at.stroke] ?? [];
    const last = lastPoint(p);
    const far = (i) => Math.hypot(p[i * 2] - x, p[i * 2 + 1] - y);
    let point = Math.min(at.point, last);
    let nearest = Infinity;
    for (let i = Math.max(0, point - exports.COLORING_TRACE.ahead); i < point; i++)
        nearest = Math.min(nearest, far(i));
    // A quick finger is followed in several looks.
    for (let from = -1; from !== point;) {
        from = point;
        let best = far(from);
        for (let i = from + 1, to = Math.min(last, from + exports.COLORING_TRACE.ahead); i <= to; i++) {
            if (far(i) < best) {
                best = far(i);
                if (best <= near(exports.COLORING_TRACE.reach, band))
                    point = i;
            }
        }
        nearest = Math.min(nearest, best);
    }
    return nearest > near(exports.COLORING_TRACE.off, band) ? { off: true, point: at.point, done: false } : { off: false, point, done: point >= last - exports.COLORING_TRACE.end };
}
/**
 * What the pencil writes with (owner, 2026-12-22): the rainbow, which is first, and seven plain colours. A letter is of
 * one colour, whichever was picked last. The plugin keeps the number (Moswavle_ColoringHandler::TRACE_INKS): add at the end.
 */
exports.COLORING_TRACE_INKS = [null, '#ff4d5e', '#ff9226', '#ffc61a', '#3ecf6a', '#2f9bff', '#8b5cf6', '#ff62b8'];
/** The rainbow in short, for its swatch. */
exports.COLORING_TRACE_RAINBOW = RAINBOW;
/** The rainbow's colour so far along the way. */
function coloringTraceColor(length) {
    const at = ((length / RAINBOW_LENGTH) % 1) * RAINBOW.length;
    const i = Math.floor(at);
    const part = (hex, k) => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16);
    const [a, b] = [RAINBOW[i % RAINBOW.length], RAINBOW[(i + 1) % RAINBOW.length]];
    return `#${[0, 1, 2].map((k) => Math.round(part(a, k) + (part(b, k) - part(a, k)) * (at - i)).toString(16).padStart(2, '0')).join('')}`;
}
/** A path of points, corners as they are. */
function coloringTracePath(p) {
    let d = `M${p[0]} ${p[1]}`;
    for (let i = 2; i + 1 < p.length; i += 2)
        d += `L${p[i]} ${p[i + 1]}`;
    return p.length < 4 ? `${d}l0.1 0` : d;
}
/**
 * What is left of a stroke, dotted along its middle, as one path of dots to be drawn with round ends. They are the
 * stroke's own points, so none moves as the ink goes on: the ink only covers them (owner, 2026-12-22: a dash
 * measured from the ink's end ran along with it).
 */
function coloringTraceDots(p, from) {
    let d = '';
    for (let i = 0; i * 2 < p.length; i += 2)
        if (i > from)
            d += `M${p[i * 2]} ${p[i * 2 + 1]}l0.1 0`;
    return d;
}
/** The ink as it is now, in pieces, each its colour: every stroke before `at` whole, its own as far as it went. All of it with no `at`. */
function coloringTraceInk(steps, at, ink = 0) {
    const pieces = [];
    const plain = exports.COLORING_TRACE_INKS[ink];
    let length = 0;
    coloringTraceStrokes(steps).forEach((p, stroke) => {
        if (at && (stroke > at.stroke || (stroke === at.stroke && at.point < 1)))
            return;
        const last = at && stroke === at.stroke ? Math.min(at.point, lastPoint(p)) : lastPoint(p);
        if (plain) {
            pieces.push({ d: coloringTracePath(p.slice(0, (last + 1) * 2)), color: plain });
            return;
        }
        for (let i = 0; i < last; i += PIECE) {
            const to = Math.min(last, i + PIECE);
            pieces.push({ d: coloringTracePath(p.slice(i * 2, (to + 1) * 2)), color: coloringTraceColor(length) });
            for (let k = i; k < to; k++)
                length += Math.hypot(p[k * 2 + 2] - p[k * 2], p[k * 2 + 3] - p[k * 2 + 1]);
        }
    });
    return pieces;
}
/** The sheet once a page is gone over: `count` pictures for a digit (none is one empty thing), one for all else. */
function layoutColoringAlive(tab, count = 1) {
    const { w, h } = exports.COLORING_TRACE_SHEET;
    const word = { x: 560, y: 640, width: 420, height: 92 };
    if (tab === 'shapes')
        return { letter: { x: 0, y: 0, scale: 0.6, gone: true }, things: [{ x: w / 2, y: h / 2, size: 600 }], word };
    const letter = { x: -245, y: 0, scale: 0.5, gone: false };
    if (tab !== 'digits')
        return { letter, things: [{ x: 770, y: 365, size: 430 }], word };
    const n = Math.max(1, Math.min(9, Math.round(count)));
    const columns = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / columns);
    const cell = Math.min(560 / columns, 660 / rows, 420);
    const things = Array.from({ length: n }, (_, i) => {
        const row = Math.floor(i / columns);
        // A row not full stands in the middle.
        const inRow = Math.min(columns, n - row * columns);
        return { x: 715 + (i % columns - (inRow - 1) / 2) * cell, y: h / 2 + (row - (rows - 1) / 2) * cell, size: cell * 0.9 };
    });
    return { letter: { ...letter, x: -300, scale: 0.55 }, things, word };
}
/** What came alive stands so long to be looked at, then goes to its corner, and the next round begins by itself (owner, 2026-12-22). */
exports.COLORING_ALIVE_LEAVE_MS = 700;
const coloringAliveStayMs = (tab, count = 1) => (tab === 'paths' ? 1900 : 2900 + (tab === 'digits' ? Math.max(0, count - 1) * 220 : 0));
exports.coloringAliveStayMs = coloringAliveStayMs;
const KEPT = 150;
const KEPT_EDGE = 14;
/**
 * Where the pictures of the rounds done stand while the page is gone over again: for each of the two, a box for every
 * thing of it. They take the two corners of the sheet with the most room beside the strokes, the left ones first.
 */
function layoutColoringKept(tab, count, steps, band = exports.COLORING_TRACE_WIDTH) {
    const { w, h } = exports.COLORING_TRACE_SHEET;
    const lines = steps.flat();
    const near = band / 2 + 4;
    const corners = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([right, low]) => {
        let size = KEPT;
        const at = () => [right ? w - KEPT_EDGE - size : KEPT_EDGE, low ? h - KEPT_EDGE - size : KEPT_EDGE];
        const touched = () => {
            const [x, y] = at();
            return lines.some((line) => line.some((value, i) => i % 2 === 0 && Math.hypot(Math.max(x - value, 0, value - x - size), Math.max(y - line[i + 1], 0, line[i + 1] - y - size)) < near));
        };
        while (size > 60 && touched())
            size -= 5;
        const [x, y] = at();
        return { x: x + size / 2, y: y + size / 2, size };
    });
    const { things } = layoutColoringAlive(tab, count);
    const [left, top] = [Math.min(...things.map((t) => t.x - t.size / 2)), Math.min(...things.map((t) => t.y - t.size / 2))];
    const [right, foot] = [Math.max(...things.map((t) => t.x + t.size / 2)), Math.max(...things.map((t) => t.y + t.size / 2))];
    return corners.sort((a, b) => b.size - a.size).slice(0, 2).map((corner) => {
        const k = corner.size / Math.max(right - left, foot - top);
        return things.map((t) => ({ x: corner.x + (t.x - (left + right) / 2) * k, y: corner.y + (t.y - (top + foot) / 2) * k, size: t.size * k }));
    });
}
/** The sheet in the middle, as big as it goes, and a column of buttons at each side of it. */
function layoutColoringTrace(width, height, insets = {}) {
    const [l, r, t, b] = [insets.left ?? 0, insets.right ?? 0, insets.top ?? 0, insets.bottom ?? 0];
    const [w, h] = [Math.max(0, width - l - r), Math.max(0, height - t - b)];
    const unit = Math.max(0.6, Math.min(1.7, Math.min(w / 844, h / 390)));
    const side = 78 * unit;
    const pad = 16 * unit;
    const scale = Math.max(0, Math.min((w - side * 2) / exports.COLORING_TRACE_SHEET.w, (h - pad * 2) / exports.COLORING_TRACE_SHEET.h));
    const paper = { width: exports.COLORING_TRACE_SHEET.w * scale, height: exports.COLORING_TRACE_SHEET.h * scale };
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
