/**
 * Moswavle game rules.
 *
 * How authored game data becomes something playable: which fields are read,
 * what the defaults are, how lives and timers and correctness are decided.
 *
 * Shared by the web player and the mobile app on purpose. Renderers stay
 * platform-specific — Phaser and the DOM on one side, react-native-svg on the
 * other — but both must interpret an authored game identically, or the same
 * game scores differently depending on the device it is played on.
 */
/**
 * The bits of a game these rules actually read.
 *
 * Deliberately minimal and without an index signature: both clients have their
 * own richer `LessonGame`, and a TypeScript interface is not assignable to a
 * type that carries an index signature. Keeping this narrow lets either client
 * pass its own type straight in.
 */
export type AuthoredGame = {
    id: string;
    game_type?: string;
    title?: string;
    data?: Record<string, unknown> | null;
};
export type PreparedOption = {
    id: string;
    label: string;
    image: string | null;
    isCorrect?: boolean;
    value: string;
};
export type PreparedGame = {
    mainImage: string | null;
    questionText: string | null;
    options: PreparedOption[];
    hasCorrectness: boolean;
    correctOptionIds: string[];
    selectionMode: "single" | "multiple";
};
export type SuccessState = {
    pointsAwarded: number | null;
    pointsBase: number;
    isFirstAttemptBonus: boolean;
};
export type RuntimeGameKind = "catch-correct" | "shadow-match" | "memory-cards" | "images_order" | "drag-drop-match" | "select-option" | "answer-choice" | "svg-assemble" | "jigsaw" | "count-pick" | "pattern-next" | "sort-bins" | "size-order" | "connect-pairs" | "math-equation" | "text-choice" | "math-input" | "word-build" | "label-diagram" | "reading-text" | "word-problem" | "money-pay" | "clock-set" | "fraction-pick" | "sentence-build" | "syllable-build" | "word-dictation" | "letter-trace" | "text-order" | "text-gaps" | "text-find" | "punctuation" | "table-fill" | "crossword" | "word-form" | "word-sort" | "number-line" | "true-false" | "grid-route" | "chart-read" | "find-in-scene" | "spot-difference" | "peek-reveal" | "clue-guess" | "sound-guess" | "map-place" | "story-scene" | "hidden-light" | "sound-match" | "generic";
export type AnswerChoiceOption = {
    id: string;
    image: string;
    label: string | null;
    isCorrect: boolean;
    /** How many times the card shows its picture (`layoutPictureCopies`); 1 when unset. */
    copies?: number;
};
export type AnswerChoiceLayout = "stacked" | "split";
export type AnswerChoiceConfig = {
    questionImage: string | null;
    /**
     * A chain with one step missing, drawn in place of the question picture: the
     * steps in order, null for the "?" (`answerChainGap`). Null when the game has
     * none, or the row it has is no chain.
     */
    questionRow: Array<string | null> | null;
    bg_image: string | null;
    layout: AnswerChoiceLayout;
    answers: AnswerChoiceOption[];
    correctOptionIds: string[];
    selectionMode: "single" | "multiple";
    time_limit: number;
    lives: number;
};
export type MemoryFace = {
    type: "image" | "text";
    value: string;
    /** An image face may show its picture several times: three apples on one card. */
    copies?: number;
};
export type MemoryPair = {
    id: string;
    a: MemoryFace;
    b: MemoryFace;
};
export type CatchCorrectConfig = {
    items: Array<{
        label: string;
        correct: boolean;
        /** A falling picture shown several times, at most CATCH_CORRECT_COPIES_MAX: catch the pairs. */
        copies?: number;
    }>;
    target: number;
    lives: number;
    frequency: number;
    speed: number;
    time_limit: number | null;
    bg_image: string | null;
};
export type ShadowMatchConfig = {
    items: Array<{
        id: string;
        label: string;
    }>;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
};
export type MemoryCardsConfig = {
    pairs: MemoryPair[];
    time_limit: number | null;
    max_moves: number | null;
    bg_image: string | null;
};
/** One pair to connect: what the left group shows, and its partner in the right group. */
export type ConnectPairsPair = {
    id: string;
    left: MemoryFace;
    right: MemoryFace;
};
export type ConnectPairsConfig = {
    /** At most `CONNECT_PAIRS_MAX`, in authored order. */
    pairs: ConnectPairsPair[];
    /** Pair ids in the order the left group shows them. */
    leftOrder: string[];
    /** Pair ids in the order the right group shows them; no partner sits straight across. */
    rightOrder: string[];
    time_limit: number | null;
    lives: number;
    bg_image: string | null;
    /** Every picture the child must see before the clock starts: the pictured faces and the background. */
    imageUris: string[];
};
export type ImageOrderItem = {
    id: string;
    image: string;
    label: string | null;
    /** How many times the step shows its picture: one apple, two apples, three. */
    copies?: number;
};
export type ImageOrderConfig = {
    items: ImageOrderItem[];
    time_limit: number | null;
    bg_image: string | null;
    show_example: number;
    lives: number;
};
export type SizeOrderStep = {
    id: string;
    /** 0..1 of the largest. Multiply the drawn size by this. */
    scale: number;
    /** Position in the finished row, zero-based. */
    rank: number;
};
export type SizeOrderConfig = {
    image: string | null;
    /** Home order: rank 0 first. Players shuffle it. */
    steps: SizeOrderStep[];
    /** Which way round the finished row goes. */
    direction: "ascending" | "descending";
    bg_image: string | null;
    time_limit: number | null;
};
export type CountPickChoice = {
    id: string;
    value: number;
    isCorrect: boolean;
};
/** One picture placed by the author, in percent of the board. */
export type CountPickPlacement = {
    image: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** One of the things to count; the rest are there to be ignored. */
    counted: boolean;
};
/**
 * How the child answers, which follows what a child of that age can do:
 *
 * - `tap`       tap every one, and the game counts aloud. No digit to know:
 *                counting is one thing, one word. The last one counted wins.
 *                Played without lives (`countPickUsesLives`): nothing a child
 *                this young taps can lose the game.
 * - `tap_dots`  the same, then the card with as many dots — a quantity
 *                matched to a quantity, still without a digit.
 * - `digits`    count by eye and tap the digit.
 */
