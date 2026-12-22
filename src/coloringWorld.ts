/**
 * The worlds of the coloring collections (owner, 2026-12-20): what a child coloured comes off its
 * sheet and lives in its collection's scene. A page's hero is the areas marked in the admin; its
 * place in the world is a dweller of the list here. Who lives where, how each moves and what of a
 * sheet goes along is the same on the site's canvas and the app's Skia, so it is here; the clients
 * only draw pictures where a pose says.
 *
 * Everything is in the world's own units, a scene of 1600 × 900, and seconds.
 */

import { COLORING_ERASER, compactColoringOps, mirrorColoringPoints, type ColoringOp, type ColoringRect } from './coloring.js';

export interface ColoringDwellerLife {
  /**
   * On the ground: walks on its feet, leaps where little pulls it down, rolls on wheels, stands, or sits and rocks.
   * Off it: flies on wings, floats and never turns round, or swims with its belly under water.
   */
  way: 'walk' | 'leap' | 'roll' | 'stand' | 'sit' | 'fly' | 'float' | 'swim';
  /** Where it stands: its middle, and its feet (its middle in the air, the water's edge on it in the lake). */
  x: number;
  y: number;
  /** The hero's width. */
  w: number;
  /** How far it goes, either way. */
  from: number;
  to: number;
  /** Units a second. */
  speed: number;
  /** Where it looks on its sheet: 1 to the right, -1 to the left. */
  faces: 1 | -1;
  /** A swimmer's part under water, of its height. */
  sink?: number;
  /** A floater that crosses the whole sky the way it looks: gone past one edge, it comes from the other. */
  through?: boolean;
  /** How much lower it is with each unit to the right of its place. */
  slope?: number;
  /** Turned so for good, in radians: a rocket drawn upright flies along its way. */
  tilt?: number;
}

export interface ColoringWorldScene {
  width: number;
  height: number;
  /** Which part of the height a wide screen keeps: 0 the top, 1 the bottom. */
  focusY: number;
  /** What moves in its sky. */
  sky: 'clouds' | 'stars';
  /** One not coloured yet, a shape of this colour, and the shadow under one on the ground. */
  shade: string;
  ground: string;
  /** Where smoke comes from; none where nothing smokes. */
  smoke: { x: number; y: number } | null;
  dwellers: Readonly<Record<string, ColoringDwellerLife>>;
}

/** By the key a collection is given in the admin. The server's list is ColoringHandler::WORLDS. */
export const COLORING_WORLDS: Readonly<Record<string, ColoringWorldScene>> = {
  dinosaurs: {
    width: 1600,
    height: 900,
    focusY: 0.85,
    sky: 'clouds',
    shade: '#24506b',
    ground: '#1d5a3a',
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
  space: {
    width: 1600,
    height: 900,
    focusY: 0.85,
    sky: 'stars',
    // Darker than the night: a light one is lost on the bright ground.
    shade: '#17114a',
    ground: '#2b2560',
    smoke: null,
    dwellers: {
      sun: { way: 'float', x: 330, y: 300, w: 190, from: 330, to: 330, speed: 0, faces: 1 },
      satellite: { way: 'float', x: 780, y: 250, w: 260, from: 640, to: 920, speed: 14, faces: 1 },
      'ringed-planet': { way: 'float', x: 1200, y: 270, w: 260, from: 1170, to: 1230, speed: 5, faces: 1 },
      comet: { way: 'float', x: 930, y: 440, w: 230, from: -260, to: 1860, speed: 90, faces: -1, through: true, slope: -0.12, tilt: 0.5 },
      rocket: { way: 'float', x: 570, y: 440, w: 220, from: -260, to: 1860, speed: 70, faces: 1, through: true, slope: -0.2, tilt: 0.62 },
      alien: { way: 'float', x: 1260, y: 480, w: 240, from: 1120, to: 1350, speed: 26, faces: 1 },
      lander: { way: 'stand', x: 350, y: 710, w: 280, from: 350, to: 350, speed: 0, faces: 1 },
      astronaut: { way: 'leap', x: 830, y: 750, w: 165, from: 730, to: 960, speed: 30, faces: 1 },
      rover: { way: 'roll', x: 1190, y: 800, w: 260, from: 1060, to: 1310, speed: 38, faces: 1 },
      robot: { way: 'walk', x: 580, y: 846, w: 180, from: 440, to: 760, speed: 24, faces: 1 },
    },
  },
};

/** The scene over the whole screen: how big a unit is, and where its corner lies. */
export function coloringWorldView(scene: Pick<ColoringWorldScene, 'width' | 'height' | 'focusY'>, width: number, height: number): { scale: number; left: number; top: number } {
  const scale = Math.max(width / scene.width, height / scene.height);
  return { scale, left: (width - scene.width * scale) / 2, top: (height - scene.height * scale) * scene.focusY };
}

// ---------- the hero off its sheet ----------

/** How far the hero reaches past its areas: the thickness of its black line, in the page's units. */
export const COLORING_HERO_LINE = 7;

/** Each contour of the hero's areas on its own: a hole in the hero (its eye) is the hero too. */
export function coloringHeroContours(areas: readonly string[], hero: readonly number[]): string[] {
  return hero.flatMap((index) => (areas[index] ?? '').split(/(?=M)/)).filter((part) => part.length > 0);
}

/** The box of contours as the cutter writes them: `M x y l dx dy …z`. */
export function coloringContoursBox(contours: readonly string[]): ColoringRect {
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

const grow = (box: ColoringRect, by: number): ColoringRect => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });

