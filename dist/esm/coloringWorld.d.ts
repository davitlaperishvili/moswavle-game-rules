/**
 * The worlds of the coloring collections (owner, 2026-12-20): what a child coloured comes off its
 * sheet and lives in its collection's scene. A page's hero is the areas marked in the admin; its
 * place in the world is a dweller of the list here. Who lives where, how each moves and what of a
 * sheet goes along is the same on the site's canvas and the app's Skia, so it is here; the clients
 * only draw pictures where a pose says.
 *
 * Everything is in the world's own units, a scene of 1600 × 900, and seconds.
 */
import { type ColoringOp, type ColoringRect } from './coloring.js';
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
    /** Outlines on its sheet that go along though they are no area of their own: they run into the scenery there. */
    adds?: readonly string[];
    /** A part that turns by itself. */
    turning?: ColoringTurning;
}
/** A windmill's sails, in its sheet's units. */
export interface ColoringTurning {
    /** The areas that turn, and what about. */
    areas: readonly number[];
    x: number;
    y: number;
    /** Radians a second. */
    speed: number;
    /** What stood behind them, painted as an area is: drawn in, with the lines it has, where they have gone from. */
    behind: ReadonlyArray<{
        area: number;
        d: string;
        line: string;
    }>;
}
export interface ColoringWorldScene {
    width: number;
    height: number;
    /** Which part of the height a wide screen keeps: 0 the top, 1 the bottom. */
    focusY: number;
    /** What moves in its sky. */
    sky: 'clouds' | 'stars' | 'none';
    /** One not coloured yet, a shape of this colour, and the shadow under one on the ground. */
    shade: string;
    ground: string;
    /** Where smoke comes from; none where nothing smokes. */
    smoke: {
        x: number;
        y: number;
    } | null;
    dwellers: Readonly<Record<string, ColoringDwellerLife>>;
}
/** By the key a collection is given in the admin. The server's list is ColoringHandler::WORLDS. */
export declare const COLORING_WORLDS: Readonly<Record<string, ColoringWorldScene>>;
/** The scene over the whole screen: how big a unit is, and where its corner lies. */
export declare function coloringWorldView(scene: Pick<ColoringWorldScene, 'width' | 'height' | 'focusY'>, width: number, height: number): {
    scale: number;
    left: number;
    top: number;
};
/** How far the hero reaches past its areas: the thickness of its black line, in the page's units. */
export declare const COLORING_HERO_LINE = 7;
/** Each contour of the hero's areas on its own: a hole in the hero (its eye) is the hero too. */
export declare function coloringHeroContours(areas: readonly string[], hero: readonly number[]): string[];
/** The box of contours as the cutter writes them: `M x y l dx dy …z`. */
export declare function coloringContoursBox(contours: readonly string[]): ColoringRect;
/** What to cut off a sheet: the hero with its line. */
export declare function coloringCut(contours: readonly string[]): ColoringRect;
/** Whether a point is on the hero, by its contours as the cutter writes them. */
export declare function coloringContoursHold(contours: readonly string[]): (x: number, y: number) => boolean;
/**
 * Whether the hero itself was coloured, so it has something to live in its world with: a
 * hill drawn on beside it does not bring it there white. The drawing as it is on the page, unpacked.
 */
export declare function coloringHeroTouched(page: {
    w: number;
    areas: readonly string[];
    hero: readonly number[];
}, ops: readonly ColoringOp[]): boolean;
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
    arrival: {
        x: number;
        y: number;
        w: number;
        at: number;
    } | null;
}
/** How long a hero takes from its sheet to its place. */
export declare const COLORING_ARRIVAL_S = 2.4;
/** The world's bodies: the shadows first, as they never lie over one coloured, then the far ones. One with no place in the world is left out. */
export declare function coloringBodies(scene: ColoringWorldScene, dwellers: ReadonlyArray<{
    key: string;
    painted: boolean;
    cut: ColoringRect;
}>): ColoringBody[];
/** A hero comes from where it was on the sheet (its middle and width, in the world's units). */
export declare function coloringArrive(body: ColoringBody, from: {
    x: number;
    y: number;
    w: number;
}, t: number): void;
/** Whether it stands on the ground: turned and stretched about its feet, with a shadow under it. */
export declare const coloringOnGround: (life: Pick<ColoringDwellerLife, "way">) => boolean;
/** Everybody goes on by `dt` seconds. `held` stands still: the one the child has picked. */
export declare function coloringBodiesStep(bodies: readonly ColoringBody[], t: number, dt: number, held?: string | null): void;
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
    middle: {
        x: number;
        y: number;
    };
    width: number;
    height: number;
}
/** Where a body is now. */
export declare function coloringBodyPose(body: ColoringBody, t: number, held?: string | null): ColoringPose;
/** Who is under the finger, the near ones first; a little one is caught a little beside it. */
export declare function coloringBodyAt(bodies: readonly ColoringBody[], t: number, x: number, y: number): ColoringBody | null;
export interface ColoringPuff {
    x: number;
    y: number;
    r: number;
    alpha: number;
}
/** The smoke of a volcano at a moment: rings that rise, grow and thin out. */
export declare function coloringSmoke(scene: ColoringWorldScene, t: number): ColoringPuff[];
/** The clouds at a moment: each drifts across and comes back on the other side. */
export declare function coloringClouds(scene: ColoringWorldScene, t: number): Array<{
    x: number;
    y: number;
    size: number;
}>;
/** The stars at a moment, each twinkling in its own time; none where there are clouds. */
export declare function coloringStars(scene: ColoringWorldScene, t: number): ColoringPuff[];
/** A dweller's sheet with the outlines that go along with it as areas of their own. */
export declare function coloringHeroSheet<T extends {
    areas: string[];
    hero: number[];
}>(page: T, life: ColoringDwellerLife | undefined): T;
/** Where a body's turning part is: its middle and the size of one unit of its sheet, about the pose's own point. */
export declare function coloringTurningAt(body: ColoringBody, pose: ColoringPose, t: number): {
    x: number;
    y: number;
    scale: number;
    angle: number;
} | null;
