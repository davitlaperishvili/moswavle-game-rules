"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLORING_OWN_LINE_COLOR = exports.COLORING_OWN_LINE_WIDTH = exports.COLORING_STEP_DONE = exports.COLORING_STEP_REACH = void 0;
exports.coloringOwnLines = coloringOwnLines;
exports.ownColoringStroke = ownColoringStroke;
exports.takeColoringStroke = takeColoringStroke;
exports.coloringHelpAfter = coloringHelpAfter;
exports.coloringHelpStroke = coloringHelpStroke;
exports.nextColoringLine = nextColoringLine;
exports.coloringOwnAreas = coloringOwnAreas;
exports.coloringOwnFit = coloringOwnFit;
exports.coloringShowMs = coloringShowMs;
exports.coloringLinePath = coloringLinePath;
const coloring_js_1 = require("./coloring.js");
/** How far from the line a finger may go, in the page's units. */
exports.COLORING_STEP_REACH = 46;
/** So much of a line gone over, it is drawn — once the finger lifts, never under it. */
exports.COLORING_STEP_DONE = 0.95;
/** A line is drawn, not touched: the strokes are at least so much of its length (an eye is small enough to be covered by a dot). */
const STEP_LENGTH = 0.6;
/**
 * So much of a stroke goes near its line, or it is no stroke of it (owner, 2026-12-21: a ring drawn far round the line
 * stayed, and the line was asked for again over it: «очень неправильный элемент нужно стирать»). It fades away.
 */
const STROKE_NEAR = 0.6;
/** A shorter stroke is a finger that only touched the sheet. */
const STROKE_SHORTEST = 8;
/** How broad a child's own line is: the lines of the other pages. */
exports.COLORING_OWN_LINE_WIDTH = 13;
/** The crayon it is drawn with: the colour of every page's lines. */
exports.COLORING_OWN_LINE_COLOR = '#111111';
/** Points of a stroke are no nearer than this, and no more than the server takes of one line. */
const STROKE_STEP = 5;
const STROKE_POINTS = 380;
/** The strokes of the child's own lines so far, in their order. */
function coloringOwnLines(ops) {
    return (0, coloring_js_1.compactColoringOps)(ops).filter((op) => op.t === 'l');
}
/** What the finger drew, as it is kept: its own points, the crowded ones left out. */
function ownColoringStroke(drawn) {
    for (let step = STROKE_STEP;; step += 3) {
        const own = [drawn[0], drawn[1]];
        for (let i = 2; i + 1 < drawn.length; i += 2) {
            const last = i + 3 >= drawn.length;
            if (last || Math.hypot(drawn[i] - own[own.length - 2], drawn[i + 1] - own[own.length - 1]) >= step)
                own.push(drawn[i], drawn[i + 1]);
        }
        if (own.length / 2 <= STROKE_POINTS)
            return own;
    }
}
const SAMPLE = 9;
/** Nearest points further from one another than this along the line are two places of it, not one move. */
const CORNER = 12;
/** So many points to each side of where the finger was are drawn too. */
const ASIDE = 3;
function followStroke(p, drawn) {
    const count = p.length / 2;
    const found = { hit: Array.from({ length: count }, () => false), length: 0, total: 0, at: [] };
    let before = -1;
    const meet = (x, y, gone) => {
        found.total += gone;
        let near = -1;
        let best = exports.COLORING_STEP_REACH;
        for (let i = 0; i < count; i++) {
            const far = Math.hypot(p[i * 2] - x, p[i * 2 + 1] - y);
            if (far < best || (far === best && near < 0)) {
                best = far;
                near = i;
            }
        }
        if (near >= 0) {
            found.length += gone;
            found.at.push([x, y, near]);
            const from = before >= 0 && Math.abs(near - before) <= CORNER ? Math.min(near, before) : near;
            const to = before >= 0 && Math.abs(near - before) <= CORNER ? Math.max(near, before) : near;
            for (let i = Math.max(0, from - ASIDE); i <= Math.min(count - 1, to + ASIDE); i++)
                found.hit[i] = true;
        }
        before = near;
    };
    meet(drawn[0], drawn[1], 0);
    for (let i = 2; i + 1 < drawn.length; i += 2) {
        const dx = drawn[i] - drawn[i - 2];
        const dy = drawn[i + 1] - drawn[i - 1];
        const long = Math.hypot(dx, dy);
        const parts = Math.max(1, Math.ceil(long / SAMPLE));
        for (let k = 1; k <= parts; k++)
            meet(drawn[i - 2] + (dx * k) / parts, drawn[i - 1] + (dy * k) / parts, long / parts);
    }
    return found;
}
/** A stroke is looked at once, however often the page asks what comes next. */
const followed = new WeakMap();
function follow(p, line) {
    const known = followed.get(line);
    if (known && known.p === p)
        return known.on;
    const on = followStroke(p, line.p);
    followed.set(line, { p, on });
    return on;
}
const lineLength = (p) => {
    let length = 0;
    for (let i = 2; i + 1 < p.length; i += 2)
        length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    return length;
};
function lineSoFar(p, strokes) {
    const on = strokes.map((stroke) => follow(p, stroke));
    const hit = Array.from({ length: p.length / 2 }, (_, i) => on.some((stroke) => stroke.hit[i]));
    const long = on.reduce((sum, stroke) => sum + stroke.length, 0) >= lineLength(p) * STEP_LENGTH;
    return { hit, long, part: hit.filter(Boolean).length / Math.max(1, hit.length) };
}
/**
 * What a finger drew as a stroke of line `n`, or null when it is none of it: a touch, a scribble away from
 * the line, a stroke that goes near it for less than STROKE_NEAR of its way, or one more time over what is drawn already.
 */