/** What to cut off a sheet: the hero with its line. */
export function coloringCut(contours: readonly string[]): ColoringRect {
  return grow(coloringContoursBox(contours), COLORING_HERO_LINE);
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
 * Whether the hero itself was coloured, so it has something to live in its world with: a
 * hill drawn on beside it does not bring it there white. The drawing as it is on the page, unpacked.
 */
export function coloringHeroTouched(page: { w: number; areas: readonly string[]; hero: readonly number[] }, ops: readonly ColoringOp[]): boolean {
  const now = compactColoringOps(ops);
  if (now.some((op) => op.t === 'f' && page.hero.includes(op.a))) return true;

  const onHero = coloringContoursHold(coloringHeroContours(page.areas, page.hero));
  const touches = (p: readonly number[]) => p.some((x, i) => i % 2 === 0 && onHero(x, p[i + 1]));
  return now.some((op) => op.t === 's' && op.c !== COLORING_ERASER && (touches(op.p) || (op.m === 1 && touches(mirrorColoringPoints(op.p, page.w, op.v)))));
}

// ---------- the life of the world ----------

export interface ColoringBody {
  key: string;
  life: ColoringDwellerLife;
  cut: ColoringRect;
  /** Not coloured yet: a shadow at its place, waiting. */
  painted: boolean;
  x: number;
  dir: 1 | -1;
  /** On its way from one side to the other: -1 … 1. */
  turn: number;
  phase: number;
  /** Until when it stands, and when it last jumped. */
  restUntil: number;
  hopAt: number;
  arrival: { x: number; y: number; w: number; at: number } | null;
}

/** How long a hero takes from its sheet to its place. */
export const COLORING_ARRIVAL_S = 2.4;
const HOP_S = 0.8;

/** The world's bodies: the shadows first, as they never lie over one coloured, then the far ones. One with no place in the world is left out. */
export function coloringBodies(scene: ColoringWorldScene, dwellers: ReadonlyArray<{ key: string; painted: boolean; cut: ColoringRect }>): ColoringBody[] {
  return dwellers
    .filter((dweller) => scene.dwellers[dweller.key])
    .map((dweller, index) => {
      const life = scene.dwellers[dweller.key];
      return { ...dweller, life, x: life.x, dir: life.faces, turn: life.faces, phase: index * 1.7, restUntil: 1 + (index % 4) * 1.3, hopAt: -9, arrival: null };
    })
    .sort((a, b) => Number(a.painted) - Number(b.painted) || a.life.y - b.life.y);
}

/** A hero comes from where it was on the sheet (its middle and width, in the world's units). */
export function coloringArrive(body: ColoringBody, from: { x: number; y: number; w: number }, t: number) {
  body.arrival = { ...from, at: t };
  body.dir = body.life.faces;
  body.turn = body.life.faces;
  body.x = body.life.x;
  body.restUntil = t + COLORING_ARRIVAL_S + 2;
}

/** What goes about on the ground stands and looks about before it goes back. */
const goesOnGround = (life: ColoringDwellerLife) => life.way === 'walk' || life.way === 'leap' || life.way === 'roll';
/** Whether it stands on the ground: turned and stretched about its feet, with a shadow under it. */
export const coloringOnGround = (life: Pick<ColoringDwellerLife, 'way'>) => life.way !== 'fly' && life.way !== 'float' && life.way !== 'swim';

const isMoving = (body: ColoringBody, t: number) =>
  body.painted && !body.arrival && body.life.speed > 0 && (!goesOnGround(body.life) || t >= body.restUntil);

/** Everybody goes on by `dt` seconds. `held` stands still: the one the child has picked. */
export function coloringBodiesStep(bodies: readonly ColoringBody[], t: number, dt: number, held: string | null = null) {
  bodies.forEach((body) => {
    const { life } = body;
    if (body.arrival && t - body.arrival.at >= COLORING_ARRIVAL_S) {
      body.arrival = null;
      body.hopAt = t;
    }
    if (body.key !== held && isMoving(body, t)) {
      body.x += body.dir * life.speed * dt;
      const past = body.dir > 0 ? body.x >= life.to : body.x <= life.from;
      if (past && life.through) {
        body.x = body.dir > 0 ? life.from : life.to;
      } else if (past) {
        body.x = body.dir > 0 ? life.to : life.from;
        body.dir = body.dir > 0 ? -1 : 1;
        body.restUntil = t + 2.5 + (body.phase % 3);
      }
    }
    body.turn += Math.max(-dt * 3, Math.min(dt * 3, (life.way === 'float' ? life.faces : body.dir) - body.turn));
  });
}

export interface ColoringPose {
  /** Where the picture is turned and stretched about: the feet, or the middle of one in the air or the water. */
  x: number;
  y: number;
  /** Radians. */
  angle: number;
  scaleX: number;
  scaleY: number;
  /** The whole cut picture about that point, before the turn. */
  picture: ColoringRect;
  /** Below this, from that point, it is under water; null on land. */
  waterline: number | null;
  /** The middle of the hero and its size as it is now: where a finger hits it, and the top a button stands at. */
  middle: { x: number; y: number };
  width: number;
  height: number;
}

/** Where a body is now. */
export function coloringBodyPose(body: ColoringBody, t: number, held: string | null = null): ColoringPose {
  const { life, cut, phase } = body;
  const alive = body.painted;
  const still = body.key === held;
  const standing = coloringOnGround(life);
  const tilt = life.tilt ?? 0;

  let width = life.w;
  let x = body.x;
  let y = life.y + (body.x - life.x) * (life.slope ?? 0);
  let angle = tilt;
  let stretch = 0;

  if (alive && !body.arrival) {
    if (life.way === 'walk' && isMoving(body, t) && !still) {
      angle = Math.sin(t * 5 + phase) * 0.035;
      y -= Math.abs(Math.sin(t * 5 + phase)) * 9;
    } else if (life.way === 'leap' && isMoving(body, t) && !still) {
      const up = Math.abs(Math.sin(t * 1.9 + phase));
      angle = Math.sin(t * 1.9 + phase) * 0.07;
      y -= up * 62;
      stretch = up * 0.05;
    } else if (life.way === 'roll' && isMoving(body, t) && !still) {
      // Over the stones.
      angle = Math.sin(t * 3.1 + phase) * 0.02;
      y -= Math.abs(Math.sin(t * 6.2 + phase)) * 4;
    } else if (standing) {
      // It breathes; a little one in its nest rocks.
      stretch = Math.sin(t * 2.2 + phase) * 0.014;
      if (life.way === 'sit') angle = Math.sin(t * 1.6) * 0.045;
    } else if (life.way === 'fly') {
      y += Math.sin(t * 0.8 + phase) * 16;
      angle = Math.sin(t * 0.8 + phase) * 0.05;
      stretch = Math.sin(t * 4.4) * 0.085;
    } else if (life.way === 'float') {
      y += Math.sin(t * 0.7 + phase) * 11;
      angle += Math.sin(t * 0.5 + phase) * 0.06;
    } else {
      y += Math.sin(t * 1.1 + phase) * 5;
      angle = Math.sin(t * 1.1 + phase + 1) * 0.03;
    }
  }

  const hop = (t - body.hopAt) / HOP_S;
  if (hop >= 0 && hop < 1) {
    y -= Math.sin(hop * Math.PI) * width * 0.2;
    stretch += Math.sin(hop * Math.PI * 2) * 0.09;
  }

  const ratio = cut.height / Math.max(1, cut.width);
  // From the point it is turned about to the hero's middle, as a part of its height.
  const lift = standing ? 0.5 : life.way === 'swim' ? 0.5 - (life.sink ?? 0) : 0;

  if (body.arrival) {
    const k = Math.max(0, Math.min(1, (t - body.arrival.at) / COLORING_ARRIVAL_S));
    const ease = k * k * (3 - 2 * k);
    const fromY = body.arrival.y + body.arrival.w * ratio * lift;
    width = body.arrival.w + (life.w - body.arrival.w) * ease;
    x = body.arrival.x + (x - body.arrival.x) * ease;
    y = fromY + (y - fromY) * ease - Math.sin(k * Math.PI) * 110;
    angle = tilt * ease + Math.sin(k * Math.PI * 4) * 0.08 * (1 - k);
  }

  const height = width * ratio;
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
      x: -width / 2,
      y: top,
      width,
      height,
    },
    waterline: life.way === 'swim' && !body.arrival ? 0 : null,
    middle: { x, y: y - height * lift },
    width,
    height,
  };
}

