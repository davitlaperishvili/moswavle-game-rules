"use strict";
/**
 * The worlds of the coloring collections (owner, 2026-12-20): what a child coloured comes off its
 * sheet and lives in its collection's scene. A page's hero is the areas marked in the admin; its
 * place in the world is a dweller of the list here. Who lives where, how each moves and what of a
 * sheet goes along is the same on the site's canvas and the app's Skia, so it is here; the clients
 * only draw pictures where a pose says.
 *
 * Everything is in the world's own units, a scene of 1600 × 900, and seconds.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLORING_ARRIVAL_S = exports.COLORING_HERO_LINE = exports.COLORING_WORLDS = void 0;
exports.coloringWorldView = coloringWorldView;
exports.coloringHeroContours = coloringHeroContours;
exports.coloringContoursBox = coloringContoursBox;
exports.wornColoringStamps = wornColoringStamps;
exports.coloringCut = coloringCut;
exports.coloringBodies = coloringBodies;
exports.coloringArrive = coloringArrive;
exports.coloringBodiesStep = coloringBodiesStep;
exports.coloringBodyPose = coloringBodyPose;
exports.coloringBodyAt = coloringBodyAt;
exports.coloringSmoke = coloringSmoke;
exports.coloringClouds = coloringClouds;
const coloring_js_1 = require("./coloring.js");
/** By the key a collection is given in the admin. The server's list is ColoringHandler::WORLDS. */
exports.COLORING_WORLDS = {
    dinosaurs: {
        width: 1600,
        height: 900,
        focusY: 0.85,
        smoke: { x: 1060, y: 224 },
        dwellers: {
            pterosaur: { way: 'fly', x: 520, y: 236, w: 300, from: 380, to: 1230, speed: 60, faces: 1 },
            plesiosaur: { way: 'swim', x: 340, y: 560, w: 250, from: 240, to: 520, speed: 22, faces: -1, sink: 0.34 },
            longneck: { way: 'walk', x: 780, y: 636, w: 340, from: 740, to: 940, speed: 20, faces: 1 },
            spinosaurus: { way: 'walk', x: 1120, y: 618, w: 270, from: 1060, to: 1290, speed: 26, faces: -1 },
            parasaurolophus: { way: 'walk', x: 480, y: 736, w: 260, from: 350, to: 600, speed: 30, faces: 1 },
            stegosaurus: { way: 'walk', x: 930, y: 742, w: 270, from: 760, to: 1000, speed: 20, faces: -1 },
            trex: { way: 'walk', x: 1270, y: 752, w: 270, from: 1120, to: 1340, speed: 34, faces: 1 },
            hatching: { way: 'sit', x: 310, y: 852, w: 180, from: 310, to: 310, speed: 0, faces: 1 },
            triceratops: { way: 'walk', x: 690, y: 860, w: 270, from: 560, to: 820, speed: 24, faces: 1 },
            ankylosaurus: { way: 'walk', x: 1090, y: 864, w: 260, from: 980, to: 1280, speed: 18, faces: -1 },
        },
    },
};
/** The scene over the whole screen: how big a unit is, and where its corner lies. */
function coloringWorldView(scene, width, height) {
    const scale = Math.max(width / scene.width, height / scene.height);
    return { scale, left: (width - scene.width * scale) / 2, top: (height - scene.height * scale) * scene.focusY };
}
// ---------- the hero off its sheet ----------
/** How far the hero reaches past its areas: the thickness of its black line, in the page's units. */
exports.COLORING_HERO_LINE = 7;
/** Each contour of the hero's areas on its own: a hole in the hero (its eye) is the hero too. */
function coloringHeroContours(areas, hero) {
    return hero.flatMap((index) => (areas[index] ?? '').split(/(?=M)/)).filter((part) => part.length > 0);
}
/** The box of contours as the cutter writes them: `M x y l dx dy …z`. */
function coloringContoursBox(contours) {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    contours.forEach((contour) => {
        const numbers = (contour.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        let x = 0;
        let y = 0;
        for (let i = 0; i + 1 < numbers.length; i += 2) {
            x = i === 0 ? numbers[0] : x + numbers[i];
            y = i === 0 ? numbers[1] : y + numbers[i + 1];
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    });
    return right < left ? { x: 0, y: 0, width: 0, height: 0 } : { x: left, y: top, width: right - left, height: bottom - top };
}
const grow = (box, by) => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const SAMPLES = 12;
/** An eighth of a stamp on the hero and the hero wears it: a hat by its brim, not a sun beside it. */
const WORN_FROM = (SAMPLES * SAMPLES) / 8;
/** The stamps the hero takes along. */
function wornColoringStamps(stamps, ratioOf, onHero) {
    return stamps.filter((stamp) => {
        // Put on it, it is worn however little of it touches.
        if (stamp.u)
            return true;
        const { width, height } = (0, coloring_js_1.coloringStampSize)(stamp, ratioOf(stamp.k));
        const turn = (stamp.r * Math.PI) / 180;
        let on = 0;
        for (let i = 0; i < SAMPLES * SAMPLES; i++) {
            const dx = (((i % SAMPLES) + 0.5) / SAMPLES - 0.5) * width;
            const dy = ((Math.floor(i / SAMPLES) + 0.5) / SAMPLES - 0.5) * height;
            if (onHero(stamp.x + dx * Math.cos(turn) - dy * Math.sin(turn), stamp.y + dx * Math.sin(turn) + dy * Math.cos(turn)))
                on++;
        }
        return on >= WORN_FROM;
    });
}
/** What to cut off a sheet. */
function coloringCut(contours, worn, ratioOf) {
    const hero = grow(coloringContoursBox(contours), exports.COLORING_HERO_LINE);
    let left = hero.x;
    let top = hero.y;
    let right = hero.x + hero.width;
    let bottom = hero.y + hero.height;
    worn.forEach((stamp) => {
        const { width, height } = (0, coloring_js_1.coloringStampSize)(stamp, ratioOf(stamp.k));
        const turn = (stamp.r * Math.PI) / 180;
        const w = (Math.abs(width * Math.cos(turn)) + Math.abs(height * Math.sin(turn))) / 2;
        const h = (Math.abs(width * Math.sin(turn)) + Math.abs(height * Math.cos(turn))) / 2;
        left = Math.min(left, stamp.x - w);
        right = Math.max(right, stamp.x + w);
        top = Math.min(top, stamp.y - h);
        bottom = Math.max(bottom, stamp.y + h);
    });
    return { hero, all: { x: left, y: top, width: right - left, height: bottom - top } };
}
/** How long a hero takes from its sheet to its place. */
exports.COLORING_ARRIVAL_S = 2.4;
const HOP_S = 0.8;
/** The world's bodies: the shadows first, as they never lie over one coloured, then the far ones. One with no place in the world is left out. */
function coloringBodies(scene, dwellers) {
    return dwellers
        .filter((dweller) => scene.dwellers[dweller.key])
        .map((dweller, index) => {
        const life = scene.dwellers[dweller.key];
        return { ...dweller, life, x: life.x, dir: life.faces, turn: life.faces, phase: index * 1.7, restUntil: 1 + (index % 4) * 1.3, hopAt: -9, arrival: null };
    })
        .sort((a, b) => Number(a.painted) - Number(b.painted) || a.life.y - b.life.y);
}
/** A hero comes from where it was on the sheet (its middle and width, in the world's units). */
function coloringArrive(body, from, t) {
    body.arrival = { ...from, at: t };
    body.dir = body.life.faces;
    body.turn = body.life.faces;
    body.x = body.life.x;
    body.restUntil = t + exports.COLORING_ARRIVAL_S + 2;
}
const isMoving = (body, t) => body.painted && !body.arrival && body.life.speed > 0 && (body.life.way !== 'walk' || t >= body.restUntil);
/** Everybody goes on by `dt` seconds. `held` stands still: the one the child has picked. */
function coloringBodiesStep(bodies, t, dt, held = null) {
    bodies.forEach((body) => {
        const { life } = body;
        if (body.arrival && t - body.arrival.at >= exports.COLORING_ARRIVAL_S) {
            body.arrival = null;
            body.hopAt = t;
        }
        if (body.key !== held && isMoving(body, t)) {
            body.x += body.dir * life.speed * dt;
            const past = body.dir > 0 ? body.x >= life.to : body.x <= life.from;
            if (past) {
                body.x = body.dir > 0 ? life.to : life.from;
                body.dir = body.dir > 0 ? -1 : 1;
                // A walker stands and looks about before it goes back.
                body.restUntil = t + 2.5 + (body.phase % 3);
            }
        }
        body.turn += Math.max(-dt * 3, Math.min(dt * 3, body.dir - body.turn));
    });
}
/** Where a body is now. */
function coloringBodyPose(body, t, held = null) {
    const { life, cut, phase } = body;
    const alive = body.painted;
    const still = body.key === held;
    const standing = life.way === 'walk' || life.way === 'sit';
    let width = life.w;
    let x = body.x;
    let y = life.y;
    let angle = 0;
    let stretch = 0;
    if (alive && !body.arrival) {
        if (life.way === 'walk' && isMoving(body, t) && !still) {
            angle = Math.sin(t * 5 + phase) * 0.035;
            y -= Math.abs(Math.sin(t * 5 + phase)) * 9;
        }
        else if (standing) {
            // It breathes; a little one in its nest rocks.
            stretch = Math.sin(t * 2.2 + phase) * 0.014;
            if (life.way === 'sit')
                angle = Math.sin(t * 1.6) * 0.045;
        }
        else if (life.way === 'fly') {
            y += Math.sin(t * 0.8 + phase) * 16;
            angle = Math.sin(t * 0.8 + phase) * 0.05;
            stretch = Math.sin(t * 4.4) * 0.085;
        }
        else {
            y += Math.sin(t * 1.1 + phase) * 5;
            angle = Math.sin(t * 1.1 + phase + 1) * 0.03;
        }
    }
    const hop = (t - body.hopAt) / HOP_S;
    if (hop >= 0 && hop < 1) {
        y -= Math.sin(hop * Math.PI) * width * 0.2;
        stretch += Math.sin(hop * Math.PI * 2) * 0.09;
    }
    const ratio = cut.hero.height / Math.max(1, cut.hero.width);
    // From the point it is turned about to the hero's middle, as a part of its height.
    const lift = standing ? 0.5 : life.way === 'swim' ? 0.5 - (life.sink ?? 0) : 0;
    if (body.arrival) {
        const k = Math.max(0, Math.min(1, (t - body.arrival.at) / exports.COLORING_ARRIVAL_S));
        const ease = k * k * (3 - 2 * k);
        const fromY = body.arrival.y + body.arrival.w * ratio * lift;
        width = body.arrival.w + (life.w - body.arrival.w) * ease;
        x = body.arrival.x + (x - body.arrival.x) * ease;
        y = fromY + (y - fromY) * ease - Math.sin(k * Math.PI) * 110;
        angle = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k);
    }
    const height = width * ratio;
    const unit = width / Math.max(1, cut.hero.width);
    const facing = body.turn * life.faces;
    // Never seen edge-on.
    const scaleX = (Math.abs(facing) < 0.18 ? 0.18 * (facing < 0 ? -1 : 1) : facing) * (1 - stretch * 0.5);
    const top = -height * (lift + 0.5);
    return {
        x,
        y,
        angle,
        scaleX,
        scaleY: 1 + stretch,
        picture: {
            x: -width / 2 + (cut.all.x - cut.hero.x) * unit,
            y: top + (cut.all.y - cut.hero.y) * unit,
            width: cut.all.width * unit,
            height: cut.all.height * unit,
        },
        waterline: life.way === 'swim' && !body.arrival ? 0 : null,
        middle: { x, y: y - height * lift },
        width,
        height,
    };
}
/** Who is under the finger, the near ones first; a little one is caught a little beside it. */
function coloringBodyAt(bodies, t, x, y) {
    for (let i = bodies.length - 1; i >= 0; i--) {
        const pose = coloringBodyPose(bodies[i], t);
        if (Math.abs(x - pose.middle.x) <= Math.max(pose.width * 0.46, 70) && Math.abs(y - pose.middle.y) <= Math.max(pose.height * 0.46, 70))
            return bodies[i];
    }
    return null;
}
/** The smoke of a volcano at a moment: rings that rise, grow and thin out. */
function coloringSmoke(scene, t) {
    if (!scene.smoke)
        return [];
    const { x, y } = scene.smoke;
    return Array.from({ length: 7 }, (_, i) => {
        const k = (t * 0.085 + i / 7) % 1;
        return { x: x + Math.sin(k * 5 + i) * 16 + k * 90, y: y - k * 190, r: 16 + k * 46, alpha: Math.min(1, k * 8) * (1 - k) * 0.85 };
    });
}
/** The clouds at a moment: each drifts across and comes back on the other side. */
function coloringClouds(scene, t) {
    return [0, 1, 2].map((i) => {
        const size = [1, 0.7, 0.85][i];
        const road = scene.width + 480;
        return { x: ((i * 720 + 260 + t * (5 + i * 2)) % road) - 240, y: [150, 265, 190][i], size };
    });
}