function takeColoringStroke(place, ops, drawn) {
    if (lineLength(drawn) < STROKE_SHORTEST)
        return null;
    const stroke = { t: 'l', n: place.n, p: ownColoringStroke(drawn) };
    const before = lineSoFar(place.p, coloringOwnLines(ops).filter((line) => line.n === place.n));
    const on = follow(place.p, stroke);
    return on.at.length > 0 && on.length >= on.total * STROKE_NEAR && ((!before.long && before.part >= exports.COLORING_STEP_DONE) || on.hit.some((hit, i) => hit && !before.hit[i])) ? stroke : null;
}
/**
 * After so many strokes in a row that were none of the line, the line draws itself (owner, 2026-12-21: «после 3
 * неудачных попыток… для 6–7+ после 5»): a child who cannot follow it is not left in front of it. By the child's age.
 */
function coloringHelpAfter(age) {
    return (age ?? 0) >= 6 ? 5 : 3;
}
/** The stroke a line draws itself with: what is left of it, kept as a finger's stroke is. */
function coloringHelpStroke(place) {
    return { t: 'l', n: place.n, p: ownColoringStroke(place.left) };
}
/** The line to draw next, or null once every one is drawn. */
function nextColoringLine(steps, ops) {
    const strokes = coloringOwnLines(ops);
    let n = 0;
    for (let step = 0; step < steps.length; step++) {
        for (let line = 0; line < steps[step].length; line++, n++) {
            const p = steps[step][line];
            const own = strokes.filter((stroke) => stroke.n === n);
            if (own.length === 0)
                return { step, line, n, p, left: p, begun: false };
            const { hit, long, part } = lineSoFar(p, own);
            if (long && part >= exports.COLORING_STEP_DONE)
                continue;
            return { step, line, n, p, left: part < exports.COLORING_STEP_DONE ? leftOf(p, hit) : p, begun: true };
        }
    }
    return null;
}
function leftOf(p, hit) {
    let from = 0;
    let to = -1;
    for (let i = 0; i < hit.length; i++) {
        let end = i;
        while (end < hit.length && !hit[end])
            end++;
        if (end - 1 - i > to - from) {
            from = i;
            to = end - 1;
        }
        if (end > i)
            i = end;
    }
    return to < from ? p : p.slice(Math.max(0, from - 1) * 2, (Math.min(hit.length - 1, to + 1) + 1) * 2);
}
function pullsOf(steps, lines) {
    const pulls = [];
    steps.flat().forEach((p, n) => {
        const count = p.length / 2;
        const sums = Array.from({ length: count }, () => [0, 0, 0]);
        lines.filter((line) => line.n === n).forEach((line) => follow(p, line).at.forEach(([x, y, i]) => {
            sums[i][0] += x - p[i * 2];
            sums[i][1] += y - p[i * 2 + 1];
            sums[i][2] += 1;
        }));
        // Between two places the finger was nearest to, the line goes from one to the other: a corner cut is cut.
        const known = sums.flatMap(([, , times], i) => (times > 0 ? [i] : []));
        if (known.length === 0)
            return;
        const off = (i) => [sums[i][0] / sums[i][2], sums[i][1] / sums[i][2]];
        let next = 0;
        for (let i = 0; i < count; i++) {
            while (next < known.length && known[next] < i)
                next++;
            const b = known[Math.min(next, known.length - 1)];
            const a = known[b === i ? next : Math.max(0, next - 1)];
            const [ax, ay] = off(a);
            const [bx, by] = off(b);
            const t = a === b ? 0 : (i - a) / (b - a);
            pulls.push([p[i * 2], p[i * 2 + 1], ax + (bx - ax) * t, ay + (by - ay) * t]);
        }
    });
    return pulls;
}
const EDGE_STEP = 7;
/** An area's edge runs along the side of a line; further from every line it is the sheet's own edge and stays. */
const EDGE_NEAR = 16;
/** How much nearer the middle of the ink the edge is brought, so no white is seen beside it. */
const UNDER = 0.6;
function fitArea(area, pulls) {
    const moved = (x, y) => {
        let nearest = Infinity;
        const close = [];
        for (const pull of pulls) {
            const ax = pull[0] - x;
            const ay = pull[1] - y;
            if (ax > 40 || ax < -40 || ay > 40 || ay < -40)
                continue;
            const far = ax * ax + ay * ay;
            close.push([pull, far]);
            if (far < nearest)
                nearest = far;
        }
        const keep = Math.max(0, Math.min(1, 1 - (Math.sqrt(nearest) - EDGE_NEAR) / 18));
        if (close.length === 0 || keep === 0)
            return [x, y];
        let sum = 0;
        let mx = 0;
        let my = 0;
        for (const [[px, py, dx, dy], far] of close) {
            const weight = Math.exp((nearest - far) / 130);
            sum += weight;
            mx += weight * (dx + (px - x) * UNDER);
            my += weight * (dy + (py - y) * UNDER);
        }
        return [x + (keep * mx) / sum, y + (keep * my) / sum];
    };
    return area.split(/(?=M)/).map((contour) => {
        const numbers = (contour.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        if (numbers.length < 4)
            return '';
        const corners = [[numbers[0], numbers[1]]];
        for (let i = 2; i + 1 < numbers.length; i += 2)
            corners.push([corners[corners.length - 1][0] + numbers[i], corners[corners.length - 1][1] + numbers[i + 1]]);
        const out = [];
        corners.forEach(([x, y], i) => {
            const [nx, ny] = corners[(i + 1) % corners.length];
            const parts = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / EDGE_STEP));
            for (let k = 0; k < parts; k++) {
                const [mx, my] = moved(x + ((nx - x) * k) / parts, y + ((ny - y) * k) / parts);
                out.push([Math.round(mx), Math.round(my)]);
            }
        });
        const steps = out.slice(1).map(([x, y], i) => `${x - out[i][0]} ${y - out[i][1]}`);
        return `M${out[0][0]} ${out[0][1]}l${steps.join(' ')}z`;
    }).join('');
}
let lastFit = null;
/**
 * The page's areas as the child drew its lines: what the bucket fills goes to the child's own line, not to
 * the one that was shown. The same areas until every line is drawn. Written as the cutter writes them.
 */