/** Who is under the finger, the near ones first; a little one is caught a little beside it. */
export function coloringBodyAt(bodies: readonly ColoringBody[], t: number, x: number, y: number): ColoringBody | null {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const pose = coloringBodyPose(bodies[i], t);
    if (Math.abs(x - pose.middle.x) <= Math.max(pose.width * 0.46, 70) && Math.abs(y - pose.middle.y) <= Math.max(pose.height * 0.46, 70)) return bodies[i];
  }
  return null;
}

export interface ColoringPuff {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/** The smoke of a volcano at a moment: rings that rise, grow and thin out. */
export function coloringSmoke(scene: ColoringWorldScene, t: number): ColoringPuff[] {
  if (!scene.smoke) return [];
  const { x, y } = scene.smoke;
  return Array.from({ length: 7 }, (_, i) => {
    const k = (t * 0.085 + i / 7) % 1;
    return { x: x + Math.sin(k * 5 + i) * 16 + k * 90, y: y - k * 190, r: 16 + k * 46, alpha: Math.min(1, k * 8) * (1 - k) * 0.85 };
  });
}

/** The clouds at a moment: each drifts across and comes back on the other side. */
export function coloringClouds(scene: ColoringWorldScene, t: number): Array<{ x: number; y: number; size: number }> {
  if (scene.sky !== 'clouds') return [];
  return [0, 1, 2].map((i) => {
    const size = [1, 0.7, 0.85][i];
    const road = scene.width + 480;
    return { x: ((i * 720 + 260 + t * (5 + i * 2)) % road) - 240, y: [150, 265, 190][i], size };
  });
}

/** The stars at a moment, each twinkling in its own time; none where there are clouds. */
export function coloringStars(scene: ColoringWorldScene, t: number): ColoringPuff[] {
  if (scene.sky !== 'stars') return [];
  return Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 0.618034) % 1) * scene.width,
    y: 30 + ((i * 0.381966 * 7) % 1) * scene.height * 0.52,
    r: 2.4 + (i % 4) * 1.1,
    alpha: 0.55 + 0.45 * Math.sin(t * (0.9 + (i % 5) * 0.35) + i * 2.1),
  }));
}