export type CountPickMode = "tap" | "tap_dots" | "digits";
export type CountPickConfig = {
    /** The object to count. One picture, repeated. */
    image: string | null;
    /** How many copies to lay out — or, for a composed scene, how many placements are counted. */
    count: number;
    mode: CountPickMode;
    /** The numbers offered, already shuffled. Dots in `tap_dots`, unused in `tap`. */
    choices: CountPickChoice[];
    /**
     * The recorded number words, "one" at index 0, as far as `count`. `null`
     * where there is no recording: the players then fall back to a plain sound.
     */
    countVoice: Array<string | null>;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /**
     * A scene built in the Scene Composer: every picture where the author put
     * it, counted ones and decoys alike. Empty for the classic game, whose
     * player lays out `count` copies of `image` itself.
     */
    placements: CountPickPlacement[];
    /** The composed scene's background size; its aspect ratio is the board's. */
    board: {
        width: number;
        height: number;
    } | null;
    /**
     * The library's digit pictures, by digit — the same ones a math example is
     * written with. A digit without a picture is drawn by the players in the
     * same style.
     */
    glyphs: Partial<Record<MathEquationGlyph, string>>;
    /** Everything the game draws, for the players to preload. */
    imageUris: string[];
    /** The number words there are recordings of, for the players to preload. */
    audioUris: string[];
};
export type PatternItem = {
    id: string;
    image: string;
    /** How many times the picture is shown: a pattern of counts, one-two-one-two. */
    copies?: number;
};
export type PatternNextConfig = {
    /** The repeating unit: A-B, or A-B-C, or A-A-B. */
    pattern: PatternItem[];
    /** The run shown to the child, already expanded from the pattern. */
    sequence: PatternItem[];
    /** The one that comes next: one of `choices`. */
    answer: PatternItem | null;
    /** The pattern's own pictures, each once, shuffled, as the things to choose between. */
    choices: PatternItem[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
};
export type SortBin = {
    id: string;
    label: string | null;
    image: string | null;
    /** A bin's picture shown several times: the "three" bin as three apples, for children who read no digits. */
    copies?: number;
};
export type SortBinsItem = {
    id: string;
    image: string;
    label: string | null;
    binId: string;
    /** How many times the thing shows its picture: sorting by how many. */
    copies?: number;
};
export type SortBinsConfig = {
    bins: SortBin[];
    /** Shuffled, because the authored order is usually bin by bin. */
    items: SortBinsItem[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
};
export type JigsawPiece = {
    /** Stable across a shuffle, so a player can key React children by it. */
    id: string;
    /** Column and row of the piece's home, zero-based. */
    column: number;
    row: number;
};
export type JigsawConfig = {
    image: string | null;
    columns: number;
    rows: number;
    /** Home order, left to right and top to bottom. Players shuffle it. */
    pieces: JigsawPiece[];
    /** Show the finished picture faintly under the board. */
    showGuide: boolean;
    /**
     * Pieces a child cannot tell apart — the sand along the bottom of a
     * playground, a floor, a sky without a cloud — as groups of piece indexes in
     * home order (left to right, top to bottom). The server measures them on the
     * picture at the grid it is cut to. Any piece of a group goes into any free
     * cell of the group (`jigsawCellAccepts`). Empty when every piece is its own.
     */
    alike: number[][];
    time_limit: number | null;
    lives: number;
};
export type DragDropMatchPromptType = "text" | "image" | "number";
/**
 * How the drop zones are drawn. `card` and `outline` frame each zone on a
 * cover-scaled board with a floating tray. `scene` is a Scene Composer game:
 * the whole background (never cropped), each zone shown only as its
 * silhouette or number, the placed picture filling it, and the tray below.
 */
export type DragDropMatchZoneStyle = "card" | "outline" | "scene";
export type DragDropMatchItem = {
    id: string;
    image: string;
    label: string | null;
    matchKey: string;
};
export type DragDropMatchZone = {
    id: string;
    matchKey: string;
    x: number;
    y: number;
    width: number;
    height: number;
    promptType: DragDropMatchPromptType;
    promptText: string | null;
    promptImage: string | null;
};
export type DragDropMatchConfig = {
    items: DragDropMatchItem[];
    zones: DragDropMatchZone[];
    time_limit: number | null;
    bg_image: string | null;
    board_width: number;
    board_height: number;
    zone_style: DragDropMatchZoneStyle;
};
export type SelectOptionItem = {
    id: string;
    image: string;
    label: string | null;
    x: number;
    y: number;
    width: number;
    height: number;
    isCorrect: boolean;
};
export type SelectOptionConfig = {
    items: SelectOptionItem[];
    time_limit: number | null;
    lives: number;
    bg_image: string | null;
    board_width: number;
    board_height: number;
    /**
     * `free`: the background covers the stage and each picture is sized by the
     * player (layoutSelectOptionItems). `scene`: a Scene Composer game — the
     * whole background, never cropped, and every picture exactly the size and
     * place the author gave it.
     */
    layout: "free" | "scene";
};
export type SvgViewBox = {
    minX: number;
    minY: number;
    width: number;
    height: number;
};
export type SvgAssembleSlot = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
};
export type SvgAssembleAnswer = {
    id: string;
    svg: string;
    label: string | null;
    isCorrect: boolean;
    slotId: string | null;
};
export type SvgAssembleConfig = {
    questionSvg: string | null;
    viewBox: SvgViewBox;
    slots: SvgAssembleSlot[];
    /**
     * A composed scene's other pictures (`<image id="layer_N">` in the markup),
     * so they can be kept whole too. Null for a hand-made scene, which cannot be
     * rearranged.
     */
    layers: SvgAssembleSlot[] | null;
    requiredSlotIds: string[];
    slot: SvgAssembleSlot;
    answers: SvgAssembleAnswer[];
    bg_image: string | null;
    time_limit: number;
    lives: number;
    /**
     * Every remote picture the scene and the pieces draw — a scene composed
     * from library pictures references them by URL. Preload these before the
     * clock starts, as the other picture games do.
     */
    imageUris: string[];
};
/**
 * The signs an example is written with. `-` is the minus, whatever dash the
 * author typed; `×` and `÷` are times and divided by, whatever stood for them
 * (`*`, `x`, `·`, `/`, `:`). `(` and `)` are brackets, worked out first, as at
 * school (owner, 2026-11-15: the fourth grade's `4 × (3 + 5) = 4 × 3 + 4 × 5`);
 * a bracket is never a place to fill. How each is drawn is the players' own.
 */
export type MathEquationSign = "+" | "-" | "×" | "÷" | "=" | "<" | ">" | "(" | ")";
/** Every character an example is drawn with, each a picture from the library when there is one. */
export type MathEquationGlyph = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | MathEquationSign | "?";
/** One place in the example, left to right: a number or a sign, shown or left for the child to fill. */
export type MathEquationTerm = {
    id: string;
    kind: "number";
    value: number;
    /** Drawn as `value` copies of this picture (three cows) instead of digits. */
    image: string | null;
    missing: boolean;
} | {
    id: string;
    kind: "sign";
    value: MathEquationSign;
    missing: boolean;
};
/** An answer card: a number (in digits, or as that many copies of a picture) or a sign. */
export type MathEquationCard = {
    id: string;
    kind: "number";
    value: number;
    image: string | null;
} | {
    id: string;
    kind: "sign";
    value: MathEquationSign;
};
export type MathEquationConfig = {
    /** The example, left to right; numbers and signs alternate, with exactly one comparison sign. */
    terms: MathEquationTerm[];
    /** The missing terms, left to right: the order the child fills them in. One or two. */
    blankIds: string[];
    /** Number cards first (shuffled), then sign cards in their natural order. */
    cards: MathEquationCard[];
    /** The library picture of each glyph; a glyph without one is drawn as a character. */
    glyphs: Partial<Record<MathEquationGlyph, string>>;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** Every picture the example and the cards draw, and the background: preload before the clock. */
    imageUris: string[];
};
type BuildPreparedGameOptions = {
    useFallbackLabels?: boolean;
};
/**
 * The most copies of one picture a card shows. Six is a 3 × 2 grid — still a
 * picture each a child can tell apart and count on a phone; counting further
 * belongs to count_pick, which has a whole scene to spread over.
 */
export declare const PICTURE_COPIES_MAX = 6;
/**
 * The most copies a falling Catch Correct picture shows. It is counted on the
 * move, at a glance: three is still a shape, four is already a count.
 */
export declare const CATCH_CORRECT_COPIES_MAX = 3;
/** Share of each copy's cell left empty around it, so neighbours never touch. */
export declare const PICTURE_COPIES_GAP = 0.12;
/** A copy's box, in fractions of the card it sits in. */
export type PictureCopyBox = {
    left: number;
    top: number;
    width: number;
    height: number;
};
/** An authored copy count, whole and within 1…PICTURE_COPIES_MAX; 1 when unset. */
export declare function normalizePictureCopies(value: unknown): number;
/**
 * Where each copy of a picture sits on a card of the given width / height.
 *
 * All copies are the same size — a count must not look like a size question
 * — and as big as the card allows: rows are tried one by one and the
 * arrangement with the biggest copies wins, ties going to fewer rows. Rows
 * are centred, the fuller ones at the bottom, so three is a little pyramid and
 * five sits as two over three: shapes a child counts at a glance. One copy
 * fills the card, exactly as a card without copies does.
 */
export declare function layoutPictureCopies(count: number, aspect?: number): PictureCopyBox[];
export declare function getRuntimeConfig(config: Record<string, unknown>): Record<string, unknown>;
export declare function buildPreparedGame(game: AuthoredGame, config: Record<string, unknown>, fallbackOptionLabel: (index: number) => string, buildOptions?: BuildPreparedGameOptions): PreparedGame;
export declare function normalizeAnswerChoiceConfig(game: AuthoredGame, config: Record<string, unknown>): AnswerChoiceConfig;
/** Proportions of the stacked answer_choice layout, width over height. */
export declare const ANSWER_CHOICE_STACK: {
    /** An answer card: nearly square, so the picture fills it. */
    readonly cardAspect: 1.15;
    /** The question panel is wider than a card: most question pictures are. */
    readonly questionAspect: 1.35;
    /** The question panel is at least this much taller than a card… */
    readonly minQuestionScale: 1.3;
    /** …and grows into the room left over up to this much. */
    readonly maxQuestionScale: 1.8;
    /** A card never grows past this height, however big the stage. */
    readonly maxCardHeight: 320;
};
export type AnswerChoiceStackLayout = {
    gap: number;
    questionWidth: number;
    questionHeight: number;
    columns: number;
    rows: number;
    cardWidth: number;
    cardHeight: number;
    /** The answer rows' width; an incomplete last row is centred in it. */
    gridWidth: number;
};
/**
 * The stacked answer_choice layout: the question picture on top, as the
 * biggest thing on the stage, the answers under it as nearly square cards.
 *
 * Every column count is tried and the one giving the biggest cards wins — on
 * a landscape screen that is usually every answer in one row, on a portrait
 * one two columns. The question panel then takes the height left over, within
 * `ANSWER_CHOICE_STACK`. Sizes are for the area the client lays the game out
 * in (its padding already taken off).
 */
export declare function layoutAnswerChoiceStack(areaWidth: number, areaHeight: number, answerCount: number): AnswerChoiceStackLayout;
/**
 * An answer_choice question can be a chain with one step missing (owner,
 * 2026-11-05: five steps said one after another by the voice, over a single
 * picture, could not be followed): the steps stand in a row, an arrow between
 * two, the missing one a "?", and the child picks the card that goes there.
 */
export declare const ANSWER_CHAIN: {
    /** A chain is at least this many steps, the missing one among them… */
    readonly minSteps: 3;
    /** …and at most this many: more do not fit a phone on its side. */
    readonly maxSteps: 6;
    /** The room between two steps, for the arrow, as a share of a step. */
    readonly arrowScale: 0.3;
    /** An answer card is nearly square, as in the stacked layout. */
    readonly cardAspect: 1.15;
    /** An answer card grows past a step's height up to this much. */
    readonly maxCardScale: 1.25;
    /** A step never grows past this, however big the stage. */
    readonly maxStepSize: 240;
};
/**
 * Where the missing step of a chain is: the one step with no picture. -1 when
 * the row is no chain — too short, too long, or not exactly one step missing —
 * and a client then shows the question picture as before.
 */
export declare function answerChainGap(steps: ReadonlyArray<string | null | undefined> | null | undefined): number;
export type AnswerChainLayout = {
    gap: number;
    /** A step of the chain is a square this big. */
    stepSize: number;
    /** The room between two steps, where the arrow is drawn. */
    arrowWidth: number;
    stripWidth: number;
    columns: number;
    rows: number;
    cardWidth: number;
    cardHeight: number;
    /** The answer rows' width; an incomplete last row is centred in it. */
    gridWidth: number;
};
/**
 * The chain on top, the answers under it: the steps as big as the width and
 * the height allow, the answer cards at least as tall as a step and growing
 * into the room left over. Every column count of the answers is tried and the
 * one giving the biggest steps wins; on a tie, fewer rows — one row of answers
 * under the row of steps — then full rows.
 * Sizes are for the area the client lays the game out in (its padding already
 * taken off): stepSize + rows × (gap + cardHeight) never passes its height.
 */
export declare function layoutAnswerChain(areaWidth: number, areaHeight: number, stepCount: number, answerCount: number): AnswerChainLayout;
export declare function resolveGameKind(type: string, config: Record<string, unknown>): RuntimeGameKind;
export declare function normalizeCatchCorrectConfig(config: Record<string, unknown>): CatchCorrectConfig;
export declare function normalizeShadowMatchConfig(config: Record<string, unknown>): ShadowMatchConfig;
export declare function normalizeImageOrderConfig(config: Record<string, unknown>): ImageOrderConfig;
/**
 * The same object at several sizes, put in order.
 *
 * One picture and a step count is the whole authored input — the sizes are
 * computed here. Nothing else in the catalog teaches bigger and smaller, and
 * for a two-year-old it may be the only comparison they can already make.
 *
 * The smallest is 40% of the largest, not 10%: a step small enough to be
 * ambiguous next to its neighbour turns a comparison into a guess, and at five
 * steps the gap is already down to 15%.
 */
export declare function normalizeSizeOrderConfig(config: Record<string, unknown>): SizeOrderConfig;
/**
 * Count the objects, tap the number.
 *
 * One picture and one number is the whole authored input — the copies are laid
 * out here and the wrong answers are generated. That is the point: a single
 * drawing of an apple covers counting from one to ten, where a library of
 * "three apples", "four apples" pictures never would.
 *
 * The distractors are the neighbouring numbers, which is what makes it a
 * counting game rather than a guessing one: a child who counts four gets it
 * right, a child who eyeballs "a few" does not.
 */
export declare function normalizeCountPickConfig(config: Record<string, unknown>): CountPickConfig;
/** What a tap on a picture of a counting scene comes to. */
export type CountPickTapOutcome = 
/** One more counted: `number` is the word to say, `complete` once it was the last. */
{
    kind: "counted";
    number: number;
    complete: boolean;
}
/**
 * Counted already (as `number`): not to be tapped again. The players say so
 * — the wrong sound, a shake, a red glow — which makes it a mistake for the
 * result, but it takes no life in any mode.
 */
 | {
    kind: "repeat";
    number: number;
}
/** Not one of the things to count: a mistake, like any wrong answer. */
 | {
    kind: "decoy";
};
/**
 * The whole tap rule of the counting modes (`tap`, `tap_dots`): each thing to
 * count is counted once, in whatever order the child points at them.
 */
export declare function resolveCountPickTap(tap: {
    /** Whether the picture is one of the things to count. */
    counted: boolean;
    /** The number this very picture was counted as, 0 if it has not been. */
    countedAs: number;
    /** How many were counted before this tap. */
    countedSoFar: number;
    total: number;
}): CountPickTapOutcome;
/**
 * Whether a counting game is played with lives. Counted by tapping alone
 * (`tap`, the youngest) it is not: a picture that is not to be counted still
 * gets the wrong sound and marks the mistake, but takes nothing and cannot end
 * the game — so the players draw no lives either. Where a card is chosen
 * (`tap_dots`, `digits`) a wrong one costs a life as in any game.
 */
export declare function countPickUsesLives(mode: CountPickMode): boolean;
/**
 * How long after its cards can be tapped the row starts asking for a tap.
 * Counted by tapping, the cards open as the last picture is counted, and the
 * answer is due at once (owner, 2026-11-03: a child who had counted four sheep
 * did not know to tap a card). Counted by eye, the child counts first, so the
 * cards ask only after it has stalled. `null` where no card is shown.
 */
export declare function countPickInviteDelayMs(mode: CountPickMode): number | null;
/**
 * Which picture the hand points at, counted by tapping: the first thing to
 * count that has not been counted — one picture, never one to ignore, so the
 * hint shows what to do without giving the count away. `null` once there is
 * nothing left to point at.
 */
export declare function countPickHintTarget<T extends {
    id: string;
    counted: boolean;
}>(pictures: readonly T[], countedIds: readonly string[]): string | null;
/**
 * Where the dots of a dot card stand, in fractions of the card (a square),
 * with the dot radius. One to six are the faces of a die, which a child knows
 * from board games; past six the dots stand in short rows, since a row longer
 * than four is read as "many" rather than counted.
 */
export declare function countPickDots(value: number): {
    dots: Array<{
        x: number;
        y: number;
    }>;
    radius: number;
};
/**
 * The largest box of the board's aspect ratio that fits the space, for a scene
 * built in the Scene Composer: the whole background stays visible, so every
 * picture and zone is exactly where the author put it.
 */
export declare function fitSceneBoard(availableWidth: number, availableHeight: number, board: {
    width: number;
    height: number;
}): {
    width: number;
    height: number;
};
/** @deprecated Use fitSceneBoard; kept for 1.8.x callers. */
export declare const fitCountPickBoard: typeof fitSceneBoard;
/** A box in percent of the board (the background's own proportions). */
export type ScenePercentBox = {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** Where the background lands on the stage, in stage pixels; left/top are ≤ 0. */
export type SceneCover = {
    left: number;
    top: number;
    width: number;
    height: number;
    scale: number;
};
/** Stage edges taken by the player's own controls, in stage pixels. */
export type SceneInsets = {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
};
/**
 * The background covering the whole stage, as every game must draw it.
 *
 * Covering crops the picture on the sides that do not fit. Instead of always
 * cropping evenly, the crop is shifted so the authored content (the boxes of
 * the scene's pictures, zones or slots) stays in view — centred in the part of
 * the stage the controls leave free when it fits, and kept inside the picture
 * either way.
 */
export declare function coverSceneBoard(stageWidth: number, stageHeight: number, board: {
    width: number;
    height: number;
}, content?: ReadonlyArray<ScenePercentBox>, insets?: SceneInsets): SceneCover;
/** A percent box of the board as stage pixels, through the cover transform. */
export declare function sceneBoxToStage(box: ScenePercentBox, cover: SceneCover): BoardRect;
export type SceneOverlaySpot = "bottom" | "bottom-left" | "bottom-right" | "top" | "top-left" | "top-right" | "left" | "right";
/**
 * Where to put an overlay (the answer tray, the number buttons) on a scene:
 * the candidate spot that covers the least of the content, preferring the
 * bottom centre. `insets` keep it clear of the stage's own controls along an
 * edge; a spot over one of the `blocked` rects (a button in a corner) is
 * taken only when every spot is.
 */
export declare function placeSceneOverlay(stageWidth: number, stageHeight: number, overlayWidth: number, overlayHeight: number, avoid: ReadonlyArray<BoardRect>, insets?: SceneInsets, blocked?: ReadonlyArray<BoardRect>): {
    left: number;
    top: number;
    spot: SceneOverlaySpot;
};
/**
 * The two safe areas of every scene game: the content (pictures, zones, slots)
 * and the answers never touch, and neither leaves the stage.
 */
export declare const SCENE_SAFE_AREA: {
    /** Clear space between everything and the stage edge (or its controls), as a share of the short side. */
    readonly edge: 0.025;
    /** Clear space between the content and the answers, as a share of the short side. */
    readonly gap: 0.04;
    /**
     * A picture that does not fit is shrunk, but not below this share of its
     * size; past it, it is moved instead.
     */
    readonly minScale: 0.55;
};
/**
 * A picture made to fit inside a region. It shrinks towards the side that is
 * still in view, standing where it stood: a character cut at the top keeps
 * its feet where they were, one cut on the left keeps its right side. One cut
 * at the bottom cannot keep its feet anyway, so it moves up whole instead, and
 * shrinks only if it then reaches the top. A picture that would have to shrink
 * past `SCENE_SAFE_AREA.minScale` is moved as well.
 */
export declare function fitSceneRect(rect: BoardRect, region: BoardRect): BoardRect;
export type SceneLayout = {
    /** Where the background goes: over the whole stage. */
    cover: SceneCover;
    /** The content's safe area: the stage less its controls and an edge margin. */
    frame: BoardRect;
    /** Every content box in stage pixels, in input order: whole, inside the frame, clear of the answers. */
    content: BoardRect[];
    /** Where the answers go, or null when there are none (or they are not measured yet). */
    overlay: (BoardRect & {
        spot: SceneOverlaySpot;
    }) | null;
};
/**
 * The layout of every game drawn as a scene, in one place.
 *
 * The background covers the stage, and the content follows it, so a picture
 * stands where the author put it. Covering crops the picture, and the answers
 * float on it, so on top of that two safe areas are kept apart:
 *
 * - the answers go where they would push the fewest pictures away, inside the
 *   stage and clear of its controls;
 * - every content box stays inside the frame and at least a gap away from the
 *   answers. A picture the crop cuts is shrunk until it is whole again; one in
 *   the answers' way is moved clear of them (`fitSceneRect`);
 * - two content boxes that stood apart still do: one that all this has put
 *   over another is given the nearest free place (`keepSceneRectsApart`).
 *
 * `content` is everything that must stay whole — the pictures of the scene as
 * well as its zones and slots. `overlay` is the measured size of the answers.
 * `insets` are edges the player's controls take; `controls` are buttons the
 * player puts on the stage itself (the voice button in its corner): the
 * answers never go over one, and the pictures keep an edge margin from them.
 *
 * `drawings` lists content boxes that make one drawing together, by their
 * indexes — the parts of a flower. Such a drawing is fitted, moved and made
 * smaller as one box, so its parts keep where they stood against one another;
 * the answers still go by the parts themselves, not by the empty corners of
 * the drawing's box. A box in no list is a drawing of its own.
 */
export declare function layoutScene(stageWidth: number, stageHeight: number, board: {
    width: number;
    height: number;
}, content: ReadonlyArray<ScenePercentBox>, overlay?: {
    width: number;
    height: number;
} | null, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>, drawings?: ReadonlyArray<ReadonlyArray<number>> | null): SceneLayout;
/** Card geometry for the svg_assemble answer tray, in stage pixels. */
export declare const SVG_ASSEMBLE_CARD: {
    /** Space between two cards. */
    readonly gap: 12;
    /** Inset of the white tile inside a card. */
    readonly imagePad: 12;
    /** Room under the tile for a label, when any answer has one. */
    readonly labelHeight: 22;
    /** Padding of the tray panel around the cards. */
    readonly trayPad: 8;
};
export type SvgAssembleSceneLayout = {
    /** The scene (its viewBox) drawn over the whole stage. */
    board: BoardRect;
    slots: Array<BoardRect & {
        id: string;
    }>;
    /** The scene's other pictures, where they are drawn; see `arrangeSvgAssembleScene`. */
    layers: Array<BoardRect & {
        id: string;
    }>;
    /** The panel behind the cards, floating on the scene. */
    tray: BoardRect;
    traySpot: SceneOverlaySpot;
    /** The card behind each answer, in answer order. */
    cards: BoardRect[];
    /** The tile inside each card; where a flying piece starts. */
    options: BoardRect[];
    imageSize: number;
    labelHeight: number;
};
/**
 * Where everything of an svg_assemble game goes on its stage, through
 * `layoutScene`: the scene covers the whole stage and the answer cards float
 * on it in a tray. The source and the target rects share the stage's
 * coordinates, so a piece flies straight from its card into its slot.
 * `insets` keep everything clear of the stage's controls.
 *
 * A composed scene passes its `layers` (the pictures that are not slots):
 * those and the slots are then kept whole and clear of the tray, and
 * `arrangeSvgAssembleScene` moves them in the markup to match. Parts the
 * author put together — touching or over one another — are one drawing and
 * are moved and made smaller as one, so a flower's root never leaves its stem
 * to get out of the tray's way (`joinSvgAssembleParts`). A hand-made scene
 * (`layers` null) cannot be rearranged, so its slots follow the picture as
 * they are.
 */
export declare function layoutSvgAssembleScene(stageWidth: number, stageHeight: number, viewBox: SvgViewBox, slots: ReadonlyArray<SvgAssembleSlot>, count: number, hasLabels: boolean, insets?: SceneInsets, layers?: ReadonlyArray<SvgAssembleSlot> | null, controls?: ReadonlyArray<BoardRect>): SvgAssembleSceneLayout | null;
/**
 * The scene markup with its pictures where `layoutSvgAssembleScene` put them:
 * every `<image>` whose id is a slot or a layer gets the box of its stage rect,
 * in viewBox units. Nothing else in the markup changes.
 */
export declare function arrangeSvgAssembleScene(svg: string, viewBox: SvgViewBox, layout: Pick<SvgAssembleSceneLayout, "board" | "slots" | "layers">): string;
/**
 * What comes next in the row.
 *
 * The author writes the repeating unit — two or three pictures — and the run is
 * expanded from it here. Two drawings therefore make an unlimited number of
 * games, and the answer is always one of the pattern's own pictures, so there
 * is nothing else to draw.
 *
 * The run is the whole repeats, at least two, and then `tail` pictures of the
 * next one: A-B-A-B-A asks for B. With no tail a row ends on a whole unit and
 * the answer is its first picture, game after game, which a child can tap
 * without looking at the row. The tail is the author's to say, not the rules':
 * a voice that says the row aloud has to stop where the row stops.
 *
 * A unit can hold one picture twice (A-A-B), and a card shows it once: of two
 * cards alike one was the right one and the other a lost life.
 */
export declare function normalizePatternNextConfig(config: Record<string, unknown>): PatternNextConfig;
/**
 * Many things into a few containers.
 *
 * Not drag_drop_match: there every item has its own zone, here a bin takes as
 * many as belong in it. That is what makes it a game about the *rule* — fruit
 * against vegetable, wild against tame — rather than about matching pictures.
 *
 * Items are shuffled because the authored order is nearly always bin by bin,
 * which would hand the answer over for free.
 */
export declare function normalizeSortBinsConfig(config: Record<string, unknown>): SortBinsConfig;
/**
 * A picture cut into a grid.
 *
 * The pieces are not authored — the whole point is that any picture in the
 * library becomes a game without anybody preparing anything. So the config
 * carries the grid, and the players slice the image themselves with
 * background-position (web) or a clipped view (native).
 *
 * The board is clamped to something a small child can finish: fewer than two
 * columns is not a puzzle, and more than four of anything is a chore. An
 * authored 5×5 is corrected rather than refused, because a spec that is merely
 * ambitious should still produce a playable game.
 */
export declare function normalizeJigsawConfig(config: Record<string, unknown>): JigsawConfig;
/**
 * Whether a cell takes a piece dropped into it.
 *
 * Its own cell does, and so does any free cell of its look-alike group: a
 * child cannot tell one piece of sand from the next, and refusing the one that
 * looks the same makes the puzzle a guess. The two pieces swap homes. Every
 * piece of a group still has a free cell of the group to go to, so the board
 * always finishes. A cell then shows its own part of the picture, so the
 * finished board is the whole picture. A filled cell takes nothing.
 */
export declare function jigsawCellAccepts(config: Pick<JigsawConfig, "alike">, piece: number, cell: number, filled?: readonly number[]): boolean;
export type JigsawLayout = {
    /** The board, at the picture's own aspect, so a piece is cut alike on every device. */
    boardWidth: number;
    boardHeight: number;
    /** A loose piece: a little under a cell, so the heap is pieces and not a second board. */
    pieceWidth: number;
    pieceHeight: number;
    /** The heap is a grid of slots, each a piece and the room to lie askew in it. */
    heapColumns: number;
    heapRows: number;
    slotWidth: number;
    slotHeight: number;
    heapWidth: number;
    heapHeight: number;
    /** Between the heap and the board, which stand side by side. */
    gap: number;
};
/**
 * Where a jigsaw's heap and board go in a room (`width` x `height`, the stage
 * less the phone's edges and the speaker's strip): side by side, the heap first.
 *
 * The loose pieces are as big as the room allows: for every grid of heap slots
 * the board and the pieces are balanced so the pieces come out biggest, a piece
 * at most as big as its cell, and the grid with the biggest pieces is taken —
 * the bigger board, then the board's own shape, where two are alike. A big
 * screen keeps its board to its share of the width. The heap's last row, when
 * not full, stands in its middle.
 */
export declare function layoutJigsaw(width: number, height: number, aspect: number, columns: number, rows: number): JigsawLayout;
export declare function normalizeDragDropMatchConfig(config: Record<string, unknown>): DragDropMatchConfig;
export declare function normalizeSelectOptionConfig(config: Record<string, unknown>): SelectOptionConfig;
export declare function normalizeMemoryCardsConfig(config: Record<string, unknown>): MemoryCardsConfig;
/**
 * Connect the pairs: two groups of pictures (or words), and the child joins
 * each one to its partner.
 *
 * The pairs are read like memory pairs (`left`/`right`, or `a`/`b`), each face
 * a picture or a word, and cut to `CONNECT_PAIRS_MAX`: more does not fit a
 * phone at a size a child can hit. Both groups are shuffled, and the right one
 * so that no partner sits straight across from its pair: a straight line would
 * give the answer away.
 */
export declare function normalizeConnectPairsConfig(config: Record<string, unknown>): ConnectPairsConfig;
export declare function parseSvgViewBox(svg: unknown): SvgViewBox;
/** The http(s) pictures an SVG's `<image>` elements load, in document order. */
export declare function extractSvgImageUris(svg: string | null | undefined): string[];
export declare function normalizeSvgAssembleConfig(game: AuthoredGame, config: Record<string, unknown>): SvgAssembleConfig;
export declare function createClientEventId(): string;
/**
 * Fisher-Yates. Card order is part of the game, so both platforms must shuffle
 * the same way rather than each reaching for its own helper.
 */
export declare function shuffle<T>(items: readonly T[]): T[];
/**
 * Why a game ended without a pass. Stored with the attempt; the web player
 * maps each one to a message.
 */
export type GameFailureReason = "timeout" | "lives_out" | "wrong_catch" | "moves_out";
export declare const FAILURE_REASON: {
    readonly timeout: "timeout";
    readonly livesOut: "lives_out";
    /** Catch Correct only: the last life went on a wrong catch (on a right item let fall it is `livesOut`). */
    readonly wrongCatch: "wrong_catch";
    readonly movesOut: "moves_out";
};
/**
 * Gentle play: help instead of losing (owner, 2026-12-08, from the platform's
 * critical analysis — a 4–5-year-old lost a game in every second lesson, to
 * "the lives are over" or the time, and began it again from nothing). A game
 * of an age group whose ages end by `GENTLE_PLAY_AGE_MAX` has no lives and no
 * clock, and the server says so (`gentle` of a game's answer). A mistake
 * brings help, step by step on the same question:
 *
 * - the first: the game's own "wrong", as for everybody;
 * - from the second (`narrow`): what was got wrong on this step goes away, and
 *   Tsitsina says the task again `sayAgainAfterMs` later;
 * - from the third (`show`): the right answer glows, and the child taps it.
 *
 * A step is one thing to get right — a question, an item to sort, a pair —
 * and a right move starts the next one afresh. A game won with help is won
 * with a mistake: no star and no first-try bonus, as before.
 */
export declare const HELP_LADDER: {
    readonly narrowFrom: 2;
    readonly showFrom: 3;
    readonly sayAgainAfterMs: 1000;
};
export declare const GENTLE_PLAY_AGE_MAX = 5;
export type HelpStep = "none" | "narrow" | "show";
/** The help a step has earned after this many mistakes on it. */
export declare function helpStepAfter(mistakesOnStep: number): HelpStep;
/**
 * Tsitsina explains a mistake (owner, 2026-12-09; docs/mistake-explanations.md
 * of the platform): after a wrong answer she says a line written for that game
 * and that answer, voiced whole, and what she names lights up while she says
 * it. A line is written with what to light before the words that name it:
 *
 *   "{a1}ეს ტორტია. {a1}ტორტი ტკბილია."   "{}Let's count: {+p0}one, {+p3}two."
 *
 * `{key,key}` lights those elements from there on, `{+key}` adds to what is
 * lit, `{}` lights nothing. The server keeps the text, its clip and when each
 * part starts in the clip (`starts`, from the clip's forced alignment).
 */
export type ExplainPart = {
    text: string;
    show: string[];
    keep: boolean;
};
/** One explanation as a game's answer sends it, in the game's language. */
export type ExplainLine = {
    parts: ExplainPart[];
    clip: string;
    starts: number[];
};
/** A line's parts: its words, each with what it lights. Words before the first mark light nothing. */
export declare function parseExplainLine(markup: string): ExplainPart[];
/** The words of a line as the voice reads them: the marks taken out, the spaces tidied. */
export declare function explainSpokenText(markup: string): string;
/** Every key a line lights, once each, in order. */
export declare function explainLineKeys(markup: string): string[];
/** The part being said at this second of the clip, -1 before the first. */
export declare function explainPartAt(starts: readonly number[], seconds: number): number;
/**
 * What lights an element as the words that name it are said: `leadSeconds`
 * ahead of them, so the eye finds it as the ear hears it.
 */
export declare const EXPLAIN_TIMING: {
    readonly leadSeconds: 0.05;
    readonly afterWrongMs: 350;
    readonly betweenLinesMs: 250;
};
/**
 * What a step's mistake brings beside its line (docs/mistake-explanations.md):
 *
 * - played gently (2–5): from the second mistake what was tapped goes away
 *   (`leave`); from the third the right answer is shown and explained (`show`);
 * - 5+: nothing goes away; from the second mistake the right answer is shown;
 * - either way it is shown at once when no wrong answer of the step is left
 *   untried (`wrongLeft` 0) — nothing else is left to choose.
 */
export declare const EXPLAIN_LADDER: {
    readonly showFromOlder: 2;
};
export declare function explainLadder(input: {
    gentle: boolean;
    mistakesOnStep: number;
    wrongLeft?: number | null;
}): {
    leave: boolean;
    show: boolean;
};
/** Whether an age group plays gently: its ages end by 5. A group with no end ("5+") does not. */
export declare function playsGently(ageMax: number | null | undefined): boolean;
/**
 * The smallest a thing to tap may be, in pixels (owner, 2026-12-08, from the
 * platform's critical analysis: pictures of a scene were tapped in boxes of 30
 * and less): 48, and 64 for the youngest — the games played gently, ages 2–5.
 * A smaller picture keeps its size; the box that takes its tap grows round it.
 */
export declare const MIN_TAP_TARGET: {
    readonly all: 48;
    readonly young: 64;
};
export type TapBox = {
    left: number;
    top: number;
    width: number;
    height: number;
};
/** The box that takes a thing's tap: the thing's own, grown round its middle to at least `min` each way. */
export declare function tapBoxAround(rect: TapBox, min: number): TapBox;
/**
 * The "halfway there" cheer. Fires once, when the child reaches the midpoint
 * of a game with more than two steps, and never on the last step — the win
 * sound covers that. A two-step game gets the ordinary "correct" instead:
 * cheering "halfway" after the first of two is noise.
 */
export declare function shouldPlayHalfway(next: number, total: number): boolean;
/**
 * Whether an authored label is a picture (URL or path) rather than text.
 * Catch Correct items may be either, and both renderers must draw the same
 * thing for the same label.
 */
export declare function isImageReference(value: unknown): value is string;
/** Spawn interval floor: below this the screen fills faster than a child can look. */
export declare const CATCH_CORRECT_MIN_FREQUENCY_MS = 500;
/**
 * Fall duration bounds: faster is unplayable, slower is boring. The slowest was 6840 ms, so
 * every speed under about 66 fell alike and an author's slower 50–60 did nothing; 9000 ms lets
 * them be slower (owner, 2026-11-21: «подними предел до 9 секунд»).
 */
export declare const CATCH_CORRECT_MIN_FALL_MS = 2400;
export declare const CATCH_CORRECT_MAX_FALL_MS = 9000;
/** Demo items for a game authored without any, so it is still playable. */
export declare const DEFAULT_CATCH_CORRECT_ITEMS: ReadonlyArray<{
    label: string;
    correct: boolean;
}>;
/**
 * How long one item takes to cross the stage, from the authored `speed`: a
 * tenth quicker than it was, the slowest fall too (owner, 2026-11-03, "совсем
 * чуть-чуть"). A right item that falls past costs a life in both players, as a
 * wrong catch does; the last life lost so ends the game as `livesOut`.
 */
export declare function catchCorrectFallDurationMs(speed: number): number;
/**
 * Catch Correct played gently (HELP_LADDER): no lives, and each mistake — a
 * wrong catch, a right thing let fall — makes what falls after it a quarter
 * slower, twice as slow at most.
 */
export declare function gentleCatchFallFactor(mistakes: number): number;
export type SquaresFit = {
    side: number;
    columns: number;
    rows: number;
};
/**
 * The biggest squares `count` things can be in a box, `gap` apart: the grid
 * is chosen for them, the fewer rows when two grids give the same.
 */
export declare function fitSquares(width: number, height: number, count: number, gap?: number): SquaresFit;
/** No tile of the tray is longer than this on a side: a big screen makes no giants. */
export declare const SORT_BINS_TILE_MAX = 190;
export type SortBinsTrayLayout = {
    /** The side of one tile. */
    tile: number;
    /** How many stand in a line. */
    columns: number;
    /** Between two tiles, both ways. */
    gap: number;
    /** Where the tiles' block begins from the tray's left, and how wide it is. */
    left: number;
    width: number;
};
/**
 * The things still to sort, in their tray (`width` x `height`, the room
 * inside its padding).
 *
 * The tiles are as big as the tray lets `count` of them be — the count the
 * game starts with, so a tile keeps its size as the tray empties — instead of
 * one small size on every screen. `reserveLeft` is the strip at the tray's
 * left that the speaker's corner takes: the tiles stand in the middle of the
 * whole tray, and move right only as far as that strip makes them.
 */
export declare function layoutSortBinsTray(width: number, height: number, count: number, reserveLeft?: number): SortBinsTrayLayout;
/**
 * The side of a thing lying in its group (`width` x `height`, the room for
 * the group's things). It fills that room: `most`, the most things one group
 * ends with, are as big as they can all be in it, so the first thing sorted
 * already has its place's size and none shrinks as the group fills. Kept to
 * the tray's tile it was too small on a phone on its side: a group had the
 * room for things twice that size and showed them as icons. Before the room
 * is measured, a thing is as big as a tile (`tile`).
 */
export declare function sortBinsSortedSide(width: number, height: number, most: number, tile: number, gap?: number): number;
/** No tile of the order game is longer than this on a side: a big screen makes no giants. */
export declare const IMAGE_ORDER_TILE_MAX = 220;
export type ImageOrderLayout = {
    /** The side of one tile: a slot and a picture to place are the same square. */
    tile: number;
    /** How many stand in a line, in the slots' panel and in the pictures' alike. */
    columns: number;
    slotRows: number;
    /** None when there is nothing to place (every step shown as an example). */
    bankRows: number;
    /** Between two tiles, both ways. */
    gap: number;
    /** A panel's room around its tiles. */
    padding: number;
    /** Between the slots' panel and the pictures'. */
    sectionGap: number;
    /** Both panels are this wide, one over the other. */
    panelWidth: number;
    slotPanelHeight: number;
    bankPanelHeight: number;
    /** Where the panels begin in the room. */
    left: number;
    top: number;
};
/**
 * The order game's board in the room it has (`width` x `height`): the
 * numbered slots in one panel, the pictures to place under them in another.
 *
 * Every slot and every picture is one square, as big as the room lets them be
 * — the line count chosen for that, the fewer lines when two give the same —
 * so four steps stand in one line of slots and one of pictures on a phone on
 * its side, not three and one. `bankCount` is the pictures the game starts
 * with: their panel keeps its size as it empties. The panels hug the tiles
 * and stand in the middle of the whole room, and move right only as far as
 * `reserveLeft`, the strip the speaker's corner takes, makes them.
 */
export declare function layoutImageOrder(width: number, height: number, count: number, bankCount: number, reserveLeft?: number): ImageOrderLayout;
export type MemoryCardsLayout = {
    columns: number;
    rows: number;
    /** One card's box. */
    cardWidth: number;
    cardHeight: number;
    /** Between two cards, both ways. */
    gap: number;
    /** The whole grid's box on the stage. A last row that is not full stands in its middle. */
    left: number;
    top: number;
    width: number;
    height: number;
};
/** No card is longer than this on a side: a big screen makes no giants. */
export declare const MEMORY_CARD_MAX_SIDE = 230;
/**
 * Where the cards of a memory game go on a stage (`width` x `height`, the
 * whole game window).
 *
 * The cards share the stage less `insets` (the chrome's band, the phone's
 * edges) and stand in its middle. The grid is the one whose pictures come out
 * biggest, and a card fills its cell — wider than tall on a phone on its side,
 * where two rows leave room to spare beside them — instead of keeping one
 * shape and leaving the stage empty around a small board.
 *
 * `controls` are what the player keeps in the bottom-left corner (the
 * instruction voice's speaker). A board that fits beside or above it stays in
 * the middle of the whole stage; only one that would lie under it moves, to
 * whichever side of it leaves the cards bigger.
 */
export declare function layoutMemoryCards(width: number, height: number, count: number, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): MemoryCardsLayout;
/**
 * The backs of the cards, toy colours a card has by where it lies — never by
 * what it hides, so a back tells nothing. `from` and `to` are the back's
 * gradient, `ink` the mark drawn on it, `soft` the rim of the card's face.
 */
export declare const MEMORY_CARD_COLORS: readonly [{
    readonly from: "#5cc8ff";
    readonly to: "#2f8fff";
    readonly ink: "#1d6fe0";
    readonly soft: "#cfe9ff";
}, {
    readonly from: "#ff9cba";
    readonly to: "#f2548b";
    readonly ink: "#d63a72";
    readonly soft: "#ffdbe7";
}, {
    readonly from: "#ffd766";
    readonly to: "#ff9f2e";
    readonly ink: "#d97400";
    readonly soft: "#ffeec2";
}, {
    readonly from: "#86e59a";
    readonly to: "#2fbf71";
    readonly ink: "#1f9d5a";
    readonly soft: "#d3f5dc";
}, {
    readonly from: "#bca4ff";
    readonly to: "#7c5cff";
    readonly ink: "#6442e6";
    readonly soft: "#e4dbff";
}];
export type MemoryCardColor = (typeof MEMORY_CARD_COLORS)[number];
/** The colour of the card at `index` of a grid of `columns`: no two neighbours alike. */
export declare function memoryCardColor(index: number, columns: number): MemoryCardColor;
export type PatternNextLayout = {
    /** The side of one picture of the row, and of the box that waits for the answer. */
    item: number;
    /** How many of them stand in one line: a long row is broken in two. */
    perLine: number;
    /** The gap between two of them, and between the two lines. */
    itemGap: number;
    /** The side of one answer card. */
    choice: number;
    /** The gap between two answer cards. */
    choiceGap: number;
    /** The gap between the row and the answer cards. */
    rowGap: number;
};
/**
 * How big the row and the answer cards of a "what comes next" game are in the
 * room the game has (`width` x `height`, the stage less its edges).
 *
 * The two are one group, to be centred in that room: the row, a small gap, the
 * cards. They grow with the room instead of keeping a fixed size, so a phone
 * on its side is filled rather than left with a row under the chrome, cards at
 * the bottom and sand between them. `rowCount` is the row's pictures and the
 * box that waits for the answer. A pattern of counts (`counting`) is drawn
 * bigger: several copies share one picture's box.
 */
export declare function layoutPatternNext(width: number, height: number, rowCount: number, choiceCount: number, counting?: boolean): PatternNextLayout;
/** A drop counts when its centre is within this fraction of the target's longer side. */
export declare const SHADOW_MATCH_DROP_TOLERANCE = 0.42;
/** A picture is on another one's shadow when its centre is within this fraction of that shadow. */
export declare const SHADOW_MATCH_MISS_TOLERANCE = 0.5;
export declare function isShadowMatchHit(distance: number, targetWidth: number, targetHeight: number): boolean;
export declare function isShadowMatchNearMiss(distance: number, targetWidth: number, targetHeight: number): boolean;
/**
 * What letting go of a picture was. On its own shadow it is placed. On another
 * picture's shadow it is a mistake: a life, and `hadMistake`. Anywhere else it
 * was let slip on the way — a small hand does that — so it goes back to where
 * it waited and nothing is counted, no life and no sound.
 */
export type ShadowMatchDrop = "hit" | "wrong" | "stray";
export declare function judgeShadowMatchDrop(onOwnShadow: boolean, onAnotherShadow: boolean): ShadowMatchDrop;
export type StageSize = {
    width: number;
    height: number;
};
export type BoardRect = {
    left: number;
    top: number;
    width: number;
    height: number;
};
/**
 * How an authored board (`board_width` × `board_height`, zones in percent) is
 * drawn on a stage. The background covers the stage — scaled up until both
 * axes are filled, then centred — and every zone follows the picture. Without
 * this the zones drift off the artwork whenever the stage's aspect differs
 * from the board's.
 */
export type DragDropMatchSceneMetrics = {
    viewportWidth: number;
    viewportHeight: number;
    sourceWidth: number;
    sourceHeight: number;
    coverScale: number;
    renderWidth: number;
    renderHeight: number;
    offsetX: number;
    offsetY: number;
    /** Landscape keeps the leftmost 19% of the short side clear for the chrome. */
    leftSafeInset: number;
    /** On narrow stages a zone is widened to a tappable minimum. */
    minZoneWidth: number;
};
export declare function getDragDropMatchSceneMetrics(viewportWidth: number, viewportHeight: number, sourceWidth: number, sourceHeight: number): DragDropMatchSceneMetrics | null;
export declare function getDragDropMatchZoneRect(zone: Pick<DragDropMatchZone, "x" | "y" | "width" | "height">, metrics: DragDropMatchSceneMetrics): BoardRect;
/** Zone rectangles in stage pixels, in `config.zones` order. Raw percentages until the stage is measured. */
export declare function layoutDragDropMatchZones(stage: StageSize, config: Pick<DragDropMatchConfig, "zones" | "board_width" | "board_height">): BoardRect[];
/**
 * Select Option draws the board the same way, but its hotspots are things a
 * child must be able to tap: tiny authored items are grown to a minimum
 * extent and given a minimum touch box, and everything is kept off the
 * stage edges.
 */
export type SelectOptionSceneMetrics = {
    viewportWidth: number;
    viewportHeight: number;
    sourceWidth: number;
    sourceHeight: number;
    renderWidth: number;
    renderHeight: number;
    offsetX: number;
    offsetY: number;
    containScale: number;
    visualScaleBoost: number;
    minTouchWidth: number;
    minTouchHeight: number;
    safeInset: number;
    leftSafeInset: number;
    bottomSafeInset: number;
    minVisualExtent: number;
    maxVisualExtent: number;
};
export declare function getSelectOptionSceneMetrics(viewportWidth: number, viewportHeight: number, sourceWidth: number, sourceHeight: number): SelectOptionSceneMetrics | null;
/** The touch box (`left/top/width/height`) plus the picture drawn centred inside it. */
export type SelectOptionItemRect = BoardRect & {
    visualWidth: number;
    visualHeight: number;
};
export declare function getSelectOptionItemRect(item: Pick<SelectOptionItem, "x" | "y" | "width" | "height">, metrics: SelectOptionSceneMetrics): SelectOptionItemRect;
/** Item touch boxes in stage pixels, in `config.items` order. Empty until the stage is measured. */
export declare function layoutSelectOptionItems(stage: StageSize, config: Pick<SelectOptionConfig, "items" | "board_width" | "board_height">): Array<{
    id: string;
} & SelectOptionItemRect>;
/**
 * How long each game waits between an action and its consequence, in ms. Not
 * a rule in the scoring sense, but a child who gets 650 ms to see a mistake on
 * one device and 900 ms on another is playing two different games.
 */
export declare const GAME_TIMINGS: {
    readonly answerChoice: {
        readonly wrongFeedbackSingleMs: 700;
        readonly wrongFeedbackMultiMs: 850;
        readonly successSettleMs: 120;
    };
    readonly catchCorrect: {
        readonly wrongShakeMs: 100;
        readonly completionDelayMs: 0;
    };
    /**
     * A connected pair glows and bounces for `matchFeedbackMs` while its line is
     * drawn over `lineDrawMs`; a wrong pair flashes red for `wrongFeedbackMs`;
     * the last pair gets `successSettleMs` to be seen before the win.
     */
    readonly connectPairs: {
        readonly matchFeedbackMs: 650;
        readonly lineDrawMs: 350;
        readonly wrongFeedbackMs: 600;
        readonly successSettleMs: 700;
    };
    /**
     * A counted picture pops for `countedPopMs`. In `tap` mode the last one
     * counted is the win, held back `countedHoldMs` so the last number word is
     * heard to its end and the number is seen.
     *
     * Until the first tap a hand shows what to do: it appears `hintDelayMs`
     * after the game starts, on one thing to count, and taps it once every
     * `hintBeatMs`. Any tap sends it away; it comes back when nothing has been
     * tapped for `hintIdleMs` and something is still to count.
     *
     * The answer cards ask to be tapped once they can be (`countPickInviteDelayMs`
     * says when): every card hops and wiggles, one after another `inviteStaggerMs`
     * apart, each for `inviteMoveMs`, and the row does it again every
     * `inviteEveryMs` — all alike, so none is favoured. A tap on a card stops it;
     * it comes back after `hintIdleMs` with no card tapped. A card tapped sinks
     * in and springs back over `pressMs`.
     */
    readonly countPick: {
        readonly wrongFeedbackMs: 600;
        readonly countedPopMs: 320;
        readonly countedHoldMs: 1200;
        readonly hintDelayMs: 1200;
        readonly hintBeatMs: 1100;
        readonly hintIdleMs: 6000;
        readonly inviteDelayMs: 600;
        readonly inviteEveryMs: 2400;
        readonly inviteStaggerMs: 140;
        readonly inviteMoveMs: 720;
        readonly pressMs: 340;
    };
    readonly dragDropMatch: {
        readonly wrongFeedbackMs: 420;
        readonly successSettleMs: 140;
    };
    readonly imagesOrder: {
        readonly wrongFillFeedbackMs: 900;
    };
    readonly jigsaw: {
        readonly wrongFlashMs: 500;
        readonly successSettleMs: 400;
    };
    readonly memoryCards: {
        readonly matchRevealMs: 500;
        readonly mismatchFlipBackMs: 1000;
    };
    readonly patternNext: {
        readonly wrongFeedbackMs: 600;
        readonly successSettleMs: 450;
    };
    readonly selectOption: {
        readonly wrongFeedbackMs: 600;
        readonly successSettleMs: 180;
        readonly livesOutDelayMs: 260;
    };
    readonly shadowMatch: {
        readonly correctLockMs: 220;
        readonly successSettleMs: 220;
        readonly wrongFeedbackMs: 620;
        readonly wrongReturnMs: 220;
        readonly wrongUnlockMs: 560;
        readonly livesOutDelayMs: 640;
    };
    readonly sizeOrder: {
        readonly successSettleMs: 350;
    };
    readonly sortBins: {
        readonly wrongFeedbackMs: 600;
        readonly successSettleMs: 350;
    };
    readonly svgAssemble: {
        readonly wrongFeedbackMs: 560;
        readonly flyMs: 620;
        readonly successSettleMs: 260;
        readonly timeoutSettleMs: 320;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A right card flies into its place over `flyMs`; a wrong one shakes for
     * `wrongFeedbackMs`. The finished example stays `successSettleMs` so the
     * child sees it whole before the win.
     */
    /**
     * A wrong answer shakes for `wrongFeedbackMs` and stays crossed out. The
     * right one stays lit `successSettleMs` before the win.
     */
    readonly textChoice: {
        readonly wrongFeedbackMs: 560;
        readonly successSettleMs: 600;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A wrong number shakes in its place for `wrongFeedbackMs` and is then
     * wiped. The right one stays `successSettleMs` so the child sees the
     * example whole before the win.
     */
    readonly mathInput: {
        readonly wrongFeedbackMs: 620;
        readonly successSettleMs: 700;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A right letter flies to its place over `flyMs`; a wrong one shakes for
     * `wrongFeedbackMs`. The word stays `successSettleMs` once built, so the
     * child reads it whole before the win.
     */
    readonly wordBuild: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 420;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A wrong card shakes for `wrongFeedbackMs`. Once every part is named the
     * scene stays `successSettleMs`, so the child sees it whole with its legend.
     */
    readonly labelDiagram: {
        readonly wrongFeedbackMs: 520;
        readonly successSettleMs: 1000;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A wrong answer shakes for `wrongFeedbackMs`. A right one stays lit for
     * `nextQuestionMs` before the next question comes; after the last, the
     * game waits `successSettleMs`.
     */
    readonly readingText: {
        readonly wrongFeedbackMs: 560;
        readonly nextQuestionMs: 700;
        readonly successSettleMs: 700;
        readonly livesOutDelayMs: 320;
    };
    readonly wordProblem: {
        readonly wrongFeedbackMs: 620;
        readonly successSettleMs: 700;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A piece flies between the purse and the counter over `flyMs`; one that
     * would take the counter past the sum shakes for `wrongFeedbackMs` and stays.
     * The counter is seen whole `successSettleMs` before the win.
     */
    readonly moneyPay: {
        readonly wrongFeedbackMs: 560;
        readonly flyMs: 360;
        readonly successSettleMs: 800;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A hand turns to its number over `turnMs`. A wrong time shakes the clock (or
     * the card) for `wrongFeedbackMs`; the right one is seen `successSettleMs`.
     */
    readonly clockSet: {
        readonly wrongFeedbackMs: 560;
        readonly turnMs: 320;
        readonly successSettleMs: 800;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A part tapped fills over `fillMs`. A wrong answer shakes for
     * `wrongFeedbackMs`; the right one is seen `successSettleMs`.
     */
    readonly fractionPick: {
        readonly wrongFeedbackMs: 560;
        readonly fillMs: 180;
        readonly successSettleMs: 800;
        readonly livesOutDelayMs: 320;
    };
    /**
     * As word_build: a right word flies to its place over `flyMs`; a wrong one
     * shakes for `wrongFeedbackMs`. The sentence stays `successSettleMs` once
     * built, so the child reads it whole before the win.
     */
    readonly sentenceBuild: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 420;
        readonly successSettleMs: 1100;
        readonly livesOutDelayMs: 320;
    };
    /**
     * syllable_build: a syllable out of its turn shakes for `wrongFeedbackMs`; a right one flies to its
     * place for `flyMs`, its tile fading as it lands. The word stays `successSettleMs` once whole.
     */
    readonly syllableBuild: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 460;
        readonly successSettleMs: 1100;
        readonly livesOutDelayMs: 320;
    };
    /**
     * word_dictation: a wrong word stays on its cells, its wrong letters red, for `wrongFeedbackMs`, then is
     * wiped from the first of them. A right word stays `successSettleMs`.
     */
    readonly wordDictation: {
        readonly wrongFeedbackMs: 1000;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 600;
    };
    /**
     * letter_trace: the dot runs a stroke in `demoMs` to show the way; a line left blinks for
     * `wrongFeedbackMs`; a round traced stays `roundSettleMs` before the next; the last one `successSettleMs`.
     */
    readonly letterTrace: {
        readonly demoMs: 1600;
        readonly wrongFeedbackMs: 600;
        readonly roundSettleMs: 900;
        readonly successSettleMs: 1200;
    };
    /**
     * text_order: a strip out of its turn shakes for `wrongFeedbackMs`; a right one rises to its row
     * over `flyMs` as the rest slide down. The column stays `successSettleMs` once in order, read whole.
     */
    readonly textOrder: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 480;
        readonly successSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    /**
     * text_gaps: a word out of place shakes for `wrongFeedbackMs`; a right one flies into its gap over
     * `flyMs`. The paragraph stays `successSettleMs` once every gap is filled, read whole.
     */
    readonly textGaps: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 420;
        readonly successSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    /**
     * text_find: a word or a sentence tapped that is not to be found shakes for `wrongFeedbackMs`; one
     * found is underlined (or lit) over `markMs`, a misspelt word turning into its right form over it.
     * The text stays `successSettleMs` once everything is found, read whole.
     */
    readonly textFind: {
        readonly wrongFeedbackMs: 520;
        readonly markMs: 360;
        readonly successSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    /**
     * punctuation: a mark put where the place does not lack it shakes for `wrongFeedbackMs`; a right one
     * drops into its place over `flyMs` as the words after it on its line move apart. The text stays
     * `successSettleMs` once every mark is in, read whole.
     */
    readonly punctuation: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 380;
        readonly successSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    /**
     * table_fill: a word put in a cell it does not belong to makes the cell shake for `wrongFeedbackMs`; a
     * right one flies into its cell over `flyMs`. The table stays `successSettleMs` once every cell is filled.
     */
    readonly tableFill: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 420;
        readonly successSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    /**
     * crossword: a row's last letter is seen for `checkDelayMs` before the row is checked; a wrong word stays red
     * and shakes for `wrongFeedbackMs`, then the row is wiped. Once every row is right the key word lights and the
     * grid stays `successSettleMs`.
     */
    readonly crossword: {
        readonly checkDelayMs: 260;
        readonly wrongFeedbackMs: 900;
        readonly successSettleMs: 2000;
        readonly livesOutDelayMs: 600;
    };
    /**
     * word_form: a wrong form stays red and shakes for `wrongFeedbackMs`, then the gap is wiped. A right one stands
     * green in its sentence for `rightSettleMs`, then the next sentence comes in its place over `nextMs`; after the
     * last the sentence stays `successSettleMs`.
     */
    readonly wordForm: {
        readonly wrongFeedbackMs: 900;
        readonly rightSettleMs: 1100;
        readonly nextMs: 420;
        readonly successSettleMs: 1300;
        readonly livesOutDelayMs: 600;
    };
    /**
     * A right word flies into its basket over `flyMs` and the next comes;
     * a wrong tap shakes the card for `wrongFeedbackMs`. After the last word
     * the baskets are seen `successSettleMs`.
     */
    readonly wordSort: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 380;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * The marker slides to the tick tapped over `moveMs`; a wrong tick shakes for
     * `wrongFeedbackMs`. The right one is seen `successSettleMs`.
     */
    readonly numberLine: {
        readonly wrongFeedbackMs: 560;
        readonly moveMs: 300;
        readonly successSettleMs: 800;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A right answer lights for `nextMs` before the next statement; a wrong one
     * shakes and the right button glows for `wrongFeedbackMs` first. After the
     * last the game waits `successSettleMs`.
     */
    readonly trueFalse: {
        readonly wrongFeedbackMs: 1100;
        readonly nextMs: 450;
        readonly successSettleMs: 600;
        readonly livesOutDelayMs: 320;
    };
    /**
     * The hero steps a square over `stepMs`; a move into a rock or off the grid
     * shakes it for `wrongFeedbackMs`. On the treasure, or on the right square
     * in follow mode, the game waits `successSettleMs`.
     */
    readonly gridRoute: {
        readonly wrongFeedbackMs: 520;
        readonly stepMs: 220;
        readonly successSettleMs: 800;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A wrong bar or number shakes for `wrongFeedbackMs` and the question stays;
     * a right one shows for `nextQuestionMs` before the next, and the last for
     * `successSettleMs`.
     */
    readonly chartRead: {
        readonly wrongFeedbackMs: 560;
        readonly nextQuestionMs: 700;
        readonly successSettleMs: 700;
        readonly livesOutDelayMs: 320;
    };
    /** A miss rings the tap red for `wrongFeedbackMs`; once the last is found the game waits `successSettleMs`. */
    /** A thing found flies into its slot of the strip over `flyMs`; the last one lands before `successSettleMs` ends the game. */
    readonly findInScene: {
        readonly wrongFeedbackMs: 600;
        readonly flyMs: 560;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A miss shows its cross for `wrongFeedbackMs`, the copies taking no tap
     * meanwhile; a difference found lights up and hops over `foundMs`, and the
     * last one is seen for `successSettleMs` before the game ends.
     */
    readonly spotDifference: {
        readonly wrongFeedbackMs: 650;
        readonly foundMs: 500;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A tile turns over in `tileFlipMs`; a wrong card shakes for `wrongFeedbackMs`,
     * crossed out from then on. The right one clears the tiles left one after
     * another, `clearStaggerMs` apart, and the picture, whole, says its name
     * over `successSettleMs` before the game ends.
     */
    readonly peekReveal: {
        readonly tileFlipMs: 380;
        readonly wrongFeedbackMs: 650;
        readonly clearStaggerMs: 45;
        readonly successSettleMs: 1600;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A card taken away flies off over `leaveMs`; one that still fits shakes for
     * `wrongFeedbackMs`. The clue done, its ring fills and the next is said after
     * `clueSettleMs`; the answer comes to the middle and says its name over
     * `successSettleMs`. A clue's clip that never says it ended frees the cards
     * after `voiceWaitLimitMs`.
     */
    readonly clueGuess: {
        readonly leaveMs: 450;
        readonly wrongFeedbackMs: 650;
        readonly clueSettleMs: 750;
        readonly successSettleMs: 2200;
        readonly livesOutDelayMs: 320;
        readonly voiceWaitLimitMs: 20000;
    };
    /**
     * A wrong card shakes for `wrongFeedbackMs`, crossed out from then on, and the
     * sound plays again after it; the right one turns the "?" card over to the
     * answer in `revealMs`, seen while its name is said over `successSettleMs`. A
     * sound that never says it ended is let go after `soundWaitLimitMs`.
     */
    readonly soundGuess: {
        readonly wrongFeedbackMs: 650;
        readonly revealMs: 450;
        readonly successSettleMs: 1800;
        readonly livesOutDelayMs: 320;
        readonly soundWaitLimitMs: 15000;
    };
    /**
     * A card put on its pin flies there over `flyMs`; one on another pin shakes
     * it for `wrongFeedbackMs` and goes back. The last one put waits `successSettleMs`.
     */
    readonly mapPlace: {
        readonly wrongFeedbackMs: 520;
        readonly flyMs: 280;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A step done shows for `stepMs` before the next piece; a thing carried goes
     * to its place over `carryMs`. Nothing is wrong in a story, and it has no lives.
     */
    readonly storyScene: {
        readonly stepMs: 700;
        readonly carryMs: 320;
        readonly successSettleMs: 1000;
        readonly livesOutDelayMs: 320;
    };
    /** The card lifts, the light flies to its place in the row, the next question comes. */
    readonly hiddenLight: {
        readonly wrongFeedbackMs: 560;
        readonly revealMs: 650;
        readonly flyMs: 700;
        readonly nextQuestionMs: 500;
        readonly successSettleMs: 900;
        readonly livesOutDelayMs: 320;
    };
    /**
     * A card whose name does not sound so shakes for `wrongFeedbackMs` and stays
     * crossed out. The last right one stays lit `successSettleMs` before the win —
     * `spokenSettleMs` when it says its name as it is tapped, so that the word is
     * heard to its end before the win cuts in.
     */
    readonly soundMatch: {
        readonly wrongFeedbackMs: 560;
        readonly successSettleMs: 700;
        readonly spokenSettleMs: 1400;
        readonly livesOutDelayMs: 320;
    };
    readonly mathEquation: {
        readonly wrongFeedbackMs: 560;
        readonly flyMs: 620;
        readonly successSettleMs: 600;
        readonly livesOutDelayMs: 320;
    };
};
/** More pairs than this do not fit a phone at a size a child can hit. */
export declare const CONNECT_PAIRS_MAX = 6;
export type ConnectPairsSide = "left" | "right";
/** A card the child tapped: which group, and the pair it belongs to. */
export type ConnectPairsPick = {
    side: ConnectPairsSide;
    pairId: string;
};
export type ConnectPairsTapResult = 
/** A card already connected: nothing happens. */
{
    type: "ignored";
}
/** Nothing was picked, or another card of the same group was: this one is picked now. */
 | {
    type: "select";
    pick: ConnectPairsPick;
}
/** The picked card again: the pick is dropped. */
 | {
    type: "deselect";
}
/** Partners: the pair is connected, the pick is dropped. */
 | {
    type: "match";
    pairId: string;
}
/** Not partners: a mistake, the pick is dropped. */
 | {
    type: "mismatch";
    leftPairId: string;
    rightPairId: string;
};
/**
 * What a tap on a card does, given the card picked so far and the pairs
 * already connected. The whole play rule of the game, so both players follow
 * it tap for tap: a card of the other group checks the pair, a card of the
 * same group takes over the pick, the picked card again drops it.
 */
export declare function resolveConnectPairsTap(picked: ConnectPairsPick | null, connected: Iterable<string>, tap: ConnectPairsPick): ConnectPairsTapResult;
export declare const CONNECT_PAIRS_LAYOUT: {
    /** A card never grows past this, in px, however large the stage. */
    readonly maxCard: 200;
    /** Space between neighbouring cards of a group, as a share of a card: at least, at most. */
    readonly minGap: 0.14;
    readonly maxGap: 0.5;
    /**
     * The lane between the two groups, where the lines run, as a share of a card: at least, at most.
     * On a phone on its side the lane is what the cards' size is paid from: at 0.9 of a card
     * three pairs stood small with room to spare, at 0.6 a line is still plain to see.
     */
    readonly minLane: 0.6;
    readonly maxLane: 3;
    /** Kept clear along the stage's edges, as a share of its shorter side. */
    readonly margin: 0.03;
};
export type ConnectPairsOrientation = "columns" | "rows";
export type ConnectPairsLayout = {
    /** Side by side (a left and a right column), or one above the other (a top and a bottom row). */
    orientation: ConnectPairsOrientation;
    /** Every card is a square of this side. */
    card: number;
    /** Where the left group's cards go, in display order (the top row when in rows). */
    left: BoardRect[];
    /** Where the right group's cards go, in display order (the bottom row when in rows). */
    right: BoardRect[];
};
/**
 * Where the cards of `count` pairs go on a stage. The two groups are either
 * two columns or two rows, whichever lets the cards be larger: on a phone in
 * landscape that is two rows, so six pairs stay big enough to tap. The cards
 * grow up to `maxCard`; the space left widens the lane the lines cross and the
 * gaps between cards, and the whole board is centred inside `insets`.
 */
export declare function layoutConnectPairs(width: number, height: number, count: number, insets?: SceneInsets): ConnectPairsLayout;
/**
 * A card of connect_pairs that holds words instead of a picture — a word to a
 * picture, a syllable to a syllable, `6 × 7` to `42` — the same in both
 * players, in shares of its side: the room inside its edge, and its words,
 * `text` at most (a lone letter as big as a picture of it), `maxLines` lines
 * broken at word spaces only.
 */
export declare const CONNECT_PAIRS_CARD: {
    readonly padding: 0.08;
    readonly text: 0.42;
    readonly maxLines: 3;
    readonly lineHeight: 1.2;
};
/**
 * A connect_pairs card's words fitted inside its room, a card `card` across:
 * its numbers kept whole (`keepNumbersWhole`), set as big as they fit. The
 * players draw them with their letters (`DrawnText`), as wide as
 * `textLineAdvance` says, so what fits here fits there (owner, 2026-11-27:
 * words a child reads are drawn, never type — the reading course reads them
 * on these cards).
 */
export declare function connectPairsTextFit(text: string, card: number): TextFit;
/**
 * The line that joins two connected cards: from the middle of the left card's
 * edge facing the right group to the middle of the right card's facing edge.
 */
export declare function connectPairsLink(orientation: ConnectPairsOrientation, left: BoardRect, right: BoardRect): {
    from: {
        x: number;
        y: number;
    };
    to: {
        x: number;
        y: number;
    };
};
/** The most places an example leaves to fill: more is a puzzle, not a sum. */
export declare const MATH_EQUATION_BLANKS_MAX = 2;
/** Number cards offered: below two there is no choice, above four the tray outgrows a phone. */
export declare const MATH_EQUATION_CHOICES_MIN = 2;
export declare const MATH_EQUATION_CHOICES_MAX = 4;
/** The most copies of a picture one number shows: counting to ten. */
export declare const MATH_EQUATION_PICTURES_MAX = 10;
/**
 * The largest number an example holds, and a typed answer: six digits, the
 * fourth grade's numbers to a million (owner, 2026-11-15; 9999 before). A
 * number of five digits or more is written in groups of three with a thin
 * space between (`44 294`), as the Georgian and Russian textbooks write it.
 */
export declare const MATH_EQUATION_NUMBER_MAX = 999999;
/**
 * The most rows an example has, brackets counted: `4 × (3 + 5) = 4 × 3 + 4 × 5`
 * is fifteen. The server's import refuses more (its twin, `me_terms` rows).
 */
export declare const MATH_EQUATION_TERMS_MAX = 15;
/** Whether a sign compares the two sides (`<`, `=`, `>`) rather than working a number out. */
export declare function isMathComparison(sign: MathEquationSign): boolean;
/** Whether a sign multiplies or divides: done before the adding and taking away around it. */
export declare function isMathProduct(sign: MathEquationSign): boolean;
/** Whether a sign is a bracket, `(` or `)`: what it holds is worked out first. Never a place to fill. */
export declare function isMathBracket(sign: MathEquationSign): boolean;
/** The glyphs a number is written with: 15 is "1" then "5". The thin space of a long number is not one: see `mathDigitSpans`. */
export declare function mathNumberGlyphs(value: number): MathEquationGlyph[];
/** Whether a number of so many digits is written in groups of three: from five digits (`44 294`); four stay together (`2974`). */
export declare function mathDigitsGrouped(count: number): boolean;
/**
 * How wide so many digits are written, as a share of their height: a digit's
 * cell each (`MATH_EQUATION_LAYOUT.digit`) and, in a number of five digits or
 * more, a thin space between its thousands and its units.
 */
export declare function mathDigitsUnits(count: number): number;
/**
 * Where each of so many digits stands, left to right, in fractions of the
 * width `mathDigitsUnits(count)`: four digits share it evenly; from five, the
 * groups of three counted from the right stand a thin space apart. Both
 * players write every number with it, so `396 425` is the same on a card,
 * in an example and on a pad's place.
 */
export declare function mathDigitSpans(count: number): Array<{
    left: number;
    width: number;
}>;
/**
 * A number as text, as the players write it: `44 294`, `396 425`, `2974`. The
 * space is the narrow no-break one (U+202F), so a line never breaks inside a
 * number (`MATH_NUMBER_SPACE`).
 */
export declare function formatMathNumber(value: number): string;
/** The thin space between the thousands and the units of a long number: narrow and no-break. */
export declare const MATH_NUMBER_SPACE = "\u202F";
/**
 * A text with its long numbers written as the players write them: a number of
 * five digits or more in groups of three a thin space apart, whether the
 * author wrote it whole (`396425`) or with spaces (`396 425`). Four digits
 * stay together (`2974`, `2 974` as written). A word problem's text is
 * written so.
 */
export declare function groupMathNumbersInText(text: string): string;
/**
 * Whether the terms are an example at all, whatever their numbers: two sides
 * around one comparison, every bracket closed, numbers and signs where a
 * child expects them. What the import's Check asks first.
 */
export declare function isMathExampleShape(terms: ReadonlyArray<Pick<MathEquationTerm, "kind" | "value">>): boolean;
/**
 * How many ways the places still open can be filled from the cards not yet
 * used so that the example reads true, counting no further than `limit`.
 * `placed` maps a filled place to the card in it.
 */
export declare function countMathEquationCompletions(config: Pick<MathEquationConfig, "terms" | "cards">, placed?: Readonly<Record<string, string>>, limit?: number): number;
export declare function normalizeMathEquationConfig(config: Record<string, unknown>): MathEquationConfig;
export type MathEquationTapResult = 
/** Nothing left to fill, or the card is already in the example. */
{
    type: "ignored";
}
/** The card goes into `termId`; `complete` when that was the last place. */
 | {
    type: "place";
    termId: string;
    complete: boolean;
}
/** The card cannot make the example true in `termId`: a mistake. */
 | {
    type: "wrong";
    termId: string;
};
/** The place the child fills next: the first missing one still empty, or null when all are filled. */
export declare function nextMathEquationBlank(config: Pick<MathEquationConfig, "blankIds">, placed: Readonly<Record<string, string>>): string | null;
/**
 * What a tap on a card does. The places are filled left to right; the card
 * goes into the next one when, with it there, the cards left can still make
 * the example true. The whole play rule, so both players follow it tap for tap.
 */
export declare function resolveMathEquationTap(config: Pick<MathEquationConfig, "terms" | "blankIds" | "cards">, placed: Readonly<Record<string, string>>, cardId: string): MathEquationTapResult;
/**
 * Proportions of the example and its cards. Widths and heights are shares of
 * the height they are drawn at: a digit of a row 100 px high is 80 px wide.
 */
export declare const MATH_EQUATION_LAYOUT: {
    /** One digit's cell. The library digits are about 0.65–0.8 as wide as they are high. */
    readonly digit: 0.8;
    /** The thin space between the groups of three of a number of five digits or more: `44 294`. */
    readonly groupGap: 0.3;
    /** A sign's cell, and the height its picture is fitted into. */
    readonly sign: 0.78;
    readonly signHeight: 0.62;
    /** A bracket's cell: narrow, and as tall as the row, so it stands a little over the digits it holds. */
    readonly bracket: 0.5;
    readonly bracketHeight: 1;
    /** The "?" in an empty place. */
    readonly blankMark: 0.62;
    /**
     * A copy of a picture in a number drawn as pictures. Every copy in a game is
     * the same size, so a count never looks like a size question: big, in one
     * row, while no number in the game shows more than `pictureLargeUpTo`;
     * otherwise small, in two rows.
     */
    readonly pictureLarge: 0.9;
    readonly pictureSmall: 0.5;
    readonly pictureLargeUpTo: 3;
    /** Space between two places of the example; inside a bracket, next to it, less: `(3 + 5)`. */
    readonly gap: 0.16;
    readonly bracketGap: 0.04;
    /** The panel's padding around the example. */
    readonly pad: 0.18;
    /** The row never grows past this, in px… */
    readonly maxRow: 170;
    /** …nor its panel past this share of the free height. */
    readonly maxPanelShare: 0.42;
    /** A card's number, next to the example's: a little smaller, so the example reads first. */
    readonly cardShare: 0.8;
    /** A card's number never grows past this, in px, nor past this share of the free height. */
    readonly maxCard: 110;
    readonly maxCardShare: 0.26;
    /** In px: the card's colour around its white tile, the tile around the number, between cards, the tray around them. */
    readonly cardPad: 10;
    readonly tilePad: 6;
    readonly cardGap: 12;
    readonly trayPad: 8;
};
/** Something drawn in one box: a number, a sign, or an empty place. */
export type MathEquationItem = {
    kind: "number";
    value: number;
    image?: string | null;
} | {
    kind: "sign";
    value: MathEquationSign;
} | {
    kind: "blank";
};
/**
 * The size of one copy for every number a game draws as pictures, as a share
 * of the height it is drawn at: see `MATH_EQUATION_LAYOUT.pictureLarge`.
 */
export declare function mathEquationPictureCell(config: Pick<MathEquationConfig, "terms" | "cards">): number;
/** How wide an item is drawn, as a share of its height; `pictureCell` from `mathEquationPictureCell`. */
export declare function mathEquationItemUnits(item: MathEquationItem, pictureCell?: number): number;
/**
 * The space after each place of an example but the last, as a share of the
 * row's height: `MATH_EQUATION_LAYOUT.gap`, and less just inside a bracket,
 * so `(3 + 5)` holds together.
 */
export declare function mathEquationGaps(terms: ReadonlyArray<Pick<MathEquationTerm, "kind" | "value">>): number[];
/** One picture of an item: a digit, a sign, the "?" or one copy of a picture. */
export type MathEquationPiece = {
    key: string;
    /** The glyph to draw; null for a copy of `image`. */
    glyph: MathEquationGlyph | null;
    image: string | null;
    /** In fractions of the box, which is `units` times as wide as it is high. Fit the picture inside. */
    box: PictureCopyBox;
};
/**
 * Where each picture of an item goes in a box `units` times as wide as it is
 * high, centred. Fractions of the box, so the same pieces serve a card, a
 * place in the example and a card flying between the two.
 */
export declare function mathEquationPieces(item: MathEquationItem, units: number, pictureCell?: number): MathEquationPiece[];
export type MathEquationLayout = {
    /** The panel the example sits on, floating on the background. */
    panel: BoardRect;
    /** Height of the example's row, in px. */
    row: number;
    /** Each place of the example, in `terms` order; an empty place is the slot a card flies into. */
    terms: Array<BoardRect & {
        id: string;
        units: number;
    }>;
    /** The panel behind the cards. */
    tray: BoardRect;
    /** In `cards` order: the card, its white tile, and where its number or sign is drawn (where a flying card starts). */
    cards: BoardRect[];
    tiles: BoardRect[];
    contents: BoardRect[];
    /** How wide every card's content box is, as a share of its height. */
    contentUnits: number;
    /** The copy size of every number drawn as pictures: pass it to `mathEquationPieces`. */
    pictureCell: number;
};
/**
 * Where everything of a math example goes on its stage. The background covers
 * the whole stage; the example sits on a panel above, the cards in a tray
 * below — two safe areas a gap apart, both inside the stage less `insets` and
 * an edge margin. The example is sized first and the cards a little smaller,
 * so it is what the child reads first. An empty place is as wide as the
 * widest card of its kind, so its size gives nothing away.
 */
export declare function layoutMathEquation(stageWidth: number, stageHeight: number, config: Pick<MathEquationConfig, "terms" | "cards">, insets?: SceneInsets): MathEquationLayout | null;
/** How many tones the players' palette of letters has. */
export declare const LETTER_TONE_COUNT = 10;
/** The alphabets of the three languages, in their own order. */
export declare const LETTER_ALPHABETS: {
    readonly ka: "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ";
    readonly ru: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
    readonly en: "abcdefghijklmnopqrstuvwxyz";
};
/**
 * The tone of a character, 0 to `LETTER_TONE_COUNT - 1`: a letter by its place in its
 * alphabet, stepped so that neighbours in the alphabet are far apart in the
 * palette; a digit its own number, as in a math example. Null for anything
 * else — a space, a comma, a sign — which the players draw in the signs' grey.
 * A capital has its small letter's tone.
 */
export declare function letterToneIndex(char: string): number | null;
/**
 * How a line of writing is drawn, in shares of its letters' size (the em):
 * the box it is drawn in is `lineHeight` high with the baseline `baseline`
 * from its top, which leaves room for a tall letter, a tail and the outline;
 * `pad` is the room for the outline at each end.
 */
export declare const TEXT_ART: {
    readonly lineHeight: 1.42;
    readonly baseline: 1.02;
    readonly pad: 0.1;
};
/**
 * How wide a line of writing is, in ems: the letters are our own outlines
 * (letters.ts), so this is what the players draw and not an estimate.
 */
export declare function textLineAdvance(text: string): number;
/** How wide the box of a line is for its height: see `TEXT_ART`. */
export declare function textLineUnits(text: string): number;
/**
 * Whether a character ends a word of a line of writing: a space, but never
 * the thin one inside a long number (`396 425`, `MATH_NUMBER_SPACE`). The
 * players colour a sentence word by word with it.
 */
export declare function isWordSpace(char: string): boolean;
/**
 * A text broken into at most `maxLines` lines at its spaces, as evenly as
 * it goes: of every way to break it the one whose longest line is shortest.
 * A text of fewer words has fewer lines; a word is never split, nor a long
 * number at its thin space.
 */
export declare function breakTextLines(text: string, maxLines: number): string[];
/**
 * A label with its numbers kept whole: a long number in groups of three a thin
 * no-break space apart, however the author spaced it (`groupMathNumbersInText`),
 * and a four-digit one an author wrote with a space (`5 000`) joined by the same
 * space — the thousands stay apart, as they were written, and the line never
 * breaks there. `2974` stays as it is. A picture's address is left untouched.
 */
export declare function keepNumbersWhole(label: string): string;
/** A label set to fit: its size and its lines, broken at word spaces and never inside a number. */
export type TextFit = {
    /** The size of its letters, in the same units as the room it was fitted to. */
    fontSize: number;
    /** One entry a line, top to bottom. */
    lines: string[];
    /** How far apart the lines stand, in ems: the player sets them so. */
    lineHeight: number;
};
/**
 * A label set in a circle `diameter` across: the biggest size up to
 * `maxFontSize` at which it fits, on one line or broken at its word spaces into
 * as many as `maxLines` (`5 000` over `+ 300`), a little off the rim. Each line's
 * ink is a box around its middle whose far corners must lie inside the circle.
 * Widths are our letters' (`textLineAdvance`), a hair wider than a phone's own
 * bold digits, so what is fitted here fits there.
 */
export declare function fitTextInCircle(text: string, diameter: number, maxFontSize: number, { maxLines, lineHeight }?: {
    maxLines?: number;
    lineHeight?: number;
}): TextFit;
/**
 * A label set in a box `width` by `height`: the biggest size up to
 * `maxFontSize` at which its lines, as many as `maxLines`, fit both ways.
 */
export declare function fitTextInBox(text: string, width: number, height: number, maxFontSize: number, { maxLines, lineHeight }?: {
    maxLines?: number;
    lineHeight?: number;
}): TextFit;
/**
 * The size a falling label of the catch game is set at, at most, on a stage so
 * big: a share of its short side, a little smaller on a wide, shallow stage (a
 * phone on its side), where its circles are smaller too. `fitTextInCircle`
 * makes a long label smaller still.
 */
export declare function catchLabelFontSize(width: number, height: number): number;
/**
 * A memory card, the same in both players, in shares of its short side: the
 * white rim of its face (never under 3 px), the room inside it, and its words —
 * `text` at most, never under `textMin` unless a long label needs it.
 */
export declare const MEMORY_CARD_FACE: {
    readonly rim: 0.045;
    readonly rimMin: 3;
    readonly padding: 0.05;
    readonly text: 0.17;
    readonly textMin: 15;
    readonly lineHeight: 1.25;
};
/** A memory card's words fitted to its face, inside its rim and room: see `MEMORY_CARD_FACE`. */
export declare function memoryCardTextFit(text: string, width: number, height: number): TextFit;
export declare const TEXT_CHOICE_ANSWERS_MIN = 2;
/** More than four answers in words do not fit a phone at a size a child reads. */
export declare const TEXT_CHOICE_ANSWERS_MAX = 4;
export type TextChoiceOption = {
    id: string;
    /** In the language the game is played in: the server has chosen it. */
    text: string;
    isCorrect: boolean;
};
export type TextChoiceConfig = {
    /** The question as the child reads it, in the game's language. Empty when it is only said. */
    question: string;
    /** A picture the question is about; null for a question of words alone. */
    questionImage: string | null;
    bg_image: string | null;
    /** Shuffled once here: the right answer is not always the first card. */
    answers: TextChoiceOption[];
    correctOptionIds: string[];
    time_limit: number | null;
    lives: number;
    /** The background and the question's picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `question` and each answer's `text` arrive
 * already in the language of the game. An answer with no text is dropped, and
 * no more than `TEXT_CHOICE_ANSWERS_MAX` are kept — the right ones first, so a
 * game never loses its answer to the limit.
 */
export declare function normalizeTextChoiceConfig(game: AuthoredGame, config: Record<string, unknown>): TextChoiceConfig;
export type TextChoiceTapResult = 
/** An answer already found or already crossed out, or one the game does not have. */
{
    type: "ignored";
}
/** A right answer; `complete` when it was the last one to find. */
 | {
    type: "right";
    complete: boolean;
}
/** A wrong answer: it is crossed out, and a life is lost. */
 | {
    type: "wrong";
};
/**
 * What a tap on an answer does: the whole play rule, so both players follow
 * it tap for tap. `found` are the right answers tapped so far, `crossed` the
 * wrong ones.
 */
export declare function resolveTextChoiceTap(config: Pick<TextChoiceConfig, "answers" | "correctOptionIds">, found: readonly string[], crossed: readonly string[], optionId: string): TextChoiceTapResult;
/** Proportions of the question and its answers. Paddings are shares of the line they surround. */
export declare const TEXT_CHOICE_LAYOUT: {
    /** The most of the free height the question may take… */
    readonly questionShare: 0.4;
    /** …and the most lines it is broken into. */
    readonly questionLines: 3;
    /** A line of the question never grows past this, in px. */
    readonly maxQuestionLine: 76;
    /** The question's picture: a square of this share of the free height, at most this share of the width. */
    readonly pictureShare: 0.34;
    readonly pictureWidthShare: 0.24;
    /** An answer is broken into at most this many lines. */
    readonly answerLines: 3;
    /** A line of an answer never grows past this, in px. */
    readonly maxAnswerLine: 88;
    /** Around the question, and around an answer on its card. */
    readonly panelPadX: 0.36;
    readonly panelPadY: 0.2;
    readonly cardPadX: 0.42;
    readonly cardPadY: 0.26;
    /** In px: between cards. */
    readonly cardGap: 12;
};
/** A line of writing where it is drawn: a box `textLineUnits` wide for its height. */
export type TextLineBox = BoardRect & {
    text: string;
};
export type TextChoiceLayout = {
    /** The panel the question sits on; null when the game has neither a written question nor a picture. */
    panel: BoardRect | null;
    picture: BoardRect | null;
    question: TextLineBox[];
    /** In `answers` order: the card and the lines of its answer. Every answer is written at one size. */
    cards: Array<BoardRect & {
        id: string;
        lines: TextLineBox[];
    }>;
};
/**
 * Where everything of a text question goes on its stage. The background
 * covers the whole stage; the question sits on a panel above — its picture at
 * its left when it has one — and the answers on cards below: two safe areas a
 * gap apart, both inside the stage less `insets` and an edge margin.
 *
 * The answers are set in whichever of one row, two columns or one column, and
 * in however many lines each, writes them biggest; all of them at one size,
 * so the right one is not the one that looks different. A long question is
 * broken into lines the same way. `limits` replaces any of
 * `TEXT_CHOICE_LAYOUT` — a question beside a text is written nearer its size.
 */
export declare function layoutTextChoice(stageWidth: number, stageHeight: number, config: Pick<TextChoiceConfig, "question" | "questionImage" | "answers">, insets?: SceneInsets, limits?: Partial<Record<keyof typeof TEXT_CHOICE_LAYOUT, number>>): TextChoiceLayout | null;
/** The keys of the pad, in the order they are laid out: the digits, wiping the last one, and the tick. */
export type MathInputKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "erase" | "enter";
/** Two rows of six read left to right: 1–5 and wipe, 6–0 and the tick. In three columns or four the same order runs on. */
export declare const MATH_INPUT_KEYS: readonly MathInputKey[];
/** The place of `key` on a pad of `columns`, counted row by row from 0. */
export declare function mathInputKeyPlace(key: MathInputKey, columns: number): number;
/** The place always has room for two digits at least, so a one-digit answer is not told by its width. */
export declare const MATH_INPUT_DIGITS_MIN = 2;
export type MathInputConfig = {
    /** The example, left to right; exactly one number is missing. */
    terms: MathEquationTerm[];
    /** The missing number's place. */
    blankId: string;
    /** How many digits can be typed: as many as the longest number of the example has, the answer included. */
    maxDigits: number;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and every picture a number is drawn with: preload before the clock. */
    imageUris: string[];
};
/**
 * The example as the players draw it. `terms` are read as a math example's
 * (`normalizeMathEquationConfig`); the place to fill is the first number
 * marked `missing`, or the last number when none is — a sign is never typed,
 * so a sign marked missing simply stands in the example.
 */
export declare function normalizeMathInputConfig(config: Record<string, unknown>): MathInputConfig;
/**
 * What is typed after a key: a digit is added while there is room — a lone
 * zero is typed over, so no number starts with one — and wiping takes the last
 * digit away. The tick changes nothing here: see `resolveMathInputEntry`.
 */
export declare function pressMathInputKey(entry: string, key: MathInputKey, maxDigits: number): string;
export type MathInputEntryResult = 
/** Nothing is typed yet: the tick does nothing. */
{
    type: "ignored";
}
/** The number typed makes the example true. */
 | {
    type: "right";
    value: number;
}
/** It does not: a mistake. */
 | {
    type: "wrong";
    value: number;
};
/** What the tick does with what is typed: the whole play rule, so both players follow it tap for tap. */
export declare function resolveMathInputEntry(config: Pick<MathInputConfig, "terms" | "blankId">, entry: string): MathInputEntryResult;
/** Proportions of the pad; the example above it is a math example's (`MATH_EQUATION_LAYOUT`). */
export declare const MATH_INPUT_LAYOUT: {
    /** The most of the free height the example's panel takes. */
    readonly maxPanelShare: 0.4;
    /** A key is never taller than this, in px, nor wider than this many times its height. */
    readonly maxKey: 96;
    readonly keyAspect: 1.5;
    /** Under this a key is hard for a small finger to hit: the example gives up height first. */
    readonly minKey: 46;
    /** In px: between keys. */
    readonly keyGap: 10;
    /** The ways the twelve keys can stand: columns by rows, the widest first. */
    readonly grids: readonly [readonly [6, 2], readonly [4, 3], readonly [3, 4]];
};
export type MathInputLayout = {
    /** The panel the example sits on, floating on the background. */
    panel: BoardRect;
    /** Height of the example's row, in px. */
    row: number;
    /** Each place of the example, in `terms` order; the missing one is the place the typed number stands in. */
    terms: Array<BoardRect & {
        id: string;
        units: number;
    }>;
    /** The pad, and its keys in `MATH_INPUT_KEYS` order. */
    pad: BoardRect;
    keys: Array<BoardRect & {
        key: MathInputKey;
    }>;
    /** The copy size of every number drawn as pictures: pass it to `mathEquationPieces`. */
    pictureCell: number;
};
/**
 * Where everything of a typed example goes on its stage. The background covers
 * the whole stage; the example sits on a panel above and the pad of keys
 * below — two safe areas a gap apart, both inside the stage less `insets` and
 * an edge margin. The keys stand in two rows of six, three of four or four of
 * three, whichever makes them biggest, and where they would come out too small
 * to hit the example is drawn smaller to make room.
 */
export declare function layoutMathInput(stageWidth: number, stageHeight: number, config: Pick<MathInputConfig, "terms" | "maxDigits">, insets?: SceneInsets): MathInputLayout | null;
/** A word of one letter is nothing to build, and more than eight do not fit a phone at a size a child reads. */
export declare const WORD_BUILD_LETTERS_MIN = 2;
export declare const WORD_BUILD_LETTERS_MAX = 8;
/** The most letters that do not belong: more and the tray is a search, not a spelling. */
export declare const WORD_BUILD_EXTRA_MAX = 4;
/**
 * How wide a letter's box is for its height so that the widest letter of the
 * three alphabets fits it ("ლ"): drawn in a box of this shape, every letter of
 * a word is written at one size, whichever tile it stands on.
 */
export declare const WORD_BUILD_LETTER_UNITS: number;
/**
 * The box a letter is drawn in on a tile whose face is `width` × `height`:
 * a line's box (`TEXT_ART`), sized so that every letter of the three
 * alphabets is written at one size — the biggest at which the widest ("ლ")
 * and the tallest keep inside the face, outline and all. A line's box has air
 * round its letters, so the box itself may be larger than the face: it is
 * centred on it and only air hangs over.
 */
export declare function wordBuildLetterBox(width: number, height: number): {
    width: number;
    height: number;
};
export type WordBuildTile = {
    id: string;
    letter: string;
};
export type WordBuildConfig = {
    /** The word, a letter a place, in small letters, in the language the game is played in. */
    letters: string[];
    /** What it is built from: its own letters and the ones that do not belong, mixed once here. */
    tiles: WordBuildTile[];
    /** A picture of what the word names; null when the word is only said. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `word` arrives already in the language of
 * the game. `extra_letters` is how many letters that do not belong lie among
 * the tiles (a number: they are drawn from the word's own alphabet, none of
 * them a letter of the word) or the letters themselves (a text). The tiles
 * are mixed so that they do not already spell the word.
 */
export declare function normalizeWordBuildConfig(config: Record<string, unknown>): WordBuildConfig;
export type WordBuildTapResult = 
/** The word is built already, the tile is in it, or the game does not have it. */
{
    type: "ignored";
}
/** The letter that comes next: it goes to `slot`; `complete` when that was the last. */
 | {
    type: "place";
    slot: number;
    complete: boolean;
}
/** Not the letter that comes next: a mistake. */
 | {
    type: "wrong";
    slot: number;
};
/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The word is built left to right; `placed` are the tiles in it
 * so far, in order. Any tile of the right letter is right — "მამა" has two of
 * each, and either goes first.
 */
export declare function resolveWordBuildTap(config: Pick<WordBuildConfig, "letters" | "tiles">, placed: readonly string[], tileId: string): WordBuildTapResult;
/** Proportions of the word and its tiles. Shares are of the height of a letter's place. */
export declare const WORD_BUILD_LAYOUT: {
    /** A letter's place and a tile: this wide for its height. */
    readonly aspect: 0.86;
    /** A place never grows past this, in px, nor a tile past its own. */
    readonly maxSlot: 116;
    readonly maxTile: 100;
    /** Under this a tile is hard for a small finger to hit: the word gives up height first. */
    readonly minTile: 46;
    /** Between two places, and around the word on its panel. */
    readonly slotGap: 0.1;
    readonly pad: 0.18;
    /** The picture: a square this many places high, with this much room before the word. */
    readonly picture: 1.45;
    readonly pictureGap: 0.3;
    /** The most of the free height the word's panel takes. */
    readonly maxPanelShare: 0.46;
    /** In px: between tiles. */
    readonly tileGap: 10;
};
export type WordBuildLayout = {
    /** The panel the word sits on, floating on the background. */
    panel: BoardRect;
    picture: BoardRect | null;
    /** A place for every letter of the word, left to right. */
    slots: BoardRect[];
    /** Around the tiles, and each tile in `tiles` order: where a letter lies until it is taken. */
    tray: BoardRect;
    tiles: BoardRect[];
};
/**
 * Where everything of a word to build goes on its stage. The background
 * covers the whole stage; the word's places sit on a panel above — its picture
 * at their left when it has one — and the tiles below, in one row or two,
 * whichever stands them biggest: two safe areas a gap apart, both inside the
 * stage less `insets` and an edge margin.
 */
export declare function layoutWordBuild(stageWidth: number, stageHeight: number, config: Pick<WordBuildConfig, "letters" | "tiles" | "questionImage">, insets?: SceneInsets): WordBuildLayout | null;
/** A word has 2 to this many letters. */
export declare const WORD_DICTATION_LETTERS: {
    readonly min: 2;
    readonly max: 10;
};
/** What a key of the pad types: a letter, or wiping the last one, or the tick. */
export type WordDictationKey = string;
export declare const WORD_DICTATION_ERASE = "erase";
export declare const WORD_DICTATION_ENTER = "enter";
export type WordDictationConfig = {
    /** The word, a letter a cell, in small letters, in the language the game is played in. */
    letters: string[];
    /** The letter keys, in the alphabet's order: those given, and every letter of the word. */
    keys: string[];
    /** A picture of what the word names; null when the word is only heard. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `word` arrives in the language of the
 * game; `keys` (a text — "ა ბ გ", or "აბგ" — or a list) are the letters of the
 * pad, else the word's whole alphabet. Every letter of the word is a key even
 * when the list forgot it; the keys stand in the alphabet's order.
 */
export declare function normalizeWordDictationConfig(config: Record<string, unknown>): WordDictationConfig;
/**
 * What is typed after a key: a letter fills the next cell while one is
 * empty, wiping takes the last letter away. The tick changes nothing here:
 * see `resolveWordDictationEntry`.
 */
export declare function pressWordDictationKey(entry: readonly string[], key: WordDictationKey, cells: number): string[];
export type WordDictationEntryResult = 
/** A cell is still empty: the tick does nothing yet. */
{
    type: "ignored";
} | {
    type: "right";
}
/** `wrongAt` are the cells whose letter is not the word's; `keep` how many letters stay — those before the first of them. */
 | {
    type: "wrong";
    wrongAt: number[];
    keep: number;
};
/** Whether the word typed is the word: asked by the tick, once every cell is filled. */
export declare function resolveWordDictationEntry(config: Pick<WordDictationConfig, "letters">, entry: readonly string[]): WordDictationEntryResult;
/** Proportions of the word's cells and the pad. Shares are of the height of a cell. */
export declare const WORD_DICTATION_LAYOUT: {
    /** A cell: this wide for its height, never higher than `maxCell` px. */
    readonly cellAspect: 0.86;
    readonly maxCell: 96;
    /** Between two cells, and around the word on its panel. */
    readonly cellGap: 0.1;
    readonly pad: 0.18;
    /** The picture: a square this many cells high, with this much room before the word. */
    readonly picture: 1.45;
    readonly pictureGap: 0.3;
    /** The most of the free height the word's panel takes. */
    readonly maxPanelShare: 0.36;
    /** A key: this wide for its height, never higher than `maxKey` px; under `minKey` the word gives up height first. */
    readonly keyAspect: 0.92;
    readonly maxKey: 84;
    readonly minKey: 40;
    /** In px: between keys. */
    readonly keyGap: 8;
};
export type WordDictationKeyRect = BoardRect & {
    key: WordDictationKey;
};
export type WordDictationLayout = {
    /** The panel the word sits on, floating on the background. */
    panel: BoardRect;
    picture: BoardRect | null;
    /** A cell for every letter of the word, left to right. */
    cells: BoardRect[];
    /** The pad, and its keys: the letters in their order, then wiping and the tick, at the end of the last row. */
    pad: BoardRect;
    keys: WordDictationKeyRect[];
};
/**
 * Where everything of a dictation goes on its stage. The background covers
 * the whole stage; the word's cells sit on a panel above — its picture at
 * their left when it has one — and the pad below, in as many rows as stand its
 * keys biggest: two safe areas a gap apart, inside the stage less `insets`.
 */
export declare function layoutWordDictation(stageWidth: number, stageHeight: number, config: Pick<WordDictationConfig, "letters" | "keys" | "questionImage">, insets?: SceneInsets): WordDictationLayout | null;
/** How many times the letter is traced (owner: twice — dotted, then by itself), and how many letters at most. */
export declare const LETTER_TRACE_ROUNDS = 2;
export declare const LETTER_TRACE_LETTERS_MAX = 4;
/** What each round shows: the dotted path with its arrows, then the outline alone. */
export type LetterTraceGuide = "dots" | "outline";
export declare const LETTER_TRACE_GUIDES: readonly LetterTraceGuide[];
/**
 * How near the finger has to keep, in the units of a letter's outline (a line
 * is OUTLINE_EM tall): `tolerance` from the path to move along it, `off` to be
 * counted off the line, `touch` from where it stopped to take the stroke up,
 * `lookahead` points ahead (20 units apart) the finger may reach in one move,
 * `endSlack` points short of the end that finish a stroke.
 */
export declare const LETTER_TRACE: {
    readonly tolerance: 115;
    readonly off: 190;
    readonly touch: 170;
    readonly lookahead: 9;
    readonly endSlack: 1;
};
export type LetterTracePoint = {
    x: number;
    y: number;
};
export type LetterTraceStroke = {
    /** Which letter of the text it belongs to. */
    letter: number;
    /** The pen's path, in the line's units: the letter's own points moved to where it stands in the line. */
    points: LetterTracePoint[];
};
export type LetterTraceLetter = {
    char: string;
    /** Where the letter stands in the line: its pen's position, in units. */
    x: number;
    /** Its outline, in its own units (the baseline at 0, y down), to draw the guide with. */
    path: string;
};
export type LetterTraceConfig = {
    /** The letters to trace, in order: those LETTER_STROKES knows, up to LETTER_TRACE_LETTERS_MAX. */
    text: string;
    letters: LetterTraceLetter[];
    /** Every stroke of every letter, in the order they are traced. */
    strokes: LetterTraceStroke[];
    /** The line's width, in units. */
    width: number;
    rounds: number;
    /** A picture beside the letter (a thing whose name starts with it); null when there is none. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `text` (or `letter`) holds the letters to
 * trace; a character LETTER_STROKES has no strokes for is left out. The
 * letters stand side by side as a line of writing does (`layoutTextLine`).
 */
export declare function normalizeLetterTraceConfig(config: Record<string, unknown>): LetterTraceConfig;
/** Where a round's tracing stands: the stroke traced now, and the last point of it reached. */
export type LetterTraceProgress = {
    stroke: number;
    point: number;
};
/**
 * Whether a finger put down at `p` (in the line's units) takes the stroke up:
 * near where it stopped — its start, or where the ink ends.
 */
export declare function letterTraceTouch(config: Pick<LetterTraceConfig, "strokes">, progress: LetterTraceProgress, p: LetterTracePoint): boolean;
export type LetterTraceMoveResult = 
/** The finger keeps to the line: the ink reaches `point`; `done` when the stroke is traced to its end. */
{
    type: "move";
    point: number;
    done: boolean;
}
/** The finger has left the line: the ink stays at `point`. */
 | {
    type: "off";
    point: number;
};
/**
 * What a finger moved to `p` does, in the middle of a stroke: the whole play
 * rule, so both players follow it move for move. The ink goes on along the
 * path, never back and never jumping a loop: only the next `lookahead` points
 * can be reached, and the farthest of them within `tolerance` is.
 */
export declare function resolveLetterTraceMove(config: Pick<LetterTraceConfig, "strokes">, progress: LetterTraceProgress, p: LetterTracePoint): LetterTraceMoveResult;
/** Proportions of the board. Units are the letters' (a line is OUTLINE_EM tall). */
export declare const LETTER_TRACE_LAYOUT: {
    /** The lines the letters stand on, in units from the baseline: up to the tallest, down to the deepest. */
    readonly top: -805;
    readonly bottom: 285;
    /**
     * The lines drawn: the top of a tall letter, the middle line, the baseline, the bottom of a deep one —
     * Noto Sans Georgian Bold's (owner, 2026-11-29): tall letters reach -760…-770, the small ones' flat tops
     * -546 (round ones -556), the deep ones 250.
     */
    readonly lines: readonly [-765, -546, 0, 250];
    /** Room round the letters on the panel, in units. */
    readonly padX: 140;
    readonly padY: 60;
    /** The picture: a square this many units high, with this much room before the letters. */
    readonly picture: 520;
    readonly pictureGap: 90;
    /** A unit is never bigger than this, in px. */
    readonly maxScale: 0.62;
    /**
     * The ink, in units: a stroke this broad along the pen's path, clipped to the letter's outline, so the
     * letter itself fills with colour behind the finger, not a line through it (owner, 2026-11-29). The ink of
     * Noto Sans Georgian Bold reaches 85–105 units from the paths; what lies further (the stem in ო's valley,
     * the inner bars of ლ) fills as the letter is done — `letterTraceLettersDone`.
     */
    readonly ink: 200;
};
export type LetterTraceLayout = {
    /** The sheet the letters stand on. */
    panel: BoardRect;
    picture: BoardRect | null;
    /** Pixels a unit, and where the line's origin (its start, on the baseline) is. */
    scale: number;
    origin: LetterTracePoint;
    /** The lines across the sheet, in px from the stage's top. */
    lines: number[];
};
/** Where a point of the line (in units) stands on the stage, and back. */
export declare function letterTraceToStage(layout: Pick<LetterTraceLayout, "scale" | "origin">, p: LetterTracePoint): LetterTracePoint;
export declare function letterTraceFromStage(layout: Pick<LetterTraceLayout, "scale" | "origin">, p: LetterTracePoint): LetterTracePoint;
/**
 * Where the sheet with the letters goes: as big as the stage less `insets`
 * holds it, centred, its picture at the letters' left when it has one.
 */
export declare function layoutLetterTrace(stageWidth: number, stageHeight: number, config: Pick<LetterTraceConfig, "width" | "questionImage" | "letters">, insets?: SceneInsets): LetterTraceLayout | null;
/** A path of points as an SVG path's text, in the line's units. */
/**
 * Which letters are traced whole — each of their strokes before the one traced now, or the game done — to be
 * drawn whole and in their colours, as a letter of every other game is.
 */
export declare function letterTraceLettersDone(config: Pick<LetterTraceConfig, "letters" | "strokes">, progress: LetterTraceProgress, traced?: boolean): boolean[];
export declare function letterTracePathData(points: readonly LetterTracePoint[]): string;
/** Where along a stroke a running dot is, `t` from 0 to 1, by length: the dot that shows the way. */
export declare function letterTracePointAt(points: readonly LetterTracePoint[], t: number): LetterTracePoint;
/** Strips a game has, and the most characters a strip holds (the Check refuses more). */
export declare const TEXT_ORDER_STRIPS_MIN = 3;
export declare const TEXT_ORDER_STRIPS_MAX = 5;
export declare const TEXT_ORDER_CHARS_MAX = 60;
export type TextOrderStrip = {
    id: string;
    text: string;
};
export type TextOrderConfig = {
    /** The strips' writing in the order that is right. */
    order: string[];
    /** The strips as they stand at the start, top to bottom: the example first, the rest mixed. */
    strips: TextOrderStrip[];
    /** Strips standing in place from the start: 1 with an example, else 0. */
    example: number;
    /** A picture at the column's left; null when it has none. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `strips` (a list, or a text a strip a
 * line) arrive in the language of the game, in the order that is right;
 * `show_example` stands the first in place from the start. The others are
 * mixed so that they neither stand in their order already nor have the one
 * that comes next on top, where a child tapping down the column finds it.
 * Fewer than two strips are no game.
 */
export declare function normalizeTextOrderConfig(config: Record<string, unknown>): TextOrderConfig;
/** The strips in place as the game starts: the example, when there is one. */
export declare function textOrderStartPlaced(config: Pick<TextOrderConfig, "strips" | "example">): string[];
/** The strips top to bottom: those placed, in their order, then the rest as they stood. */
export declare function textOrderRows(config: Pick<TextOrderConfig, "strips">, placed: readonly string[]): string[];
export type TextOrderTapResult = 
/** The strips are all in place, the strip is placed already, or the game does not have it. */
{
    type: "ignored";
}
/** The strip that comes next: it goes to row `slot`; `complete` when that was the last. */
 | {
    type: "place";
    slot: number;
    complete: boolean;
}
/** Not the strip that comes next: a mistake. */
 | {
    type: "wrong";
    slot: number;
};
/**
 * What a tap on a strip does: the whole play rule, so both players follow it
 * tap for tap. The strips are put in order from the first; `placed` are the
 * strips in place so far, in order (the example among them). Any strip that
 * reads as the one that comes next is right.
 */
export declare function resolveTextOrderTap(config: Pick<TextOrderConfig, "order" | "strips">, placed: readonly string[], stripId: string): TextOrderTapResult;
/** Proportions of the column. Shares in lines are of a line of writing's height. */
export declare const TEXT_ORDER_LAYOUT: {
    /** A line of writing is never taller than this, in px. */
    readonly maxLine: 42;
    /** A strip is never lower than this, in px: a small finger hits it. Given up only on a stage too short for it. */
    readonly minRow: 44;
    /** The lowest a strip is made on such a stage, in px. */
    readonly leastRow: 30;
    /** A strip's writing takes this many lines at most. */
    readonly maxLines: 3;
    /** A strip's air round its writing, in lines: at either end, above and below. */
    readonly padX: 0.5;
    readonly padY: 0.3;
    /** The number's circle, in lines, and the air between it and the writing. */
    readonly badge: 1.3;
    readonly badgeGap: 0.4;
    /** Between strips, in lines, never under `minGap` px. */
    readonly gap: 0.3;
    readonly minGap: 6;
    /** The column is never narrower than this share of its room: a strip, not a button. */
    readonly minColumnShare: 0.4;
    /** The picture's side is tried at these shares of the width, never over this share of the height. */
    readonly pictureShares: readonly [0.3, 0.24, 0.18];
    readonly pictureMaxHeight: 0.8;
    /**
     * One line reads best, and a picture is better big: a layout of more lines,
     * or with a smaller picture, is taken only when it writes this much bigger,
     * a share for each line more and each step smaller.
     */
    readonly linesBias: 0.1;
    readonly pictureBias: 0.05;
};
export type TextOrderLayout = {
    /** The rows of the column, top to bottom, all of one size: a strip stands in each. */
    rows: BoardRect[];
    /** Inside a strip, from its top left: the number's circle. */
    badge: BoardRect;
    /** Inside a strip, from its left: where its writing starts. */
    textLeft: number;
    /** Each strip's lines, in `strips` order, and the top of its first line inside the strip. */
    lines: string[][];
    textTops: number[];
    /** The height of a line of writing; a strip's lines follow one another at it. */
    line: number;
    /** The picture at the column's left, or null. */
    picture: BoardRect | null;
    /** Around the column and the picture. */
    bounds: BoardRect;
};
/**
 * Where the column goes. The background covers the stage; the strips stand in
 * one column of equal rows in the middle of what `insets` leave, the picture
 * at its left a gap apart when there is one. Every strip is broken into the
 * fewest lines that let the column write biggest — one line, two, or three —
 * at one size of writing for all, and the column is as wide as its widest
 * strip needs. The rows are the places: the client stands the strip of
 * `textOrderRows(...)[i]` in `rows[i]`.
 */
export declare function layoutTextOrder(stageWidth: number, stageHeight: number, config: Pick<TextOrderConfig, "strips" | "questionImage">, insets?: SceneInsets): TextOrderLayout | null;
/** Gaps a game has, the extra words of its bank, and the words of its paragraph (the Check holds them). */
export declare const TEXT_GAPS_GAPS_MIN = 3;
export declare const TEXT_GAPS_GAPS_MAX = 5;
export declare const TEXT_GAPS_EXTRA_MAX = 2;
export declare const TEXT_GAPS_WORDS_MAX = 60;
/** A part of a piece of the paragraph: writing as it stands, or a gap (its number, from 0, in order). */
export type TextGapsPart = {
    type: "text";
    text: string;
} | {
    type: "gap";
    gap: number;
};
/** A piece of the paragraph between two spaces, never broken across lines: a word, or a gap with the marks that cling to it. */
export type TextGapsPiece = {
    parts: TextGapsPart[];
};
export type TextGapsChip = {
    id: string;
    text: string;
};
export type TextGapsConfig = {
    /** The paragraph, piece by piece, in reading order. */
    pieces: TextGapsPiece[];
    /** The words of the gaps in their order. */
    answers: string[];
    /** Gaps filled from the start: 1 with an example (the first), else 0. */
    example: number;
    /** The bank: a word for each gap the child fills and the extra ones, mixed. */
    bank: TextGapsChip[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * A paragraph with its gaps' words in square brackets, as the author writes
 * it: «ციყვი თხილს [აგროვებს].» Its lines and spaces are made one; a gap may
 * hold two words, and gaps past the most a game has stand written in. A
 * bracket with nothing in it, or left open, is dropped.
 */
export declare function parseTextGaps(source: unknown): {
    pieces: TextGapsPiece[];
    answers: string[];
};
/**
 * The game as the players draw it. `text` is the paragraph in the language of
 * the game with the gaps' words in brackets; `extra` the words that fill no
 * gap, a line each; `show_example` fills the first gap from the start. The
 * bank holds a word for every other gap and the extra ones (none that is a
 * gap's word, none twice, two at most), mixed so that the word of the next gap
 * is never first nor the words in their order. Fewer than two gaps are no game.
 */
export declare function normalizeTextGapsConfig(config: Record<string, unknown>): TextGapsConfig;
/** The gap that glows: the first not filled, or -1 once all are. `filled` are the bank's words placed, in order. */
export declare function textGapsNextGap(config: Pick<TextGapsConfig, "answers" | "example">, filled: readonly string[]): number;
/** What stands in a gap: the example's word, the bank's word placed there (its chip's id), or nothing yet. */
export declare function textGapsInGap(config: Pick<TextGapsConfig, "answers" | "example">, filled: readonly string[], gap: number): {
    type: "example";
    text: string;
} | {
    type: "chip";
    chipId: string;
} | {
    type: "empty";
};
export type TextGapsTapResult = 
/** The gaps are all filled, the word is placed already, or the game does not have it. */
{
    type: "ignored";
}
/** The word of the gap that glows: it goes to `gap`; `complete` when that was the last. */
 | {
    type: "place";
    gap: number;
    complete: boolean;
}
/** Not the word of the gap that glows: a mistake. */
 | {
    type: "wrong";
    gap: number;
};
/**
 * What a tap on a word of the bank does: the whole play rule, so both players
 * follow it tap for tap. The gaps are filled from the first; `filled` are the
 * bank's words placed so far, in order (the example is not among them). Any
 * word that reads as the gap's word is right.
 */
export declare function resolveTextGapsTap(config: Pick<TextGapsConfig, "answers" | "example" | "bank">, filled: readonly string[], chipId: string): TextGapsTapResult;
/** Proportions of the paragraph and its bank. Shares in lines are of a line of writing's height. */
export declare const TEXT_GAPS_LAYOUT: {
    /** A line of writing is never taller than this, in px. */
    readonly maxLine: 36;
    /** A line of the paragraph takes this many lines of writing: room for a gap's plate. */
    readonly lineSpacing: 1.28;
    /** A gap's plate: its height, and the air at either end of the widest word, in lines. */
    readonly gapHeight: 1.16;
    readonly gapPad: 0.3;
    /** The sheet the paragraph is written on: its air round the writing, in lines. */
    readonly sheetPadX: 0.6;
    readonly sheetPadY: 0.35;
    /** Between the sheet and the bank, in lines, never under `minGap` px. */
    readonly bankGap: 0.6;
    readonly minGap: 8;
    /** A word of the bank: never lower than `minChip` px (a small finger hits it), else this many lines. */
    readonly minChip: 44;
    readonly chipHeight: 1.8;
    /** The lowest a word of the bank is made on a stage too short for `minChip`, in px. */
    readonly leastChip: 32;
    /** A word of the bank: its air at either end, and between two words, in lines; never under `minChipGap` px apart. */
    readonly chipPadX: 0.45;
    readonly chipGap: 0.35;
    readonly minChipGap: 6;
};
export type TextGapsLayout = {
    /** The height of a line of writing: the paragraph's words and the bank's are drawn at it. */
    line: number;
    /** The sheet the paragraph is written on. */
    sheet: BoardRect;
    /** Each piece of writing of the paragraph and its box, in reading order: drawn by DrawnText at `line`. */
    texts: Array<{
        text: string;
        rect: BoardRect;
    }>;
    /** Each gap's plate, by its number: all of one size. */
    gaps: BoardRect[];
    /** Each word of the bank, in `bank` order: where it waits. */
    chips: BoardRect[];
    /** Around the sheet and the bank. */
    bounds: BoardRect;
};
/**
 * Where the paragraph and its bank go. The background covers the stage; in
 * what `insets` leave, the paragraph is written on a sheet and the bank stands
 * under it in rows, the two as one group a little above the middle. The
 * paragraph's pieces are set in lines as a book sets them, each gap the width
 * of the widest word the game has, at the biggest writing for which the sheet
 * and the bank both fit; the bank's words are as big as the paragraph's, each
 * a finger high.
 */
export declare function layoutTextGaps(stageWidth: number, stageHeight: number, config: Pick<TextGapsConfig, "pieces" | "answers" | "bank">, insets?: SceneInsets): TextGapsLayout | null;
/** A text whose words are tapped, and one whose sentences are, in words (owner: a finger hits a word on a phone). */
export declare const TEXT_FIND_WORDS_MAX = 50;
export declare const TEXT_FIND_SENTENCE_WORDS_MAX = 90;
/** Words, and sentences, a game has to find. */
export declare const TEXT_FIND_WORD_TARGETS_MAX = 6;
export declare const TEXT_FIND_SENTENCE_TARGETS_MAX = 2;
/** A thing to find among words may be up to this many of them, tapped as one («ხან და ხან»). */
export declare const TEXT_FIND_TARGET_WORDS_MAX = 3;
/** What the child taps: a word of the text, or a whole sentence. */
export type TextFindUnit = "word" | "sentence";
/** A piece of the text between two spaces (a word with the marks that cling to it), never broken across lines. */
export type TextFindPiece = {
    /** As it stands before it is found. */
    text: string;
    /** What it turns into once found: a misspelt word's right form, with the same marks; null when it stays. */
    fixed: string | null;
    /** The thing it belongs to and is tapped with: a word (with words, a piece is its own) or a sentence. */
    item: number;
    /** A line of the author's (a poem's) starts with it; `stanza` when an empty line stands before it too. */
    newLine?: boolean;
    stanza?: boolean;
};
export type TextFindConfig = {
    unit: TextFindUnit;
    /** The question over the sheet: the instruction in the language of the game. Empty: rings alone. */
    question: string;
    /** The text, piece by piece, in reading order. */
    pieces: TextFindPiece[];
    /** How many things the text has to tap: the pieces' `item` count from 0 to this. */
    items: number;
    /** The things to find, in reading order. */
    targets: number[];
    /** Found from the start: 1 with an example (the first), else 0. */
    example: number;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * A text with what is to be found in square brackets, as the author writes it.
 * Among words, a bracket is one thing to tap (up to three words, with the marks
 * that cling to it) and may hold a misspelt word's right form after a bar,
 * `[ფიცარის|ფიცრის]`; among sentences, a bracket holds a sentence, and every
 * other sentence is a thing of its own. The author's lines are kept (a poem's:
 * `keepAuthorLines`), a piece that starts one marked `newLine` — a line break
 * ends no sentence, and among words a bracket's words stay one piece on one
 * line; other spaces are made one. Brackets past the most a game finds, and a
 * bracket too long, stand written in; a bracket with nothing in it, or left
 * open, is dropped.
 */
export declare function parseTextFind(source: unknown, unit?: TextFindUnit): Pick<TextFindConfig, "pieces" | "items" | "targets">;
/**
 * The game as the players draw it. `text` is the text in the language of the
 * game with what is to be found in brackets; `unit` says whether its words or
 * its sentences are tapped; `question` the instruction in that language, written
 * over the sheet; `show_example` finds the first from the start (never with only
 * one to find). A text with nothing to find is no game.
 */
export declare function normalizeTextFindConfig(config: Record<string, unknown>): TextFindConfig;
/** How a thing of the text stands: found by the example, found by the child, or not (yet). `found` are the child's, in order. */
export declare function textFindItemState(config: Pick<TextFindConfig, "targets" | "example">, found: readonly number[], item: number): "example" | "found" | null;
/** What a piece shows: its right form once its thing is found, else as written. */
export declare function textFindPieceText(config: Pick<TextFindConfig, "targets" | "example">, found: readonly number[], piece: TextFindPiece): string;
/** The rings beside the question, one a thing to find: the example's, those found, then the hidden ones. */
export declare function textFindRings(config: Pick<TextFindConfig, "targets" | "example">, found: readonly number[]): Array<"example" | "found" | "hidden">;
export type TextFindTapResult = 
/** Everything is found, the thing is found already, or the text does not have it. */
{
    type: "ignored";
}
/** A thing to find: it is found; `complete` when it was the last. */
 | {
    type: "found";
    item: number;
    complete: boolean;
}
/** Not a thing to find: a mistake. */
 | {
    type: "wrong";
    item: number;
};
/**
 * What a tap on a word or a sentence does: the whole play rule, so both players
 * follow it tap for tap. The things are found in any order; `found` are those the
 * child found so far (the example is not among them).
 */
export declare function resolveTextFindTap(config: Pick<TextFindConfig, "items" | "targets" | "example">, found: readonly number[], item: number): TextFindTapResult;
/** Proportions of the question, its rings and the text. Shares in lines are of a line of the text's writing. */
export declare const TEXT_FIND_LAYOUT: {
    /** A line of the text's writing is never taller than this, in px. */
    readonly maxLine: 36;
    /** A line of the text takes this many lines of writing: room for a finger and the underline; a sentence's lines are closer. */
    readonly wordSpacing: 1.72;
    readonly sentenceSpacing: 1.45;
    /** The sheet the text is written on: its air round the writing, in lines. */
    readonly sheetPadX: 0.6;
    readonly sheetPadY: 0.3;
    /** The question: its writing to the text's, its lines' spacing, and the most lines it takes. */
    readonly question: 0.86;
    readonly questionSpacing: 1.22;
    readonly questionLines: 3;
    /** A ring, and the air between two and before the question, in lines of the question's writing. */
    readonly ring: 0.78;
    readonly ringGap: 0.28;
    readonly ringsGap: 0.6;
    /** Between the question and the sheet, in lines, never under `minGap` px. */
    readonly headGap: 0.35;
    readonly minGap: 6;
    /**
     * A word found is underlined: the line's thickness, and where its middle stands from the bottom of the
     * piece's box, in lines — just under the letters that hang below the line (ფ, ყ), where the workbook's pen goes.
     */
    readonly underline: 0.13;
    readonly underlineDrop: -0.06;
    /** A sentence's band: its height, and its air at either end, in lines. */
    readonly band: 1.3;
    readonly bandPad: 0.08;
    /** The air before a stanza of a poem, in lines of the text's writing. */
    readonly stanzaGap: 0.5;
    /** A text in the author's lines keeps them whole unless breaking them writes it at least this much bigger (1 / 0.8). */
    readonly wholeLines: 0.8;
};
export type TextFindLayout = {
    /** The height of a line of the text's writing: its pieces are drawn at it. */
    line: number;
    /** The height of a line of the question's writing. */
    questionLine: number;
    /** The question's lines and their boxes: drawn by DrawnText at `questionLine`. */
    question: Array<{
        text: string;
        rect: BoardRect;
    }>;
    /** Each ring, in `textFindRings` order. */
    rings: BoardRect[];
    /** The sheet the text is written on. */
    sheet: BoardRect;
    /** Each piece's box, in `pieces` order: as wide as the widest of its two forms, its writing in the middle. */
    pieces: BoardRect[];
    /** Each piece's tap: its row's height, to the middle of the spaces beside it, to the sheet's edge at a line's ends. */
    hits: BoardRect[];
    /** Each thing's stretch on each line it holds: a sentence's band, a word's own. */
    bands: Array<{
        item: number;
        rect: BoardRect;
    }>;
    /** Around the question, the rings and the sheet. */
    bounds: BoardRect;
};
/**
 * Where the question, its rings and the text go. The background covers the
 * stage; in what `insets` leave, the question stands over the sheet with its
 * rings at its right, the two as one group a little above the middle. The text's
 * pieces are set in lines as a book sets them, each as wide as the wider of its
 * two forms so a word turning right moves nothing, at the biggest writing for
 * which the question, in three lines at most, and the sheet both fit. A text
 * written in lines (a poem) starts each where its author does, a stanza after a
 * little air, and keeps its lines whole unless breaking them writes it a quarter
 * bigger.
 */
export declare function layoutTextFind(stageWidth: number, stageHeight: number, config: Pick<TextFindConfig, "unit" | "question" | "pieces" | "targets">, insets?: SceneInsets): TextFindLayout | null;
/** The marks a tray may hold, in the one order it shows them. */
export declare const PUNCTUATION_MARKS: readonly string[];
/** Marks a game has the child put (the Check holds the least; the most are read, the rest stand written). */
export declare const PUNCTUATION_MARKS_MIN = 2;
export declare const PUNCTUATION_MARKS_MAX = 8;
/** Marks the author adds to the tray that the text does not lack. */
export declare const PUNCTUATION_EXTRA_MAX = 2;
/** Words of the text, and the lines the author writes it in (a dialogue's), the Check holds. */
export declare const PUNCTUATION_WORDS_MAX = 40;
export declare const PUNCTUATION_LINES_MAX = 5;
/** A part of a piece of the text: a word, or a mark — written (`mark` null) or one to put (its number). */
export type PunctuationPart = {
    type: "word";
    word: number;
    text: string;
} | {
    type: "mark";
    text: string;
    place: number;
    mark: number | null;
};
/** A piece of the text between two spaces, never broken across lines; `newLine` when a line of the author's starts with it. */
export type PunctuationPiece = {
    parts: PunctuationPart[];
    newLine: boolean;
};
/** A mark to put: what it is and its place — the space before word `place` (the text's words count from 0; the last place is after the last word). */
export type PunctuationMarkToPut = {
    text: string;
    place: number;
};
export type PunctuationConfig = {
    /** The text with every mark in it, piece by piece, in reading order. */
    pieces: PunctuationPiece[];
    /** How many places the text has: one before each word and one after the last. */
    places: number;
    /** The marks to put, in reading order. */
    marks: PunctuationMarkToPut[];
    /** Marks standing from the start: 1 with an example (the first), else 0. */
    example: number;
    /** The tray: the marks the text lacks and the author's extra ones, in `PUNCTUATION_MARKS` order. */
    tray: string[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** A mark of the game as it is put, or null: a hyphen or a short dash written for the long one is the long one. */
/** The marks that may stand at a line's start, before its first word: a speech's dash and the quotes that open one. */
export declare const PUNCTUATION_OPENERS: readonly string[];
export declare function punctuationMarkOf(char: string): string | null;
/**
 * A text with each mark to put in square brackets, as the author writes it:
 * «ვაშლი[,] მსხალი[,] ატამი და ქლიავი[.]», «[„]მე ვიყიდი[“][,] [—] თქვა გლეხმა.»
 * A bracket may hold more than one mark, each a mark of its own; what in it is
 * not a mark, and marks past the most a game has, stand written. A line break
 * starts a line of the author's (a dialogue's, five at most: the rest are run
 * on); other spaces are made one. A bracket left open, or with nothing in it,
 * is dropped. The place of a mark is the space it stands in: before the word
 * that follows it, or after the last.
 */
export declare function parsePunctuation(source: unknown): {
    pieces: PunctuationPiece[];
    words: string[];
    marks: PunctuationMarkToPut[];
};
/**
 * The game as the players draw it. `text` is the text in the language of the
 * game with the marks to put in brackets; `extra` the marks the tray offers that
 * the text does not lack (two at most); `show_example` puts the first from the
 * start (never when there is only one). A text with no mark to put, or no word,
 * is no game.
 */
export declare function normalizePunctuationConfig(config: Record<string, unknown>): PunctuationConfig;
/** How a mark to put stands: the example's, put by the child, or not (yet). `placed` are the child's, in order. */
export declare function punctuationMarkState(config: Pick<PunctuationConfig, "example">, placed: readonly number[], mark: number): "example" | "placed" | null;
/** The rings over the sheet, one a mark to put: the example's, those put, then those still missing. */
export declare function punctuationRings(config: Pick<PunctuationConfig, "marks" | "example">, placed: readonly number[]): Array<"example" | "placed" | "hidden">;
export type PunctuationTapResult = 
/** Every mark is in, the place is not the text's, what was tapped is no mark, or the place holds that mark already. */
{
    type: "ignored";
}
/** The place lacks the mark: it goes in (`mark`, its number); `complete` when it was the last. */
 | {
    type: "place";
    mark: number;
    complete: boolean;
}
/** The place does not lack it: a mistake. */
 | {
    type: "wrong";
    place: number;
    text: string;
};
/**
 * What putting the mark `text` in the place `place` does: the whole play rule,
 * so both players follow it move for move. The marks go in in any order; a
 * place may lack more than one, each a move of its own. `placed` are the marks
 * the child put so far (the example is not among them). A mark the place holds
 * already — written, or put a moment ago by a finger that tapped twice — costs
 * nothing.
 */
export declare function resolvePunctuationTap(config: Pick<PunctuationConfig, "pieces" | "places" | "marks" | "example">, placed: readonly number[], place: number, text: string): PunctuationTapResult;
/** Proportions of the rings, the text and the tray. Shares in lines are of a line of the text's writing. */
export declare const PUNCTUATION_LAYOUT: {
    /** A line of the text's writing is never taller than this, in px. */
    readonly maxLine: 36;
    /**
     * A line of the text takes this many lines of writing: a finger's row, room for a place's bar; where
     * the stage has height to spare (a long text is held by the stage's width) up to `maxSpacing`.
     */
    readonly lineSpacing: 1.72;
    readonly maxSpacing: 2;
    /** The sheet the text is written on: its air round the writing, in lines. */
    readonly sheetPadX: 0.6;
    readonly sheetPadY: 0.3;
    /** A ring over the sheet, and the air between two, in lines; never smaller than `minRing` px. */
    readonly ring: 0.56;
    readonly ringGap: 0.26;
    readonly minRing: 10;
    /** Between the rings and the sheet, and the sheet and the tray, in lines, never under `minGap` px. */
    readonly headGap: 0.3;
    readonly trayGap: 0.5;
    readonly minGap: 6;
    /** A key of the tray, square: never smaller than `minKey` px (a small finger hits it), else this many lines. */
    readonly minKey: 44;
    readonly key: 1.8;
    /** The smallest a key is made on a stage too short for `minKey`, in px. */
    readonly leastKey: 34;
    /** Between two keys, in lines, never under `minKeyGap` px. */
    readonly keyGap: 0.35;
    readonly minKeyGap: 6;
    /** A key's mark is drawn on a line of writing this many times the key's side, in its middle. */
    readonly keyLine: 1.1;
    /** Where a place shows it waits: a short bar under its space, its width and height in lines, its top from the line's box. */
    readonly slotWidth: 0.42;
    readonly slotHeight: 0.13;
    readonly slotTop: 0.78;
    /**
     * What flashes red where a mark did not belong: the space round its bar, this many lines wide and high, on the
     * writing's middle — never the place's whole tap, which runs to the next word's middle or to the sheet's edge
     * (owner, 2026-12-07: "слишком большое красное").
     */
    readonly spaceWidth: 0.72;
    readonly spaceHeight: 1.12;
};
export type PunctuationLayout = {
    /** The height of a line of the text's writing: its words and marks are drawn at it. */
    line: number;
    /** Each ring, in `punctuationRings` order. */
    rings: BoardRect[];
    /** The sheet the text is written on. */
    sheet: BoardRect;
    /** Each word, in the text's order: drawn by DrawnText at `line`. */
    words: Array<{
        text: string;
        rect: BoardRect;
    }>;
    /** Every mark that stands now — written (`mark` null) or put (its number) — drawn by DrawnText at `line`; `key` is the same in every layout. */
    marks: Array<{
        key: string;
        text: string;
        mark: number | null;
        rect: BoardRect;
    }>;
    /** Each place's tap, on each line it touches: its row's height, from the middle of one word to the middle of the next, to the sheet's edge at a line's ends. */
    hits: Array<{
        place: number;
        rect: BoardRect;
    }>;
    /**
     * Where each place shows it waits, on each line it touches, in `hits`' order; its bar is drawn only where `shown`
     * (owner, 2026-12-07). Not where a mark already stands on that line — written, the example's or put («когда вставили
     * то прочерк должен исчезать», «там где уже стоит запятая или другой знак»), nor at a line's start («в начале
     * предложения не предлагало вставлять») unless the tray holds a mark that opens one (`PUNCTUATION_OPENERS`). Which
     * bars stand follows the text and the tray alone, never the answer. Every place keeps its tap.
     */
    slots: Array<{
        place: number;
        rect: BoardRect;
        shown: boolean;
    }>;
    /**
     * The space each place stands in, round its bar, on each line it touches, in `hits`' order: what flashes red where a
     * mark did not belong — the one tapped alone (owner, 2026-12-07: «почему 2 красные? ошибка та одна»).
     */
    spaces: Array<{
        place: number;
        rect: BoardRect;
    }>;
    /** Each key of the tray, in `tray` order. */
    keys: BoardRect[];
    /** The line of writing a key's mark is drawn on. */
    keyLine: number;
    /** Around the rings, the sheet and the tray. */
    bounds: BoardRect;
};
/**
 * Where the rings, the text and the tray go. The background covers the stage;
 * in what `insets` leave, the rings stand over the sheet and the tray under it,
 * the three as one group a little above the middle. The text is set in lines as
 * a book sets them with every mark in it, a line of the author's starting a new
 * one, at the biggest writing for which all three fit with the tray's keys a
 * finger wide; then each line is written as it stands with the marks `placed`
 * so far (the example's from the start), from its left, so a mark put moves the
 * words after it on its line and nothing else.
 */
export declare function layoutPunctuation(stageWidth: number, stageHeight: number, config: Pick<PunctuationConfig, "pieces" | "places" | "marks" | "example" | "tray">, insets?: SceneInsets, placed?: readonly number[]): PunctuationLayout | null;
/** The place a point of the sheet is in, or -1 off the text: what a tap on the sheet picks. */
export declare function punctuationPlaceAt(layout: Pick<PunctuationLayout, "hits">, x: number, y: number): number;
/** Rows, columns (the rows' headers not counted) and cells to fill a table has; the extra words of its bank. */
export declare const TABLE_FILL_ROWS_MIN = 2;
export declare const TABLE_FILL_ROWS_MAX = 5;
export declare const TABLE_FILL_COLUMNS_MAX = 4;
export declare const TABLE_FILL_CELLS_MIN = 3;
export declare const TABLE_FILL_CELLS_MAX = 8;
export declare const TABLE_FILL_EXTRA_MIN = 1;
export declare const TABLE_FILL_EXTRA_MAX = 2;
/**
 * A cell holds three words at most, a word 18 letters at most; a row of the table — each column's longest cell,
 * its header too, in letters, spaces not counted — 50 letters at most, 36 in a table of five rows: what a phone
 * on its side (667×375) writes at a book's size with the bank beside or under it (owner: words of 16–18 letters fit).
 */
export declare const TABLE_FILL_CELL_WORDS_MAX = 3;
export declare const TABLE_FILL_WORD_LETTERS_MAX = 18;
export declare const TABLE_FILL_ROW_LETTERS_MAX = 50;
export declare const TABLE_FILL_TALL_ROW_LETTERS_MAX = 36;
/** How many letters a row of the table takes: each column's longest cell, its header too, spaces not counted. */
export declare function tableFillRowLetters(table: Pick<TableFillConfig, "columns" | "rows">): number;
/** A cell of the table's rows. */
export type TableFillCell = {
    /** Its words as written, or the word that goes in. */
    text: string;
    /** A cell the child fills: its number, from 0, row by row; null when written. */
    fill: number | null;
    /** The row's header: the first cell of a row where the table has them. */
    header: boolean;
};
export type TableFillChip = {
    id: string;
    text: string;
};
export type TableFillConfig = {
    /** The columns' headers, one a column (the rows' headers' column first, empty); none when the table has none. */
    columns: string[];
    /** Whether each row's first cell is its header. */
    rowHeaders: boolean;
    /** The rows, cell by cell, all of one length. */
    rows: TableFillCell[][];
    /** The words of the cells to fill, by their number. */
    answers: string[];
    /** The bank: a word for each cell to fill and the extra ones, mixed. */
    bank: TableFillChip[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** A word of the bank put in a cell: the cell's number and the word's chip. */
export type TableFillMove = {
    cell: number;
    chip: string;
};
/**
 * A table as the author writes it: a row a line, its cells split by `|`, the
 * first line the columns' headers — an empty first cell there where each row's
 * first cell is its header, every cell empty (`| |`) for a table with no
 * headers on top — and each cell the child fills in square brackets, the whole
 * cell: `II პირი | [წერ] | [წერთ]`. Rows of fewer cells are filled out with
 * empty ones; a header in brackets, a bracket round part of a cell, or cells
 * past the most a game has stand written.
 */
export declare function parseTableFill(source: unknown): Pick<TableFillConfig, "columns" | "rowHeaders" | "rows" | "answers">;
/**
 * The game as the players draw it. `text` is the table in the language of the
 * game; `extra` the words that fit no cell, a line each. The bank holds a word
 * for every cell to fill and the extra ones (none that is a cell's word, none
 * twice, two at most), mixed so that the words never stand in the cells'
 * order. Fewer than two cells to fill are no game.
 */
export declare function normalizeTableFillConfig(config: Record<string, unknown>): TableFillConfig;
/** The chip a cell to fill holds, or null while it is empty. `placed` are the child's moves, in order. */
export declare function tableFillCellChip(placed: readonly TableFillMove[], cell: number): string | null;
export type TableFillTapResult = 
/** The word is in a cell already or not the game's, or the cell is no cell to fill or is filled. */
{
    type: "ignored";
}
/** The cell's word: it goes in; `complete` when that was the last cell. */
 | {
    type: "place";
    cell: number;
    complete: boolean;
}
/** Not the cell's word: a mistake. */
 | {
    type: "wrong";
    cell: number;
};
/**
 * What putting the bank's word `chipId` in the cell to fill `cell` does: the
 * whole play rule, so both players follow it tap for tap. The cells are filled
 * in any order; any word that reads as the cell's is right, so two cells of one
 * word take either chip. `placed` are the moves so far.
 */
export declare function resolveTableFillTap(config: Pick<TableFillConfig, "answers" | "bank">, placed: readonly TableFillMove[], chipId: string, cell: number): TableFillTapResult;
/** Proportions of the table and its bank. Shares in lines are of a line of the cells' writing. */
export declare const TABLE_FILL_LAYOUT: {
    /** A line of the cells' writing is never taller than this, in px. */
    readonly maxLine: 34;
    /** The headers are written this many times smaller than the cells. */
    readonly headScale: 0.84;
    /** A cell's air round its writing, in lines; a cell of two lines sets the second this far under the first. */
    readonly cellPadX: 0.42;
    readonly cellPadY: 0.26;
    readonly lineStep: 0.92;
    /** A row of cells is never lower than `minRow` px (a small finger hits a cell), else `leastRow` on a stage too short. */
    readonly minRow: 36;
    readonly leastRow: 20;
    /** A line of the cells' writing lower than this, in px, is hard to read: the rows and the bank's words get lower first. */
    readonly readLine: 16;
    /** The sheet the table is drawn on: its air round the cells, in lines. */
    readonly sheetPad: 0.32;
    /** Between the sheet and the bank, in lines, never under `minGap` px. */
    readonly bankGap: 0.6;
    readonly minGap: 8;
    /** A word of the bank: never lower than `minChip` px, else this many lines; `leastChip` on a stage too short. */
    readonly minChip: 44;
    readonly chipHeight: 1.8;
    readonly leastChip: 24;
    /** A word of the bank: its air at either end, and between two words, in lines; never under `minChipGap` px apart. */
    readonly chipPadX: 0.45;
    readonly chipGap: 0.35;
    readonly minChipGap: 6;
    /** The bank goes beside the table only when its writing comes out this many times bigger there (owner: under first). */
    readonly besideGain: 1.1;
};
/** A cell's writing as it is drawn: a line of DrawnText in its box. */
export type TableFillText = {
    text: string;
    rect: BoardRect;
};
export type TableFillLayout = {
    /** The height of a line of the cells' writing, and of the headers': DrawnText draws at these. */
    line: number;
    headLine: number;
    /** The sheet the table is drawn on. */
    sheet: BoardRect;
    /** The columns' headers, by column: their box and writing (none where a header is empty or the table has none). */
    heads: Array<{
        column: number;
        rect: BoardRect;
        lines: TableFillText[];
    }>;
    /** Every cell of the rows, row by row: its box and its writing — for a cell to fill, where its word stands once it is in. */
    cells: Array<{
        row: number;
        column: number;
        fill: number | null;
        header: boolean;
        rect: BoardRect;
        lines: TableFillText[];
    }>;
    /** Each word of the bank, in `bank` order: where it waits. */
    chips: BoardRect[];
    /** Whether the bank stands beside the table (else under it). */
    bankBeside: boolean;
    /** Around the sheet and the bank. */
    bounds: BoardRect;
};
/**
 * Where the table and its bank go. The background covers the stage; in what
 * `insets` leave, the table is drawn on a sheet, each column as wide as its
 * longest word, and the bank stands under it in rows — beside it, in a column
 * or two, only where that makes the writing bigger by a tenth (owner) — the two
 * as one group a little above the middle. A cell of two or three words takes
 * two lines where that makes the writing bigger. The writing is the biggest at
 * which everything fits with each row and each word of the bank a finger high;
 * the bank's words are as big as the cells'.
 */
export declare function layoutTableFill(stageWidth: number, stageHeight: number, config: Pick<TableFillConfig, "columns" | "rowHeaders" | "rows" | "bank">, insets?: SceneInsets): TableFillLayout | null;
/** The key word has 4 to 6 letters, a word of a row 2 to 10 (the letter keys' cells), its question 10 words; a grid is 15 cells wide at most. */
export declare const CROSSWORD_KEY_LETTERS: {
    readonly min: 4;
    readonly max: 6;
};
export declare const CROSSWORD_WORD_LETTERS: {
    readonly min: 2;
    readonly max: 10;
};
export declare const CROSSWORD_QUESTION_WORDS_MAX = 10;
export declare const CROSSWORD_COLUMNS_MAX = 15;
/** The key that wipes the last letter typed; every other key types its letter. */
export declare const CROSSWORD_ERASE = "erase";
export type CrosswordKey = string;
export type CrosswordRow = {
    /** The word, a letter a cell, in small letters. */
    letters: string[];
    /** Which of its letters lies in the key word's column. */
    cross: number;
    /** The grid's column its first letter stands in. */
    start: number;
    /** What the row asks: the word's meaning, a synonym or antonym, the form asked. */
    question: string;
};
export type CrosswordConfig = {
    /** The key word, a letter a row, down the key column. */
    key: string[];
    rows: CrosswordRow[];
    /** The grid's width in cells, and the key word's column in it. */
    columns: number;
    keyColumn: number;
    /** The letter keys: the alphabet of the crossword's language, in its order. */
    keys: string[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** A row as the author writes it: the word's letters, the bracketed letter (or none), the question. */
export type CrosswordSourceRow = {
    letters: string[];
    marked: number | null;
    question: string;
};
/**
 * The rows as written, a row a line: the word, a `|`, its question. The word is
 * read in small letters, every character that is no letter of the three
 * alphabets dropped; the first letter in square brackets is `marked`, the one
 * the author says crosses the key word. A line with no `|` is a word with no
 * question.
 */
export declare function parseCrosswordRows(source: unknown): CrosswordSourceRow[];
/**
 * Which letter of a row's word crosses the key word, whose letter for the row
 * is `keyLetter`: the bracketed one when it is that letter, else the word's
 * only such letter — or, for a word that has it more than once and no
 * bracket, its first (the Check refuses that). -1: the word does not cross.
 */
export declare function crosswordCrossing(row: Pick<CrosswordSourceRow, "letters" | "marked">, keyLetter: string): number;
/**
 * The game as the players draw it. `key` is the key word and `rows` the rows,
 * a line each, in the language of the game. A row for every letter of the key
 * word, each crossing it: else there is no game (the Check refuses it). The
 * keys are the whole alphabet of the key word's language.
 */
export declare function normalizeCrosswordConfig(config: Record<string, unknown>): CrosswordConfig;
/** What is typed in a row after a key: a letter fills its next cell while one is empty, the arrow wipes the last letter. */
export declare function pressCrosswordKey(entry: readonly string[], key: CrosswordKey, cells: number): string[];
export type CrosswordEntryResult = 
/** A cell of the row is still empty: nothing to check yet. */
{
    type: "ignored";
} | {
    type: "right";
}
/** `wrongAt` are the cells whose letter is not the word's: the row is wiped, a life lost. */
 | {
    type: "wrong";
    wrongAt: number[];
};
/** Whether what is typed in `row` is its word: asked as its last cell fills (owner: checked at once). */
export declare function resolveCrosswordEntry(config: Pick<CrosswordConfig, "rows">, row: number, entry: readonly string[]): CrosswordEntryResult;
/** The row chosen after `from` is solved: the next not yet solved, going on from the first past the last; -1 when every row is. */
export declare function crosswordNextRow(solved: readonly boolean[], from: number): number;
/** Proportions of the grid, the question and the keys. Shares in cells are of a cell's side, in lines of a line of the question. */
export declare const CROSSWORD_LAYOUT: {
    /** A cell's side, in px: never bigger than this; the search starts no smaller than `minCell`. */
    readonly maxCell: 52;
    readonly minCell: 10;
    /** The sheet under the grid: its air round the cells, in cells. */
    readonly sheetPad: 0.3;
    /** A line of the question's writing: this many cells high, kept between `minLine` and `maxLine` px. */
    readonly questionScale: 0.82;
    readonly minLine: 18;
    readonly maxLine: 30;
    /** A question takes this many lines at most, and a line of it this many of its heights at most. */
    readonly questionLines: 4;
    readonly questionMeasure: 18;
    /** The question's box: its air (in lines), the ring of the row's number (in lines) and the room after it. */
    readonly questionPad: 0.42;
    readonly badge: 1.2;
    readonly badgeGap: 0.35;
    readonly lineStep: 1.05;
    /** Between the question and the grid when it stands over it, in lines. */
    readonly questionGap: 0.4;
    /** A key: this wide for its height, between `minKey` and `maxKey` px high (`leastKey` on a stage too short); the keys this far apart, in px. */
    readonly keyAspect: 0.92;
    readonly maxKey: 52;
    readonly minKey: 34;
    readonly leastKey: 28;
    readonly keyGap: 6;
};
export type CrosswordText = {
    text: string;
    rect: BoardRect;
};
export type CrosswordKeyRect = BoardRect & {
    key: CrosswordKey;
};
export type CrosswordLayout = {
    /** A cell's side. */
    cell: number;
    /** The sheet the grid is drawn on. */
    sheet: BoardRect;
    /** Every row's cells, letter by letter. */
    cells: BoardRect[][];
    /** Each row's band across the sheet: a tap anywhere along it chooses the row. */
    rowBands: BoardRect[];
    /** The question's box — as big as the longest question asks, so nothing moves from row to row — and the ring of the row's number. */
    question: BoardRect;
    badge: BoardRect;
    /** A line of the question's writing, and each row's question set in the box, line by line. */
    questionLine: number;
    questions: CrosswordText[][];
    /** Whether the question stands beside the grid (else over it). */
    questionBeside: boolean;
    /** The keys: the letters in the alphabet's order, then the arrow that wipes. */
    keys: CrosswordKeyRect[];
    /** Whether the keys stand as a block beside the grid (else in rows under it). */
    keysBeside: boolean;
};
/**
 * Where the grid, the question and the keys go. The background covers the
 * stage; in what `insets` leave, the keys stand either in rows across the
 * bottom or as a block at the right, and the grid on its sheet with the
 * question beside or over it in the rest — whichever of these makes the cells
 * biggest (owner), the keys a finger high. The question's box is as big as the
 * longest question needs, every question set in it, so nothing moves as the
 * rows are chosen. `voice` is how far the instruction voice's speaker reaches
 * into the stage from its bottom-left corner: nothing goes there, and only
 * what stands that low keeps clear of its strip — a grid over the keys has the
 * stage's whole width.
 */
export declare function layoutCrossword(stageWidth: number, stageHeight: number, config: Pick<CrosswordConfig, "rows" | "columns" | "keys">, insets?: SceneInsets, voice?: {
    x: number;
    y: number;
}): CrosswordLayout | null;
/** Sentences a game has; letters of a form (the gap's letters); words of a sentence (the Check holds them). */
export declare const WORD_FORM_SENTENCES: {
    readonly min: 2;
    readonly max: 4;
};
export declare const WORD_FORM_LETTERS: {
    readonly min: 2;
    readonly max: 10;
};
export declare const WORD_FORM_SENTENCE_WORDS_MAX = 12;
/** Letters the gap takes past the game's longest form: a letter too many is the child's to type, and the tick's to find wrong. */
export declare const WORD_FORM_SPARE_LETTERS = 2;
/** What a key does: a letter, or wiping the last one, or the tick. */
export type WordFormKey = string;
export declare const WORD_FORM_ERASE = "erase";
export declare const WORD_FORM_ENTER = "enter";
export type WordFormSentence = {
    /** The sentence, piece by piece in reading order: its words, and the gap (gap 0) with the marks that cling to it. */
    pieces: TextGapsPiece[];
    /** The form as the author wrote it — drawn in the gap once it is right — and its letters, small, as they are typed. */
    answer: string;
    letters: string[];
    /** The word in its base form, written in the tag over the gap. */
    base: string;
};
export type WordFormConfig = {
    sentences: WordFormSentence[];
    /** The letter keys: the whole alphabet of the forms' language, in its order. */
    keys: string[];
    /** The most letters the gap takes: the game's longest form and `WORD_FORM_SPARE_LETTERS` more. */
    slotLetters: number;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** A sentence as the author writes it: its pieces, the words in its brackets (one, to be a game), and the word after the `|`. */
export type WordFormSourceSentence = {
    pieces: TextGapsPiece[];
    answers: string[];
    base: string;
};
/**
 * The sentences as written, a line each: the sentence with its form in square
 * brackets, a `|`, the word in its base form — round brackets round it, as
 * the workbook writes it, are dropped. A line with no `|` has no base word.
 */
export declare function parseWordFormSentences(source: unknown): WordFormSourceSentence[];
/**
 * The game as the players draw it. `sentences` arrive in the language of the
 * game, a line each (or a list). A sentence plays when it has one gap whose
 * form is one word of 2 to 10 letters and a base word, all its forms of one
 * alphabet — that of the first; the others are left out, and four at most are
 * kept (the Check refuses what is left out). The keys are that alphabet whole.
 */
export declare function normalizeWordFormConfig(config: Record<string, unknown>): WordFormConfig;
/**
 * What stands in the gap after a key: a letter goes after the last while the
 * gap takes one more (`slotLetters`), the arrow wipes the last letter. The
 * tick changes nothing here: see `resolveWordFormEntry`.
 */
export declare function pressWordFormKey(entry: readonly string[], key: WordFormKey, slotLetters: number): string[];
export type WordFormEntryResult = 
/** Nothing typed yet: the tick does nothing. */
{
    type: "ignored";
} | {
    type: "right";
}
/**
 * Not the form: a life, and the gap is wiped. `wrongAt` are the letters typed that are not the form's in their
 * place — a letter past its end among them; a form typed short has its own letters right and none of them red.
 */
 | {
    type: "wrong";
    wrongAt: number[];
};
/** Whether what stands in the gap of sentence `sentence` is its form: asked by the tick (owner). */
export declare function resolveWordFormEntry(config: Pick<WordFormConfig, "sentences">, sentence: number, entry: readonly string[]): WordFormEntryResult;
/** Proportions of the sentence, its gap, the tag and the keys. Shares in lines are of a line of writing's height. */
export declare const WORD_FORM_LAYOUT: {
    /** A line of writing is never taller than this, in px: past it a sentence only breaks into more lines. */
    readonly maxLine: 30;
    /** Writing this big, in px, reads well: past it a sentence set in fewer lines wins over bigger letters. */
    readonly comfortLine: 24;
    /** Under this, in px, the keys give up their height first. */
    readonly minLine: 14;
    /** A line of the sentence, in lines: room for the gap's plate. */
    readonly lineSpacing: 1.34;
    /** The gap's plate: its height, the air at either end of its writing, and its room past the longest form, in lines. */
    readonly gapHeight: 1.2;
    readonly gapPad: 0.3;
    readonly gapSpare: 0.9;
    /** The tag over the gap: its writing (in lines), its height and its air at either end (in lines), its tip and the room under it. */
    readonly tagScale: 0.66;
    readonly tagHeight: 1.02;
    readonly tagPadX: 0.36;
    readonly tagTip: 0.2;
    readonly tagGap: 0.06;
    /** The sheet the sentence is written on: its air round the writing, in lines. */
    readonly sheetPadX: 0.6;
    readonly sheetPadY: 0.4;
    /** The dots over the sheet, a dot a sentence, in px: their size, the room between them and under them. */
    readonly dot: 11;
    readonly dotGap: 7;
    readonly dotsBelow: 7;
    /** A key: this wide for its height, between `minKey` and `maxKey` px high (`leastKey` on a stage too short); the keys this far apart, in px. */
    readonly keyAspect: 0.92;
    readonly maxKey: 50;
    readonly minKey: 34;
    readonly leastKey: 28;
    readonly keyGap: 6;
    /** Keys this high, in px, are a finger's whole: under the sheet they give up height past it for a sentence in fewer lines, never under it. */
    readonly comfortKey: 42;
};
export type WordFormText = {
    text: string;
    rect: BoardRect;
};
export type WordFormKeyRect = BoardRect & {
    key: WordFormKey;
};
export type WordFormSentenceLayout = {
    /** The sentence's writing, piece by piece in reading order, drawn by DrawnText at the layout's `line`. */
    texts: WordFormText[];
    /** The gap's plate: what is typed stands in it (`wordFormEntryRect`). */
    slot: BoardRect;
    /** The tag over the gap, the base word in it (drawn at `tagLine`), and the point under the gap its tip shows. */
    tag: BoardRect;
    tagText: WordFormText;
    tip: {
        x: number;
        y: number;
    };
};
export type WordFormLayout = {
    /** The height of a line of writing, and of the tag's. */
    line: number;
    tagLine: number;
    /** The sheet the sentences are written on, one at a time: as big as the biggest, so nothing moves from one to the next. */
    sheet: BoardRect;
    sentences: WordFormSentenceLayout[];
    /** A dot a sentence over the sheet: how far the game is. */
    dots: BoardRect[];
    /** The keys: the letters in the alphabet's order, then the arrow that wipes and the tick. */
    keys: WordFormKeyRect[];
    /** Whether the keys stand as a block beside the sheet (else in rows under it). */
    keysBeside: boolean;
};
/**
 * Where what is typed stands in a gap's plate at a line of `line` px: from its
 * left (`centred`: in its middle, as the right form is shown), at the line's
 * height or smaller where it would not fit.
 */
export declare function wordFormEntryRect(slot: BoardRect, line: number, text: string, centred?: boolean): BoardRect;
/**
 * Where the sentences, the tag, the dots and the keys go. The background
 * covers the stage; in what `insets` leave, the keys stand either in rows
 * across the bottom or as a block at the right, and the sheet with the
 * sentence in the rest, the dots over it — whichever writes the sentences
 * biggest, up to a size that reads well (`comfortLine`); past it the one that
 * sets the sentences in fewer lines — keys under the sheet may give up height
 * for it down to a finger's whole (`comfortKey`) — then the bigger keys, then
 * the bigger writing. Every sentence is set at one size on one sheet, each
 * in its middle, the tag over its gap, so nothing moves as the next comes.
 * `voice` is how far the instruction voice's speaker reaches into the stage
 * from its bottom-left corner: nothing goes there, and only what stands that
 * low keeps clear of its strip.
 */
export declare function layoutWordForm(stageWidth: number, stageHeight: number, config: Pick<WordFormConfig, "sentences" | "keys">, insets?: SceneInsets, voice?: {
    x: number;
    y: number;
}): WordFormLayout | null;
export declare const LABEL_DIAGRAM_PARTS_MIN = 2;
/** More pins than this and their names do not fit a phone at a size a child reads. */
export declare const LABEL_DIAGRAM_PARTS_MAX = 6;
/** The most cards: the names of the parts and the ones that name nothing on the picture. */
export declare const LABEL_DIAGRAM_LABELS_MAX = 6;
/** One thing placed by the author, in percent of the picture. */
export type LabelDiagramPart = {
    id: string;
    /** A picture standing on the sheet; null for a point of the sheet's own picture. */
    image: string | null;
    x: number;
    y: number;
    width: number;
    height: number;
    /** The word that names it, in the game's language; null for a picture that is only there. */
    label: string | null;
    /** The number on its pin, 1 up in the order the parts are asked; 0 for a picture with no name. */
    number: number;
};
export type LabelDiagramLabel = {
    id: string;
    text: string;
};
export type LabelDiagramConfig = {
    /** Everything on the sheet, in the order it is drawn. */
    parts: LabelDiagramPart[];
    /** The named parts' ids in the order they are asked: across the picture or down it, whichever way it runs. */
    order: string[];
    /** The cards: a name for every part asked and the names that belong to nothing, mixed once here. */
    labels: LabelDiagramLabel[];
    /** The picture's size; its aspect ratio is the sheet's. Null when there is no picture to draw. */
    board: {
        width: number;
        height: number;
    } | null;
    /** The picture itself: the map, the diagram, the scene. */
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The picture and everything standing on it: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `placements` are what stands on the
 * picture, in percent of it, each with the `label` that names it — already in
 * the language of the game — or none; one without an `image` is a point of
 * the picture itself and is kept only for its name. `extra_labels` are names
 * of nothing on the picture. A name is asked for at most
 * `LABEL_DIAGRAM_PARTS_MAX` parts: the leftmost ones, the rest left unnamed.
 */
export declare function normalizeLabelDiagramConfig(config: Record<string, unknown>): LabelDiagramConfig;
export type LabelDiagramTapResult = 
/** Every part is named already, the card is used, or the game does not have it. */
{
    type: "ignored";
}
/** The name of the part asked: the card is its; `complete` when that was the last part. */
 | {
    type: "right";
    partId: string;
    complete: boolean;
}
/** Not its name: a mistake. */
 | {
    type: "wrong";
    partId: string;
};
/**
 * What a tap on a card does: the whole play rule, so both players follow it
 * tap for tap. `used` are the cards given to parts so far, in the order the
 * parts are asked — so the part asked now is `order[used.length]`. Any card of
 * the right word is right: a picture with two cows has two cards "cow", and
 * either names either.
 */
export declare function resolveLabelDiagramTap(config: Pick<LabelDiagramConfig, "parts" | "order" | "labels">, used: readonly string[], labelId: string): LabelDiagramTapResult;
/** Proportions of the cards and the pins. Shares are of the height of a line of a card's writing. */
export declare const LABEL_DIAGRAM_LAYOUT: {
    /** A line of a name never grows past this, in px; under `minLine` a child no longer reads it. */
    readonly maxLine: 40;
    readonly minLine: 18;
    /** A name is broken into at most this many lines. */
    readonly lines: 2;
    /** Around a card's writing. */
    readonly cardPadX: 0.4;
    readonly cardPadY: 0.24;
    /** The round place for the pin's number at the left of a card, and the room after it. */
    readonly badge: 1.1;
    readonly badgeGap: 0.3;
    /** In px: between cards. */
    readonly cardGap: 8;
    /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
    readonly sheetRim: 6;
    /** The most of the free width a column of cards takes, and of the free height a row of them. */
    readonly columnShare: 0.4;
    readonly rowShare: 0.36;
    /**
     * A pin on a picture: this share of the sheet's shorter side across, so every
     * pin of a sheet is one size whatever its picture. On a point: as big as the
     * point. Both between these sizes in px.
     */
    readonly pinSheetShare: 0.15;
    readonly minPin: 34;
    readonly maxPin: 58;
    /**
     * A pin on a picture stands at its edge, not on it (owner, 2026-11-10: the
     * numbers covered the animals): this share of the pin lies over the picture's
     * box, the rest outside it, on whichever side or corner covers the least of
     * the other pictures and pins.
     */
    readonly pinHold: 0.3;
};
export type LabelDiagramLayout = {
    /** The picture, whole and never cropped: the players draw it with a rim of `sheetRim` round it. */
    sheet: BoardRect;
    /** Everything on the sheet in stage pixels, in `parts` order, exactly where the author put it. */
    parts: BoardRect[];
    /** A pin for every named part, in the order the parts are asked: on a point, or at the edge of a picture. */
    pins: Array<BoardRect & {
        partId: string;
        number: number;
    }>;
    /** The cards stand in a column at the right of the sheet or in a row under it. */
    arrangement: "row" | "column";
    /** Around the cards. */
    tray: BoardRect;
    /** A card for every name, in `labels` order: its box, the place of its number and its writing line by line. */
    cards: Array<BoardRect & {
        id: string;
        badge: BoardRect;
        lines: TextLineBox[];
    }>;
};
/**
 * Where everything of a picture to name goes on its stage: the sheet and the
 * cards, two areas a gap apart, both inside the stage less `insets` and an
 * edge margin. The cards are tried four ways — a column at the right of the
 * sheet or a row under it, their names on one line or broken in two — each as
 * big as it goes, and the way is taken that keeps both the sheet and the
 * writing big, the writing first. Nothing on the sheet is ever moved.
 */
export declare function layoutLabelDiagram(stageWidth: number, stageHeight: number, config: Pick<LabelDiagramConfig, "parts" | "order" | "labels" | "board">, insets?: SceneInsets): LabelDiagramLayout | null;
/**
 * A text in the lines its author set it in, for a text a child reads (a poem's
 * lines, a story's paragraphs): a line break starts a line, an empty line
 * between two starts a stanza (several are one), and the spaces of a line are
 * made one. A text with no line break is one line of words, as it always was.
 */
export declare function keepAuthorLines(text: string): string;
export declare const READING_TEXT_QUESTIONS_MAX = 3;
export declare const READING_TEXT_ANSWERS_MIN = 2;
/** Beside a text, a fourth answer would not fit a phone at a size a child reads. */
export declare const READING_TEXT_ANSWERS_MAX = 3;
export type ReadingTextQuestion = {
    id: string;
    /** The question as the child reads it. */
    question: string;
    /** Shuffled once here: the right answer is not always the first card. */
    answers: TextChoiceOption[];
    correctId: string;
};
export type ReadingTextConfig = {
    /**
     * The text the child reads, in the game's language: one line of words, or the
     * author's lines split by "\n" with "\n\n" before a stanza (`keepAuthorLines`).
     */
    text: string;
    /** In the order they are asked. */
    questions: ReadingTextQuestion[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. A question with no text, no right answer
 * or fewer than two answers is dropped; of several marked right only the first
 * is kept right, and the others go — a question here has one answer. No more
 * than `READING_TEXT_QUESTIONS_MAX` questions and `READING_TEXT_ANSWERS_MAX`
 * answers to each are kept, the right one always among them.
 */
export declare function normalizeReadingTextConfig(game: AuthoredGame, config: Record<string, unknown>): ReadingTextConfig;
export type ReadingTextTapResult = 
/** An answer already crossed out, one of another question, or a game already answered. */
{
    type: "ignored";
}
/** The right answer; `complete` when it was the last question. */
 | {
    type: "right";
    complete: boolean;
}
/** A wrong answer: it is crossed out, and a life is lost. */
 | {
    type: "wrong";
};
/**
 * What a tap on an answer does: the whole play rule, so both players follow
 * it tap for tap. `step` is the question asked now (its index), `crossed` the
 * wrong answers of it tapped so far.
 */
export declare function resolveReadingTextTap(config: Pick<ReadingTextConfig, "questions">, step: number, crossed: readonly string[], answerId: string): ReadingTextTapResult;
/** Proportions of the text and of its questions. Paddings are shares of the line they surround. */
export declare const READING_TEXT_LAYOUT: {
    /** A line of the text never grows past this, in px. */
    readonly maxPassageLine: 46;
    /** Around the text on its sheet. */
    readonly passagePadX: 0.7;
    readonly passagePadY: 0.5;
    /** The text's share of the width when the questions stand beside it, tried in turn. */
    readonly sideShares: readonly [0.46, 0.52, 0.58, 0.64];
    /** Its share of the height when they stand under it. */
    readonly stackShares: readonly [0.42, 0.5, 0.58];
    /** The question and its answers: a text game of its own, its lines kept near the text's. */
    readonly question: {
        readonly maxQuestionLine: 50;
        readonly maxAnswerLine: 56;
        readonly answerLines: 2;
        readonly questionShare: 0.42;
    };
    /** The air before a stanza, in lines of the text. */
    readonly stanzaGap: 0.5;
    /**
     * A text set in the author's lines keeps them whole — a poem's line and its rhyme —
     * unless breaking them writes everything at least this much bigger (1 / 0.8: a quarter).
     */
    readonly wholeLines: 0.8;
};
export type ReadingTextLayout = {
    /** The sheet the text is written on, and its lines. */
    sheet: BoardRect;
    lines: TextLineBox[];
    /** Whether the questions stand beside the text or under it. */
    arrangement: "side" | "stack";
    /**
     * In `questions` order: where the question and its answers stand while it is
     * asked. The text keeps its place through them all.
     */
    steps: TextChoiceLayout[];
};
/**
 * Where everything of a reading game goes on its stage. The background covers
 * the whole stage; the text is written on a sheet at the left — or at the top,
 * where the stage is tall — and the question asked now with its answers stands
 * beside it: two safe areas a gap apart, inside the stage less `insets` and an
 * edge margin.
 *
 * How much room the text takes is chosen so that the smallest of the three
 * writings — the text, a question, an answer — is as big as it can be, over
 * every question of the game: the text never moves when the next one is asked.
 * A text written in lines (a poem) starts each where its author does, a stanza
 * after a little air, and keeps its lines whole unless breaking them makes
 * everything a quarter bigger: then a line too long goes on on the next.
 */
export declare function layoutReadingText(stageWidth: number, stageHeight: number, config: Pick<ReadingTextConfig, "text" | "questions">, insets?: SceneInsets): ReadingTextLayout | null;
export type WordProblemConfig = {
    /** The problem as the child reads it, in the game's language. */
    text: string;
    /** The number that answers it. */
    answer: number;
    /** A word written after the answer's place ("apples"), or "". */
    unit: string;
    /** How many digits can be typed: the answer's, and never fewer than two, so the place does not tell its width. */
    maxDigits: number;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. The answer is a whole number from 0 to
 * `MATH_EQUATION_NUMBER_MAX`, the most a math example holds; a problem with
 * no words or no such answer has none and is not played.
 */
export declare function normalizeWordProblemConfig(config: Record<string, unknown>): WordProblemConfig;
export type WordProblemEntryResult = 
/** Nothing is typed yet: the tick does nothing. */
{
    type: "ignored";
}
/** The number typed is the answer. */
 | {
    type: "right";
    value: number;
}
/** It is not: a mistake. */
 | {
    type: "wrong";
    value: number;
};
/**
 * What the tick does with what is typed: the whole play rule, so both players
 * follow it tap for tap. What a key types is `pressMathInputKey`, as in the
 * typed math example.
 */
export declare function resolveWordProblemEntry(config: Pick<WordProblemConfig, "answer">, entry: string): WordProblemEntryResult;
/** Proportions of a word problem. The pad's keys are the typed example's (`MATH_INPUT_LAYOUT`). */
export declare const WORD_PROBLEM_LAYOUT: {
    /** The problem's share of the width when the answer and the pad stand beside it, tried in turn. */
    readonly sideShares: readonly [0.48, 0.54, 0.6, 0.66];
    /** Its share of the height when they stand under it. */
    readonly stackShares: readonly [0.34, 0.42, 0.5];
    /** The answer's place: as tall as a key, within these, in px. */
    readonly minAnswer: 40;
    readonly maxAnswer: 84;
    /** The unit after the answer, as a share of the answer's height. */
    readonly unitShare: 0.6;
    /** In px: between the answer's place and the unit, and between the answer's row and the pad. */
    readonly unitGap: 10;
    readonly rowGap: 14;
};
export type WordProblemLayout = {
    /** The sheet the problem is written on, and its lines. */
    sheet: BoardRect;
    lines: TextLineBox[];
    /** Whether the answer and the pad stand beside the problem or under it. */
    arrangement: "side" | "stack";
    /** The answer's place, where what is typed stands. */
    answer: BoardRect;
    /** The unit after it, or null when the problem has none. */
    unit: TextLineBox | null;
    /** The pad, and its keys in `MATH_INPUT_KEYS` order. */
    pad: BoardRect;
    keys: Array<BoardRect & {
        key: MathInputKey;
    }>;
};
/**
 * Where everything of a word problem goes on its stage. The background covers
 * the whole stage; the problem is written on a sheet at the left — or at the
 * top, where the stage is tall — and beside it, a gap apart, the answer's
 * place with its unit and the pad of keys under it: two safe areas inside the
 * stage less `insets` and an edge margin. How much room the problem takes is
 * chosen so that its writing and the keys are both as big as they can be,
 * keys too small to hit a small finger's last.
 */
export declare function layoutWordProblem(stageWidth: number, stageHeight: number, config: Pick<WordProblemConfig, "text" | "unit" | "maxDigits">, insets?: SceneInsets): WordProblemLayout | null;
/** Every piece of money, in tetri: 100 tetri are a lari. */
export declare const MONEY_DENOMINATIONS: readonly [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
export type MoneyDenomination = (typeof MONEY_DENOMINATIONS)[number];
/** At most this many pieces lie in the purse: more do not fit a phone at a size a finger hits. */
export declare const MONEY_PAY_PIECES_MAX = 12;
/** The two words of the price, in the three languages: none of them changes with the number. */
export declare const MONEY_WORDS: {
    readonly ka: {
        readonly lari: "ლარი";
        readonly tetri: "თეთრი";
    };
    readonly ru: {
        readonly lari: "лари";
        readonly tetri: "тетри";
    };
    readonly en: {
        readonly lari: "lari";
        readonly tetri: "tetri";
    };
};
export type MoneyLanguage = keyof typeof MONEY_WORDS;
/** A coin up to 2 lari, a note from 5. */
export declare function moneyPieceKind(value: number): "coin" | "note";
/**
 * A sum as it is said: "3 ლარი 50 თეთრი", "50 тетри", "3 lari", one line a
 * part. The words are the game's language's, Georgian where it has none.
 */
export declare function formatMoneyLines(tetri: number, language: string): string[];
/** Whether some of `values` add up to `target` exactly. */
export declare function moneyPayReachable(values: readonly number[], target: number): boolean;
export type MoneyPayPiece = {
    id: string;
    /** In tetri. */
    value: number;
    kind: "coin" | "note";
    /** The library's picture of it, or null: then the players draw it. */
    image: string | null;
};
export type MoneyPayConfig = {
    /** Pay the price, or give the change for what was paid. */
    mode: "pay" | "change";
    /** In tetri. */
    price: number;
    /** What the buyer paid with, in change mode; null when the child pays. */
    paid: MoneyPayPiece | null;
    /** What the counter must hold: the price, or the change. -1 when nothing can make it, and the game is not played. */
    target: number;
    /** What is bought, or null: the tag stands alone. */
    item_image: string | null;
    /** The purse, one entry a piece, the biggest first. */
    pieces: MoneyPayPiece[];
    /** The language the price is written in. */
    language: string;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background, the thing bought and every picture of money: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. The purse comes as rows of a piece and
 * how many of it (`pieces: [{ value, count, image }]`, `value` in tetri),
 * and is laid out one entry a piece, at most `MONEY_PAY_PIECES_MAX`. A price
 * the purse cannot make exactly — or change that is none — is no game.
 */
export declare function normalizeMoneyPayConfig(config: Record<string, unknown>): MoneyPayConfig;
export type MoneyPayTapResult = 
/** Not a piece of this purse, or a game with nothing to make. */
{
    type: "ignored";
}
/** A piece on the counter went back to the purse. */
 | {
    type: "returned";
    total: number;
}
/** A piece went on the counter, and there is still some to make. */
 | {
    type: "placed";
    total: number;
}
/** It made the sum exactly: the game is won. */
 | {
    type: "right";
    total: number;
}
/** It would take the counter past the sum: a mistake, and it stays in the purse. */
 | {
    type: "over";
    total: number;
};
/**
 * What a tap on a piece does, given what lies on the counter (`onCounter`,
 * in the order it was put there): the whole play rule, so both players follow
 * it tap for tap.
 */
export declare function resolveMoneyPayTap(config: Pick<MoneyPayConfig, "pieces" | "target">, onCounter: readonly string[], pieceId: string): MoneyPayTapResult;
/** Proportions of the money game. */
export declare const MONEY_PAY_LAYOUT: {
    /** The shop's share of the width, at the left, when the counter and the purse stand beside it, tried in turn. */
    readonly sideShares: readonly [0.26, 0.3, 0.36, 0.42];
    /** Its share of the height, at the top, when they stand under it. */
    readonly stackShares: readonly [0.3, 0.38];
    /** The counter's share of the room beside the shop, tried in turn; the purse has the rest. */
    readonly counterShares: readonly [0.36, 0.44, 0.52];
    /** A note is this many times as wide as a coin, and as tall. */
    readonly noteAspect: 2;
    /** Between pieces, as a share of a coin. */
    readonly pieceGap: 0.16;
    /** A coin is never bigger than this, in px, nor smaller than a finger hits. */
    readonly maxCoin: 96;
    readonly minCoin: 40;
    /** The thing bought, as a share of the shop's height, and the tag's lines under it. */
    readonly itemShare: 0.56;
    readonly tagLine: 0.15;
    readonly maxTagLine: 44;
    /** A price smaller than this, in px, is not read at a glance. */
    readonly minTagLine: 20;
    /** Inside the counter, as a share of a coin, around its pieces. */
    readonly counterPad: 0.2;
};
export type MoneyPayLayout = {
    arrangement: "side" | "stack";
    /** What is bought, or null. */
    item: BoardRect | null;
    /** The price tag, and its lines ("3 ლარი", "50 თეთრი"). */
    tag: BoardRect;
    tagLines: TextLineBox[];
    /** In change mode, where the piece the buyer paid with lies. */
    paid: BoardRect | null;
    /** The counter the money is put on, and the purse it comes from. */
    counter: BoardRect;
    purse: BoardRect;
    /** A coin's size: a note is `noteAspect` of it wide. */
    coin: number;
    /** Where each piece lies in the purse, by id. */
    homes: Record<string, BoardRect>;
};
/**
 * Where the pieces on the counter lie, in the order they were put there: in
 * rows, as in the purse, at the purse's size — the layout chose a size at
 * which every piece fits there, in any order.
 */
export declare function moneyPayCounterPlaces(layout: Pick<MoneyPayLayout, "counter" | "coin">, pieces: readonly Pick<MoneyPayPiece, "id" | "kind">[]): Record<string, BoardRect>;
/**
 * Where everything of the money game goes. The background covers the stage;
 * the shop — what is bought, its tag, and in change mode what was paid —
 * stands at the left (at the top, where the stage is tall), and beside it the
 * counter over the purse. One size of coin for the whole game, the biggest at
 * which the purse holds every piece and the counter would too, whatever the
 * order they are put on it.
 */
export declare function layoutMoneyPay(stageWidth: number, stageHeight: number, config: Pick<MoneyPayConfig, "pieces" | "paid" | "price" | "target" | "language" | "item_image">, insets?: SceneInsets): MoneyPayLayout | null;
/** Minutes go by this much: one number of the dial. */
export declare const CLOCK_MINUTE_STEP = 5;
export type ClockTime = {
    /** 1 to 12. */
    hour: number;
    /** 0 to 55, by `CLOCK_MINUTE_STEP`. */
    minute: number;
};
/** A time as it is written: "7:30", "12:05". */
export declare function clockTimeLabel(time: ClockTime): string;
/**
 * Where the hands point, in degrees clockwise from 12. The short hand moves
 * on with the minutes, as a real one does: at 7:30 it is half way to 8.
 */
export declare function clockHandAngles(time: {
    hour: number;
    minute: number;
}): {
    hour: number;
    minute: number;
};
/**
 * Wrong times a child mistakes for `time`, the likeliest first: the hands
 * read the other way round (7:30 → 6:35), the hour before and after, a
 * quarter either side, and the half hour.
 */
export declare function clockConfusions(time: ClockTime): ClockTime[];
export type ClockSetOption = {
    id: string;
    time: ClockTime;
    label: string;
};
export type ClockSetConfig = {
    /** Set the hands to a written time, or read the clock and pick the time. */
    mode: "set" | "read";
    /** The time asked; null when it is no time of the dial, and the game is not played. */
    time: ClockTime | null;
    /** Read mode: the right time among the wrong ones, mixed. Empty in set mode. */
    options: ClockSetOption[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** How many times a read game offers, the right one with them. */
export declare const CLOCK_READ_OPTIONS: {
    readonly min: 3;
    readonly max: 4;
};
/**
 * The game as the players draw it. The time is `time` ("7:30") or `hour` and
 * `minute`, its minutes by five; read mode takes its wrong times from `wrong`
 * ("6:35" or { hour, minute }) and makes up the ones missing from
 * `clockConfusions`, three or four times in all, mixed.
 */
export declare function normalizeClockSetConfig(config: Record<string, unknown>): ClockSetConfig;
export type ClockCheckResult = {
    type: "ignored";
} | {
    type: "right";
} | {
    type: "wrong";
};
/** Set mode: what the tick does with the hands as they stand. Nothing until both are set. */
export declare function resolveClockSetCheck(config: Pick<ClockSetConfig, "time">, hands: {
    hour: number | null;
    minute: number | null;
}): ClockCheckResult;
/** Read mode: what a tap on a written time does. */
export declare function resolveClockReadTap(config: Pick<ClockSetConfig, "time" | "options">, optionId: string): ClockCheckResult;
/**
 * Set mode: the hand a tap on the dial's number `n` (1–12) moves, and what it
 * then shows. The short hand takes the hour, the long one the minutes the
 * number stands for (3 is :15, 12 is :00); the other hand glows next.
 */
export declare function pressClockNumber(hands: {
    hour: number | null;
    minute: number | null;
    active: "hour" | "minute";
}, n: number): {
    hour: number | null;
    minute: number | null;
    active: "hour" | "minute";
};
/** Proportions of the clock game. */
export declare const CLOCK_SET_LAYOUT: {
    /** The clock's share of the width when the rest stands beside it, tried in turn. */
    readonly sideShares: readonly [0.5, 0.56, 0.62];
    /** Its share of the height when the rest stands under it. */
    readonly stackShares: readonly [0.55, 0.62];
    /** The dial's numbers: their middle at this share of the radius, this tall. */
    readonly numberRadius: 0.66;
    readonly numberHeight: 0.17;
    /** A number's place to tap: a circle this share of the radius across, round its middle. */
    readonly zoneShare: 0.4;
    /** The written time and the cards of read mode: a line this tall, within these. */
    readonly minLine: 26;
    readonly maxLine: 64;
    /** Around the written time on its card, as shares of its line. */
    readonly cardPadX: 0.35;
    readonly cardPadY: 0.2;
    /** The tick under the written time, as tall as this share of the line, within the key sizes. */
    readonly checkShare: 1.4;
    /** Between the cards of read mode, as a share of a card. */
    readonly cardGap: 0.18;
};
export type ClockSetLayout = {
    arrangement: "side" | "stack";
    /** The clock, a square. */
    clock: BoardRect;
    /** The dial's numbers: where each is written, and the place a tap on it takes (set mode). */
    numbers: Array<{
        n: number;
        glyph: BoardRect;
        zone: BoardRect;
    }>;
    /** Set mode: the time to set, written on its card, and the tick under it; null in read mode. */
    target: TextLineBox | null;
    targetCard: BoardRect | null;
    check: BoardRect | null;
    /** Read mode: a card a time, in `options` order. */
    options: Array<BoardRect & {
        id: string;
        line: TextLineBox;
    }>;
};
/**
 * Where everything of the clock game goes. The background covers the stage;
 * the clock stands as big as it can at the left (at the top on a tall
 * stage), and beside it the written time with its tick, or the cards to pick
 * from — two safe areas, apart, inside the stage less `insets`.
 */
export declare function layoutClockSet(stageWidth: number, stageHeight: number, config: Pick<ClockSetConfig, "mode" | "time" | "options">, insets?: SceneInsets): ClockSetLayout | null;
/** A shape is cut into this many parts at least, and at most. */
export declare const FRACTION_PARTS: {
    readonly min: 2;
    readonly max: 12;
};
export type FractionShape = "circle" | "bar";
export type Fraction = {
    /** How many parts are shaded: the top number. */
    shaded: number;
    /** How many equal parts the whole is cut into: the bottom number. */
    parts: number;
};
/** A fraction from "3/4", { shaded, parts } or the two numbers; null when it is no fraction a shape shows. */
export declare function readFraction(value: unknown, partsValue?: unknown): Fraction | null;
/** Whether two fractions are the same amount: 2/4 and 1/2 are. */
export declare function sameFractionValue(a: Fraction, b: Fraction): boolean;
/**
 * Wrong fractions a child mistakes for `fraction`, the likeliest first: the
 * part left unshaded (3/4 → 1/4), one part more or fewer, the same top number
 * of a whole cut otherwise (1/3 → 1/4) — none of them the same amount, and
 * never the whole shape.
 */
export declare function fractionConfusions(fraction: Fraction): Fraction[];
export type FractionOption = {
    id: string;
    fraction: Fraction;
};
export type FractionPickConfig = {
    /** Shade the parts the fraction says, or pick the shape that shows it. */
    mode: "shade" | "pick";
    shape: FractionShape;
    /** The fraction asked; null when it is none a shape shows, and the game is not played. */
    fraction: Fraction | null;
    /** Pick mode: the right shape among the wrong ones, mixed. Empty in shade mode. */
    options: FractionOption[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/** How many shapes a pick game offers, the right one with them. */
export declare const FRACTION_PICK_OPTIONS: {
    readonly min: 3;
    readonly max: 4;
};
/**
 * The game as the players draw it. The fraction is `fraction` ("3/4") or
 * `shaded` and `parts`; pick mode takes its wrong fractions from `wrong`
 * ("1/4" or { shaded, parts }) and makes up the ones missing from
 * `fractionConfusions`, three or four shapes in all, mixed. A wrong one of
 * the same amount as the right one is left out.
 */
export declare function normalizeFractionPickConfig(config: Record<string, unknown>): FractionPickConfig;
/** Shade mode: a part tapped is shaded, or unshaded when it was. */
export declare function toggleFractionPart(shaded: readonly number[], index: number, parts: number): number[];
export type FractionCheckResult = {
    type: "ignored";
} | {
    type: "right";
} | {
    type: "wrong";
};
/** Shade mode: what the tick does — right when as many parts are shaded as the top number says. Nothing before one is. */
export declare function resolveFractionShadeCheck(config: Pick<FractionPickConfig, "fraction">, shaded: readonly number[]): FractionCheckResult;
/** Pick mode: what a tap on a shape does. */
export declare function resolveFractionPickTap(config: Pick<FractionPickConfig, "fraction" | "options">, optionId: string): FractionCheckResult;
/** A shape's own box: a circle in 100 × 100, a bar in 300 × 100. */
export declare function fractionShapeViewBox(shape: FractionShape): {
    width: number;
    height: number;
};
/**
 * The parts of a shape as SVG paths in its own box (`fractionShapeViewBox`):
 * a circle's slices from the top clockwise, a bar's from the left. Both
 * players draw these and nothing else, so a part is the same on both.
 */
export declare function fractionPartPaths(shape: FractionShape, parts: number): string[];
/**
 * Which part of a shape a point falls in, the point given as shares of the
 * shape's box (0 to 1 across and down); -1 outside the drawing. A player that
 * takes a tap on the whole shape asks this, so the parts are the same as
 * `fractionPartPaths` draws them.
 */
export declare function fractionPartAt(shape: FractionShape, parts: number, across: number, down: number): number;
/** Proportions of the fraction game. */
export declare const FRACTION_PICK_LAYOUT: {
    /** The shape's share of the width (shade) or the fraction's column (pick), tried in turn. */
    readonly sideShares: readonly [0.56, 0.64, 0.72];
    readonly stackShares: readonly [0.55, 0.64];
    /** The written fraction: a number this tall within these, in px. */
    readonly minNumber: 28;
    readonly maxNumber: 70;
    /** The tick under the fraction, as tall as this share of a number, within the key sizes. */
    readonly checkShare: 1.2;
    /** Between the shapes of pick mode, as a share of a shape's height. */
    readonly optionGap: 0.16;
    /** A part tapped in shade mode is never thinner than this, in px, at its widest. */
    readonly minPart: 40;
};
export type FractionCard = {
    card: BoardRect;
    top: BoardRect;
    bar: BoardRect;
    bottom: BoardRect;
};
export type FractionPickLayout = {
    arrangement: "side" | "stack";
    /** The written fraction: its card, its two numbers and the bar between them. */
    fraction: FractionCard;
    /** Shade mode: the shape to shade and the tick; null in pick mode. */
    shape: BoardRect | null;
    check: BoardRect | null;
    /** Pick mode: a box a shape, in `options` order. */
    options: Array<BoardRect & {
        id: string;
    }>;
};
/**
 * Where everything of the fraction game goes. The background covers the
 * stage. Shade: the shape as big as it can be, and beside it the written
 * fraction with its tick. Pick: the written fraction at the left (the top on
 * a tall stage) and the shapes to pick from beside it, in a row or two by
 * two. Two safe areas, apart, inside the stage less `insets`.
 */
export declare function layoutFractionPick(stageWidth: number, stageHeight: number, config: Pick<FractionPickConfig, "mode" | "shape" | "fraction" | "options">, insets?: SceneInsets): FractionPickLayout | null;
/** A sentence has at most this many words, and at most this many that do not belong lie among them. */
export declare const SENTENCE_BUILD_WORDS_MAX = 10;
export declare const SENTENCE_BUILD_EXTRA_MAX = 3;
export type SentenceBuildTile = {
    id: string;
    word: string;
};
export type SentenceBuildConfig = {
    /** The sentence, a word a place, as written, without its end mark. */
    words: string[];
    /** The end mark after the last place: ".", "?", "!", or "". */
    ending: string;
    /** Its words and the ones that do not belong, mixed so that they do not already read as the sentence. */
    tiles: SentenceBuildTile[];
    /** A picture of what the sentence says; null when it has none. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `sentence` arrives already in the language
 * of the game; its end mark is cut off and stands after the last place.
 * `extra_words` (a text, or a list) are the words that do not belong — none of
 * them a word of the sentence. The tiles are mixed so that they do not
 * already read as the sentence.
 */
export declare function normalizeSentenceBuildConfig(config: Record<string, unknown>): SentenceBuildConfig;
export type SentenceBuildTapResult = 
/** The sentence is built already, the tile is in it, or the game does not have it. */
{
    type: "ignored";
}
/** The word that comes next: it goes to `slot`; `complete` when that was the last. */
 | {
    type: "place";
    slot: number;
    complete: boolean;
}
/** Not the word that comes next: a mistake. */
 | {
    type: "wrong";
    slot: number;
};
/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The sentence is built left to right; `placed` are the tiles in
 * it so far, in order. Any tile of the right word is right.
 */
export declare function resolveSentenceBuildTap(config: Pick<SentenceBuildConfig, "words" | "tiles">, placed: readonly string[], tileId: string): SentenceBuildTapResult;
/** Proportions of the sentence and its tiles. Shares are of a line of writing. */
export declare const SENTENCE_BUILD_LAYOUT: {
    /** A tile and a place: this tall for a line, and this much wider than its word. */
    readonly tileHeight: 1.7;
    readonly tilePadX: 0.7;
    /** A line of writing is never taller than this, in px. */
    readonly maxLine: 46;
    /** Under this a tile is hard for a small finger to hit, in px. */
    readonly minTile: 44;
    /** Between tiles and between places, and round the sentence on its panel. */
    readonly gap: 0.35;
    readonly pad: 0.45;
    /** The picture: a square this many tiles high at the panel's left. */
    readonly picture: 2.2;
    /** The most of the free height the sentence's panel takes. */
    readonly maxPanelShare: 0.55;
};
export type SentenceBuildLayout = {
    /** The panel the sentence sits on, floating on the background. */
    panel: BoardRect;
    picture: BoardRect | null;
    /** A place for every word, in order, as wide as its word. */
    slots: BoardRect[];
    /** The end mark after the last place, or null. */
    ending: TextLineBox | null;
    /** Around the tiles, and each tile in `tiles` order. */
    tray: BoardRect;
    tiles: BoardRect[];
    /** The height of a line of writing on a tile or a place. */
    line: number;
};
/**
 * Where everything of a sentence to build goes. The background covers the
 * stage; the sentence's places sit on a panel above, in one row or more, its
 * picture at their left when it has one; the tiles below, in rows. One size
 * of writing for both — the biggest at which they fit — two safe areas a gap
 * apart, inside the stage less `insets`.
 */
export declare function layoutSentenceBuild(stageWidth: number, stageHeight: number, config: Pick<SentenceBuildConfig, "words" | "tiles" | "ending" | "questionImage">, insets?: SceneInsets): SentenceBuildLayout | null;
/** A word has 2 to this many syllables, and at most this many that do not belong lie among them. */
export declare const SYLLABLE_BUILD_SYLLABLES: {
    readonly min: 2;
    readonly max: 6;
};
export declare const SYLLABLE_BUILD_EXTRA_MAX = 3;
export type SyllableBuildTile = {
    id: string;
    syllable: string;
};
export type SyllableBuildConfig = {
    /** The word, a syllable a place, in small letters, in the language the game is played in. */
    syllables: string[];
    /** The word whole, as its syllables written together. */
    word: string;
    /** Its syllables and the ones that do not belong, mixed so that they do not already read as the word. */
    tiles: SyllableBuildTile[];
    /** A picture of what the word names; null when the word is only said. */
    questionImage: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the picture: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `word` arrives already in the language of
 * the game, its syllables split by hyphens ("ბა-ყა-ყი"); `extra_syllables`
 * (a text, or a list) are the ones that do not belong — none of them a
 * syllable of the word. The tiles are mixed so that they do not already read
 * as the word. A word of one syllable is nothing to build: no places, no tiles.
 */
export declare function normalizeSyllableBuildConfig(config: Record<string, unknown>): SyllableBuildConfig;
export type SyllableBuildTapResult = 
/** The word is built already, the tile is in it, or the game does not have it. */
{
    type: "ignored";
}
/** The syllable that comes next: it goes to `slot`; `complete` when that was the last. */
 | {
    type: "place";
    slot: number;
    complete: boolean;
}
/** Not the syllable that comes next: a mistake. */
 | {
    type: "wrong";
    slot: number;
};
/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The word is built left to right; `placed` are the tiles in it
 * so far, in order. Any tile of the right syllable is right — "მა-მა" has two
 * of it, and either goes first.
 */
export declare function resolveSyllableBuildTap(config: Pick<SyllableBuildConfig, "syllables" | "tiles">, placed: readonly string[], tileId: string): SyllableBuildTapResult;
/** Proportions of the word and its tiles. Shares are of a line of writing. */
export declare const SYLLABLE_BUILD_LAYOUT: {
    /** A tile and the word's strip: this tall for a line, and a tile this much wider than its syllable. */
    readonly tileHeight: 1.45;
    readonly tilePadX: 0.6;
    /** The strip's room before its first letter and after its last. */
    readonly stripPad: 0.4;
    /** A line of writing is never taller than this, in px. */
    readonly maxLine: 84;
    /** Between tiles, and round the word on its panel. */
    readonly gap: 0.4;
    readonly pad: 0.4;
    /** The picture: a square this many tiles high at the panel's left. */
    readonly picture: 1.7;
    /** The most of the free height the word's panel takes. */
    readonly maxPanelShare: 0.55;
};
export type SyllableBuildLayout = {
    /** The panel the word sits on, floating on the background. */
    panel: BoardRect;
    picture: BoardRect | null;
    /** The word's one strip, its places side by side inside it. */
    strip: BoardRect;
    /** A place for every syllable, in order, touching: the strip cut at the seams between the syllables. */
    slots: BoardRect[];
    /**
     * Where each syllable's writing stands once in the word: a line's box as
     * `DrawnText` draws it, `textLineUnits(syllable) × line` wide — the boxes
     * overlap by their padding, so the letters stand where the whole word has them.
     */
    slotTexts: BoardRect[];
    /** Around the tiles, each tile in `tiles` order, and its writing in it (centred, as wide as above). */
    tray: BoardRect;
    tiles: BoardRect[];
    tileTexts: BoardRect[];
    /** The height of a line of writing on a tile and in the word. */
    line: number;
};
/**
 * Where everything of a word to build from its syllables goes. The background
 * covers the stage; the word's strip sits on a panel above, its picture at its
 * left when it has one; the tiles below, in rows. One size of writing for
 * both — the biggest at which they fit — two safe areas a gap apart, inside
 * the stage less `insets`.
 */
export declare function layoutSyllableBuild(stageWidth: number, stageHeight: number, config: Pick<SyllableBuildConfig, "syllables" | "tiles" | "questionImage">, insets?: SceneInsets): SyllableBuildLayout | null;
/** Baskets: two or three. Words: four to eight. */
export declare const WORD_SORT_BINS: {
    readonly min: 2;
    readonly max: 3;
};
export declare const WORD_SORT_WORDS: {
    readonly min: 4;
    readonly max: 8;
};
export type WordSortBin = {
    id: string;
    label: string;
};
export type WordSortWord = {
    id: string;
    word: string;
    bin: string;
};
export type WordSortConfig = {
    bins: WordSortBin[];
    /** In the order they are asked: mixed once here, never two of one basket three times running. */
    words: WordSortWord[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `bins` are the baskets' names (a text, or
 * { label }) and `words` the words ({ word, bin }, `bin` the basket's place
 * from 0 or 1, or its name). A word of no basket, a basket of no word, and
 * past the most of either, are left out; a game left with fewer than two
 * baskets or four words is none.
 */
export declare function normalizeWordSortConfig(config: Record<string, unknown>): WordSortConfig;
export type WordSortTapResult = 
/** Every word is sorted already, or there is no such basket. */
{
    type: "ignored";
}
/** The word asked belongs there; `complete` when it was the last. */
 | {
    type: "right";
    word: string;
    complete: boolean;
}
/** It does not: a mistake, and the word waits for another tap. */
 | {
    type: "wrong";
    word: string;
};
/** What a tap on a basket does, `sorted` words having been put away already: the whole play rule. */
export declare function resolveWordSortTap(config: Pick<WordSortConfig, "bins" | "words">, sorted: number, binId: string): WordSortTapResult;
/** Proportions of the word game. Shares are of a line of writing. */
export declare const WORD_SORT_LAYOUT: {
    /** The word asked: its card this many lines high, a line within these, in px. */
    readonly cardLines: 1.9;
    readonly minLine: 26;
    readonly maxLine: 60;
    /** A basket's name: this share of the word's line, under its rim. */
    readonly labelShare: 0.7;
    /** A word put away: this share of the word's line, listed in its basket. */
    readonly sortedShare: 0.55;
    /** Between the card and the baskets, and between baskets, in lines. */
    readonly gap: 0.5;
    /** The card's share of the height, at most; the baskets take the rest. */
    readonly maxCardShare: 0.34;
};
export type WordSortLayout = {
    /** The card the word asked stands on, and its line. */
    card: BoardRect;
    line: number;
    /** In `bins` order: the basket, its name, and where its words go one under the other. */
    bins: Array<BoardRect & {
        id: string;
        label: TextLineBox;
        slots: BoardRect[];
    }>;
};
/**
 * Where everything of the word game goes. The background covers the stage;
 * the word asked stands on its card at the top, the baskets side by side
 * under it, each with its name under its rim and room for every word it can
 * get. Inside the stage less `insets`.
 */
export declare function layoutWordSort(stageWidth: number, stageHeight: number, config: Pick<WordSortConfig, "bins" | "words">, insets?: SceneInsets): WordSortLayout | null;
/** A line has at most this many ticks: more are too close for a finger. */
export declare const NUMBER_LINE_TICKS_MAX = 21;
export type NumberLineTick = {
    value: number;
    /** Whether its number is written under it: never the number asked. */
    labelled: boolean;
};
export type NumberLineConfig = {
    /** Where the line starts and ends, and how far apart its ticks are. */
    start: number;
    end: number;
    step: number;
    /** Every tick of the line, from the start. */
    ticks: NumberLineTick[];
    /** The number to find; -1 when it is none of the ticks, and the game is not played. */
    target: number;
    /** Jump mode: where the hop starts, and how far it goes (negative: back). Null to place a number. */
    from: number | null;
    jump: number | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `start`, `end` and `step` make the line
 * (0, 10 and 1 by default); `label_every` numbers every so many ticks from
 * the start (the end too, where it falls in step). The number asked is `target`, or `from` and
 * `jump` together — then the line marks `from` and the card says the jump. A
 * line of more than `NUMBER_LINE_TICKS_MAX` ticks, or a number asked that is
 * not one of them, is no game.
 */
export declare function normalizeNumberLineConfig(config: Record<string, unknown>): NumberLineConfig;
export type NumberLineTapResult = {
    type: "ignored";
} | {
    type: "right";
} | {
    type: "wrong";
};
/** What a tap on a tick does: the whole play rule. */
export declare function resolveNumberLineTap(config: Pick<NumberLineConfig, "ticks" | "target">, value: number): NumberLineTapResult;
/** Proportions of the number line. */
export declare const NUMBER_LINE_LAYOUT: {
    /** A tick's number: this tall within these, in px; the card's number twice as tall. */
    readonly minNumber: 18;
    readonly maxNumber: 36;
    readonly card: 2;
    /** A tick, as a share of the number's height, and the line's thickness. */
    readonly tick: 0.9;
    readonly majorTick: 1.3;
    readonly thickness: 0.22;
    /** A tick's place to tap: as wide as the room between ticks, this many numbers high. */
    readonly zoneHeight: 3.2;
    /** The jump's arc rises this many numbers over the line. */
    readonly arc: 2.2;
    /** Over the line, under the card: room for the marker, this many numbers high. */
    readonly markerRoom: 2.2;
};
export type NumberLineLayout = {
    /** The card with the number asked, or the jump. */
    card: BoardRect;
    /** The line's ends and its height on the stage. */
    line: {
        left: number;
        right: number;
        y: number;
        thickness: number;
    };
    /** In `ticks` order: where each stands, its number's box (or null), and its place to tap. */
    ticks: Array<{
        value: number;
        x: number;
        tickHeight: number;
        label: BoardRect | null;
        zone: BoardRect;
    }>;
    /** A tick's number's height. */
    number: number;
    /** Jump mode: where the arc starts and how high it rises; null when placing a number. */
    arc: {
        fromX: number;
        height: number;
    } | null;
};
/**
 * Where everything of the number line goes. The background covers the
 * stage; the card stands at the top, the line across the stage under it with
 * its ticks, their numbers under them and a place to tap round each — as big
 * as the widest number between two ticks lets them be.
 */
export declare function layoutNumberLine(stageWidth: number, stageHeight: number, config: Pick<NumberLineConfig, "ticks" | "target" | "from" | "jump">, insets?: SceneInsets): NumberLineLayout | null;
/** A series has this many statements at least, and at most. */
export declare const TRUE_FALSE_STATEMENTS: {
    readonly min: 3;
    readonly max: 8;
};
export type TrueFalseStatement = {
    id: string;
    text: string;
    image: string | null;
    /** Whether it is true. */
    answer: boolean;
};
export type TrueFalseConfig = {
    /** In the order they are asked, as written. Empty when the game is none. */
    statements: TrueFalseStatement[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the statements' pictures: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. `statements` are { text, answer, image }
 * — `answer` true or false (a boolean, 1/0, or the word). A statement with no
 * text or no answer is left out, past the most too; fewer than three is no
 * game. A series all true, or all false, is as the author wrote it: the
 * server tells that off, the players play it.
 */
export declare function normalizeTrueFalseConfig(config: Record<string, unknown>): TrueFalseConfig;
export type TrueFalseTapResult = 
/** Every statement is answered already. */
{
    type: "ignored";
}
/** The answer is right; `complete` when the statement was the last. */
 | {
    type: "right";
    complete: boolean;
}
/** It is not: a mistake. The next statement still comes — `complete` when there is none. */
 | {
    type: "wrong";
    complete: boolean;
};
/** What a tap on ✓ (`true`) or ✗ (`false`) does at the statement `index`: the whole play rule. */
export declare function resolveTrueFalseTap(config: Pick<TrueFalseConfig, "statements">, index: number, answer: boolean): TrueFalseTapResult;
/** Proportions of the true-or-false game. */
export declare const TRUE_FALSE_LAYOUT: {
    /** The picture's share of the width, beside the statement, when there is one. */
    readonly pictureShare: 0.36;
    /** The two buttons: as tall as this, within these, in px; twice as wide as tall. */
    readonly buttonShare: 0.3;
    readonly minButton: 56;
    readonly maxButton: 110;
    readonly buttonAspect: 1.5;
};
export type TrueFalseLayout = {
    /** Where the picture of the statement asked stands, when it has one; null for none in the series. */
    picture: BoardRect | null;
    /** The card the statement is written on, and its lines. */
    card: BoardRect;
    lines: TextLineBox[];
    /** The ✓ and the ✗. */
    yes: BoardRect;
    no: BoardRect;
};
/**
 * Where everything of the statement `index` goes. The background covers the
 * stage; the picture (when the series has any) at the left — over the rest on
 * a tall stage — the statement on its card and the two buttons under it
 * beside it, or all of it in the middle when there is no picture. The card's room is the same for every
 * statement, so nothing moves as they change; the writing is as big as the
 * statement lets it be.
 */
export declare function layoutTrueFalse(stageWidth: number, stageHeight: number, config: Pick<TrueFalseConfig, "statements">, index: number, insets?: SceneInsets): TrueFalseLayout | null;
/** A grid has at most this many columns and rows. */
export declare const GRID_ROUTE_SIZE: {
    readonly maxColumns: 8;
    readonly maxRows: 5;
    readonly minCells: 3;
};
export type GridDirection = "up" | "down" | "left" | "right";
export type GridCell = {
    column: number;
    row: number;
};
export type GridRouteStep = {
    direction: GridDirection;
    count: number;
};
export declare const GRID_DIRECTIONS: readonly GridDirection[];
export type GridRouteConfig = {
    mode: "steer" | "follow";
    columns: number;
    rows: number;
    start: GridCell;
    /** Steer: where the treasure is. Follow: where the route ends. Null when the game is none. */
    goal: GridCell | null;
    /** Follow: the route, a step a row. Empty in steer mode. */
    route: GridRouteStep[];
    /** Squares with a rock: the hero cannot stand there. */
    blocked: GridCell[];
    /** A plan drawn under the grid, or null. */
    plan_image: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    imageUris: string[];
};
/** Where a step of `count` squares in `direction` from `cell` lands. */
export declare function moveGridCell(cell: GridCell, direction: GridDirection, count?: number): GridCell;
/**
 * The game as the players draw it. Squares are counted from 0: column from
 * the left, row from the top. `start` and `goal` are { column, row } or
 * "2,3"; `route` is [{ direction, count }]; `blocked` the rocks. A follow
 * game ends where its route does; a start or goal off the grid, on a rock, a
 * route that leaves the grid, or a goal at the start, is no game.
 */
export declare function normalizeGridRouteConfig(config: Record<string, unknown>): GridRouteConfig;
export type GridRouteMoveResult = 
/** No game, or the treasure is reached already. */
{
    type: "ignored";
}
/** The hero stepped; `arrived` when it stands on the treasure. */
 | {
    type: "moved";
    at: GridCell;
    arrived: boolean;
}
/** A rock or the edge: the hero stays, and it is a mistake. */
 | {
    type: "blocked";
    at: GridCell;
};
/** Steer mode: what an arrow does with the hero at `at`. */
export declare function resolveGridRouteMove(config: Pick<GridRouteConfig, "columns" | "rows" | "goal" | "blocked">, at: GridCell, direction: GridDirection): GridRouteMoveResult;
/** Follow mode: what a tap on a square does. */
export declare function resolveGridRouteTap(config: Pick<GridRouteConfig, "columns" | "rows" | "goal">, cell: GridCell): {
    type: "ignored";
} | {
    type: "right";
} | {
    type: "wrong";
};
/** The fewest moves from the start to the goal round the rocks; -1 when there is no way. */
export declare function gridRouteShortest(config: Pick<GridRouteConfig, "columns" | "rows" | "start" | "goal" | "blocked">): number;
/** Proportions of the grid game. */
export declare const GRID_ROUTE_LAYOUT: {
    /** The grid's share of the width, the controls beside it, tried in turn. */
    readonly sideShares: readonly [0.6, 0.66, 0.72];
    /** An arrow button: as tall as this, within these, in px. */
    readonly minButton: 52;
    readonly maxButton: 96;
    /** A step of the route: a line this tall within these. */
    readonly minStep: 28;
    readonly maxStep: 56;
    /** A square to tap in follow mode is never smaller than this, in px. */
    readonly minCell: 40;
};
export type GridRouteLayout = {
    /** The grid, and one square's size. */
    grid: BoardRect;
    cell: number;
    /** Steer: the four arrows in a cross. */
    arrows: Array<BoardRect & {
        direction: GridDirection;
    }>;
    /** Follow: the route's card and a box a step. */
    routeCard: BoardRect | null;
    steps: BoardRect[];
};
/** Where a square stands on the stage. */
export declare function gridRouteCellRect(layout: Pick<GridRouteLayout, "grid" | "cell">, cell: GridCell): BoardRect;
/**
 * Where everything of the grid game goes. The background covers the stage;
 * the grid stands as big as it can at the left, its squares square, and
 * beside it the four arrows in a cross (steer) or the route's steps one under
 * the other (follow). Inside the stage less `insets`.
 */
export declare function layoutGridRoute(stageWidth: number, stageHeight: number, config: Pick<GridRouteConfig, "mode" | "columns" | "rows" | "goal" | "route">, insets?: SceneInsets): GridRouteLayout | null;
export declare const CHART_READ_SIZE: {
    readonly minBars: 2;
    readonly maxBars: 5;
    readonly maxValue: 20;
    readonly maxPictures: 10;
    readonly maxQuestions: 3;
    readonly maxUnit: 10;
};
/** The bars' colours, in turn: a toy's own, the same in both players. */
export declare const CHART_BAR_COLORS: readonly ["#ff9f43", "#28bbf9", "#34d399", "#f472b6", "#a78bfa"];
/**
 * The questions as each language says them; {a} and {b} are the bars'
 * pictures, {x} the number the question gives. `unit` is asked of a chart
 * with a key alone.
 */
export declare const CHART_WORDS: {
    readonly ka: {
        readonly most: "რომელი არის ყველაზე მეტი?";
        readonly least: "რომელი არის ყველაზე ცოტა?";
        readonly count: "რამდენია {a}?";
        readonly difference: "რამდენით მეტია {a}, ვიდრე {b}?";
        readonly pair: "რომელი ორი არის ერთად {x}?";
        readonly unit: "სულ {x}-ია. რამდენს ნიშნავს ერთი სურათი?";
    };
    readonly ru: {
        readonly most: "Чего больше всего?";
        readonly least: "Чего меньше всего?";
        readonly count: "Сколько {a}?";
        readonly difference: "На сколько {a} больше, чем {b}?";
        readonly pair: "Каких двух вместе {x}?";
        readonly unit: "Всего {x}. Сколько обозначает одна картинка?";
    };
    readonly en: {
        readonly most: "Which is the most?";
        readonly least: "Which is the fewest?";
        readonly count: "How many {a}?";
        readonly difference: "How many more {a} than {b}?";
        readonly pair: "Which two make {x} together?";
        readonly unit: "{x} in all. How many does one picture stand for?";
    };
};
/**
 * The questions of a chart whose key has a sign, {s}: the sign is what is
 * counted, the bars are whose it is ("how many books has Akaki?").
 */
export declare const CHART_KEY_WORDS: {
    readonly ka: {
        readonly most: "რომელს აქვს ყველაზე მეტი {s}?";
        readonly least: "რომელს აქვს ყველაზე ნაკლები {s}?";
        readonly count: "რამდენი {s} აქვს {a}-ს?";
        readonly difference: "რამდენით მეტი {s} აქვს {a}-ს, ვიდრე {b}-ს?";
        readonly pair: "რომელ ორს აქვს ერთად {x} {s}?";
        readonly unit: "სულ {x} {s}-ია. რამდენს ნიშნავს ერთი {s}?";
    };
    readonly ru: {
        readonly most: "У кого больше всего {s}?";
        readonly least: "У кого меньше всего {s}?";
        readonly count: "Сколько {s} у {a}?";
        readonly difference: "На сколько {s} больше у {a}, чем у {b}?";
        readonly pair: "У каких двух вместе {x} {s}?";
        readonly unit: "Всего {x} {s}. Сколько обозначает один {s}?";
    };
    readonly en: {
        readonly most: "Which has the most {s}?";
        readonly least: "Which has the fewest {s}?";
        readonly count: "How many {s} has {a}?";
        readonly difference: "How many more {s} has {a} than {b}?";
        readonly pair: "Which two have {x} {s} together?";
        readonly unit: "{x} {s} in all. How many does one {s} stand for?";
    };
};
export type ChartAsk = "most" | "least" | "count" | "difference" | "pair" | "unit";
export type ChartBar = {
    id: string;
    image: string;
    /** How many: in signs where the chart has a key (a half with an even unit), in things where not. */
    value: number;
    color: string;
};
export type ChartQuestion = {
    id: string;
    ask: ChartAsk;
    /** count, difference: the bar asked about; difference: `other`, the one it is compared with; pair: the two. From 0. */
    bar: number | null;
    other: number | null;
    /** most, least: the bar to tap. pair: the first of the two. count, difference, unit: the number. */
    answer: number;
    /** count, difference, unit: the numbers to choose from, smallest first. Empty where a bar is tapped. */
    options: number[];
    /** pair, unit: the number the question gives — the two together, everything together. */
    total: number | null;
};
export type ChartReadConfig = {
    style: "bars" | "pictures";
    /** Empty when the game is none. */
    bars: ChartBar[];
    /** Bars: the top of the scale, and a number every `scaleStep`. */
    scaleMax: number;
    scaleStep: number;
    /** The key: how many things one sign stands for — 1 where the chart has no key. */
    unit: number;
    /** The key's sign, stacked in every bar; null where the bars stack their own pictures. */
    sign: string | null;
    /** In the order they are asked: the key's own question first. */
    questions: ChartQuestion[];
    /** The language the questions are said in. */
    language: string;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    imageUris: string[];
};
/** Whether the question is answered by a tap on a bar (rather than on a number). */
export declare function chartQuestionTakesBar(question: Pick<ChartQuestion, "ask">): boolean;
/** Whether the key's number is "?" at the question `index`: while its own question is not answered. */
export declare function chartKeyHidden(config: Pick<ChartReadConfig, "questions">, index: number): boolean;
/** How many things a bar counts: its signs times the key's unit. */
export declare function chartBarThings(config: Pick<ChartReadConfig, "unit">, bar: Pick<ChartBar, "value">): number;
/**
 * The game as the players draw it. `bars` are { image, value }: a whole
 * number from 0 (to 20 in bars, 10 in pictures). `questions` are { ask, bar,
 * other } — `bar` and `other` counted from 0. A "most" or "least" whose top
 * or bottom two bars tie, a bar that is none, or a "difference" whose bar is
 * not the bigger, is left out; fewer than two bars or no question is no game.
 *
 * A pictures chart with `unit` 2 to 10 has a key: `sign`, a picture, is
 * stacked in every bar, a bar's value counts signs (a half where the unit is
 * even) and the answers count things. A "pair" — `bar` and `other` — is left
 * out where another two bars make the same together; a "unit" is asked of a
 * key alone, and first. A game with no key is as it always was.
 */
export declare function normalizeChartReadConfig(config: Record<string, unknown>): ChartReadConfig;
export type ChartReadTapResult = 
/** Every question is answered already, or the tap is none of this question's. */
{
    type: "ignored";
}
/** Two bars asked: the first is held by its tap, or let go when tapped again. */
 | {
    type: "held";
} | {
    type: "released";
}
/** The answer is right; `complete` when the question was the last. */
 | {
    type: "right";
    complete: boolean;
}
/** It is not: a mistake, and the question stays. */
 | {
    type: "wrong";
};
/**
 * What a tap does at the question `index`: `pick` is the bar tapped (from 0)
 * where a bar is asked, the number tapped where a number is. Where two bars
 * are asked ("pair"), `held` is the bar the first tap holds: the second tap
 * answers.
 */
export declare function resolveChartReadTap(config: Pick<ChartReadConfig, "questions" | "bars">, index: number, pick: number, held?: number | null): ChartReadTapResult;
/** A piece of a question as it is set on its card: a word, a bar's picture, or the key's sign. */
export type ChartQuestionPiece = {
    text: string;
    bar?: undefined;
    sign?: undefined;
} | {
    bar: number;
    text?: undefined;
    sign?: undefined;
} | {
    sign: true;
    text?: undefined;
    bar?: undefined;
};
/**
 * The question in the game's language, Georgian where it has none, cut into
 * its words and pictures; `glued` marks a piece that follows the one before
 * with no space ("?" after a picture). `sign`: the chart's key has a sign,
 * and the question counts it (`CHART_KEY_WORDS`).
 */
export declare function chartQuestionPieces(question: Pick<ChartQuestion, "ask" | "bar" | "other"> & {
    total?: number | null;
}, language: string, sign?: boolean): Array<ChartQuestionPiece & {
    glued: boolean;
}>;
/** Proportions of the chart game. */
export declare const CHART_READ_LAYOUT: {
    /** The chart's share of the width on a wide stage, of the height on a tall one. */
    readonly chartShare: 0.58;
    /** The pictures under the bars: of the chart's height at most, and in px. */
    readonly iconShare: 0.17;
    readonly maxIcon: 72;
    /** A bar's column, of its slot's width. */
    readonly barShare: 0.62;
    /** A number of the scale: this tall within these, and its box this many heights wide. */
    readonly minScaleLine: 12;
    readonly maxScaleLine: 26;
    readonly scaleUnits: 1.9;
    /** The question's line, in px at most; a picture in it is this many lines wide. */
    readonly maxCardLine: 44;
    readonly pieceIcon: 1.3;
    /** A number to tap: no smaller than this, no bigger than that, this wide for its height. */
    readonly minOption: 48;
    readonly maxOption: 92;
    readonly optionAspect: 1.4;
    /** The key under a pictograph's floor ("sign = 3"): of the chart's height, and in px. */
    readonly keyShare: 0.13;
    readonly minKey: 24;
    readonly maxKey: 60;
};
export type ChartReadBarLayout = {
    /** Bars: the coloured column (0 tall for 0). Pictures: null. */
    column: BoardRect | null;
    /** Pictures: one box a unit, from the bottom up; `part` 0.5 on half a sign, its left half shown. Bars: empty. */
    units: Array<BoardRect & {
        part?: number;
    }>;
    /** The bar's picture under it. */
    icon: BoardRect;
    /** Where a tap picks the bar: its slot, from the top of the plot to under its picture. */
    zone: BoardRect;
};
export type ChartReadLayout = {
    /** The chart's panel, and where the bars stand on its floor. */
    chart: BoardRect;
    plot: BoardRect;
    /** Bars: the numbers of the scale and the height of each line. Pictures: empty. */
    scale: Array<{
        value: number;
        y: number;
        label: BoardRect;
    }>;
    bars: ChartReadBarLayout[];
    /** The question's card and its words and pictures. */
    card: BoardRect;
    pieces: Array<ChartQuestionPiece & BoardRect>;
    /** The numbers to tap, where a number is asked. */
    options: Array<BoardRect & {
        value: number;
    }>;
    /** A pictograph's key under its floor: the sign, "=", and the number (or "?", `chartKeyHidden`). Null with no key. */
    key: {
        icon: BoardRect;
        equals: BoardRect;
        value: BoardRect;
    } | null;
};
/**
 * Where everything of the question `index` goes. The background covers the
 * stage; the chart stands on a panel at the left (on top of a tall stage), the
 * question's card and the numbers to tap beside it. The chart and the card's
 * room are the same for every question, so nothing moves as they change.
 */
export declare function layoutChartRead(stageWidth: number, stageHeight: number, config: Pick<ChartReadConfig, "style" | "bars" | "scaleMax" | "scaleStep" | "questions" | "language"> & Partial<Pick<ChartReadConfig, "unit" | "sign">>, index: number, insets?: SceneInsets): ChartReadLayout | null;
export declare const FIND_IN_SCENE_TARGETS: {
    readonly min: 2;
    readonly max: 8;
};
/** One thing on the picture, in percent of it. */
export type FindInSceneThing = {
    id: string;
    /** A picture standing on the sheet; null for a point of the sheet's own picture. */
    image: string | null;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Whether it is one of those to find. */
    target: boolean;
};
export type FindInSceneConfig = {
    /** Everything on the sheet, in the order it is drawn; only pictures and the points to find. */
    things: FindInSceneThing[];
    /** The ids of those to find. Empty when the game is none. */
    targets: string[];
    /** What to find, shown on the card: the author's picture, else the first one to find that is a picture. */
    icon: string | null;
    /** The picture's size; its aspect ratio is the sheet's. */
    board: {
        width: number;
        height: number;
    } | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    imageUris: string[];
};
/**
 * The game as the players draw it. `placements` are what the author put on
 * the picture, in percent of it, each with `target` when it is one to find;
 * one with no `image` is a point of the picture and is kept only as a target.
 * Two to eight targets; past eight the rest only stand there.
 */
export declare function normalizeFindInSceneConfig(config: Record<string, unknown>): FindInSceneConfig;
export type FindInSceneTapResult = 
/** Every one is found already, or the tap is on one found before: nothing happens. */
{
    type: "ignored";
}
/** One more found; `complete` when it was the last. */
 | {
    type: "found";
    id: string;
    complete: boolean;
}
/** Nothing to find there: a mistake. */
 | {
    type: "miss";
};
/**
 * What a tap at `point` — in percent of the picture — does, `found` the ids
 * found so far. A thing is hit inside its box grown by `slop` (percent of the
 * picture each way, so a small point takes a finger); of two, the nearer
 * middle wins.
 */
export declare function resolveFindInSceneTap(config: Pick<FindInSceneConfig, "things" | "targets">, found: readonly string[], point: {
    x: number;
    y: number;
}, slop?: {
    x: number;
    y: number;
}): FindInSceneTapResult;
/** Proportions of the find game. */
export declare const FIND_IN_SCENE_LAYOUT: {
    /** The strip at the top with what to find and a dot for each: its height, of the free height, within these in px. */
    readonly stripShare: 0.16;
    readonly minStrip: 56;
    readonly maxStrip: 92;
    /** Inside the strip: the room round the picture and the dots, and a dot, of the strip's height. */
    readonly stripPad: 0.12;
    readonly dotShare: 0.56;
    /**
     * A slot of the strip is a square as big as the picture of what to find,
     * with a dot in its middle: a thing found lands there in place of the dot,
     * as big as the example, not shrunk into the dot (owner, 2026-11-04). From
     * the picture to a slot and from slot to slot, this much of the strip's
     * height. A strip short of width is made lower, so the slots stay the
     * example's size.
     */
    readonly slotGap: 0.06;
    /** In px: the white rim the players draw round a picture shown whole; the layout leaves it room. */
    readonly sheetRim: 6;
    /** A thing is hit this far round its middle at least, in px. */
    readonly minHit: 44;
};
export type FindInSceneLayout = {
    /**
     * The picture. Over the whole stage, cropped as every scene is, the pictures
     * on it kept whole (`whole` false); or whole and never cropped, under the
     * strip, a blurred copy of it behind (`whole` true) — when a point of the
     * picture itself is to be found and the crop or the strip would hide it.
     */
    sheet: BoardRect;
    whole: boolean;
    /** Everything on the picture in stage pixels, in `things` order: where it is drawn and tapped. */
    things: BoardRect[];
    /** The ring round each thing once found, in `things` order (`findInSceneRings`): drawn as round as its shorter side lets it be. */
    rings: BoardRect[];
    /** The strip at the top, the picture of what to find on it, and a dot for each one there is. */
    card: BoardRect;
    icon: BoardRect;
    dots: BoardRect[];
    /**
     * A slot for each dot, in the order things are found: a square as big as
     * `icon` round its dot. A picture found flies from the scene into the next
     * slot and stands there in the dot's place, the example's size (owner,
     * 2026-11-04).
     */
    slots: BoardRect[];
    /** What `resolveFindInSceneTap` grows a thing by, in percent of the picture. */
    slop: {
        x: number;
        y: number;
    };
};
/**
 * Where everything of the find game goes (owner, 2026-11-04: one picture over
 * the whole window, as every scene game has it, and what to find in a strip
 * at the top). The strip stands at the top in the middle; the picture covers
 * the stage through `layoutScene`, so a picture on it the crop would cut is
 * shrunk or moved, and none lies under the strip. A point of the picture
 * itself cannot be moved: when one would be cut or covered, the picture is
 * shown whole under the strip instead, as big as the rest lets it be.
 * Inside the stage less `insets`, the phone's edges; `controls` are the
 * player's buttons on the stage (the voice in its corner), kept clear as
 * `layoutScene` keeps them.
 */
export declare function layoutFindInScene(stageWidth: number, stageHeight: number, config: Pick<FindInSceneConfig, "things" | "targets" | "board">, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): FindInSceneLayout | null;
/**
 * How a thing found flies into its slot, for a player that moves a view by a
 * transform: the slot is where the view stands, and the flight starts from
 * the thing on the scene — `dx`, `dy` from the slot's middle to the thing's,
 * `scale` the thing's picture over the slot's. Both draw the picture whole
 * in its box (contain), and a picture's box on the scene has its shape, so
 * the longer side is the one that fills.
 */
export declare function findInSceneFlight(from: BoardRect, slot: BoardRect): {
    dx: number;
    dy: number;
    scale: number;
};
/**
 * The ring round each thing once it is found: its box grown a little — to a
 * fingertip for a small one — but never into another thing's ring (owner,
 * 2026-11-04: the rings of three apples side by side ran into one another).
 * Each grows at most half the way to its nearest neighbour; two boxes that
 * lie over one another give their rings up to a fifth of their size inward.
 * A ring drawn as round as its shorter side lets it be stays inside its box,
 * so no two rings touch.
 */
export declare function findInSceneRings(things: ReadonlyArray<BoardRect>): BoardRect[];
/** Where a point of the stage lies on the picture, in percent of it. */
export declare function findInScenePoint(layout: Pick<FindInSceneLayout, "sheet">, stageX: number, stageY: number): {
    x: number;
    y: number;
};
/**
 * What a tap at a point of the stage does: `resolveFindInSceneTap` on the
 * things where the layout put them — a picture the crop would have cut stands
 * elsewhere than its author put it, and is found where it is seen.
 */
export declare function resolveFindInSceneStageTap(config: Pick<FindInSceneConfig, "things" | "targets">, layout: Pick<FindInSceneLayout, "sheet" | "things" | "slop">, found: readonly string[], stageX: number, stageY: number): FindInSceneTapResult;
export declare const SPOT_DIFFERENCE_KINDS: readonly ["missing", "replaced", "moved", "resized", "mirrored"];
export type SpotDifferenceKind = (typeof SPOT_DIFFERENCE_KINDS)[number];
/** How many differences a game has, and how many pictures stand on a composed scene at most. */
export declare const SPOT_DIFFERENCE_COUNT: {
    readonly min: 1;
    readonly max: 10;
    readonly pictures: 16;
};
/** A box in percent of the picture. */
export type SpotDifferenceBox = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export type SpotDifferencePicture = SpotDifferenceBox & {
    /** One thing of the scene has one key in both copies: its picture and its changed twin. */
    key: string;
    image: string;
    /** Drawn mirrored. */
    flip: boolean;
};
export type SpotDifference = {
    id: string;
    /** How the second copy differs; "drawn" for a difference marked by hand on two drawn pictures. */
    kind: SpotDifferenceKind | "drawn";
    /** The thing it is, by `key`, on a composed scene; null on a drawn pair. */
    key: string | null;
    /** On a drawn pair, the box marked in each copy; null on a composed scene (its pictures say where). */
    boxes: [SpotDifferenceBox, SpotDifferenceBox] | null;
};
export type SpotDifferenceConfig = {
    source: "composed" | "drawn";
    /** Each copy's background: one picture twice on a composed scene, the pair's two on a drawn one. */
    backgrounds: [string | null, string | null];
    /** The picture's size; its aspect ratio is the scene's. */
    board: {
        width: number;
        height: number;
    } | null;
    /** The pictures standing on each copy, in the order they are drawn. */
    copies: [SpotDifferencePicture[], SpotDifferencePicture[]];
    /** Empty when the game is none. */
    differences: SpotDifference[];
    /** A finger's room and a third more round each difference: the youngest (2-3, 3-4), said by the server. */
    generous: boolean;
    time_limit: number | null;
    lives: number;
    imageUris: string[];
};
/**
 * The game as the players draw it. A composed scene comes as `placements`, in
 * percent of the background, each a picture and, where the second copy has it
 * otherwise, its `change`: `{ kind, image?, x, y, width, height, flip? }` — the
 * box it stands in there, which the server works out from the picture's own
 * proportions ("missing" has none). A drawn pair comes as `bg_image` and
 * `bg_image_b` with `regions`, the boxes of its differences. Up to ten
 * differences and sixteen pictures; past them a change is left out and the
 * picture stands alike in both.
 */
export declare function normalizeSpotDifferenceConfig(config: Record<string, unknown>): SpotDifferenceConfig;
/** Proportions of the differences game. */
export declare const SPOT_DIFFERENCE_LAYOUT: {
    /** The white seam between the copies: of the stage's short side, within these in px. */
    readonly seam: 0.016;
    readonly minSeam: 4;
    readonly maxSeam: 10;
    /** A dot over the seam: of the stage's height, within these in px; the strip never wider than this share of the stage. */
    readonly dot: 0.052;
    readonly minDot: 13;
    readonly maxDot: 24;
    readonly stripShare: 0.6;
    /** Between two dots and round them in their strip, of a dot. */
    readonly dotGap: 0.55;
    readonly dotPad: 0.5;
    /** Air round the scene's content, of the picture's width, when the copy comes near to it. */
    readonly margin: 0.04;
    /**
     * A copy is nearly square on a phone on its side and a background 4:3, so the
     * copy comes nearer to the scene's content than the background's cover —
     * bigger pictures — but no nearer than this: past it the background blurs.
     */
    readonly zoom: 1.5;
    /** A difference is found this far round it at least, in px; the generous room adds a third of its size and is never under the second. */
    readonly minHit: 44;
    readonly minHitGenerous: 64;
    readonly growGenerous: 0.33;
    /** The tick on a difference found: of a copy's short side, within these in px. */
    readonly tick: 0.055;
    readonly minTick: 14;
    readonly maxTick: 22;
};
export type SpotDifferenceFound = {
    id: string;
    /** Where it stands in each copy, in the copy's pixels; null in the copy it is gone from. */
    boxes: [BoardRect | null, BoardRect | null];
    /**
     * Where a tap finds it, in a copy's pixels and the same in both: where it is
     * and where it was, one box round both, or two when it moved.
     */
    hits: BoardRect[];
    /** The small tick on it once found, in each copy. */
    ticks: [BoardRect, BoardRect];
};
export type SpotDifferenceLayout = {
    /** Each copy's window on the stage, the left half and the right. */
    copies: [BoardRect, BoardRect];
    seam: BoardRect;
    /** The background in a copy, from the copy's top-left corner: the same in both. */
    cover: SceneCover;
    /** Each copy's pictures in the copy's pixels, in `config.copies` order. */
    pictures: [BoardRect[], BoardRect[]];
    /** In `config.differences` order. */
    differences: SpotDifferenceFound[];
    /** The strip of dots over the seam at the top, and each dot, in stage pixels. */
    strip: BoardRect;
    dots: BoardRect[];
};
/**
 * Where everything of the differences game goes. The two copies are the
 * stage's halves with a seam between them, each covered by the background; the
 * strip of dots stands over the seam at the top. Both copies are laid out by
 * one plan, so what did not change stands alike in both: whatever one copy
 * must keep clear of — the strip at its top corner, the speaker's corner, the
 * phone's edge at its outer side — the other keeps clear of too. The copy
 * comes as near to the scene's content as the background allows
 * (`SPOT_DIFFERENCE_LAYOUT.zoom`), then each thing is fitted into the copy as
 * `layoutScene` fits a picture: a thing and its changed twin as one, so they
 * move and shrink together, a thing moved as two. `insets` are the phone's
 * edges, `controls` the player's buttons on the stage (the voice in its
 * corner), both in stage pixels.
 */
export declare function layoutSpotDifference(stageWidth: number, stageHeight: number, config: Pick<SpotDifferenceConfig, "board" | "copies" | "differences" | "generous">, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): SpotDifferenceLayout | null;
/** Which copy a point of the stage is on, and where on it in the copy's pixels; null on the seam or past the stage. */
export declare function spotDifferenceCopyAt(layout: Pick<SpotDifferenceLayout, "copies">, stageX: number, stageY: number): {
    copy: 0 | 1;
    x: number;
    y: number;
} | null;
export type SpotDifferenceTapResult = 
/** Every one found already, a tap on one found before, on the seam or on the dots: nothing happens. */
{
    type: "ignored";
}
/** One more found; `complete` when it was the last. */
 | {
    type: "found";
    id: string;
    complete: boolean;
}
/** No difference there: a mistake. */
 | {
    type: "miss";
    copy: 0 | 1;
    x: number;
    y: number;
};
/**
 * What a tap at a point of the stage does, `found` the ids found so far. A
 * difference is found in either copy inside one of its `hits`; of two whose
 * rooms meet, the nearer middle wins, one not found yet before one that is.
 */
export declare function resolveSpotDifferenceTap(layout: Pick<SpotDifferenceLayout, "copies" | "differences" | "strip">, found: readonly string[], stageX: number, stageY: number): SpotDifferenceTapResult;
export declare const PEEK_REVEAL: {
    readonly grids: readonly [2, 3, 4];
    /**
     * Milliseconds between two tiles, by the grid: the whole picture is open in
     * about 5, 14 and 29 seconds (owner, 2026-12-07: "by age", on the mock).
     */
    readonly tileMs: {
        readonly 2: 1200;
        readonly 3: 1500;
        readonly 4: 1800;
    };
    /** The next tile glows this long before it opens. */
    readonly soonMs: 500;
    /** A wrong card opens the next tile at once (owner, 2026-12-07). */
    readonly helpAfterMistake: true;
    readonly minAnswers: 2;
    readonly maxAnswers: 4;
};
export type PeekRevealGrid = (typeof PEEK_REVEAL.grids)[number];
export type PeekRevealConfig = {
    /** The picture under the tiles: the author's, else the right card's. */
    picture: string | null;
    /** Its width over its height, as the server measured it; 1 when unknown. */
    pictureAspect: number;
    grid: PeekRevealGrid;
    /** The tiles in the order they open, numbered from 0 row by row. */
    order: number[];
    /** The order is the author's, not shuffled. */
    authoredOrder: boolean;
    /** Shuffled, as every answer game's cards. */
    answers: AnswerChoiceOption[];
    correctOptionId: string | null;
    bg_image: string | null;
    time_limit: number;
    lives: number;
    /** Everything the child must see before the clock runs. */
    imageUris: string[];
};
/**
 * The order the tiles open in. The author writes the tiles' numbers from 1,
 * row by row ("13 14 9 10 …" or a list); an order that is not every tile once
 * is no order, and the tiles are shuffled instead.
 */
export declare function peekRevealOrder(grid: PeekRevealGrid, authored: unknown): {
    order: number[];
    authored: boolean;
};
export declare function normalizePeekRevealConfig(game: AuthoredGame, config: Record<string, unknown>): PeekRevealConfig;
/** Milliseconds between two tiles of a grid. */
export declare function peekRevealTileMs(grid: PeekRevealGrid): number;
/**
 * What a tap on a card does. The right card wins; a wrong one costs a life and,
 * as help, opens the next tile at once; a card crossed out already, or any tap
 * once the game is decided, is nothing.
 */
export type PeekRevealTapResult = {
    type: "right";
} | {
    type: "wrong";
    openTile: boolean;
} | {
    type: "ignored";
};
export declare function resolvePeekRevealTap(config: Pick<PeekRevealConfig, "answers" | "correctOptionId">, crossedOut: readonly string[], answerId: string, done?: boolean): PeekRevealTapResult;
export declare const PEEK_REVEAL_LAYOUT: {
    /** Room round everything, and between the cards, of the stage's short side within these in px. */
    readonly margin: 0.04;
    readonly minMargin: 8;
    readonly maxMargin: 22;
    readonly gap: 0.035;
    readonly minGap: 8;
    readonly maxGap: 18;
    /** The cards: a column for two or three, a square of two by two for four (owner, 2026-12-07). */
    readonly columnShare: 0.24;
    readonly squareShare: 0.2;
    readonly maxCard: 190;
    /** The room between the cards and the board, of a gap. */
    readonly boardGap: 1.4;
    /** The light card's padding round the picture, of its room's short side. */
    readonly pad: 0.07;
};
export type PeekRevealLayout = {
    /** The light card the picture lies on, in stage pixels. */
    board: BoardRect;
    /** The picture on it, in stage pixels: its own box, contained. */
    picture: BoardRect;
    /** The tiles over the picture, numbered from 0 row by row, in stage pixels. */
    tiles: BoardRect[];
    /** The answer cards, in `config.answers` order, in stage pixels. */
    cards: BoardRect[];
    cardSize: number;
    columns: 1 | 2;
};
/**
 * Where everything of the tiles game goes. The cards stand at the right —
 * a column for two or three, a square for four — and the board takes the
 * room left of them, the picture whole on it, never cropped (the picture is
 * the riddle). The board keeps clear of the phone's edges (`insets`) and of
 * the player's buttons on the stage (`controls`, the voice in its corner):
 * round each one it takes the room beside it or the room above it, whichever
 * holds the bigger board.
 */
export declare function layoutPeekReveal(stageWidth: number, stageHeight: number, config: Pick<PeekRevealConfig, "answers" | "grid" | "pictureAspect">, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): PeekRevealLayout | null;
export declare const CLUE_GUESS: {
    readonly minCards: 3;
    readonly maxCards: 9;
    readonly minClues: 1;
    readonly maxClues: 5;
    /** Silent this long, the child hears the clue again — never the answer (owner, 2026-12-07). */
    readonly stuckRepeatMs: 10000;
    /** A card that still fits costs a life and has the clue said again (owner, 2026-12-07). */
    readonly repeatAfterMistake: true;
    /** A written clue keeps to two lines. */
    readonly clueLines: 2;
};
export type ClueGuessCard = {
    id: string;
    /** A library picture; null on a number's card. */
    image: string | null;
    /** The number on a card with no picture, grouped as the players write it (`627 080`). */
    number: string | null;
    /** The clue that takes the card away, counted from 0; -1 for the answer. */
    clue: number;
};
export type ClueGuessClue = {
    id: string;
    /** The clue in the language the game is played in: what is written over the cards. */
    text: string;
    /** Its clip, said as the clue comes and again when asked. */
    voice: string | null;
};
export type ClueGuessConfig = {
    /** Shuffled, as every answer game's cards. Empty when the game cannot be played. */
    cards: ClueGuessCard[];
    clues: ClueGuessClue[];
    answerId: string | null;
    /** The clue is written over the cards as well as said (set at import by the age: from the second grade). */
    written: boolean;
    /** Every card is a number: the cards are wider than tall. */
    numbers: boolean;
    bg_image: string | null;
    time_limit: number;
    lives: number;
    /** Everything the child must see before the clock runs. */
    imageUris: string[];
};
export declare function normalizeClueGuessConfig(game: AuthoredGame, config: Record<string, unknown>): ClueGuessConfig;
/**
 * What a tap on a card does while clue `step` holds. A card the clue rules out
 * goes (`clueDone` when it was the clue's last, `won` when that was the last
 * clue's); a card that still fits it is a mistake; a card gone already, a tap
 * past the clues, or any once the game is decided, is nothing.
 */
export type ClueGuessTapResult = {
    type: "gone";
    clueDone: boolean;
    won: boolean;
} | {
    type: "wrong";
} | {
    type: "ignored";
};
export declare function resolveClueGuessTap(config: Pick<ClueGuessConfig, "cards" | "clues">, step: number, gone: readonly string[], cardId: string, done?: boolean): ClueGuessTapResult;
export declare const CLUE_GUESS_LAYOUT: {
    /** Room round everything, and between the cards, of the stage's short side within these in px. */
    readonly margin: 0.035;
    readonly minMargin: 8;
    readonly maxMargin: 20;
    readonly gap: 0.03;
    readonly minGap: 7;
    readonly maxGap: 16;
    /** The band of the rings at the top, of the stage's height; taller with the clue written in it. */
    readonly band: 0.11;
    readonly minBand: 30;
    readonly maxBand: 44;
    readonly writtenBand: 0.17;
    readonly minWrittenBand: 44;
    readonly maxWrittenBand: 76;
    readonly maxBandWidth: 820;
    /** A ring, of the band's height within these in px; the rings stand this far apart. */
    readonly ring: 0.56;
    readonly writtenRing: 0.36;
    readonly minRing: 15;
    readonly maxRing: 26;
    readonly ringGap: 6;
    /** The band's padding at its ends, and between the rings and the clue. */
    readonly bandPad: 16;
    readonly bandTextGap: 12;
    /** The written clue's letters at most, of the band's height. */
    readonly clueFont: 0.44;
    /** A card's height at most: of the stage's height, and in px for a picture and for a number. */
    readonly cardShare: 0.6;
    readonly maxCard: 200;
    readonly maxNumberCard: 120;
    /** The answer at the end, in the middle: this much bigger than a card may be, and of the room's height at most. */
    readonly winGrow: 1.45;
    readonly winShare: 0.72;
};
export type ClueGuessLayout = {
    /** The band of the rings (and the written clue), in stage pixels. */
    band: BoardRect;
    ringSize: number;
    /** Where the written clue goes in the band, and its letters fitted there; null when it is only said. */
    clueBox: BoardRect | null;
    clueFit: TextFit | null;
    /** The cards, in `config.cards` order, in stage pixels. */
    cards: BoardRect[];
    /** Where the answer stands at the end. */
    win: BoardRect;
    cardWidth: number;
    cardHeight: number;
    columns: number;
    rows: number;
};
/** How much wider than tall a card is: a picture's is square, a number's as wide as its longest number needs. */
export declare function clueGuessCardAspect(config: Pick<ClueGuessConfig, "cards" | "numbers">): number;
/**
 * Where everything of the clues game goes. The band of the rings stands at the
 * top in the middle — with the written clue it runs nearly across — and the
 * cards take the room under it in the grid that makes them biggest, kept clear
 * of the phone's edges (`insets`) and of the player's buttons on the stage
 * (`controls`, the voice in its corner): the grid moves beside a control, and
 * is made smaller only when there is no room for that. The cards never move
 * while the game is played (owner, 2026-12-07); at the end the answer goes to
 * `win`. `step` is the clue whose words are fitted into the band.
 */
export declare function layoutClueGuess(stageWidth: number, stageHeight: number, config: Pick<ClueGuessConfig, "cards" | "clues" | "written" | "numbers">, step?: number, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): ClueGuessLayout | null;
export declare const SOUND_GUESS: {
    readonly minAnswers: 2;
    readonly maxAnswers: 4;
    /** A sound, or a scene of two played at once. */
    readonly maxLayers: 2;
    /** Silent this long, the child hears the sound again (owner, 2026-12-07). */
    readonly stuckRepeatMs: 8000;
    /** A wrong card has the sound played again (owner, 2026-12-07). */
    readonly repeatAfterMistake: true;
};
export type SoundGuessLayer = {
    src: string;
    /** 0 to 1, of the games' own level. */
    volume: number;
};
export type SoundGuessConfig = {
    /** Played at once; empty when the game has nothing to play. */
    sounds: SoundGuessLayer[];
    /** Shuffled, as every answer game's cards. */
    answers: AnswerChoiceOption[];
    correctOptionId: string | null;
    /** The cards are places (backgrounds), shown wider and cropped to fill. */
    places: boolean;
    bg_image: string | null;
    time_limit: number;
    lives: number;
    /** Everything the child must see before the clock runs. */
    imageUris: string[];
    /** Everything the child must hear: fetched with the pictures. */
    soundUris: string[];
};
export declare function normalizeSoundGuessConfig(game: AuthoredGame, config: Record<string, unknown>): SoundGuessConfig;
/**
 * What a tap on a card does. The right card wins; a wrong one is crossed out,
 * costs a life and has the sound played again; a card crossed out already, or
 * any tap once the game is decided, is nothing.
 */
export type SoundGuessTapResult = {
    type: "right";
} | {
    type: "wrong";
    playAgain: boolean;
} | {
    type: "ignored";
};
export declare function resolveSoundGuessTap(config: Pick<SoundGuessConfig, "answers" | "correctOptionId">, crossedOut: readonly string[], answerId: string, done?: boolean): SoundGuessTapResult;
export declare const SOUND_GUESS_LAYOUT: {
    /** Room round everything, and between the cards, of the stage's short side within these in px. */
    readonly margin: 0.04;
    readonly minMargin: 8;
    readonly maxMargin: 22;
    readonly gap: 0.035;
    readonly minGap: 8;
    readonly maxGap: 18;
    /** The cards: a column for two or three, a square of two by two for four (owner, 2026-12-07). */
    readonly columnShare: 0.24;
    readonly squareShare: 0.2;
    readonly maxCard: 190;
    /** A place's card is wider than tall, as a background is: 4 by 3, and takes more of the width. */
    readonly placeAspect: number;
    readonly placeShare: 1.25;
    /** The room between the cards and the sound, of a gap. */
    readonly sourceGap: 1.6;
    /** The sound's card, of its room's short side. */
    readonly source: 0.84;
};
export type SoundGuessLayout = {
    /** The "?" card the sound comes from, square, in stage pixels. */
    source: BoardRect;
    /** The answer cards, in `config.answers` order, in stage pixels. */
    cards: BoardRect[];
    cardWidth: number;
    cardHeight: number;
    columns: 1 | 2;
};
/**
 * Where everything of the sound game goes: the cards at the right — a column
 * for two or three, a square for four, a place's card wider — and the sound's
 * "?" card in the room left of them, square, clear of the phone's edges
 * (`insets`) and of the player's buttons on the stage (`controls`, the voice in
 * its corner): round each one it takes the room beside it or above it,
 * whichever holds the bigger card.
 */
export declare function layoutSoundGuess(stageWidth: number, stageHeight: number, config: Pick<SoundGuessConfig, "answers" | "places">, insets?: SceneInsets, controls?: ReadonlyArray<BoardRect>): SoundGuessLayout | null;
export declare const MAP_PLACE_ITEMS: {
    readonly min: 2;
    readonly max: 6;
    readonly decoys: 3;
};
/** A place on the map, in percent of it: the box of the picture that belongs there. */
export type MapPlaceSpot = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** The id of the item that belongs here; null for a place nobody's. */
    item: string | null;
};
export type MapPlaceItem = {
    id: string;
    image: string;
    /** The spot it belongs on. */
    spot: string;
};
export type MapPlaceConfig = {
    spots: MapPlaceSpot[];
    /** The cards, in the order they wait in the tray (mixed once here). Empty when the game is none. */
    items: MapPlaceItem[];
    board: {
        width: number;
        height: number;
    } | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    imageUris: string[];
};
/**
 * The game as the players draw it. `placements` are what the author put on
 * the map, in percent of it: a picture on its own place, or a point with no
 * picture — a place nobody's (three at most). Two to six pictures.
 */
export declare function normalizeMapPlaceConfig(config: Record<string, unknown>): MapPlaceConfig;
export type MapPlaceDropResult = 
/** The card is put already, the spot is taken, or there is no spot: the card only goes back. */
{
    type: "ignored";
}
/** Its own place; `complete` when it was the last card. */
 | {
    type: "right";
    complete: boolean;
}
/** Another place: a mistake, and the card goes back. */
 | {
    type: "wrong";
};
/**
 * What putting the card `itemId` on the spot `spotId` does, `placed` the ids
 * of the cards put so far. A spot taken already takes nothing.
 */
export declare function resolveMapPlaceDrop(config: Pick<MapPlaceConfig, "spots" | "items">, placed: readonly string[], itemId: string, spotId: string | null): MapPlaceDropResult;
/** Proportions of the map game. */
export declare const MAP_PLACE_LAYOUT: {
    /** The tray of cards: of the free width (a column) or height (a row), within these in px. */
    readonly trayShare: 0.24;
    readonly minCard: 56;
    readonly maxCard: 112;
    /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
    readonly sheetRim: 6;
    /** A pin: this share of its place's shorter side, within these in px. */
    readonly pinShare: 0.5;
    readonly minPin: 30;
    readonly maxPin: 46;
    /** A drop counts this far round a pin's middle at least, in px. */
    readonly minHit: 48;
};
export type MapPlaceLayout = {
    /** The map, whole and never cropped. */
    sheet: BoardRect;
    /** Each spot's box on the stage — where its picture stands once put — and its pin, in `spots` order. */
    spots: Array<BoardRect & {
        id: string;
        pin: BoardRect;
    }>;
    /** The tray, and a card a picture in `items` order. */
    tray: BoardRect;
    cards: Array<BoardRect & {
        id: string;
    }>;
};
/**
 * Where everything of the map game goes: the tray of cards at the right of the
 * map on a wide stage, over it on a tall one — one line of cards or two — and
 * the map as big as the rest lets it be. Inside the stage less `insets`.
 */
export declare function layoutMapPlace(stageWidth: number, stageHeight: number, config: Pick<MapPlaceConfig, "spots" | "items" | "board">, insets?: SceneInsets): MapPlaceLayout | null;
/**
 * The spot a card let go at (`x`, `y`, on the stage) lands on: the one whose
 * pin's middle is nearest, within its place's box grown to `minHit`; null over
 * nothing.
 */
export declare function mapPlaceSpotAt(layout: Pick<MapPlaceLayout, "spots">, x: number, y: number): string | null;
export declare const STORY_SCENE_PIECES: {
    readonly min: 1;
    readonly max: 6;
};
export type StoryAction = "tap" | "drag" | "listen" | "choose";
/** A thing to choose among, and what is told once it is chosen. */
export type StoryChoice = {
    thing: string;
    /** The reply, in the language the game is played in, and its recording. */
    text: string;
    voice: string | null;
};
/** A thing on the scene, in percent of it; null `image` for a point of the scene itself. */
export type StorySceneThing = {
    id: string;
    image: string | null;
    x: number;
    y: number;
    width: number;
    height: number;
};
export type StoryScenePiece = {
    id: string;
    /** What Tsitsina says, in the language the game is played in. */
    text: string;
    /** Its recording, or null when none was made. */
    voice: string | null;
    action: StoryAction;
    /** tap: the thing to tap; drag: the thing to carry. */
    thing: string | null;
    /** drag: where it goes. */
    place: string | null;
    /** choose: two or three things, each with its reply. Empty otherwise. */
    choices: StoryChoice[];
};
export type StorySceneConfig = {
    things: StorySceneThing[];
    /** Empty when the game is none. */
    pieces: StoryScenePiece[];
    board: {
        width: number;
        height: number;
    } | null;
    bg_image: string | null;
    /** A story is never timed. */
    time_limit: null;
    lives: number;
    imageUris: string[];
    /** The pieces' recordings: fetched with the pictures, before the scene opens. */
    voiceUris: string[];
};
/**
 * The game as the players draw it. `placements` are the things on the scene,
 * in percent of it — pictures, or points of the scene (only ever a place).
 * `pieces` are { text, voice, action, thing, place }, `thing` and `place`
 * counted from 0 among the placements. A tap needs a thing; a carry a thing
 * with a picture and another place; a piece whose action cannot be done is
 * only listened to.
 */
export declare function normalizeStorySceneConfig(config: Record<string, unknown>): StorySceneConfig;
export type StorySceneStepResult = 
/** Not this piece's thing, or not its way: nothing happens but the way being shown again. */
{
    type: "ignored";
}
/** Done: the story goes on; `complete` when it was the last piece. */
 | {
    type: "done";
    complete: boolean;
}
/** choose: this one is chosen — its reply is told, then the go-on button goes on. */
 | {
    type: "chosen";
    choice: StoryChoice;
};
/**
 * What the child's step does at the piece `index`: a tap on `thingId`, a
 * carry of `thingId` let go on `placeId`, or the go-on button (`thingId`
 * null) of a piece only listened to. A piece to choose in takes a tap on one
 * of its things (`chosen`), and then — `chosen` passed back — the go-on button.
 */
export declare function resolveStorySceneStep(config: Pick<StorySceneConfig, "pieces">, index: number, step: {
    kind: "tap" | "next";
    thingId?: string | null;
} | {
    kind: "drop";
    thingId: string;
    placeId: string | null;
}, chosen?: string | null): StorySceneStepResult;
/** Proportions of the story scene. */
export declare const STORY_SCENE_LAYOUT: {
    /** The caption under the scene: of the free height, within these in px. */
    readonly captionShare: 0.2;
    readonly minCaption: 56;
    readonly maxCaption: 110;
    /** Its writing: no bigger than this, and under `minLine` it is not shown — the voice tells it. */
    readonly maxLine: 34;
    readonly minLine: 17;
    /** The go-on button at the caption's right, as tall as the caption. */
    readonly nextShare: 1;
    /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
    readonly sheetRim: 6;
    /** A carry lands on a place this far round its middle at least, in px; a tap too. */
    readonly minHit: 52;
    /**
     * Beside the scene, on a wide stage: the column of the caption and its button, a share of the
     * width within these px. Chosen when it leaves the scene bigger than a band under it does
     * (owner, 2026-10-25: the scene was small, blurred room all round it).
     */
    readonly sideShare: 0.23;
    readonly minSide: 170;
    readonly maxSide: 330;
    /** The column takes the width the scene leaves, up to this share: no empty sides beside the two. */
    readonly maxSideShare: 0.4;
    /** The button under a side caption, a share of the height within these px. */
    readonly sideNextShare: 0.24;
    readonly minNext: 56;
    readonly maxNext: 96;
    /**
     * Every thing drawn up to this much bigger round its own middle, inside the scene and never
     * nearer another than `thingGap` px (owner, 2026-10-25: bigger, and things must not touch).
     */
    readonly thingGrow: 1.3;
    readonly thingGap: 8;
};
export type StorySceneLayout = {
    /** The scene, whole and never cropped. */
    sheet: BoardRect;
    /** Each thing on the stage, in `things` order. */
    things: BoardRect[];
    /** The caption and its writing (empty when the piece is too long to show: the voice tells it). */
    caption: BoardRect;
    lines: TextLineBox[];
    /** The go-on button of a piece only listened to. */
    next: BoardRect;
};
/** Tsitsina's own picture in the library (`tsitsina-happy.webp`…): the player's corner shows her. */
export declare function isTsitsinaPicture(uri: string | null): boolean;
/**
 * Where everything of the piece `index` goes: the scene as big as it can be
 * over a caption band, the go-on button at the band's right. The band is the
 * same for every piece, so the scene never moves as the story goes on.
 */
export declare function layoutStoryScene(stageWidth: number, stageHeight: number, config: Pick<StorySceneConfig, "things" | "pieces" | "board">, index: number, insets?: SceneInsets, 
/** What the caption says, when not the piece's own words: a choice's reply. */
told?: string): StorySceneLayout | null;
/** The thing whose box, grown to a fingertip, holds (`x`, `y`) on the stage — the nearest middle of several; null over none. */
export declare function storySceneThingAt(layout: Pick<StorySceneLayout, "things">, things: readonly StorySceneThing[], x: number, y: number): string | null;
export declare const HIDDEN_LIGHT_QUESTIONS: {
    readonly min: 1;
    readonly max: 5;
};
export declare const HIDDEN_LIGHT_ANSWERS: {
    readonly min: 2;
    readonly max: 3;
};
export type HiddenLightQuestion = {
    id: string;
    /** The question as the child reads it. */
    question: string;
    /** Its own clip, said as it is asked; null with none. */
    voice: string | null;
    /** Shuffled once here: the light is not always under the first card. */
    answers: TextChoiceOption[];
    correctId: string;
};
export type HiddenLightConfig = {
    /** In the order they are asked: one light under each. */
    questions: HiddenLightQuestion[];
    /** The picture of a light; null draws Tsitsina's light in code. */
    light: string | null;
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background and the light: preload before the clock. */
    imageUris: string[];
};
/**
 * The game as the players draw it. A question with no text, no right answer or
 * fewer than two answers is dropped; of several marked right only the first is
 * kept right. No more than `HIDDEN_LIGHT_QUESTIONS.max` questions and
 * `HIDDEN_LIGHT_ANSWERS.max` answers to each, the right one always among them.
 */
export declare function normalizeHiddenLightConfig(game: AuthoredGame, config: Record<string, unknown>): HiddenLightConfig;
export type HiddenLightTapResult = 
/** A card already crossed out, one of another question, or a question already answered. */
{
    type: "ignored";
}
/** The light was under it; `complete` when it was the last question. */
 | {
    type: "found";
    complete: boolean;
}
/** Nothing under it: crossed out, and a life is lost. */
 | {
    type: "empty";
};
/**
 * What a tap on a card does: the whole play rule, so both players follow it tap
 * for tap. `step` is the question asked now, `crossed` its empty cards so far.
 */
export declare function resolveHiddenLightTap(config: Pick<HiddenLightConfig, "questions">, step: number, crossed: readonly string[], answerId: string): HiddenLightTapResult;
export declare const HIDDEN_LIGHT_LAYOUT: {
    /** The row of lights found, along the top: its height as a share of the stage's, within these px. */
    readonly rowShare: 0.13;
    readonly rowMin: 30;
    readonly rowMax: 56;
    /** Room between the row and the question. */
    readonly gap: 8;
    /** A light found in the row, as a share of the row's height. */
    readonly slot: 0.84;
    /** The light lifted from under a card, as a share of the card's shorter side. */
    readonly revealed: 0.72;
};
export type HiddenLightLayout = {
    /** The row of lights along the top, and a place in it for every question's light, in order. */
    row: BoardRect;
    slots: BoardRect[];
    /** The question asked now and its cards: the text game's own layout, under the row. */
    step: TextChoiceLayout;
};
/**
 * Where everything of a hidden light goes on its stage: the row of lights found
 * along the top, and under it the question asked now with its cards, laid out
 * as a text question (`layoutTextChoice`) — the background covering the whole
 * stage, everything inside it less `insets`.
 */
export declare function layoutHiddenLight(stageWidth: number, stageHeight: number, config: Pick<HiddenLightConfig, "questions">, step: number, insets?: SceneInsets): HiddenLightLayout | null;
export type SoundMatchMode = "first_sound" | "rhyme";
/** Cards on the stage: at least one right and two that are not. */
export declare const SOUND_MATCH_ANSWERS: {
    readonly min: 3;
    readonly max: 6;
};
export declare const SOUND_MATCH_RIGHT: {
    readonly min: 1;
    readonly max: 3;
};
export type SoundMatchOption = {
    id: string;
    image: string;
    /** What the child calls the picture, in the game's language: read by a screen reader, said by `voice`. */
    name: string;
    /**
     * That name said aloud as the card is tapped (owner, 2026-11-06: the child
     * hears the word it chose); null while the word has no clip.
     */
    voice: string | null;
    isCorrect: boolean;
};
export type SoundMatchConfig = {
    mode: SoundMatchMode;
    /** The word the voice compares with, in the game's language; for the screen reader alone. */
    word: string;
    /** A picture of that word, standing apart from the answers; null when it is only heard. */
    wordImage: string | null;
    /** Shuffled once here: the right ones are not always the first cards. */
    answers: SoundMatchOption[];
    correctOptionIds: string[];
    bg_image: string | null;
    time_limit: number | null;
    lives: number;
    /** The background, the word's picture and every card: preload before the clock. */
    imageUris: string[];
    /** The cards' names said aloud: fetched with the pictures, so a word starts as its card is tapped. */
    voiceUris: string[];
};
/**
 * The game as the players draw it, in the language the server chose. A card
 * with no picture is dropped; no more than `SOUND_MATCH_RIGHT.max` right ones
 * and `SOUND_MATCH_ANSWERS.max` cards are kept, the right ones first, so a
 * game never loses its answer to the limit.
 */
export declare function normalizeSoundMatchConfig(game: AuthoredGame, config: Record<string, unknown>): SoundMatchConfig;
export type SoundMatchTapResult = 
/** A card already found or already crossed out, or one the game does not have. */
{
    type: "ignored";
}
/** A right card; `complete` when it was the last one to find. */
 | {
    type: "right";
    complete: boolean;
}
/** A card whose name does not sound so: it is crossed out, and a life is lost. */
 | {
    type: "wrong";
};
/**
 * What a tap on a card does: the whole play rule, so both players follow it
 * tap for tap. `found` are the right cards tapped so far, `crossed` the wrong
 * ones. The game is passed once every right card is found.
 */
export declare function resolveSoundMatchTap(config: Pick<SoundMatchConfig, "answers" | "correctOptionIds">, found: readonly string[], crossed: readonly string[], optionId: string): SoundMatchTapResult;
export declare const SOUND_MATCH_LAYOUT: {
    /** The word's picture is this much bigger than a card: it is what the cards are held against. */
    readonly wordScale: 1.25;
    /** A card never grows past this, in px, however big the stage. */
    readonly maxCard: 230;
    /** Between cards, as a share of a card's side, within these px. */
    readonly cardGapShare: 0.1;
    readonly minCardGap: 10;
    readonly maxCardGap: 20;
};
export type SoundMatchLayout = {
    /** The word's picture, apart from the cards; null when the game has none. */
    word: BoardRect | null;
    /** In `answers` order. Every card is a square of one size. */
    cards: Array<BoardRect & {
        id: string;
    }>;
};
/**
 * Where the word's picture and the cards go on the stage. The background covers
 * the whole stage; the word's picture and the cards are two safe areas a gap
 * apart, inside the stage less `insets` and an edge margin. The picture stands
 * at the left of the cards or above them, and the cards in however many
 * columns — whichever makes them biggest; of two as big, fewer rows. Everything
 * is centred in the room left over.
 */
export declare function layoutSoundMatch(stageWidth: number, stageHeight: number, config: Pick<SoundMatchConfig, "answers" | "wordImage">, insets?: SceneInsets): SoundMatchLayout | null;
/**
 * What every game reports with its result, on both platforms.
 *
 * `hadMistake` is the one key the backend reads: a passed game with it set
 * loses the first-attempt bonus and is not "perfect". The rule is the same
 * for every game — it is true once the game has given the child wrong
 * feedback (a life lost, a wrong flash, the `incorrect` sound) before the
 * pass. A memory pair that did not match, a wrong catch, a piece dropped on
 * the wrong cell: all mistakes. `timeLeft` is the countdown at the moment of
 * the result, `null` for untimed games.
 */
export type BaseGameMetrics = {
    hadMistake: boolean;
    timeLeft: number | null;
};
export type AnswerChoiceMetrics = BaseGameMetrics & {
    selectionMode: "single" | "multiple";
    selectedOptionIds: string[];
    correctOptionIds: string[];
    totalOptions: number;
    livesRemaining: number;
};
export type CatchCorrectMetrics = BaseGameMetrics & {
    score: number;
    target: number;
    livesRemaining: number;
};
export type ConnectPairsMetrics = BaseGameMetrics & {
    connectedPairs: number;
    totalPairs: number;
    mismatches: number;
    livesRemaining: number;
};
export type CountPickMetrics = BaseGameMetrics & {
    count: number;
};
export type DragDropMatchMetrics = BaseGameMetrics & {
    placedCount: number;
    totalZones: number;
};
export type ImageOrderMetrics = BaseGameMetrics & {
    placements: Array<string | null>;
    filledSlots: number;
    totalItems: number;
    showExample: number;
    livesRemaining: number;
};
export type MathEquationMetrics = BaseGameMetrics & {
    /** Places the example left to fill, and how many were filled. */
    blanks: number;
    filled: number;
    livesRemaining: number;
};
export type WordBuildMetrics = BaseGameMetrics & {
    /** Letters the word has, and how many of them stand in it. */
    letters: number;
    placed: number;
    livesRemaining: number;
};
export type ReadingTextMetrics = BaseGameMetrics & {
    /** Questions the game asks, and how many of them were answered. */
    questions: number;
    answered: number;
    livesRemaining: number;
};
export type LabelDiagramMetrics = BaseGameMetrics & {
    /** Parts the scene asks to name, and how many of them have their name. */
    parts: number;
    named: number;
    livesRemaining: number;
};
export type MathInputMetrics = BaseGameMetrics & {
    /** How many times the tick was pressed with a number typed. */
    attempts: number;
    livesRemaining: number;
};
export type WordProblemMetrics = BaseGameMetrics & {
    /** How many times the tick was pressed with a number typed. */
    attempts: number;
    livesRemaining: number;
};
export type MoneyPayMetrics = BaseGameMetrics & {
    /** The sum to make, in tetri, and how many pieces made it. */
    target: number;
    piecesUsed: number;
    /** Pieces that would have taken the counter past the sum. */
    overs: number;
    livesRemaining: number;
};
export type ClockSetMetrics = BaseGameMetrics & {
    mode: "set" | "read";
    /** How many times a time was given: the tick pressed, or a card tapped. */
    attempts: number;
    livesRemaining: number;
};
export type FractionPickMetrics = BaseGameMetrics & {
    mode: "shade" | "pick";
    /** How many times an answer was given: the tick pressed, or a shape tapped. */
    attempts: number;
    livesRemaining: number;
};
export type SentenceBuildMetrics = BaseGameMetrics & {
    /** Words the sentence has, and how many of them stand in it. */
    words: number;
    placed: number;
    livesRemaining: number;
};
export type SyllableBuildMetrics = BaseGameMetrics & {
    /** Syllables the word has, and how many of them stand in it. */
    syllables: number;
    placed: number;
    livesRemaining: number;
};
export type WordDictationMetrics = BaseGameMetrics & {
    /** Letters the word has; how many times the tick was pressed with every cell filled. */
    letters: number;
    attempts: number;
    livesRemaining: number;
};
export type LetterTraceMetrics = BaseGameMetrics & {
    /** Letters and strokes the game has; rounds traced to their end; times the finger left the line. */
    letters: number;
    strokes: number;
    rounds: number;
    offLine: number;
};
export type TextOrderMetrics = BaseGameMetrics & {
    /** Strips the game has, and how many stand in place (the example among them). */
    strips: number;
    placed: number;
    livesRemaining: number;
};
export type TextFindMetrics = BaseGameMetrics & {
    /** Things the text has to find, and how many are found (the example among them). */
    targets: number;
    found: number;
    livesRemaining: number;
};
export type PunctuationMetrics = BaseGameMetrics & {
    /** Marks the text has to put, and how many stand (the example among them). */
    marks: number;
    placed: number;
    livesRemaining: number;
};
export type CrosswordMetrics = BaseGameMetrics & {
    /** Rows (words) the crossword has, how many are solved, and how many full rows were checked. */
    words: number;
    solved: number;
    attempts: number;
    livesRemaining: number;
};
export type WordFormMetrics = BaseGameMetrics & {
    /** Sentences the game has, how many are written right, and how many forms the tick checked. */
    sentences: number;
    solved: number;
    attempts: number;
    livesRemaining: number;
};
export type TableFillMetrics = BaseGameMetrics & {
    /** Cells the table has to fill, and how many are filled. */
    cells: number;
    filled: number;
    livesRemaining: number;
};
export type TextGapsMetrics = BaseGameMetrics & {
    /** Gaps the game has, and how many are filled (the example among them). */
    gaps: number;
    filled: number;
    livesRemaining: number;
};
export type WordSortMetrics = BaseGameMetrics & {
    /** Words the game has, and how many of them were put away. */
    words: number;
    sorted: number;
    livesRemaining: number;
};
export type NumberLineMetrics = BaseGameMetrics & {
    /** How many ticks were tapped before the right one, and with it. */
    attempts: number;
    livesRemaining: number;
};
export type TrueFalseMetrics = BaseGameMetrics & {
    /** Statements in the series, and how many were answered right. */
    statements: number;
    right: number;
    livesRemaining: number;
};
export type GridRouteMetrics = BaseGameMetrics & {
    mode: "steer" | "follow";
    /** Steer: the moves made, and the fewest there could be. Follow: the squares tapped. */
    moves: number;
    shortest: number;
    livesRemaining: number;
};
export type ChartReadMetrics = BaseGameMetrics & {
    style: "bars" | "pictures";
    /** Questions asked, and how many were answered right at the first tap. */
    questions: number;
    firstTry: number;
    livesRemaining: number;
};
export type FindInSceneMetrics = BaseGameMetrics & {
    /** How many there were to find, how many were found, and the taps on nothing. */
    targets: number;
    found: number;
    misses: number;
    livesRemaining: number;
};
export type SpotDifferenceMetrics = BaseGameMetrics & {
    /** How many differences there were, how many were found, and the taps on none. */
    differences: number;
    found: number;
    misses: number;
    livesRemaining: number;
};
export type PeekRevealMetrics = BaseGameMetrics & {
    /** The tiles, how many were open when the right card was tapped (all of them on a fail), and the wrong cards. */
    tiles: number;
    opened: number;
    wrong: number;
    livesRemaining: number;
};
export type ClueGuessMetrics = BaseGameMetrics & {
    /** The cards and the clues, the clues done, the cards taken away and the ones tapped that still fitted. */
    cards: number;
    clues: number;
    cluesDone: number;
    removed: number;
    wrong: number;
    livesRemaining: number;
};
export type SoundGuessMetrics = BaseGameMetrics & {
    /** The cards, the wrong ones tapped, and how many times the sound was played. */
    cards: number;
    wrong: number;
    plays: number;
    livesRemaining: number;
};
export type MapPlaceMetrics = BaseGameMetrics & {
    /** Cards to put, how many were put, and those put on another place. */
    items: number;
    placed: number;
    wrong: number;
    livesRemaining: number;
};
export type StorySceneMetrics = BaseGameMetrics & {
    /** Pieces told, and taps that did nothing (never a mistake). */
    pieces: number;
    strayTaps: number;
};
export type HiddenLightMetrics = BaseGameMetrics & {
    /** Questions asked, lights found, and how many on the first card tapped. */
    questions: number;
    lights: number;
    firstTry: number;
    livesRemaining: number;
};
export type SoundMatchMetrics = BaseGameMetrics & {
    /** Right cards the game has, and how many of them were found. */
    correct: number;
    found: number;
    totalOptions: number;
    livesRemaining: number;
};
export type TextChoiceMetrics = BaseGameMetrics & {
    /** Right answers the game has, and how many of them were found. */
    correct: number;
    found: number;
    totalOptions: number;
    livesRemaining: number;
};
export type JigsawMetrics = BaseGameMetrics & {
    pieces: number;
    tries: number;
};
export type MemoryCardsMetrics = BaseGameMetrics & {
    moves: number;
    matchedCount: number;
    maxMoves: number | null;
};
export type PatternNextMetrics = BaseGameMetrics & {
    patternLength: number;
    sequenceLength: number;
};
export type SelectOptionMetrics = BaseGameMetrics & {
    selectedOptionId: string | null;
    correctOptionIds: string[];
    livesRemaining: number;
};
export type ShadowMatchMetrics = BaseGameMetrics & {
    score: number;
    totalItems: number;
    livesRemaining: number;
};
export type SizeOrderMetrics = BaseGameMetrics & {
    moves: number;
    steps: number;
};
export type SortBinsMetrics = BaseGameMetrics & {
    sorted: number;
    total: number;
};
export type SvgAssembleMetrics = BaseGameMetrics & {
    selectedOptionId: string | null;
    livesRemaining: number;
};
/** Every kind a renderer must implement. `generic` is the fallback, not a game. */
export type PlayableGameKind = Exclude<RuntimeGameKind, "generic">;
/**
 * Kind → the camelCase key used in `GAME_TIMINGS`. Adding a kind to
 * `RuntimeGameKind` without adding it here is a compile error, and so is a
 * `GAME_TIMINGS` or `GameMetricsByKind` entry that goes missing — that is the
 * point: a new game cannot ship without its timings and its metrics shape.
 */
export declare const GAME_KIND_KEYS: {
    readonly "answer-choice": "answerChoice";
    readonly "catch-correct": "catchCorrect";
    readonly "connect-pairs": "connectPairs";
    readonly "count-pick": "countPick";
    readonly "drag-drop-match": "dragDropMatch";
    readonly images_order: "imagesOrder";
    readonly jigsaw: "jigsaw";
    readonly "math-equation": "mathEquation";
    readonly "text-choice": "textChoice";
    readonly "math-input": "mathInput";
    readonly "word-build": "wordBuild";
    readonly "label-diagram": "labelDiagram";
    readonly "reading-text": "readingText";
    readonly "word-problem": "wordProblem";
    readonly "money-pay": "moneyPay";
    readonly "clock-set": "clockSet";
    readonly "fraction-pick": "fractionPick";
    readonly "sentence-build": "sentenceBuild";
    readonly "syllable-build": "syllableBuild";
    readonly "word-dictation": "wordDictation";
    readonly "letter-trace": "letterTrace";
    readonly "text-order": "textOrder";
    readonly "text-gaps": "textGaps";
    readonly "text-find": "textFind";
    readonly punctuation: "punctuation";
    readonly "table-fill": "tableFill";
    readonly crossword: "crossword";
    readonly "word-form": "wordForm";
    readonly "word-sort": "wordSort";
    readonly "number-line": "numberLine";
    readonly "true-false": "trueFalse";
    readonly "grid-route": "gridRoute";
    readonly "chart-read": "chartRead";
    readonly "find-in-scene": "findInScene";
    readonly "spot-difference": "spotDifference";
    readonly "peek-reveal": "peekReveal";
    readonly "clue-guess": "clueGuess";
    readonly "sound-guess": "soundGuess";
    readonly "map-place": "mapPlace";
    readonly "story-scene": "storyScene";
    readonly "hidden-light": "hiddenLight";
    readonly "sound-match": "soundMatch";
    readonly "memory-cards": "memoryCards";
    readonly "pattern-next": "patternNext";
    readonly "select-option": "selectOption";
    readonly "shadow-match": "shadowMatch";
    readonly "size-order": "sizeOrder";
    readonly "sort-bins": "sortBins";
    readonly "svg-assemble": "svgAssemble";
};
export type GameTimingKey = (typeof GAME_KIND_KEYS)[PlayableGameKind];
/** The same timings, addressable by kind. Exhaustive by construction. */
export declare const GAME_TIMINGS_BY_KIND: {
    [K in PlayableGameKind]: (typeof GAME_TIMINGS)[(typeof GAME_KIND_KEYS)[K]];
};
/**
 * How a child answers in a game: by picking one of the answers shown — a
 * card, a key, a part of a picture — where a tap is the answer on the spot
 * and nothing goes anywhere; by tapping a thing that then goes to a place (a
 * letter to its slot, a coin to the purse) or joins another, which a child may
 * try to do by carrying; or by carrying it somewhere.
 */
export type GameGesture = "pick" | "tap" | "drag";
/** The gestures the hand of the hint shows. */
export type HintGesture = Exclude<GameGesture, "pick">;
/**
 * How each game is played. A game that can be played both ways (carry a card
 * to its place, or tap the card and then the place) is shown carried: a tap on
 * the card alone looks as if nothing happened. Exhaustive by construction,
 * like the timings.
 */
export declare const GAME_GESTURES: {
    readonly "answer-choice": "pick";
    readonly "catch-correct": "pick";
    readonly "connect-pairs": "tap";
    readonly "count-pick": "pick";
    readonly "drag-drop-match": "drag";
    readonly images_order: "tap";
    readonly jigsaw: "drag";
    readonly "math-equation": "tap";
    readonly "text-choice": "pick";
    readonly "math-input": "pick";
    readonly "word-build": "tap";
    readonly "label-diagram": "tap";
    readonly "reading-text": "pick";
    readonly "word-problem": "pick";
    readonly "money-pay": "tap";
    readonly "clock-set": "tap";
    readonly "fraction-pick": "pick";
    readonly "sentence-build": "tap";
    readonly "syllable-build": "tap";
    readonly "word-dictation": "pick";
    readonly "letter-trace": "drag";
    readonly "text-order": "tap";
    readonly "text-gaps": "tap";
    readonly "text-find": "pick";
    readonly punctuation: "tap";
    readonly "table-fill": "tap";
    readonly crossword: "pick";
    readonly "word-form": "pick";
    readonly "word-sort": "tap";
    readonly "number-line": "tap";
    readonly "true-false": "pick";
    readonly "grid-route": "tap";
    readonly "chart-read": "pick";
    readonly "find-in-scene": "pick";
    readonly "spot-difference": "pick";
    readonly "peek-reveal": "pick";
    readonly "clue-guess": "pick";
    readonly "sound-guess": "pick";
    readonly "map-place": "drag";
    readonly "story-scene": "tap";
    readonly "hidden-light": "pick";
    readonly "sound-match": "pick";
    readonly "memory-cards": "pick";
    readonly "pattern-next": "pick";
    readonly "select-option": "pick";
    readonly "shadow-match": "drag";
    readonly "size-order": "drag";
    readonly "sort-bins": "drag";
    readonly "svg-assemble": "tap";
};
/**
 * What the hand of the hint shows in a game, or nothing: where the child only
 * picks one of the answers shown there is nothing else to do but tap, and a
 * hand over the cards says nothing a child does not know (owner, 2026-11-03).
 */
export declare function gestureHintOf(kind: PlayableGameKind): HintGesture | null;
/**
 * The hint itself: a hand that shows the gesture and never the answer. It
 * waits `delayMs` after the game is ready — a child who is already playing
 * never sees it — leaves at the first touch, and comes back when the child
 * has done nothing for `idleMs`. Tapping, it visits the things that can be
 * tapped in turn, a beat on each, with no favourite among them. Carrying, it
 * lifts one thing and takes it only `dragReach` of the way towards the
 * middle of where things go, so it never arrives at a place.
 */
export declare const GESTURE_HINT: {
    readonly delayMs: 2500;
    readonly idleMs: 8000;
    readonly tapBeatMs: 1100;
    readonly dragBeatMs: 2200;
    readonly dragReach: 0.55;
    readonly tapStops: 4;
};
/**
 * Which of `count` things the tapping hand visits on its `round`-th time
 * round. All of them where they are few; where they are many, `tapStops` of
 * them spread from the first to the last, a different set each round — so in
 * the end every one is visited and none is ever left out for good.
 */
export declare function gestureHintTapStops(count: number, round?: number): number[];
/**
 * Where the carrying hand lets go: `dragReach` of the way from the thing it
 * lifted towards the middle of where things go.
 */
export declare function gestureHintDragEnd(from: {
    x: number;
    y: number;
}, towards: {
    x: number;
    y: number;
}): {
    x: number;
    y: number;
};
/** Kind → what its result carries. Every entry extends `BaseGameMetrics`. */
export type GameMetricsByKind = {
    "answer-choice": AnswerChoiceMetrics;
    "catch-correct": CatchCorrectMetrics;
    "connect-pairs": ConnectPairsMetrics;
    "count-pick": CountPickMetrics;
    "drag-drop-match": DragDropMatchMetrics;
    images_order: ImageOrderMetrics;
    jigsaw: JigsawMetrics;
    "math-equation": MathEquationMetrics;
    "text-choice": TextChoiceMetrics;
    "math-input": MathInputMetrics;
    "word-build": WordBuildMetrics;
    "label-diagram": LabelDiagramMetrics;
    "reading-text": ReadingTextMetrics;
    "word-problem": WordProblemMetrics;
    "money-pay": MoneyPayMetrics;
    "clock-set": ClockSetMetrics;
    "fraction-pick": FractionPickMetrics;
    "sentence-build": SentenceBuildMetrics;
    "syllable-build": SyllableBuildMetrics;
    "word-dictation": WordDictationMetrics;
    "letter-trace": LetterTraceMetrics;
    "text-order": TextOrderMetrics;
    "text-gaps": TextGapsMetrics;
    "text-find": TextFindMetrics;
    punctuation: PunctuationMetrics;
    "table-fill": TableFillMetrics;
    crossword: CrosswordMetrics;
    "word-form": WordFormMetrics;
    "word-sort": WordSortMetrics;
    "number-line": NumberLineMetrics;
    "true-false": TrueFalseMetrics;
    "grid-route": GridRouteMetrics;
    "chart-read": ChartReadMetrics;
    "find-in-scene": FindInSceneMetrics;
    "spot-difference": SpotDifferenceMetrics;
    "peek-reveal": PeekRevealMetrics;
    "clue-guess": ClueGuessMetrics;
    "sound-guess": SoundGuessMetrics;
    "map-place": MapPlaceMetrics;
    "story-scene": StorySceneMetrics;
    "hidden-light": HiddenLightMetrics;
    "sound-match": SoundMatchMetrics;
    "memory-cards": MemoryCardsMetrics;
    "pattern-next": PatternNextMetrics;
    "select-option": SelectOptionMetrics;
    "shadow-match": ShadowMatchMetrics;
    "size-order": SizeOrderMetrics;
    "sort-bins": SortBinsMetrics;
    "svg-assemble": SvgAssembleMetrics;
};
type AssertMetricsComplete<T extends Record<PlayableGameKind, BaseGameMetrics>> = T;
export type GameMetricsRegistryCheck = AssertMetricsComplete<GameMetricsByKind>;
/** The result a game hands the player. Same shape on both platforms. */
export type GameOutcome<K extends PlayableGameKind = PlayableGameKind> = {
    status: "passed";
    reason: "success";
    metrics: GameMetricsByKind[K];
} | {
    status: "failed";
    reason: GameFailureReason;
    metrics: GameMetricsByKind[K];
};
export * from "./theme.js";
export * from "./letters.js";
export * from "./letterStrokes.js";
export * from "./coloring.js";
export * from "./coloringWorld.js";
export * from "./coloringSteps.js";
export * from "./coloringTrace.js";
export * as panorama from "./panorama.js";