function coloringOwnAreas(areas, steps, ops) {
    if (!steps || nextColoringLine(steps, ops))
        return areas;
    const lines = coloringOwnLines(ops);
    // Asked by the page and by its canvas after every action, and worked out once.
    if (lastFit && lastFit.areas === areas && lastFit.lines.length === lines.length && lastFit.lines.every((line, i) => line === lines[i]))
        return lastFit.fitted;
    const pulls = pullsOf(steps, lines);
    const fitted = areas.map((area) => fitArea(area, pulls));
    lastFit = { areas, lines, fitted };
    return fitted;
}
/** Where the hero wears things, moved with the child's lines near each place. */
function coloringOwnFit(fit, steps, ops) {
    if (!steps || nextColoringLine(steps, ops))
        return fit;
    const pulls = pullsOf(steps, coloringOwnLines(ops));
    const moved = (line) => {
        const end = (x, y) => {
            let sum = 0;
            let mx = 0;
            let my = 0;
            for (const [px, py, dx, dy] of pulls) {
                const weight = Math.exp(-((px - x) ** 2 + (py - y) ** 2) / 1800);
                sum += weight;
                mx += weight * dx;
                my += weight * dy;
            }
            return sum < 0.01 ? [x, y] : [Math.round(x + mx / sum), Math.round(y + my / sum)];
        };
        const [ax, ay] = end(line[0], line[1]);
        const [bx, by] = end(line[2], line[3]);
        return [ax, ay, bx, by];
    };
    const own = { faces: fit.faces };
    ['head', 'eye', 'eyes', 'neck'].forEach((place) => {
        const line = fit[place];
        if (line)
            own[place] = moved(line);
    });
    return own;
}
/** How long the dot takes to run a line: a long one longer. */
function coloringShowMs(p) {
    let length = 0;
    for (let i = 2; i + 1 < p.length; i += 2)
        length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    return Math.round(Math.max(650, Math.min(2600, length * 2)));
}
/** A line as an SVG path, its points joined smoothly; `part` of it from its beginning. */
function coloringLinePath(p, part = 1) {
    const count = Math.max(1, Math.ceil((p.length / 2) * Math.max(0, Math.min(1, part))));
    let d = `M${p[0]} ${p[1]}`;
    if (count === 1)
        return `${d}l0.1 0`;
    for (let i = 1; i < count - 1; i++) {
        d += `Q${p[i * 2]} ${p[i * 2 + 1]} ${(p[i * 2] + p[i * 2 + 2]) / 2} ${(p[i * 2 + 1] + p[i * 2 + 3]) / 2}`;
    }
    return `${d}L${p[count * 2 - 2]} ${p[count * 2 - 1]}`;
}
