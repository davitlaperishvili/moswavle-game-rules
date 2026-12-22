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

import { OUTLINE_EM, glyphShape, layoutTextLine, textCharAdvance } from "./letters.js";
import { LETTER_STROKES } from "./letterStrokes.js";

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

export type RuntimeGameKind =
  | "catch-correct"
  | "shadow-match"
  | "memory-cards"
  | "images_order"
  | "drag-drop-match"
  | "select-option"
  | "answer-choice"
  | "svg-assemble"
  | "jigsaw"
  | "count-pick"
  | "pattern-next"
  | "sort-bins"
  | "size-order"
  | "connect-pairs"
  | "math-equation"
  | "text-choice"
  | "math-input"
  | "word-build"
  | "label-diagram"
  | "reading-text"
  | "word-problem"
  | "money-pay"
  | "clock-set"
  | "fraction-pick"
  | "sentence-build"
  | "syllable-build"
  | "word-dictation"
  | "letter-trace"
  | "text-order"
  | "text-gaps"
  | "text-find"
  | "punctuation"
  | "table-fill"
  | "crossword"
  | "word-form"
  | "word-sort"
  | "number-line"
  | "true-false"
  | "grid-route"
  | "chart-read"
  | "find-in-scene"
  | "spot-difference"
  | "peek-reveal"
  | "clue-guess"
  | "sound-guess"
  | "map-place"
  | "story-scene"
  | "hidden-light"
  | "sound-match"
  | "generic";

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
  board: { width: number; height: number } | null;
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
export type MathEquationGlyph =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | MathEquationSign
  | "?";

/** One place in the example, left to right: a number or a sign, shown or left for the child to fill. */
export type MathEquationTerm =
  | {
      id: string;
      kind: "number";
      value: number;
      /** Drawn as `value` copies of this picture (three cows) instead of digits. */
      image: string | null;
      missing: boolean;
    }
  | { id: string; kind: "sign"; value: MathEquationSign; missing: boolean };

/** An answer card: a number (in digits, or as that many copies of a picture) or a sign. */
export type MathEquationCard =
  | { id: string; kind: "number"; value: number; image: string | null }
  | { id: string; kind: "sign"; value: MathEquationSign };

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

const DEFAULT_ANSWER_CHOICE_TIME_LIMIT = 60;
const DEFAULT_SELECT_OPTION_WIDTH = 16;
const DEFAULT_SELECT_OPTION_HEIGHT = 24;

const IMAGE_KEYS = [
  "main_image",
  "question_image",
  "image",
  "hero_image",
  "card_image",
  "illustration",
  "prompt_image",
  "picture",
];

function normalizeAnswerChoiceLayout(value: unknown): AnswerChoiceLayout {
  if (typeof value !== "string") {
    return "stacked";
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (
    [
      "split",
      "side_by_side",
      "sidebyside",
      "two_column",
      "two_columns",
      "image_left",
      "left_image",
      "question_left",
    ].includes(normalized)
  ) {
    return "split";
  }

  return "stacked";
}

function normalizeDragDropZoneStyle(value: unknown): DragDropMatchZoneStyle {
  if (typeof value !== "string") {
    return "card";
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (["outline", "outlined", "ghost", "dashed", "transparent"].includes(normalized)) {
    return "outline";
  }

  if (normalized === "scene") {
    return "scene";
  }

  return "card";
}

function normalizeDragDropPromptType(value: unknown): DragDropMatchPromptType {
  if (typeof value !== "string") {
    return "text";
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (normalized === "image") {
    return "image";
  }

  if (["number", "count", "numeric"].includes(normalized)) {
    return "number";
  }

  return "text";
}

const QUESTION_TEXT_KEYS = [
  "question_text",
  "prompt_text",
  "question",
  "prompt",
  "instruction",
  "instruction_text",
];

const OPTION_COLLECTION_KEYS = [
  "options",
  "choices",
  "answers",
  "cards",
  "items",
  "variants",
  "missing_options",
  "mo_options",
  "answer_options",
];
const OPTION_TEXT_KEYS = ["label", "title", "name", "text", "answer", "value"];
const OPTION_IMAGE_KEYS = [
  "image",
  "image_url",
  "icon",
  "thumbnail",
  "picture",
  "photo",
  "svg",
  "object_image",
  "animal_image",
];
const CORRECT_ANSWER_KEYS = ["correct_answer", "right_answer", "correct_value", "expected"];
const NESTED_CONFIG_KEYS = ["data", "config", "settings", "payload", "game_data"];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  if (trimmed === "" || (!trimmed.startsWith("{") && !trimmed.startsWith("["))) {
    return value;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function extractText(value: unknown): string | null {
  if (typeof value === "string" && value.trim() !== "") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return null;
}

function extractMediaUrl(value: unknown): string | null {
  if (!value) {
    return null;
  }

  if (typeof value === "string") {
    return value.trim() !== "" ? value : null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = extractMediaUrl(item);
      if (nested) {
        return nested;
      }
    }

    return null;
  }

  const candidate = asRecord(value);
  if (!candidate) {
    return null;
  }

  if (candidate.sizes && typeof candidate.sizes === "object") {
    const sizes = candidate.sizes as Record<string, unknown>;
    for (const key of ["large", "medium_large", "medium", "thumbnail"]) {
      const nested = extractMediaUrl(sizes[key]);
      if (nested) {
        return nested;
      }
    }
  }

  for (const key of ["url", "src", "image", "image_url"]) {
    const nested = extractMediaUrl(candidate[key]);
    if (nested) {
      return nested;
    }
  }

  return null;
}

function extractNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function extractBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value === 1 ? true : value === 0 ? false : null;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(normalized)) {
      return true;
    }
    if (["0", "false", "no", "off"].includes(normalized)) {
      return false;
    }
  }

  return null;
}

function extractExampleCount(value: unknown): number | null {
  const numericValue = extractNumber(value);
  if (numericValue !== null) {
    return Math.max(0, Math.floor(numericValue));
  }

  const booleanValue = extractBoolean(value);
  if (booleanValue !== null) {
    return booleanValue ? 1 : 0;
  }

  return null;
}

function normalizeValue(value: string | null): string {
  return value ? value.trim().toLowerCase() : "";
}

function extractMainImage(config: Record<string, unknown>): string | null {
  for (const key of IMAGE_KEYS) {
    const image = extractMediaUrl(config[key]);
    if (image) {
      return image;
    }
  }

  return null;
}

function extractQuestionText(config: Record<string, unknown>): string | null {
  for (const key of QUESTION_TEXT_KEYS) {
    const text = extractText(config[key]);
    if (text) {
      return text;
    }
  }

  return null;
}

function extractOptionsSource(config: Record<string, unknown>): unknown[] {
  for (const key of OPTION_COLLECTION_KEYS) {
    if (Array.isArray(config[key])) {
      return config[key] as unknown[];
    }
  }

  return [];
}

function optionHasCorrectness(option: unknown): boolean {
  const optionRecord = asRecord(option);
  if (!optionRecord) {
    return false;
  }

  return ["correct", "is_correct", "isCorrect"].some((key) => key in optionRecord);
}

function optionHasImage(option: unknown): boolean {
  const optionRecord = asRecord(option);
  if (!optionRecord) {
    return false;
  }

  return OPTION_IMAGE_KEYS.some((key) => Boolean(extractMediaUrl(optionRecord[key])));
}

function normalizeBackground(config: Record<string, unknown>): string | null {
  for (const key of ["bg_image", "background_image", "background", "bg"]) {
    const image = extractMediaUrl(config[key]);
    if (image) {
      return image;
    }
  }

  return null;
}

function clampPercentage(value: number) {
  return Math.min(Math.max(value, 0), 100);
}

function normalizeMemoryFace(value: unknown): MemoryFace | null {
  const directRecord = asRecord(value);

  if (directRecord && (directRecord.type === "image" || directRecord.type === "text")) {
    const resolvedValue =
      directRecord.type === "image"
        ? extractMediaUrl(directRecord.value)
        : extractText(directRecord.value);

    if (resolvedValue) {
      return {
        type: directRecord.type,
        value: resolvedValue,
        // A word is written once; only a picture repeats.
        copies: directRecord.type === "image" ? normalizePictureCopies(directRecord.copies) : 1,
      };
    }
  }

  const image = extractMediaUrl(value);
  if (image) {
    return {
      type: "image",
      value: image,
      copies: 1,
    };
  }

  const text = extractText(value);
  if (text) {
    return {
      type: "text",
      value: text,
      copies: 1,
    };
  }

  return null;
}

/* ---------------------------------------------------------------------------
 * Several copies of one picture on a card
 * ------------------------------------------------------------------------ */

/**
 * The most copies of one picture a card shows. Six is a 3 × 2 grid — still a
 * picture each a child can tell apart and count on a phone; counting further
 * belongs to count_pick, which has a whole scene to spread over.
 */
export const PICTURE_COPIES_MAX = 6;

/**
 * The most copies a falling Catch Correct picture shows. It is counted on the
 * move, at a glance: three is still a shape, four is already a count.
 */
export const CATCH_CORRECT_COPIES_MAX = 3;

/** Share of each copy's cell left empty around it, so neighbours never touch. */
export const PICTURE_COPIES_GAP = 0.12;

/** A copy's box, in fractions of the card it sits in. */
export type PictureCopyBox = { left: number; top: number; width: number; height: number };

/** An authored copy count, whole and within 1…PICTURE_COPIES_MAX; 1 when unset. */
export function normalizePictureCopies(value: unknown): number {
  const count = extractNumber(value);

  if (count === null || !Number.isFinite(count)) {
    return 1;
  }

  return Math.min(PICTURE_COPIES_MAX, Math.max(1, Math.floor(count)));
}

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
export function layoutPictureCopies(count: number, aspect = 1): PictureCopyBox[] {
  const copies = normalizePictureCopies(count);
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;

  if (copies === 1) {
    return [{ left: 0, top: 0, width: 1, height: 1 }];
  }

  // Worked in a box `ratio` wide and 1 high.
  let best = { rows: 1, cell: 0 };

  for (let rows = 1; rows <= copies; rows++) {
    const columns = Math.ceil(copies / rows);

    // A whole row left empty is the same arrangement with a gap in it.
    if (columns * rows - copies >= columns) {
      continue;
    }

    const cell = Math.min(ratio / columns, 1 / rows);

    if (cell > best.cell + 1e-9) {
      best = { rows, cell };
    }
  }

  const { rows, cell } = best;
  const base = Math.floor(copies / rows);
  const fuller = copies % rows;
  const inset = (cell * PICTURE_COPIES_GAP) / 2;
  const top = (1 - rows * cell) / 2;
  const boxes: PictureCopyBox[] = [];

  for (let row = 0; row < rows; row++) {
    const inRow = base + (row >= rows - fuller ? 1 : 0);
    const left = (ratio - inRow * cell) / 2;

    for (let column = 0; column < inRow; column++) {
      boxes.push({
        left: (left + column * cell + inset) / ratio,
        top: top + row * cell + inset,
        width: (cell - 2 * inset) / ratio,
        height: cell - 2 * inset,
      });
    }
  }

  return boxes;
}

export function getRuntimeConfig(config: Record<string, unknown>): Record<string, unknown> {
  const parsedConfig = parseMaybeJson(config);
  const rootConfig = asRecord(parsedConfig) ?? config;

  for (const key of NESTED_CONFIG_KEYS) {
    const nested = parseMaybeJson(rootConfig[key]);
    const nestedRecord = asRecord(nested);

    if (nestedRecord) {
      return nestedRecord;
    }
  }

  return rootConfig;
}

export function buildPreparedGame(
  game: AuthoredGame,
  config: Record<string, unknown>,
  fallbackOptionLabel: (index: number) => string,
  buildOptions: BuildPreparedGameOptions = {},
): PreparedGame {
  const mainImage = extractMainImage(config);
  const questionText = extractQuestionText(config);
  const correctIndex = extractNumber(config.correct_index);
  const correctAnswer =
    CORRECT_ANSWER_KEYS.map((key) => extractText(config[key])).find(Boolean) ?? null;

  const options = extractOptionsSource(config)
    .map((option, index): PreparedOption | null => {
      if (typeof option === "string" || typeof option === "number") {
        const label = String(option);
        return {
          id: `${game.id}-${index}`,
          label,
          image: null,
          value: label,
        };
      }

      const optionRecord = asRecord(option);
      if (!optionRecord) {
        return null;
      }

      const explicitLabel =
        OPTION_TEXT_KEYS.map((key) => extractText(optionRecord[key])).find(Boolean) ?? null;
      const label =
        explicitLabel ??
        (buildOptions.useFallbackLabels === false ? "" : fallbackOptionLabel(index + 1));
      const image =
        OPTION_IMAGE_KEYS.map((key) => extractMediaUrl(optionRecord[key])).find(Boolean) ?? null;
      const explicitCorrect =
        extractBoolean(optionRecord.correct) ??
        extractBoolean(optionRecord.is_correct) ??
        extractBoolean(optionRecord.isCorrect) ??
        undefined;
      const value =
        extractText(optionRecord.value) ??
        extractText(optionRecord.key) ??
        extractText(optionRecord.slug) ??
        explicitLabel ??
        `${game.id}-${index}`;

      return {
        id: `${game.id}-${index}`,
        label,
        image,
        isCorrect: explicitCorrect,
        value,
      };
    })
    .filter((option): option is PreparedOption => Boolean(option))
    .map((option, index, preparedOptions) => {
      if (option.isCorrect !== undefined) {
        return option;
      }

      if (correctIndex !== null) {
        return {
          ...option,
          isCorrect: index === correctIndex,
        };
      }

      if (correctAnswer) {
        const isCorrect =
          normalizeValue(option.value) === normalizeValue(correctAnswer) ||
          normalizeValue(option.label) === normalizeValue(correctAnswer);

        return {
          ...option,
          isCorrect,
        };
      }

      const anyCorrectDefined = preparedOptions.some((candidate) => candidate.isCorrect !== undefined);
      return anyCorrectDefined ? { ...option, isCorrect: false } : option;
    });

  const correctOptionIds = options
    .filter((option) => option.isCorrect === true)
    .map((option) => option.id);

  return {
    mainImage,
    questionText,
    options,
    hasCorrectness: options.some((option) => option.isCorrect !== undefined),
    correctOptionIds,
    selectionMode: correctOptionIds.length > 1 ? "multiple" : "single",
  };
}

export function normalizeAnswerChoiceConfig(
  game: AuthoredGame,
  config: Record<string, unknown>,
): AnswerChoiceConfig {
  const rawAnswers = Array.isArray(config.answers)
    ? config.answers
    : extractOptionsSource(config);
  // Shuffled: an author writes the right card first, and a child learns to tap
  // the first card (72% of the games on 2026-11-03, 92% of a 2-3 course). An
  // answer's id comes from its authored place, so it holds across a shuffle.
  const answers = shuffle(rawAnswers
    .map((answer, index): AnswerChoiceOption | null => {
      const record = asRecord(answer);
      const image = record
        ? extractMediaUrl(record.image) ??
          extractMediaUrl(record.image_url) ??
          extractMediaUrl(record.picture)
        : extractMediaUrl(answer);

      if (!image) {
        return null;
      }

      return {
        id: record ? extractText(record.id) ?? `${game.id}-answer-${index}` : `${game.id}-answer-${index}`,
        image,
        label: record
          ? extractText(record.label) ?? extractText(record.title) ?? null
          : null,
        isCorrect: record
          ? extractBoolean(record.is_correct) ?? extractBoolean(record.correct) ?? false
          : false,
        copies: record ? normalizePictureCopies(record.copies) : 1,
      };
    })
    .filter((answer): answer is AnswerChoiceOption => Boolean(answer)));
  const correctOptionIds = answers
    .filter((answer) => answer.isCorrect)
    .map((answer) => answer.id);
  const questionRow = Array.isArray(config.question_row)
    ? config.question_row.map((step) => {
      const record = asRecord(step);
      return (record ? extractMediaUrl(record.image) ?? extractMediaUrl(record.url) : extractMediaUrl(step)) ?? null;
    })
    : null;

  return {
    questionImage: extractMediaUrl(config.question_image),
    questionRow: answerChainGap(questionRow) >= 0 ? questionRow : null,
    bg_image: normalizeBackground(config),
    layout: normalizeAnswerChoiceLayout(
      config.question_layout ?? config.display_layout ?? config.presentation_layout ?? config.layout,
    ),
    answers,
    correctOptionIds,
    selectionMode: correctOptionIds.length > 1 ? "multiple" : "single",
    time_limit: extractNumber(config.time_limit) ?? DEFAULT_ANSWER_CHOICE_TIME_LIMIT,
    lives: Math.max(
      1,
      Math.floor(
        extractNumber(config.lives) ??
          extractNumber(config.answer_choice_lives) ??
          extractNumber(config.answer_lives) ??
          extractNumber(config.ac_lives) ??
          3,
      ),
    ),
  };
}

/** Proportions of the stacked answer_choice layout, width over height. */
export const ANSWER_CHOICE_STACK = {
  /** An answer card: nearly square, so the picture fills it. */
  cardAspect: 1.15,
  /** The question panel is wider than a card: most question pictures are. */
  questionAspect: 1.35,
  /** The question panel is at least this much taller than a card… */
  minQuestionScale: 1.3,
  /** …and grows into the room left over up to this much. */
  maxQuestionScale: 1.8,
  /** A card never grows past this height, however big the stage. */
  maxCardHeight: 320,
} as const;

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
export function layoutAnswerChoiceStack(
  areaWidth: number,
  areaHeight: number,
  answerCount: number,
): AnswerChoiceStackLayout {
  const width = Math.max(areaWidth, 1);
  const height = Math.max(areaHeight, 1);
  const count = Math.max(answerCount, 1);
  const gap = clampNumber(Math.min(width, height) * 0.03, 8, 20);
  const { cardAspect, questionAspect, minQuestionScale, maxQuestionScale, maxCardHeight } = ANSWER_CHOICE_STACK;

  let best = { columns: 1, rows: count, cardHeight: 0, complete: false };
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const cardHeight = Math.min(
      // The question panel and every row fit the height…
      (height - rows * gap) / (minQuestionScale + rows),
      // …the cards of a row fit the width…
      (width - (columns - 1) * gap) / columns / cardAspect,
      // …and so does the question panel.
      width / (questionAspect * minQuestionScale),
      maxCardHeight,
    );
    const complete = count % columns === 0;
    // Bigger cards win; on a tie, full rows, then fewer columns.
    if (
      cardHeight > best.cardHeight + 0.5 ||
      (Math.abs(cardHeight - best.cardHeight) <= 0.5 && complete && !best.complete)
    ) {
      best = { columns, rows, cardHeight, complete };
    }
  }

  const cardHeight = Math.max(Math.floor(best.cardHeight), 1);
  const cardWidth = Math.floor(cardHeight * cardAspect);
  const questionHeight = Math.floor(
    Math.max(
      Math.min(height - best.rows * (cardHeight + gap), cardHeight * maxQuestionScale, width / questionAspect),
      1,
    ),
  );

  return {
    gap,
    questionWidth: Math.floor(Math.min(questionHeight * questionAspect, width)),
    questionHeight,
    columns: best.columns,
    rows: best.rows,
    cardWidth,
    cardHeight,
    gridWidth: best.columns * cardWidth + (best.columns - 1) * gap,
  };
}

/**
 * An answer_choice question can be a chain with one step missing (owner,
 * 2026-11-05: five steps said one after another by the voice, over a single
 * picture, could not be followed): the steps stand in a row, an arrow between
 * two, the missing one a "?", and the child picks the card that goes there.
 */
export const ANSWER_CHAIN = {
  /** A chain is at least this many steps, the missing one among them… */
  minSteps: 3,
  /** …and at most this many: more do not fit a phone on its side. */
  maxSteps: 6,
  /** The room between two steps, for the arrow, as a share of a step. */
  arrowScale: 0.3,
  /** An answer card is nearly square, as in the stacked layout. */
  cardAspect: ANSWER_CHOICE_STACK.cardAspect,
  /** An answer card grows past a step's height up to this much. */
  maxCardScale: 1.25,
  /** A step never grows past this, however big the stage. */
  maxStepSize: 240,
} as const;

/**
 * Where the missing step of a chain is: the one step with no picture. -1 when
 * the row is no chain — too short, too long, or not exactly one step missing —
 * and a client then shows the question picture as before.
 */
export function answerChainGap(steps: ReadonlyArray<string | null | undefined> | null | undefined): number {
  if (!steps || steps.length < ANSWER_CHAIN.minSteps || steps.length > ANSWER_CHAIN.maxSteps) {
    return -1;
  }
  const missing = steps.flatMap((step, index) => (typeof step === 'string' && step.trim() !== '' ? [] : [index]));
  return missing.length === 1 ? missing[0] : -1;
}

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
export function layoutAnswerChain(
  areaWidth: number,
  areaHeight: number,
  stepCount: number,
  answerCount: number,
): AnswerChainLayout {
  const width = Math.max(areaWidth, 1);
  const height = Math.max(areaHeight, 1);
  const steps = Math.max(Math.round(stepCount), 1);
  const count = Math.max(answerCount, 1);
  const gap = clampNumber(Math.min(width, height) * 0.03, 8, 20);
  const { arrowScale, cardAspect, maxCardScale, maxStepSize } = ANSWER_CHAIN;
  const cardWidthFor = (columns: number) => (width - (columns - 1) * gap) / columns;

  let best = { columns: 1, rows: count, stepSize: 0, complete: false };
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const stepSize = Math.min(
      // The steps and their arrows fit the width…
      width / (steps + (steps - 1) * arrowScale),
      // …the chain and every row of cards, each at least a step tall, the height…
      (height - rows * gap) / (1 + rows),
      // …and a card a step tall fits its column.
      cardWidthFor(columns) / cardAspect,
      maxStepSize,
    );
    const complete = count % columns === 0;
    const tie = Math.abs(stepSize - best.stepSize) <= 0.5;
    if (
      stepSize > best.stepSize + 0.5 ||
      (tie && rows < best.rows) ||
      (tie && rows === best.rows && complete && !best.complete)
    ) {
      best = { columns, rows, stepSize, complete };
    }
  }

  const stepSize = Math.max(Math.floor(best.stepSize), 1);
  const arrowWidth = Math.floor(stepSize * arrowScale);
  const cardHeight = Math.max(
    Math.floor(
      Math.min(
        stepSize * maxCardScale,
        (height - stepSize - best.rows * gap) / best.rows,
        cardWidthFor(best.columns) / cardAspect,
        ANSWER_CHOICE_STACK.maxCardHeight,
      ),
    ),
    1,
  );
  const cardWidth = Math.floor(cardHeight * cardAspect);

  return {
    gap,
    stepSize,
    arrowWidth,
    stripWidth: steps * stepSize + (steps - 1) * arrowWidth,
    columns: best.columns,
    rows: best.rows,
    cardWidth,
    cardHeight,
    gridWidth: best.columns * cardWidth + (best.columns - 1) * gap,
  };
}

function normalizeGameTypeValue(type: string) {
  return type
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function resolveGameKind(
  type: string,
  config: Record<string, unknown>,
): RuntimeGameKind {
  const normalizedType = normalizeGameTypeValue(type);

  if ([
    "svg_assemble",
    "svgassemble",
    "svg_puzzle",
    "svgpuzzle",
    "assemble_svg",
    "svg_missing",
    "svgmissing",
    "svg_slot",
    "fill_svg_slot",
  ].includes(normalizedType)) {
    return "svg-assemble";
  }

  if ([
    "jigsaw",
    "jigsaw_puzzle",
    "jigsawpuzzle",
    "picture_puzzle",
    "puzzle",
  ].includes(normalizedType)) {
    return "jigsaw";
  }

  if ([
    "count_pick",
    "countpick",
    "count_and_pick",
    "counting",
    "how_many",
  ].includes(normalizedType)) {
    return "count-pick";
  }

  if ([
    "pattern_next",
    "patternnext",
    "continue_pattern",
    "sequence_pattern",
    "what_comes_next",
  ].includes(normalizedType)) {
    return "pattern-next";
  }

  if ([
    "sort_bins",
    "sortbins",
    "sorting",
    "sort_into_groups",
    "group_sort",
  ].includes(normalizedType)) {
    return "sort-bins";
  }

  if ([
    "size_order",
    "sizeorder",
    "order_by_size",
    "big_to_small",
    "biggest_smallest",
  ].includes(normalizedType)) {
    return "size-order";
  }

  if ([
    "catch_correct",
    "catchcorrect",
    "catch_the_correct",
    "catch",
    "catch_correct_game",
  ].includes(normalizedType)) {
    return "catch-correct";
  }

  if ([
    "shadow_match",
    "match_shadow",
    "matchshadow",
    "shadowmatch",
    "shadow_match_game",
  ].includes(normalizedType)) {
    return "shadow-match";
  }

  if ([
    "connect_pairs",
    "connectpairs",
    "connect_the_pairs",
    "match_pairs",
    "matchpairs",
    "matching_pairs",
    "make_pairs",
    "pair_match",
    "pairmatch",
    "draw_lines",
  ].includes(normalizedType)) {
    return "connect-pairs";
  }

  if ([
    "math_equation",
    "mathequation",
    "math_example",
    "math_examples",
    "math_problem",
    "equation",
    "number_sentence",
    "compare_numbers",
  ].includes(normalizedType)) {
    return "math-equation";
  }

  if ([
    "text_choice",
    "textchoice",
    "text_question",
    "text_quiz",
    "quiz",
    "read_and_choose",
  ].includes(normalizedType)) {
    return "text-choice";
  }

  if ([
    "math_input",
    "mathinput",
    "math_keypad",
    "number_input",
    "number_entry",
    "type_answer",
    "type_the_answer",
  ].includes(normalizedType)) {
    return "math-input";
  }

  if ([
    "word_build",
    "wordbuild",
    "build_word",
    "make_word",
    "spell_word",
    "word_spell",
    "letters_to_word",
  ].includes(normalizedType)) {
    return "word-build";
  }

  if ([
    "label_diagram",
    "labeldiagram",
    "diagram_labels",
    "label_picture",
    "label_map",
    "name_parts",
  ].includes(normalizedType)) {
    return "label-diagram";
  }

  if ([
    "reading_text",
    "readingtext",
    "reading",
    "read_text",
    "reading_comprehension",
    "text_reading",
    "story_questions",
  ].includes(normalizedType)) {
    return "reading-text";
  }

  if ([
    "word_problem",
    "wordproblem",
    "story_problem",
    "text_problem",
    "math_word_problem",
    "problem_in_words",
  ].includes(normalizedType)) {
    return "word-problem";
  }

  if ([
    "money_pay",
    "moneypay",
    "money",
    "pay_money",
    "shop_pay",
    "give_change",
  ].includes(normalizedType)) {
    return "money-pay";
  }

  if ([
    "clock_set",
    "clockset",
    "clock",
    "set_clock",
    "read_clock",
    "what_time",
    "telling_time",
  ].includes(normalizedType)) {
    return "clock-set";
  }

  if ([
    "fraction_pick",
    "fractionpick",
    "fraction",
    "fractions",
    "shade_fraction",
    "pick_fraction",
  ].includes(normalizedType)) {
    return "fraction-pick";
  }

  if ([
    "sentence_build",
    "sentencebuild",
    "build_sentence",
    "make_sentence",
    "word_order",
    "sentence_order",
  ].includes(normalizedType)) {
    return "sentence-build";
  }

  if ([
    "syllable_build",
    "syllablebuild",
    "build_syllables",
    "syllables_build",
    "word_from_syllables",
  ].includes(normalizedType)) {
    return "syllable-build";
  }

  if ([
    "word_dictation",
    "worddictation",
    "dictation",
    "word_dictate",
    "type_the_word",
  ].includes(normalizedType)) {
    return "word-dictation";
  }

  if ([
    "letter_trace",
    "lettertrace",
    "trace_letter",
    "trace_the_letter",
    "copybook",
  ].includes(normalizedType)) {
    return "letter-trace";
  }

  if ([
    "text_order",
    "textorder",
    "order_text",
    "story_order",
    "steps_order",
    "order_strips",
  ].includes(normalizedType)) {
    return "text-order";
  }

  if ([
    "text_gaps",
    "textgaps",
    "gap_fill",
    "fill_gaps",
    "fill_the_gaps",
    "word_bank",
    "cloze",
  ].includes(normalizedType)) {
    return "text-gaps";
  }

  if ([
    "text_find",
    "textfind",
    "find_in_text",
    "find_text",
    "underline",
    "underline_words",
  ].includes(normalizedType)) {
    return "text-find";
  }

  if ([
    "punctuation",
    "punctuate",
    "punctuation_marks",
    "put_marks",
    "put_the_marks",
  ].includes(normalizedType)) {
    return "punctuation";
  }

  if ([
    "table_fill",
    "tablefill",
    "fill_table",
    "fill_the_table",
    "table_bank",
  ].includes(normalizedType)) {
    return "table-fill";
  }

  if ([
    "crossword",
    "cross_word",
    "crossword_puzzle",
    "krossvord",
  ].includes(normalizedType)) {
    return "crossword";
  }

  if ([
    "word_form",
    "wordform",
    "word_forms",
    "form_word",
    "write_form",
    "write_the_form",
  ].includes(normalizedType)) {
    return "word-form";
  }

  if ([
    "word_sort",
    "wordsort",
    "sort_words",
    "words_sort",
    "word_bins",
    "word_groups",
  ].includes(normalizedType)) {
    return "word-sort";
  }

  if ([
    "number_line",
    "numberline",
    "number_ray",
    "place_on_line",
    "line_jump",
    "number_jump",
  ].includes(normalizedType)) {
    return "number-line";
  }

  if ([
    "true_false",
    "truefalse",
    "true_or_false",
    "yes_no",
    "right_or_wrong",
    "fact_check",
  ].includes(normalizedType)) {
    return "true-false";
  }

  if ([
    "grid_route",
    "gridroute",
    "grid_path",
    "route",
    "map_route",
    "follow_route",
  ].includes(normalizedType)) {
    return "grid-route";
  }

  if ([
    "chart_read",
    "chartread",
    "bar_chart",
    "pictograph",
    "read_chart",
    "chart",
  ].includes(normalizedType)) {
    return "chart-read";
  }

  if ([
    "find_in_scene",
    "findinscene",
    "find_all",
    "hidden_objects",
    "seek_and_find",
  ].includes(normalizedType)) {
    return "find-in-scene";
  }

  if ([
    "spot_difference",
    "spotdifference",
    "spot_the_difference",
    "spot_differences",
    "find_differences",
    "find_the_differences",
  ].includes(normalizedType)) {
    return "spot-difference";
  }

  if ([
    "peek_reveal",
    "peekreveal",
    "peek",
    "who_is_hiding",
    "tiles_reveal",
    "reveal_tiles",
  ].includes(normalizedType)) {
    return "peek-reveal";
  }

  if ([
    "clue_guess",
    "clueguess",
    "clues_guess",
    "who_am_i_thinking_of",
    "guess_by_clues",
    "riddle_clues",
  ].includes(normalizedType)) {
    return "clue-guess";
  }

  if ([
    "sound_guess",
    "soundguess",
    "what_sounds",
    "what_is_that_sound",
    "guess_the_sound",
    "sound_riddle",
  ].includes(normalizedType)) {
    return "sound-guess";
  }

  if ([
    "map_place",
    "mapplace",
    "place_on_map",
    "map_drop",
    "put_on_map",
  ].includes(normalizedType)) {
    return "map-place";
  }

  if ([
    "story_scene",
    "storyscene",
    "story",
    "tell_story",
  ].includes(normalizedType)) {
    return "story-scene";
  }

  if ([
    "hidden_light",
    "hiddenlight",
    "light_under_answer",
    "find_the_light",
  ].includes(normalizedType)) {
    return "hidden-light";
  }

  if ([
    "sound_match",
    "soundmatch",
    "first_sound",
    "rhyme",
    "rhyme_match",
    "sounds_of_words",
  ].includes(normalizedType)) {
    return "sound-match";
  }

  if ([
    "memory_cards",
    "memory",
    "memorycards",
    "memory_card",
    "memory_game",
  ].includes(normalizedType)) {
    return "memory-cards";
  }

  if ([
    "images_order",
    "imagesorder",
    "image_order",
    "imageorder",
    "order_images",
    "orderimages",
    "sequence_order",
    "put_in_order",
    "putinorder",
  ].includes(normalizedType)) {
    return "images_order";
  }

  if ([
    "drag_drop_match",
    "dragdropmatch",
    "drag_drop",
    "dragdrop",
    "drop_match",
    "dropmatch",
    "match_to_zone",
    "place_on_scene",
  ].includes(normalizedType)) {
    return "drag-drop-match";
  }

  if ([
    "select_option",
    "selectoption",
    "scene_select_option",
    "select_option_scene",
    "absolute_select_option",
    "absolute_option_select",
  ].includes(normalizedType)) {
    return "select-option";
  }

  if ([
    "answer_choice",
    "answerchoice",
    "multiple_choice",
    "multiplechoice",
    "choose_correct_answer",
    "choosecorrectanswer",
    "correct_answer",
    "select_answer",
    "selectanswer",
  ].includes(normalizedType)) {
    return "answer-choice";
  }

  if (Array.isArray(config.pairs)) {
    return "memory-cards";
  }

  const optionsSource = extractOptionsSource(config);
  const hasOptionImages = optionsSource.some((option) => optionHasImage(option));
  const hasOptionCorrectness = optionsSource.some((option) => optionHasCorrectness(option));
  const hasCatchSignals = ["target", "target_score", "score_target", "frequency", "speed", "lives"].some(
    (key) => extractNumber(config[key]) !== null,
  );
  const hasDragDropSignals =
    Array.isArray(config.zones) ||
    Array.isArray(config.ddm_zones) ||
    Array.isArray(config.drop_zones) ||
    Array.isArray(config.draggable_items) ||
    Array.isArray(config.ddm_items);
  const hasSelectOptionSignals =
    Array.isArray(config.so_items) ||
    Array.isArray(config.select_option_items) ||
    Array.isArray(config.scene_options) ||
    Array.isArray(config.select_items);
  const hasOrderSignals =
    Array.isArray(config.order_items) ||
    Array.isArray(config.sequence_items) ||
    Array.isArray(config.steps) ||
    extractExampleCount(config.show_example) !== null ||
    extractExampleCount(config.images_order_show_example) !== null ||
    extractExampleCount(config.io_show_example) !== null ||
    extractExampleCount(config.order_show_example) !== null;

  if (hasOrderSignals && hasOptionImages) {
    return "images_order";
  }

  if (hasSelectOptionSignals) {
    return "select-option";
  }

  if (hasDragDropSignals) {
    return "drag-drop-match";
  }

  if (hasCatchSignals && hasOptionCorrectness) {
    return "catch-correct";
  }

  if (Array.isArray(config.answers)) {
    return "answer-choice";
  }

  return "generic";
}

export function normalizeCatchCorrectConfig(
  config: Record<string, unknown>,
): CatchCorrectConfig {
  const rawItems = extractOptionsSource(config);
  const items = rawItems
      .map((item) => {
        if (typeof item === "string" || typeof item === "number") {
          return {
            label: String(item),
            correct: false,
          };
        }

        const record = asRecord(item);
        if (!record) {
          return null;
        }

        const label =
          extractMediaUrl(record.label) ??
          OPTION_IMAGE_KEYS.map((key) => extractMediaUrl(record[key])).find(Boolean) ??
          OPTION_TEXT_KEYS.map((key) => extractText(record[key])).find(Boolean);
        const correct =
          extractBoolean(record.correct) ??
          extractBoolean(record.is_correct) ??
          extractBoolean(record.isCorrect) ??
          false;

        if (!label) {
          return null;
        }

        return {
          label,
          correct,
          // Only a picture repeats, and a falling one no more than a glance can count.
          copies: isImageReference(label)
            ? Math.min(CATCH_CORRECT_COPIES_MAX, normalizePictureCopies(record.copies ?? record.cc_copies))
            : 1,
        };
      })
      .filter((item): item is { label: string; correct: boolean; copies: number } => Boolean(item));

  return {
    // A game authored without items would spawn nothing and could never be won.
    items: items.length > 0 ? items : DEFAULT_CATCH_CORRECT_ITEMS.map((item) => ({ ...item })),
    target:
      extractNumber(config.target) ??
      extractNumber(config.target_score) ??
      extractNumber(config.score_target) ??
      10,
    lives: extractNumber(config.lives) ?? 3,
    frequency: Math.max(CATCH_CORRECT_MIN_FREQUENCY_MS, extractNumber(config.frequency) ?? 1200),
    speed: extractNumber(config.speed) ?? 120,
    time_limit: extractNumber(config.time_limit),
    bg_image: normalizeBackground(config),
  };
}

export function normalizeShadowMatchConfig(
  config: Record<string, unknown>,
): ShadowMatchConfig {
  const rawItems = extractOptionsSource(config);

  return {
    items: rawItems
      .map((item, index) => {
        if (typeof item === "string" || typeof item === "number") {
          return { id: `shadow-${index}`, label: String(item) };
        }

        const record = asRecord(item);
        if (!record) {
          return null;
        }

        const label =
          extractMediaUrl(record.label) ??
          OPTION_IMAGE_KEYS.map((key) => extractMediaUrl(record[key])).find(Boolean) ??
          OPTION_TEXT_KEYS.map((key) => extractText(record[key])).find(Boolean);

        return label
          ? { id: extractText(record.id) ?? `shadow-${index}`, label }
          : null;
      })
      .filter((item): item is { id: string; label: string } => Boolean(item)),
    bg_image: normalizeBackground(config),
    time_limit:
      extractNumber(config.time_limit) ??
      extractNumber(config.shadow_match_time_limit) ??
      extractNumber(config.shadow_time_limit),
    lives: Math.max(
      1,
      Math.floor(
        extractNumber(config.lives) ??
          extractNumber(config.shadow_match_lives) ??
          extractNumber(config.shadow_lives) ??
          3,
      ),
    ),
  };
}

export function normalizeImageOrderConfig(
  config: Record<string, unknown>,
): ImageOrderConfig {
  const rawItems = Array.isArray(config.items)
    ? config.items
    : Array.isArray(config.order_items)
      ? config.order_items
      : Array.isArray(config.sequence_items)
        ? config.sequence_items
        : Array.isArray(config.steps)
          ? config.steps
          : [];

  return {
    items: rawItems
      .map((item, index): ImageOrderItem | null => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          const directImage = extractMediaUrl(item);
          return directImage
            ? {
              id: `images_order-${index + 1}`,
              image: directImage,
              label: null,
              copies: 1,
            }
            : null;
        }

        const record = item as Record<string, unknown>;
        const image =
          extractMediaUrl(record.image) ??
          extractMediaUrl(record.item_image) ??
          extractMediaUrl(record.step_image) ??
          extractMediaUrl(record.picture) ??
          null;

        if (!image) {
          return null;
        }

        return {
          id:
            extractText(record.id) ??
            extractText(record.key) ??
            extractText(record.slug) ??
            `images_order-${index + 1}`,
          image,
          label:
            extractText(record.label) ??
            extractText(record.title) ??
            extractText(record.name) ??
            null,
          copies: normalizePictureCopies(record.copies),
        };
      })
      .filter((item): item is ImageOrderItem => Boolean(item)),
    time_limit:
      extractNumber(config.time_limit) ??
      extractNumber(config.order_time_limit) ??
      extractNumber(config.io_time_limit) ??
      60,
    bg_image: normalizeBackground(config),
    show_example:
      extractExampleCount(config.show_example) ??
      extractExampleCount(config.images_order_show_example) ??
      extractExampleCount(config.io_show_example) ??
      extractExampleCount(config.order_show_example) ??
      0,
    lives: Math.max(
      1,
      Math.floor(
        extractNumber(config.lives) ??
          extractNumber(config.images_order_lives) ??
          extractNumber(config.order_lives) ??
          extractNumber(config.io_lives) ??
          3,
      ),
    ),
  };
}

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
export function normalizeSizeOrderConfig(
  config: Record<string, unknown>,
): SizeOrderConfig {
  const count = Math.max(3, Math.min(5, Math.floor(extractNumber(config.steps) ?? 3)));

  const smallest = 0.4;
  const steps: SizeOrderStep[] = Array.from({ length: count }, (_, index) => ({
    id: `size-${index + 1}`,
    scale: smallest + ((1 - smallest) * index) / (count - 1),
    rank: index,
  }));

  const direction =
    extractText(config.direction) === "descending" ? "descending" : "ascending";

  // `steps` is always smallest-first; descending simply reverses which end the
  // finished row starts at, so the players never have to know the difference.
  const ordered = direction === "descending" ? [...steps].reverse() : steps;

  return {
    image:
      extractMediaUrl(config.image) ??
      extractMediaUrl(config.question_image) ??
      null,
    steps: ordered.map((step, index) => ({ ...step, rank: index })),
    direction,
    bg_image: extractMediaUrl(config.bg_image),
    time_limit: extractNumber(config.time_limit),
  };
}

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
export function normalizeCountPickConfig(
  config: Record<string, unknown>,
): CountPickConfig {
  const count = Math.max(1, Math.min(10, Math.floor(extractNumber(config.count) ?? 3)));
  const image = extractMediaUrl(config.image) ?? extractMediaUrl(config.question_image) ?? null;
  const mode: CountPickMode = config.mode === "tap" || config.mode === "tap_dots" ? config.mode : "digits";

  const authored = Array.isArray(config.choices)
    ? config.choices
        .map((choice) => extractNumber(choice))
        .filter((value): value is number => value !== null && value > 0)
    : [];

  // Neighbours first, then outward, until there are enough. Below three the
  // guess is worth too much; above four the row stops fitting a phone.
  const wanted = Math.max(2, Math.min(4, Math.floor(extractNumber(config.choice_count) ?? 3)));
  const values = new Set<number>(authored.length > 0 ? authored : [count]);
  values.add(count);

  for (let step = 1; values.size < wanted && step <= 10; step += 1) {
    if (count - step >= 1) {
      values.add(count - step);
    }
    if (values.size < wanted) {
      values.add(count + step);
    }
  }

  const choices = shuffle(Array.from(values).slice(0, wanted)).map((value) => ({
    id: `count-${value}`,
    value,
    isCorrect: value === count,
  }));

  const clampPercent = (value: number | null) => Math.max(0, Math.min(100, value ?? 0));
  const placements = (Array.isArray(config.placements) ? config.placements : [])
    .map((raw): CountPickPlacement | null => {
      const record = asRecord(raw);
      const url = record ? extractMediaUrl(record.image) : null;
      if (!record || !url) {
        return null;
      }
      const x = clampPercent(extractNumber(record.x));
      const y = clampPercent(extractNumber(record.y));
      const width = Math.min(100 - x, clampPercent(extractNumber(record.width)));
      const height = Math.min(100 - y, clampPercent(extractNumber(record.height)));
      // A scene that does not say is the old kind: every copy of the counted
      // picture counts.
      const counted = "counted" in record ? Boolean(record.counted) : url === image;
      return width > 0 && height > 0 ? { image: url, x, y, width, height, counted } : null;
    })
    .filter((placement): placement is CountPickPlacement => Boolean(placement));

  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);
  const board =
    placements.length > 0 && boardWidth && boardHeight && boardWidth > 0 && boardHeight > 0
      ? { width: boardWidth, height: boardHeight }
      : null;
  const voices = Array.isArray(config.count_voice) ? config.count_voice : [];
  const countVoice = Array.from({ length: count }, (_, index) => extractMediaUrl(voices[index]));

  const glyphSource = asRecord(config.glyphs) ?? {};
  const glyphs: Partial<Record<MathEquationGlyph, string>> = {};
  COUNT_PICK_DIGITS.forEach((digit) => {
    const url = extractMediaUrl(glyphSource[digit]);
    if (url) glyphs[digit] = url;
  });

  // Only the digits this game writes: the numbers offered, or — counted by
  // tapping — the numbers the pictures get.
  const written = mode === "digits"
    ? choices.map((choice) => choice.value)
    : Array.from({ length: count }, (_, index) => index + 1);
  const digits = new Set(written.flatMap((value) => mathNumberGlyphs(value)));

  return {
    image,
    count,
    mode,
    choices,
    countVoice,
    bg_image: extractMediaUrl(config.bg_image),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    placements,
    board,
    imageUris: [
      ...new Set(
        [
          extractMediaUrl(config.bg_image),
          image,
          ...placements.map((placement) => placement.image),
          ...COUNT_PICK_DIGITS.filter((digit) => digits.has(digit)).map((digit) => glyphs[digit] ?? null),
        ].filter((uri): uri is string => Boolean(uri)),
      ),
    ],
    glyphs,
    audioUris: [...new Set(countVoice.filter((uri): uri is string => Boolean(uri)))],
  };
}

const COUNT_PICK_DIGITS: readonly MathEquationGlyph[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** What a tap on a picture of a counting scene comes to. */
export type CountPickTapOutcome =
  /** One more counted: `number` is the word to say, `complete` once it was the last. */
  | { kind: "counted"; number: number; complete: boolean }
  /**
   * Counted already (as `number`): not to be tapped again. The players say so
   * — the wrong sound, a shake, a red glow — which makes it a mistake for the
   * result, but it takes no life in any mode.
   */
  | { kind: "repeat"; number: number }
  /** Not one of the things to count: a mistake, like any wrong answer. */
  | { kind: "decoy" };

/**
 * The whole tap rule of the counting modes (`tap`, `tap_dots`): each thing to
 * count is counted once, in whatever order the child points at them.
 */
export function resolveCountPickTap(tap: {
  /** Whether the picture is one of the things to count. */
  counted: boolean;
  /** The number this very picture was counted as, 0 if it has not been. */
  countedAs: number;
  /** How many were counted before this tap. */
  countedSoFar: number;
  total: number;
}): CountPickTapOutcome {
  if (!tap.counted) {
    return { kind: "decoy" };
  }
  if (tap.countedAs > 0) {
    return { kind: "repeat", number: tap.countedAs };
  }
  const number = tap.countedSoFar + 1;
  return { kind: "counted", number, complete: number >= tap.total };
}

/**
 * Whether a counting game is played with lives. Counted by tapping alone
 * (`tap`, the youngest) it is not: a picture that is not to be counted still
 * gets the wrong sound and marks the mistake, but takes nothing and cannot end
 * the game — so the players draw no lives either. Where a card is chosen
 * (`tap_dots`, `digits`) a wrong one costs a life as in any game.
 */
export function countPickUsesLives(mode: CountPickMode): boolean {
  return mode !== "tap";
}

/**
 * How long after its cards can be tapped the row starts asking for a tap.
 * Counted by tapping, the cards open as the last picture is counted, and the
 * answer is due at once (owner, 2026-11-03: a child who had counted four sheep
 * did not know to tap a card). Counted by eye, the child counts first, so the
 * cards ask only after it has stalled. `null` where no card is shown.
 */
export function countPickInviteDelayMs(mode: CountPickMode): number | null {
  if (mode === "tap") {
    return null;
  }
  return mode === "tap_dots" ? GAME_TIMINGS.countPick.inviteDelayMs : GAME_TIMINGS.countPick.hintIdleMs;
}

/**
 * Which picture the hand points at, counted by tapping: the first thing to
 * count that has not been counted — one picture, never one to ignore, so the
 * hint shows what to do without giving the count away. `null` once there is
 * nothing left to point at.
 */
export function countPickHintTarget<T extends { id: string; counted: boolean }>(
  pictures: readonly T[],
  countedIds: readonly string[],
): string | null {
  return pictures.find((picture) => picture.counted && !countedIds.includes(picture.id))?.id ?? null;
}

/**
 * Where the dots of a dot card stand, in fractions of the card (a square),
 * with the dot radius. One to six are the faces of a die, which a child knows
 * from board games; past six the dots stand in short rows, since a row longer
 * than four is read as "many" rather than counted.
 */
export function countPickDots(value: number): { dots: Array<{ x: number; y: number }>; radius: number } {
  const count = Math.max(1, Math.min(12, Math.floor(value)));
  const dice: Record<number, Array<[number, number]>> = {
    1: [[0.5, 0.5]],
    2: [[0.3, 0.3], [0.7, 0.7]],
    3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
    4: [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]],
    5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
    6: [[0.3, 0.24], [0.7, 0.24], [0.3, 0.5], [0.7, 0.5], [0.3, 0.76], [0.7, 0.76]],
  };

  if (dice[count]) {
    return { dots: dice[count].map(([x, y]) => ({ x, y })), radius: 0.1 };
  }

  const rows: Record<number, number[]> = {
    7: [2, 3, 2],
    8: [3, 2, 3],
    9: [3, 3, 3],
    10: [3, 4, 3],
    11: [4, 3, 4],
    12: [4, 4, 4],
  };
  const step = 0.21;
  const dots = rows[count].flatMap((length, row) =>
    Array.from({ length }, (_, column) => ({
      x: 0.5 + (column - (length - 1) / 2) * step,
      y: 0.5 + (row - 1) * 0.25,
    })),
  );

  return { dots, radius: 0.08 };
}

/**
 * The largest box of the board's aspect ratio that fits the space, for a scene
 * built in the Scene Composer: the whole background stays visible, so every
 * picture and zone is exactly where the author put it.
 */
export function fitSceneBoard(
  availableWidth: number,
  availableHeight: number,
  board: { width: number; height: number },
): { width: number; height: number } {
  if (availableWidth <= 0 || availableHeight <= 0 || board.width <= 0 || board.height <= 0) {
    return { width: 0, height: 0 };
  }
  const scale = Math.min(availableWidth / board.width, availableHeight / board.height);
  return { width: board.width * scale, height: board.height * scale };
}

/** @deprecated Use fitSceneBoard; kept for 1.8.x callers. */
export const fitCountPickBoard = fitSceneBoard;

/** A box in percent of the board (the background's own proportions). */
export type ScenePercentBox = { x: number; y: number; width: number; height: number };

/** Where the background lands on the stage, in stage pixels; left/top are ≤ 0. */
export type SceneCover = { left: number; top: number; width: number; height: number; scale: number };

/** Stage edges taken by the player's own controls, in stage pixels. */
export type SceneInsets = { top?: number; right?: number; bottom?: number; left?: number };

/**
 * The background covering the whole stage, as every game must draw it.
 *
 * Covering crops the picture on the sides that do not fit. Instead of always
 * cropping evenly, the crop is shifted so the authored content (the boxes of
 * the scene's pictures, zones or slots) stays in view — centred in the part of
 * the stage the controls leave free when it fits, and kept inside the picture
 * either way.
 */
export function coverSceneBoard(
  stageWidth: number,
  stageHeight: number,
  board: { width: number; height: number },
  content: ReadonlyArray<ScenePercentBox> = [],
  insets: SceneInsets = {},
): SceneCover {
  if (stageWidth <= 0 || stageHeight <= 0 || board.width <= 0 || board.height <= 0) {
    return { left: 0, top: 0, width: 0, height: 0, scale: 0 };
  }

  const scale = Math.max(stageWidth / board.width, stageHeight / board.height);
  const width = board.width * scale;
  const height = board.height * scale;

  const place = (stage: number, size: number, from: number, to: number, before: number, after: number) => {
    const excess = size - stage;
    if (excess <= 0) return 0;
    // Centre the content in the free part of the stage, or the picture on the
    // stage when there is no content.
    const centre = content.length > 0 ? ((from + to) / 2 / 100) * size : size / 2;
    const middle = content.length > 0 ? (before + stage - after) / 2 : stage / 2;
    return Math.min(0, Math.max(-excess, middle - centre));
  };

  const xs = content.map((box) => [box.x, box.x + box.width]).flat();
  const ys = content.map((box) => [box.y, box.y + box.height]).flat();

  return {
    left: place(stageWidth, width, Math.min(...xs, 100), Math.max(...xs, 0), insets.left ?? 0, insets.right ?? 0),
    top: place(stageHeight, height, Math.min(...ys, 100), Math.max(...ys, 0), insets.top ?? 0, insets.bottom ?? 0),
    width,
    height,
    scale,
  };
}

/** A percent box of the board as stage pixels, through the cover transform. */
export function sceneBoxToStage(box: ScenePercentBox, cover: SceneCover): BoardRect {
  return {
    left: cover.left + (box.x / 100) * cover.width,
    top: cover.top + (box.y / 100) * cover.height,
    width: (box.width / 100) * cover.width,
    height: (box.height / 100) * cover.height,
  };
}

export type SceneOverlaySpot = "bottom" | "bottom-left" | "bottom-right" | "top" | "top-left" | "top-right" | "left" | "right";

/**
 * Where to put an overlay (the answer tray, the number buttons) on a scene:
 * the candidate spot that covers the least of the content, preferring the
 * bottom centre. `insets` keep it clear of the stage's own controls along an
 * edge; a spot over one of the `blocked` rects (a button in a corner) is
 * taken only when every spot is.
 */
export function placeSceneOverlay(
  stageWidth: number,
  stageHeight: number,
  overlayWidth: number,
  overlayHeight: number,
  avoid: ReadonlyArray<BoardRect>,
  insets: SceneInsets = {},
  blocked: ReadonlyArray<BoardRect> = [],
): { left: number; top: number; spot: SceneOverlaySpot } {
  const margin = sceneEdge(stageWidth, stageHeight);
  const minLeft = (insets.left ?? 0) + margin;
  const minTop = (insets.top ?? 0) + margin;
  const maxLeft = Math.max(stageWidth - (insets.right ?? 0) - margin - overlayWidth, minLeft);
  const maxTop = Math.max(stageHeight - (insets.bottom ?? 0) - margin - overlayHeight, minTop);
  const midLeft = Math.min(Math.max((stageWidth - overlayWidth) / 2, minLeft), maxLeft);
  const midTop = Math.min(Math.max((stageHeight - overlayHeight) / 2, minTop), maxTop);

  const candidates: Array<{ spot: SceneOverlaySpot; left: number; top: number }> = [
    { spot: "bottom", left: midLeft, top: maxTop },
    { spot: "bottom-left", left: minLeft, top: maxTop },
    { spot: "bottom-right", left: maxLeft, top: maxTop },
    { spot: "top", left: midLeft, top: minTop },
    { spot: "top-left", left: minLeft, top: minTop },
    { spot: "top-right", left: maxLeft, top: minTop },
    { spot: "left", left: minLeft, top: midTop },
    { spot: "right", left: maxLeft, top: midTop },
  ];

  const overlap = (left: number, top: number) =>
    avoid.reduce((sum, rect) => {
      const w = Math.min(left + overlayWidth, rect.left + rect.width) - Math.max(left, rect.left);
      const h = Math.min(top + overlayHeight, rect.top + rect.height) - Math.max(top, rect.top);
      return sum + (w > 0 && h > 0 ? w * h : 0);
    }, 0);

  // Each step down the preferred order has to save a sliver of cover (an edge
  // margin along the overlay's short side): a picture nudged aside is better
  // than the answers jumping to the top over a pixel or two.
  const preference = Math.min(overlayWidth, overlayHeight) * margin;

  let best = candidates[0];
  let bestScore = Number.POSITIVE_INFINITY;
  const onControl = (left: number, top: number) =>
    blocked.some((rect) => rectsOverlap({ left, top, width: overlayWidth, height: overlayHeight }, rect));

  candidates.forEach((candidate, index) => {
    const score = overlap(candidate.left, candidate.top)
      + index * (preference + 0.001)
      + (onControl(candidate.left, candidate.top) ? stageWidth * stageHeight * 10 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  });

  return best;
}

/**
 * The two safe areas of every scene game: the content (pictures, zones, slots)
 * and the answers never touch, and neither leaves the stage.
 */
export const SCENE_SAFE_AREA = {
  /** Clear space between everything and the stage edge (or its controls), as a share of the short side. */
  edge: 0.025,
  /** Clear space between the content and the answers, as a share of the short side. */
  gap: 0.04,
  /**
   * A picture that does not fit is shrunk, but not below this share of its
   * size; past it, it is moved instead.
   */
  minScale: 0.55,
} as const;

function sceneEdge(stageWidth: number, stageHeight: number): number {
  return Math.max(Math.min(stageWidth, stageHeight) * SCENE_SAFE_AREA.edge, 6);
}

function sceneGap(stageWidth: number, stageHeight: number): number {
  return Math.max(Math.min(stageWidth, stageHeight) * SCENE_SAFE_AREA.gap, 16);
}

function rectsOverlap(a: BoardRect, b: BoardRect): boolean {
  return Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left)
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top);
}

function growRect(rect: BoardRect, by: number): BoardRect {
  return { left: rect.left - by, top: rect.top - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

/**
 * A picture made to fit inside a region. It shrinks towards the side that is
 * still in view, standing where it stood: a character cut at the top keeps
 * its feet where they were, one cut on the left keeps its right side. One cut
 * at the bottom cannot keep its feet anyway, so it moves up whole instead, and
 * shrinks only if it then reaches the top. A picture that would have to shrink
 * past `SCENE_SAFE_AREA.minScale` is moved as well.
 */
export function fitSceneRect(rect: BoardRect, region: BoardRect): BoardRect {
  if (region.width <= 0 || region.height <= 0 || rect.width <= 0 || rect.height <= 0) {
    return rect;
  }

  const epsilon = 1e-6;
  const regionRight = region.left + region.width;
  const regionBottom = region.top + region.height;
  const sunk = rect.top + rect.height - regionBottom;
  const lifted = sunk > epsilon ? { ...rect, top: rect.top - sunk } : rect;
  const right = lifted.left + lifted.width;
  const bottom = lifted.top + lifted.height;
  const outLeft = lifted.left < region.left - epsilon;
  const outRight = right > regionRight + epsilon;
  const outTop = lifted.top < region.top - epsilon;
  if (!outLeft && !outRight && !outTop) {
    return lifted;
  }

  const pivotX = outLeft === outRight ? lifted.left + lifted.width / 2 : outLeft ? right : lifted.left;
  const pivotY = bottom;

  // The largest scale around the pivot that keeps each side inside.
  let scale = 1;
  const limit = (room: number, reach: number) => {
    if (reach > epsilon) scale = Math.min(scale, room / reach);
  };
  limit(pivotX - region.left, pivotX - lifted.left);
  limit(regionRight - pivotX, right - pivotX);
  limit(pivotY - region.top, pivotY - lifted.top);
  scale = Math.max(scale, SCENE_SAFE_AREA.minScale);
  // Whatever happens, it has to fit.
  scale = Math.min(scale, 1, region.width / lifted.width, region.height / lifted.height);

  const width = lifted.width * scale;
  const height = lifted.height * scale;
  const left = pivotX - (pivotX - lifted.left) * scale;
  const top = pivotY - (pivotY - lifted.top) * scale;

  return {
    left: Math.min(Math.max(left, region.left), regionRight - width),
    top: Math.min(Math.max(top, region.top), regionBottom - height),
    width,
    height,
  };
}

/**
 * A picture moved out of the answers' way: above, below, left or right of
 * them, whichever changes it least. It is shifted just clear, then fitted to
 * what room that side has.
 */
function keepSceneRectClear(rect: BoardRect, frame: BoardRect, keepOut: BoardRect): BoardRect {
  if (!rectsOverlap(rect, keepOut)) {
    return rect;
  }

  const frameRight = frame.left + frame.width;
  const frameBottom = frame.top + frame.height;
  const keepRight = keepOut.left + keepOut.width;
  const keepBottom = keepOut.top + keepOut.height;
  const ways: Array<{ region: BoardRect; dx: number; dy: number }> = [
    {
      region: { left: frame.left, top: frame.top, width: frame.width, height: keepOut.top - frame.top },
      dx: 0,
      dy: Math.min(0, keepOut.top - (rect.top + rect.height)),
    },
    {
      region: { left: frame.left, top: keepBottom, width: frame.width, height: frameBottom - keepBottom },
      dx: 0,
      dy: Math.max(0, keepBottom - rect.top),
    },
    {
      region: { left: frame.left, top: frame.top, width: keepOut.left - frame.left, height: frame.height },
      dx: Math.min(0, keepOut.left - (rect.left + rect.width)),
      dy: 0,
    },
    {
      region: { left: keepRight, top: frame.top, width: frameRight - keepRight, height: frame.height },
      dx: Math.max(0, keepRight - rect.left),
      dy: 0,
    },
  ];

  let best = rect;
  let bestCost = Number.POSITIVE_INFINITY;
  for (const way of ways) {
    if (way.region.width <= 0 || way.region.height <= 0) continue;
    const moved = { ...rect, left: rect.left + way.dx, top: rect.top + way.dy };
    const fitted = fitSceneRect(moved, way.region);
    const shift = Math.hypot(
      fitted.left + fitted.width / 2 - (rect.left + rect.width / 2),
      fitted.top + fitted.height / 2 - (rect.top + rect.height / 2),
    );
    const cost = shift + (rect.width - fitted.width) + (rect.height - fitted.height);
    if (cost < bestCost) {
      bestCost = cost;
      best = fitted;
    }
  }

  return best;
}

/** How far apart two boxes are: the wider of the gaps across and down; negative while one lies over the other. */
function sceneRectsApart(a: BoardRect, b: BoardRect): number {
  return Math.max(
    Math.max(a.left, b.left) - Math.min(a.left + a.width, b.left + b.width),
    Math.max(a.top, b.top) - Math.min(a.top + a.height, b.top + b.height),
  );
}

/** The sizes a picture with no free place is tried at, one after another. */
const SCENE_SQUEEZE_STEPS = [1, 0.9, 0.8, 0.7, 0.6, SCENE_SAFE_AREA.minScale] as const;

/**
 * Pictures that stood apart keep apart.
 *
 * Fitting the pictures into a small stage moves them: one the crop cut is
 * lifted into the frame, one under the answers is moved from under them — and
 * each of those is decided for one picture alone, so on a phone lying on its
 * side two of them came to stand over one another. Here every picture that now
 * lies over another it was clear of (or further over one than its author put
 * it), or was left over the answers or a button, is given the free place
 * nearest to where it stands: inside the frame,
 * clear of the answers and the player's buttons, and of every other picture.
 * With no such place at its size it is made smaller, standing on the same
 * spot, until there is one. A scene too full for that — eight or nine
 * pictures on a phone — has all its pictures made a little smaller together,
 * and is tried again. Where nothing helps (answers as big as the stage), the
 * go that left the fewest pictures in the way is kept, the biggest of those.
 *
 * A layout with nothing over anything comes back as it was.
 */
function keepSceneRectsApart(
  rects: ReadonlyArray<BoardRect>,
  authored: ReadonlyArray<BoardRect>,
  frame: BoardRect,
  keepOuts: ReadonlyArray<BoardRect>,
  room: number,
): BoardRect[] {
  let best: BoardRect[] = rects.slice();
  let fewest = Number.POSITIVE_INFINITY;

  for (const step of SCENE_SQUEEZE_STEPS) {
    // Each on its own feet, so the scene keeps its shape.
    const smaller = step === 1 ? rects : rects.map((rect) => ({
      left: rect.left + (rect.width * (1 - step)) / 2,
      top: rect.top + rect.height * (1 - step),
      width: rect.width * step,
      height: rect.height * step,
    }));
    const attempt = placeSceneRectsApart(smaller, authored, frame, keepOuts, room);
    if (attempt.unplaced < fewest) {
      fewest = attempt.unplaced;
      best = attempt.placed;
    }
    if (attempt.unplaced === 0) break;
  }

  return best;
}

/** One go at `keepSceneRectsApart`; `unplaced` is how many pictures found no free place. */
function placeSceneRectsApart(
  rects: ReadonlyArray<BoardRect>,
  authored: ReadonlyArray<BoardRect>,
  frame: BoardRect,
  keepOuts: ReadonlyArray<BoardRect>,
  room: number,
): { placed: BoardRect[]; unplaced: number } {
  const epsilon = 1e-6;
  const count = rects.length;
  // No nearer than they were put, and a little air between two that had it.
  const needed = (i: number, j: number) => Math.min(sceneRectsApart(authored[i], authored[j]), room);
  // In the way of another picture — or of the answers or a button: moved from
  // under the answers, a picture could come to lie in the speaker's corner.
  const crowded = rects.map((rect, i) =>
    rects.some((other, j) => j !== i && sceneRectsApart(rect, other) < needed(i, j) - epsilon)
    || keepOuts.some((keepOut) => sceneRectsApart(rect, keepOut) < -epsilon),
  );
  if (!crowded.some(Boolean) || frame.width <= 0 || frame.height <= 0) {
    return { placed: rects.slice(), unplaced: 0 };
  }

  const moved = (i: number) =>
    Math.hypot(
      rects[i].left + rects[i].width / 2 - (authored[i].left + authored[i].width / 2),
      rects[i].top + rects[i].height / 2 - (authored[i].top + authored[i].height / 2),
    ) + Math.abs(authored[i].width - rects[i].width) + Math.abs(authored[i].height - rects[i].height);
  // The pictures nothing is wrong with stay; of the others, the one moved
  // least so far keeps its place and the rest find theirs around it.
  const order = rects
    .map((_, index) => index)
    .sort((a, b) => Number(crowded[a]) - Number(crowded[b]) || moved(a) - moved(b) || a - b);

  const placed: BoardRect[] = rects.slice();
  const done: number[] = [];
  let unplaced = 0;
  const frameRight = frame.left + frame.width;
  const frameBottom = frame.top + frame.height;

  for (const index of order) {
    if (crowded[index]) {
      const rect = rects[index];
      // What it may not lie over: each as a box to stay out of.
      const obstacles = [
        ...keepOuts,
        ...done.map((other) => growRect(placed[other], needed(index, other))),
      ].filter((obstacle) => obstacle.width > epsilon && obstacle.height > epsilon);

      let found = false;
      for (const step of SCENE_SQUEEZE_STEPS) {
        const width = rect.width * step;
        const height = rect.height * step;
        // Smaller on the spot: its feet stay where they were.
        const want = { left: rect.left + (rect.width - width) / 2, top: rect.top + rect.height - height };
        const maxLeft = frameRight - width;
        const maxTop = frameBottom - height;
        if (maxLeft < frame.left - epsilon || maxTop < frame.top - epsilon) continue;

        // The nearest free place has each of its sides where the picture
        // stands, at the frame, or against something it keeps out of.
        const lefts = [want.left, frame.left, maxLeft];
        const tops = [want.top, frame.top, maxTop];
        for (const obstacle of obstacles) {
          lefts.push(obstacle.left - width, obstacle.left + obstacle.width);
          tops.push(obstacle.top - height, obstacle.top + obstacle.height);
        }

        let best: BoardRect | null = null;
        let bestShift = Number.POSITIVE_INFINITY;
        for (const left of lefts) {
          if (left < frame.left - epsilon || left > maxLeft + epsilon) continue;
          for (const top of tops) {
            if (top < frame.top - epsilon || top > maxTop + epsilon) continue;
            const shift = Math.hypot(left - want.left, top - want.top);
            if (shift >= bestShift) continue;
            const candidate = { left, top, width, height };
            if (obstacles.some((obstacle) => sceneRectsApart(candidate, obstacle) < -epsilon)) continue;
            best = candidate;
            bestShift = shift;
          }
        }

        if (best) {
          placed[index] = best;
          found = true;
          break;
        }
      }
      if (!found) unplaced += 1;
    }

    done.push(index);
  }

  return { placed, unplaced };
}

export type SceneLayout = {
  /** Where the background goes: over the whole stage. */
  cover: SceneCover;
  /** The content's safe area: the stage less its controls and an edge margin. */
  frame: BoardRect;
  /** Every content box in stage pixels, in input order: whole, inside the frame, clear of the answers. */
  content: BoardRect[];
  /** Where the answers go, or null when there are none (or they are not measured yet). */
  overlay: (BoardRect & { spot: SceneOverlaySpot }) | null;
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
export function layoutScene(
  stageWidth: number,
  stageHeight: number,
  board: { width: number; height: number },
  content: ReadonlyArray<ScenePercentBox>,
  overlay: { width: number; height: number } | null = null,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
  drawings: ReadonlyArray<ReadonlyArray<number>> | null = null,
): SceneLayout {
  const cover = coverSceneBoard(stageWidth, stageHeight, board, content, insets);
  const edge = sceneEdge(stageWidth, stageHeight);
  const frame: BoardRect = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    width: Math.max(stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2, 0),
    height: Math.max(stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2, 0),
  };
  const controlKeepOuts = controls.map((rect) => growRect(rect, edge));
  const clearOfControls = (rect: BoardRect) =>
    controlKeepOuts.reduce((current, keepOut) => keepSceneRectClear(current, frame, keepOut), rect);
  const authored = content.map((box) => sceneBoxToStage(box, cover));

  // Every box in exactly one drawing; everything below moves drawings, then
  // `spread` puts each box where its drawing went.
  const groups = sceneDrawings(content.length, drawings);
  const drawn = groups.map((members) =>
    members.length === 1 ? authored[members[0]] : boundingRect(members.map((index) => authored[index])));
  const spread = (moved: ReadonlyArray<BoardRect>): BoardRect[] => {
    const rects = authored.slice();
    groups.forEach((members, drawing) => {
      if (members.length === 1) {
        rects[members[0]] = moved[drawing];
        return;
      }
      const from = drawn[drawing];
      const to = moved[drawing];
      const scaleX = from.width > 0 ? to.width / from.width : 1;
      const scaleY = from.height > 0 ? to.height / from.height : 1;
      members.forEach((index) => {
        rects[index] = {
          left: to.left + (authored[index].left - from.left) * scaleX,
          top: to.top + (authored[index].top - from.top) * scaleY,
          width: authored[index].width * scaleX,
          height: authored[index].height * scaleY,
        };
      });
    });
    return rects;
  };
  const whole = drawn.map((rect) => clearOfControls(fitSceneRect(rect, frame)));

  if (cover.width <= 0 || !overlay || overlay.width <= 0 || overlay.height <= 0) {
    return { cover, frame, content: spread(keepSceneRectsApart(whole, drawn, frame, controlKeepOuts, edge)), overlay: null };
  }

  const gap = sceneGap(stageWidth, stageHeight);
  const spot = placeSceneOverlay(
    stageWidth,
    stageHeight,
    overlay.width,
    overlay.height,
    spread(whole).map((rect) => growRect(rect, gap)),
    insets,
    controlKeepOuts,
  );
  const placed = { left: spot.left, top: spot.top, width: overlay.width, height: overlay.height, spot: spot.spot };
  const keepOut = growRect(placed, gap);

  return {
    cover,
    frame,
    // Clear of the answers last: they are the bigger thing to keep apart from.
    // And then of one another, which none of the moves above looks at.
    content: spread(keepSceneRectsApart(
      whole.map((rect) => keepSceneRectClear(rect, frame, keepOut)),
      drawn,
      frame,
      [...controlKeepOuts, keepOut],
      edge,
    )),
    overlay: placed,
  };
}

/** `layoutScene`'s drawings made whole: every box in one, a box nobody named alone. */
function sceneDrawings(count: number, drawings: ReadonlyArray<ReadonlyArray<number>> | null): number[][] {
  const taken = new Set<number>();
  const groups: number[][] = [];
  for (const members of drawings ?? []) {
    const group = members.filter((index) => Number.isInteger(index) && index >= 0 && index < count && !taken.has(index));
    group.forEach((index) => taken.add(index));
    if (group.length > 0) groups.push(group);
  }
  for (let index = 0; index < count; index += 1) {
    if (!taken.has(index)) groups.push([index]);
  }
  return groups;
}

/** The smallest box around all of `rects`. */
function boundingRect(rects: ReadonlyArray<BoardRect>): BoardRect {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  return {
    left,
    top,
    width: Math.max(...rects.map((rect) => rect.left + rect.width)) - left,
    height: Math.max(...rects.map((rect) => rect.top + rect.height)) - top,
  };
}

/** Card geometry for the svg_assemble answer tray, in stage pixels. */
export const SVG_ASSEMBLE_CARD = {
  /** Space between two cards. */
  gap: 12,
  /** Inset of the white tile inside a card. */
  imagePad: 12,
  /** Room under the tile for a label, when any answer has one. */
  labelHeight: 22,
  /** Padding of the tray panel around the cards. */
  trayPad: 8,
} as const;

export type SvgAssembleSceneLayout = {
  /** The scene (its viewBox) drawn over the whole stage. */
  board: BoardRect;
  slots: Array<BoardRect & { id: string }>;
  /** The scene's other pictures, where they are drawn; see `arrangeSvgAssembleScene`. */
  layers: Array<BoardRect & { id: string }>;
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
 * How near two parts of a composed svg_assemble scene stand to be one drawing,
 * as a share of the scene's short side: a leaf put beside a stem with a hair
 * of air between them is still the flower's leaf.
 */
const SVG_ASSEMBLE_JOIN = 0.02;

/**
 * The parts of a composed svg_assemble scene that make one drawing: each list
 * holds the indexes of parts that touch or lie over one another, directly or
 * through another part — a flower's head, its stem, its leaf and its root.
 * A part that stands apart is a list of its own.
 */
function joinSvgAssembleParts(parts: ReadonlyArray<SvgAssembleSlot>, reach: number): number[][] {
  const owner = parts.map((_, index) => index);
  const find = (index: number): number => (owner[index] === index ? index : (owner[index] = find(owner[index])));
  const apart = (a: SvgAssembleSlot, b: SvgAssembleSlot) => Math.max(
    Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width),
    Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height),
  );

  for (let i = 0; i < parts.length; i += 1) {
    for (let j = i + 1; j < parts.length; j += 1) {
      if (apart(parts[i], parts[j]) <= reach) owner[find(j)] = find(i);
    }
  }

  const drawings = new Map<number, number[]>();
  parts.forEach((_, index) => {
    const root = find(index);
    drawings.set(root, [...(drawings.get(root) ?? []), index]);
  });

  return [...drawings.values()];
}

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
export function layoutSvgAssembleScene(
  stageWidth: number,
  stageHeight: number,
  viewBox: SvgViewBox,
  slots: ReadonlyArray<SvgAssembleSlot>,
  count: number,
  hasLabels: boolean,
  insets: SceneInsets = {},
  layers: ReadonlyArray<SvgAssembleSlot> | null = null,
  controls: ReadonlyArray<BoardRect> = [],
): SvgAssembleSceneLayout | null {
  if (!stageWidth || !stageHeight || !count) {
    return null;
  }

  const vbWidth = viewBox.width || 1;
  const vbHeight = viewBox.height || 1;
  const toBox = (slot: SvgAssembleSlot): ScenePercentBox => ({
    x: ((slot.x - viewBox.minX) / vbWidth) * 100,
    y: ((slot.y - viewBox.minY) / vbHeight) * 100,
    width: (slot.width / vbWidth) * 100,
    height: (slot.height / vbHeight) * 100,
  });
  const slotBoxes = slots.map(toBox);
  const layerBoxes = (layers ?? []).map(toBox);
  // A composed scene is moved drawing by drawing; a hand-made one is not moved.
  const drawings = layers
    ? joinSvgAssembleParts([...slots, ...layers], Math.min(vbWidth, vbHeight) * SVG_ASSEMBLE_JOIN)
    : null;

  const { gap, imagePad, trayPad } = SVG_ASSEMBLE_CARD;
  const labelHeight = hasLabels ? SVG_ASSEMBLE_CARD.labelHeight : 0;
  const usableWidth = stageWidth - (insets.left ?? 0) - (insets.right ?? 0);
  const usableHeight = stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0);
  // The cards sit on the scene, so they take a smaller share than a tray of
  // their own would: about a quarter of the height.
  let cardHeight = Math.min(usableHeight * 0.26, 140);
  let cardWidth = cardHeight - labelHeight;
  const widest = (usableWidth * 0.94 - trayPad * 2 - gap * (count - 1)) / count;
  if (cardWidth > widest) {
    cardWidth = widest;
    cardHeight = cardWidth + labelHeight;
  }
  cardWidth = Math.max(56, cardWidth);
  cardHeight = Math.max(cardHeight, cardWidth + labelHeight);
  const imageSize = cardWidth - imagePad * 2;

  const trayWidth = count * cardWidth + (count - 1) * gap + trayPad * 2;
  const trayHeight = cardHeight + trayPad * 2;
  const scene = layoutScene(
    stageWidth,
    stageHeight,
    { width: vbWidth, height: vbHeight },
    [...slotBoxes, ...layerBoxes],
    { width: trayWidth, height: trayHeight },
    insets,
    controls,
    drawings,
  );
  const board = scene.cover;
  const slotRects = slots.map((slot, index) => ({
    id: slot.id,
    ...(layers ? scene.content[index] : sceneBoxToStage(slotBoxes[index], board)),
  }));
  const layerRects = (layers ?? []).map((layer, index) => ({ id: layer.id, ...scene.content[slots.length + index] }));
  const spot = scene.overlay ?? { left: 0, top: 0, spot: "bottom" as SceneOverlaySpot };
  const tray = { left: spot.left, top: spot.top, width: trayWidth, height: trayHeight };

  const cards: BoardRect[] = [];
  const options: BoardRect[] = [];
  for (let index = 0; index < count; index += 1) {
    const left = tray.left + trayPad + index * (cardWidth + gap);
    const top = tray.top + trayPad;
    cards.push({ left, top, width: cardWidth, height: cardHeight });
    options.push({ left: left + imagePad, top: top + imagePad, width: imageSize, height: imageSize });
  }

  return {
    board: { left: board.left, top: board.top, width: board.width, height: board.height },
    slots: slotRects,
    layers: layerRects,
    tray,
    traySpot: spot.spot,
    cards,
    options,
    imageSize,
    labelHeight,
  };
}

/**
 * The scene markup with its pictures where `layoutSvgAssembleScene` put them:
 * every `<image>` whose id is a slot or a layer gets the box of its stage rect,
 * in viewBox units. Nothing else in the markup changes.
 */
export function arrangeSvgAssembleScene(
  svg: string,
  viewBox: SvgViewBox,
  layout: Pick<SvgAssembleSceneLayout, "board" | "slots" | "layers">,
): string {
  const { board } = layout;
  if (board.width <= 0 || board.height <= 0) {
    return svg;
  }

  const unitX = (viewBox.width || 1) / board.width;
  const unitY = (viewBox.height || 1) / board.height;
  const format = (value: number) => String(Math.round(value * 100) / 100);

  return [...layout.slots, ...layout.layers].reduce((markup, rect) => {
    const box: Record<"x" | "y" | "width" | "height", number> = {
      x: viewBox.minX + (rect.left - board.left) * unitX,
      y: viewBox.minY + (rect.top - board.top) * unitY,
      width: rect.width * unitX,
      height: rect.height * unitY,
    };
    const id = rect.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return markup.replace(new RegExp(`<image\\b[^>]*\\sid="${id}"[^>]*>`), (tag) =>
      (Object.keys(box) as Array<keyof typeof box>).reduce(
        (current, name) => current.replace(new RegExp(`(\\s${name}=")[^"]*(")`), `$1${format(box[name])}$2`),
        tag,
      ),
    );
  }, svg);
}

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
export function normalizePatternNextConfig(
  config: Record<string, unknown>,
): PatternNextConfig {
  const rawPattern = Array.isArray(config.pattern)
    ? config.pattern
    : Array.isArray(config.items)
      ? config.items
      : [];

  const pattern = rawPattern
    .map((item, index): PatternItem | null => {
      const record =
        item && typeof item === "object" && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : {};

      const image =
        extractMediaUrl(record.image) ??
        extractMediaUrl(record.pn_image) ??
        extractMediaUrl(item) ??
        null;

      if (!image) {
        return null;
      }

      return {
        id: extractText(record.id) ?? `pattern-${index + 1}`,
        image,
        copies: normalizePictureCopies(record.copies ?? record.pn_copies),
      };
    })
    .filter((item): item is PatternItem => item !== null);

  if (pattern.length < 2) {
    return {
      pattern,
      sequence: [],
      answer: null,
      choices: [],
      bg_image: extractMediaUrl(config.bg_image),
      time_limit: extractNumber(config.time_limit),
      lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    };
  }

  // At least two full repeats, or there is no pattern to have noticed.
  const repeats = Math.max(2, Math.min(4, Math.floor(extractNumber(config.repeats) ?? 2)));
  const tail = Math.max(0, Math.min(pattern.length - 1, Math.floor(extractNumber(config.tail) ?? 0)));
  const length = Math.min(pattern.length * repeats, 12) + tail;

  const sequence: PatternItem[] = [];
  for (let index = 0; index < length; index += 1) {
    const source = pattern[index % pattern.length];
    sequence.push({ id: `${source.id}-${index + 1}`, image: source.image, copies: source.copies });
  }

  const looksTheSame = (one: PatternItem, other: PatternItem) =>
    one.image === other.image && (one.copies ?? 1) === (other.copies ?? 1);
  const cards = pattern.filter((item, index) => pattern.findIndex((other) => looksTheSame(other, item)) === index);
  const next = pattern[length % pattern.length];
  const answer = cards.find((card) => looksTheSame(card, next)) ?? next;

  return {
    pattern,
    sequence,
    answer,
    choices: shuffle(cards),
    bg_image: extractMediaUrl(config.bg_image),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
  };
}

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
export function normalizeSortBinsConfig(
  config: Record<string, unknown>,
): SortBinsConfig {
  const rawBins = Array.isArray(config.bins) ? config.bins : [];

  const bins = rawBins
    .map((bin, index): SortBin | null => {
      const record =
        bin && typeof bin === "object" && !Array.isArray(bin)
          ? (bin as Record<string, unknown>)
          : {};

      const id =
        extractText(record.id) ??
        extractText(record.sb_bin_id) ??
        extractText(record.key) ??
        `bin-${index + 1}`;

      const label = extractText(record.label) ?? extractText(record.sb_bin_label);
      const image =
        extractMediaUrl(record.image) ?? extractMediaUrl(record.sb_bin_image);

      // A bin with neither a name nor a picture is invisible.
      if (!label && !image) {
        return null;
      }

      return { id, label, image, copies: normalizePictureCopies(record.copies ?? record.sb_bin_copies) };
    })
    .filter((bin): bin is SortBin => bin !== null);

  const binIds = new Set(bins.map((bin) => bin.id));

  const rawItems = Array.isArray(config.items) ? config.items : [];

  const items = rawItems
    .map((item, index): SortBinsItem | null => {
      const record =
        item && typeof item === "object" && !Array.isArray(item)
          ? (item as Record<string, unknown>)
          : {};

      const image =
        extractMediaUrl(record.image) ?? extractMediaUrl(record.sb_item_image);
      const binId =
        extractText(record.binId) ??
        extractText(record.sb_bin_id) ??
        extractText(record.bin) ??
        null;

      // An item pointing at a bin that does not exist can never be placed, so
      // it is dropped rather than left to make the game unwinnable.
      if (!image || !binId || !binIds.has(binId)) {
        return null;
      }

      return {
        id: extractText(record.id) ?? `sort-item-${index + 1}`,
        image,
        label: extractText(record.label),
        binId,
        copies: normalizePictureCopies(record.copies ?? record.sb_item_copies),
      };
    })
    .filter((item): item is SortBinsItem => item !== null);

  return {
    bins,
    items: shuffle(items),
    bg_image: extractMediaUrl(config.bg_image),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
  };
}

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
export function normalizeJigsawConfig(
  config: Record<string, unknown>,
): JigsawConfig {
  const clampAxis = (value: number | null, fallback: number): number =>
    Math.max(1, Math.min(4, Math.floor(value ?? fallback)));

  let columns = clampAxis(
    extractNumber(config.columns) ?? extractNumber(config.jig_columns),
    2,
  );
  let rows = clampAxis(
    extractNumber(config.rows) ?? extractNumber(config.jig_rows),
    2,
  );

  // 1×1 is a picture, not a puzzle. Grow the shorter axis rather than refuse.
  if (columns * rows < 2) {
    columns = 2;
    rows = 1;
  }

  const pieces: JigsawPiece[] = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      pieces.push({ id: `piece-${row + 1}-${column + 1}`, column, row });
    }
  }

  return {
    image:
      extractMediaUrl(config.image) ??
      extractMediaUrl(config.question_image) ??
      extractMediaUrl(config.bg_image) ??
      null,
    columns,
    rows,
    pieces,
    // Defaults on: without the picture underneath, a four-year-old is
    // rearranging abstract rectangles.
    showGuide: extractBoolean(config.show_guide) ?? true,
    alike: normalizeJigsawAlike(config.alike ?? config.jig_alike, columns * rows),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
  };
}

/**
 * The look-alike groups as the server sent them, made safe to play by: only
 * pieces this board has, a piece in one group only (two groups that share a
 * piece are one), groups of two or more, each in order.
 */
function normalizeJigsawAlike(value: unknown, pieceCount: number): number[][] {
  if (!Array.isArray(value)) {
    return [];
  }

  // Each piece points at a piece of its group; the root names the group.
  const parent = Array.from({ length: pieceCount }, (_, index) => index);
  const root = (piece: number): number => {
    let current = piece;
    while (parent[current] !== current) {
      current = parent[current];
    }
    return current;
  };

  for (const raw of value) {
    if (!Array.isArray(raw)) {
      continue;
    }

    const members = raw
      .map((item) => extractNumber(item))
      .filter(
        (piece): piece is number =>
          piece !== null && Number.isInteger(piece) && piece >= 0 && piece < pieceCount,
      );

    for (let index = 1; index < members.length; index++) {
      const left = root(members[0]);
      const right = root(members[index]);
      if (left !== right) {
        parent[Math.max(left, right)] = Math.min(left, right);
      }
    }
  }

  const groups = new Map<number, number[]>();
  for (let piece = 0; piece < pieceCount; piece++) {
    const key = root(piece);
    groups.set(key, [...(groups.get(key) ?? []), piece]);
  }

  return [...groups.values()].filter((group) => group.length >= 2);
}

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
export function jigsawCellAccepts(
  config: Pick<JigsawConfig, "alike">,
  piece: number,
  cell: number,
  filled: readonly number[] = [],
): boolean {
  if (filled.includes(cell)) {
    return false;
  }

  if (piece === cell) {
    return true;
  }

  return config.alike.some((group) => group.includes(piece) && group.includes(cell));
}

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
 * The board's share of the room's width. Filling a desktop window made a
 * four-piece puzzle read as wallpaper: a child could not see the picture.
 */
const JIGSAW_BOARD_SHARE = 0.42;
/**
 * …but the share never holds the board under this. On a phone on its side it
 * left the pieces small with a third of the screen empty (owner, 2026-11-07).
 */
const JIGSAW_BOARD_SHARE_FLOOR = 400;
/** The board never takes more of the room's height than this. */
const JIGSAW_BOARD_HEIGHT_SHARE = 0.84;
/**
 * A loose piece's side against its cell's. As big as its cell at most (owner,
 * 2026-11-10: the pieces of 12 and 16 were very small — as big as the room
 * allows); smaller only where that lets the board be bigger and the pieces no
 * smaller.
 */
const JIGSAW_PIECE_MAX = 1;
const JIGSAW_PIECE_MIN = 0.8;
/** A heap slot against its piece: room to lie a little askew. */
const JIGSAW_SLOT = 1.12;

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
export function layoutJigsaw(
  width: number,
  height: number,
  aspect: number,
  columns: number,
  rows: number,
): JigsawLayout {
  const cols = Math.max(1, Math.floor(columns));
  const rowCount = Math.max(1, Math.floor(rows));
  const count = cols * rowCount;
  const empty: JigsawLayout = {
    boardWidth: 0,
    boardHeight: 0,
    pieceWidth: 0,
    pieceHeight: 0,
    heapColumns: cols,
    heapRows: rowCount,
    slotWidth: 0,
    slotHeight: 0,
    heapWidth: 0,
    heapHeight: 0,
    gap: 0,
  };

  if (!(width > 0) || !(height > 0) || !(aspect > 0)) {
    return empty;
  }

  const gap = Math.round(clampNumber(width * 0.03, 8, 32));
  const room = width - gap;
  // A cell's height against its width.
  const cellTall = cols / (aspect * rowCount);
  const boardCap = Math.min(
    height * JIGSAW_BOARD_HEIGHT_SHARE * aspect,
    Math.max(width * JIGSAW_BOARD_SHARE, JIGSAW_BOARD_SHARE_FLOOR),
  );
  let best: { heapColumns: number; piece: number; board: number } | null = null;

  for (let heapColumns = 1; heapColumns <= count; heapColumns += 1) {
    const heapRows = Math.ceil(count / heapColumns);
    const across = heapColumns * JIGSAW_SLOT;
    // Where a piece as big as its largest share of a cell meets the heap's width.
    let board = Math.min(room / (1 + (across * JIGSAW_PIECE_MAX) / cols), boardCap);
    // The heap's height caps a piece whatever the board is.
    const byHeight = height / (heapRows * JIGSAW_SLOT * cellTall);
    let piece = Math.min((JIGSAW_PIECE_MAX * board) / cols, (room - board) / across, byHeight);

    // A piece held smaller by the height leaves the board room to grow, as long
    // as the piece stays its share of a cell and the heap still fits beside it.
    board = Math.min(boardCap, (piece * cols) / JIGSAW_PIECE_MIN, room - across * piece);
    piece = Math.min(piece, (JIGSAW_PIECE_MAX * board) / cols);

    if (!(board > 0) || !(piece > 0)) {
      continue;
    }

    // Pieces within a few percent of each other are as big to a child: then the
    // bigger board wins, then the board's own shape.
    const alike = best !== null && Math.abs(piece - best.piece) <= best.piece * 0.04;
    const better =
      !best ||
      (!alike && piece > best.piece) ||
      (alike &&
        (board > best.board + 0.5 ||
          (Math.abs(board - best.board) <= 0.5 && Math.abs(heapColumns - cols) < Math.abs(best.heapColumns - cols))));

    if (better) {
      best = { heapColumns, piece, board };
    }
  }

  if (!best) {
    return { ...empty, gap };
  }

  const boardWidth = Math.floor(best.board);
  const pieceWidth = Math.floor(best.piece);
  const pieceHeight = Math.floor(best.piece * cellTall);
  const slotWidth = Math.floor(best.piece * JIGSAW_SLOT);
  const slotHeight = Math.floor(best.piece * cellTall * JIGSAW_SLOT);
  const heapRows = Math.ceil(count / best.heapColumns);

  return {
    boardWidth,
    boardHeight: boardWidth / aspect,
    pieceWidth,
    pieceHeight,
    heapColumns: best.heapColumns,
    heapRows,
    slotWidth,
    slotHeight,
    heapWidth: slotWidth * best.heapColumns,
    heapHeight: slotHeight * heapRows,
    gap,
  };
}

export function normalizeDragDropMatchConfig(
  config: Record<string, unknown>,
): DragDropMatchConfig {
  const rawZones = Array.isArray(config.zones)
    ? config.zones
    : Array.isArray(config.ddm_zones)
      ? config.ddm_zones
      : Array.isArray(config.drop_zones)
        ? config.drop_zones
        : [];
  const rawItems = Array.isArray(config.ddm_items)
    ? config.ddm_items
    : Array.isArray(config.draggable_items)
      ? config.draggable_items
      : Array.isArray(config.items)
        ? config.items
        : [];

  const seenZoneKeys = new Set<string>();
  const zones = rawZones
    .map((zone, index): DragDropMatchZone | null => {
      const record = asRecord(zone);
      if (!record) {
        return null;
      }

      const matchKey =
        extractText(record.match_key) ??
        extractText(record.ddm_match_key) ??
        extractText(record.target_key) ??
        extractText(record.key);
      if (!matchKey) {
        return null;
      }

      const normalizedMatchKey = normalizeValue(matchKey);
      if (!normalizedMatchKey || seenZoneKeys.has(normalizedMatchKey)) {
        return null;
      }

      const x =
        extractNumber(record.x) ??
        extractNumber(record.ddm_x) ??
        extractNumber(record.zone_x) ??
        extractNumber(record.left);
      const y =
        extractNumber(record.y) ??
        extractNumber(record.ddm_y) ??
        extractNumber(record.zone_y) ??
        extractNumber(record.top);
      const width =
        extractNumber(record.width) ??
        extractNumber(record.ddm_width) ??
        extractNumber(record.zone_width) ??
        extractNumber(record.w);
      const height =
        extractNumber(record.height) ??
        extractNumber(record.ddm_height) ??
        extractNumber(record.zone_height) ??
        extractNumber(record.h);

      if (x === null || y === null || width === null || height === null) {
        return null;
      }

      const clampedX = clampPercentage(x);
      const clampedY = clampPercentage(y);
      const clampedWidth = clampPercentage(width);
      const clampedHeight = clampPercentage(height);
      const finalWidth = Math.min(clampedWidth, 100 - clampedX);
      const finalHeight = Math.min(clampedHeight, 100 - clampedY);

      if (finalWidth <= 0 || finalHeight <= 0) {
        return null;
      }

      const promptType = normalizeDragDropPromptType(
        record.prompt_type ?? record.ddm_prompt_type ?? record.type,
      );
      const promptText =
        extractText(record.prompt_text) ??
        extractText(record.ddm_prompt_text) ??
        extractText(record.prompt_value) ??
        extractText(record.label) ??
        extractText(record.title) ??
        extractText(record.number);
      const promptImage =
        extractMediaUrl(record.prompt_image) ??
        extractMediaUrl(record.ddm_prompt_image) ??
        extractMediaUrl(record.image);

      if (promptType === "image" && !promptImage) {
        return null;
      }

      seenZoneKeys.add(normalizedMatchKey);

      return {
        id:
          extractText(record.id) ??
          extractText(record.zone_id) ??
          extractText(record.ddm_zone_id) ??
          `drag_drop_zone_${index + 1}`,
        matchKey,
        x: clampedX,
        y: clampedY,
        width: finalWidth,
        height: finalHeight,
        promptType,
        promptText: promptType === "image" ? null : promptText ?? `${index + 1}`,
        promptImage,
      };
    })
    .filter((zone): zone is DragDropMatchZone => Boolean(zone));

  const seenItemKeys = new Set<string>();
  const items = rawItems
    .map((item, index): DragDropMatchItem | null => {
      const record = asRecord(item);
      if (!record) {
        return null;
      }

      const matchKey =
        extractText(record.match_key) ??
        extractText(record.ddm_match_key) ??
        extractText(record.target_key) ??
        extractText(record.key);
      const image =
        extractMediaUrl(record.image) ??
        extractMediaUrl(record.ddm_item_image) ??
        extractMediaUrl(record.item_image) ??
        extractMediaUrl(record.picture) ??
        extractMediaUrl(record.photo);

      if (!matchKey || !image) {
        return null;
      }

      const normalizedMatchKey = normalizeValue(matchKey);
      if (!normalizedMatchKey || seenItemKeys.has(normalizedMatchKey)) {
        return null;
      }

      seenItemKeys.add(normalizedMatchKey);

      return {
        id:
          extractText(record.id) ??
          extractText(record.item_id) ??
          extractText(record.ddm_item_id) ??
          `drag_drop_item_${index + 1}`,
        image,
        label:
          extractText(record.label) ??
          extractText(record.title) ??
          extractText(record.name) ??
          null,
        matchKey,
      };
    })
    .filter((item): item is DragDropMatchItem => Boolean(item));

  const validMatchKeys = new Set(
    zones
      .map((zone) => normalizeValue(zone.matchKey))
      .filter((zoneKey) => items.some((item) => normalizeValue(item.matchKey) === zoneKey)),
  );

  const filteredZones = zones.filter((zone) => validMatchKeys.has(normalizeValue(zone.matchKey)));
  const filteredItems = items.filter((item) => validMatchKeys.has(normalizeValue(item.matchKey)));
  const boardWidth =
    extractNumber(config.board_width) ??
    extractNumber(config.ddm_board_width) ??
    extractNumber(config.bg_width) ??
    extractNumber(config.background_width) ??
    1600;
  const boardHeight =
    extractNumber(config.board_height) ??
    extractNumber(config.ddm_board_height) ??
    extractNumber(config.bg_height) ??
    extractNumber(config.background_height) ??
    900;

  return {
    // Shuffled here, like sort_bins: the authored order is nearly always zone by
    // zone, which would hand the answer over, and both players must shuffle alike.
    items: shuffle(filteredItems),
    zones: filteredZones,
    time_limit:
      extractNumber(config.time_limit) ??
      extractNumber(config.ddm_time_limit) ??
      extractNumber(config.drag_drop_time_limit),
    bg_image: normalizeBackground(config),
    board_width: Math.max(1, Math.round(boardWidth)),
    board_height: Math.max(1, Math.round(boardHeight)),
    zone_style: normalizeDragDropZoneStyle(
      config.zone_style ?? config.ddm_zone_style ?? config.drop_zone_style,
    ),
  };
}

export function normalizeSelectOptionConfig(
  config: Record<string, unknown>,
): SelectOptionConfig {
  const rawItems = Array.isArray(config.so_items)
    ? config.so_items
    : Array.isArray(config.select_option_items)
      ? config.select_option_items
      : Array.isArray(config.scene_options)
        ? config.scene_options
        : Array.isArray(config.select_items)
          ? config.select_items
          : Array.isArray(config.items)
            ? config.items
            : [];

  const items = rawItems
    .map((item, index): SelectOptionItem | null => {
      const record = asRecord(item);
      if (!record) {
        return null;
      }

      const image =
        extractMediaUrl(record.image) ??
        extractMediaUrl(record.so_image) ??
        extractMediaUrl(record.option_image) ??
        extractMediaUrl(record.picture) ??
        extractMediaUrl(record.photo);
      const x =
        extractNumber(record.x) ??
        extractNumber(record.so_x) ??
        extractNumber(record.option_x) ??
        extractNumber(record.left);
      const y =
        extractNumber(record.y) ??
        extractNumber(record.so_y) ??
        extractNumber(record.option_y) ??
        extractNumber(record.top);
      const width =
        extractNumber(record.width) ??
        extractNumber(record.so_width) ??
        extractNumber(record.option_width) ??
        extractNumber(record.w);
      const height =
        extractNumber(record.height) ??
        extractNumber(record.so_height) ??
        extractNumber(record.option_height) ??
        extractNumber(record.h);

      if (!image || x === null || y === null) {
        return null;
      }

      const clampedX = clampPercentage(x);
      const clampedY = clampPercentage(y);
      const clampedWidth = clampPercentage(width ?? DEFAULT_SELECT_OPTION_WIDTH);
      const clampedHeight = clampPercentage(height ?? DEFAULT_SELECT_OPTION_HEIGHT);
      const finalWidth = Math.min(clampedWidth, 100 - clampedX);
      const finalHeight = Math.min(clampedHeight, 100 - clampedY);

      if (finalWidth <= 0 || finalHeight <= 0) {
        return null;
      }

      return {
        id:
          extractText(record.id) ??
          extractText(record.so_item_id) ??
          extractText(record.option_id) ??
          `select_option_item_${index + 1}`,
        image,
        label:
          extractText(record.label) ??
          extractText(record.title) ??
          extractText(record.name) ??
          null,
        x: clampedX,
        y: clampedY,
        width: finalWidth,
        height: finalHeight,
        isCorrect:
          extractBoolean(record.is_correct) ??
          extractBoolean(record.so_is_correct) ??
          extractBoolean(record.correct) ??
          false,
      };
    })
    .filter((item): item is SelectOptionItem => Boolean(item));

  const boardWidth =
    extractNumber(config.board_width) ??
    extractNumber(config.so_board_width) ??
    extractNumber(config.bg_width) ??
    extractNumber(config.background_width) ??
    1600;
  const boardHeight =
    extractNumber(config.board_height) ??
    extractNumber(config.so_board_height) ??
    extractNumber(config.bg_height) ??
    extractNumber(config.background_height) ??
    900;

  return {
    items,
    time_limit:
      extractNumber(config.time_limit) ??
      extractNumber(config.so_time_limit) ??
      extractNumber(config.select_option_time_limit),
    lives: Math.max(
      1,
      Math.floor(
        extractNumber(config.lives) ??
          extractNumber(config.so_lives) ??
          extractNumber(config.select_option_lives) ??
          3,
      ),
    ),
    bg_image: normalizeBackground(config),
    board_width: Math.max(1, Math.round(boardWidth)),
    board_height: Math.max(1, Math.round(boardHeight)),
    layout: extractText(config.layout) === "scene" ? "scene" : "free",
  };
}

export function normalizeMemoryCardsConfig(
  config: Record<string, unknown>,
): MemoryCardsConfig {
  const rawPairs = Array.isArray(config.pairs)
    ? config.pairs
    : Array.isArray(config.items)
      ? config.items
      : [];

  const pairs = rawPairs
    .map((pair, index): MemoryPair | null => {
      const record = asRecord(pair);
      if (!record) {
        return null;
      }

      const faceA =
        normalizeMemoryFace(record.a) ??
        normalizeMemoryFace(record.first) ??
        normalizeMemoryFace(record.left) ??
        normalizeMemoryFace(record.card_a);
      const faceB =
        normalizeMemoryFace(record.b) ??
        normalizeMemoryFace(record.second) ??
        normalizeMemoryFace(record.right) ??
        normalizeMemoryFace(record.card_b);

      if (!faceA || !faceB) {
        return null;
      }

      return {
        id: extractText(record.id) ?? `pair_${index + 1}`,
        a: faceA,
        b: faceB,
      };
    })
    .filter((pair): pair is MemoryPair => Boolean(pair));

  const maxMoves =
    extractNumber(config.max_moves) ??
    extractNumber(config.moves_limit) ??
    extractNumber(config.memory_max_moves) ??
    extractNumber(config.memory_cards_max_moves) ??
    extractNumber(config.mc_max_moves);

  return {
    pairs,
    time_limit: extractNumber(config.time_limit),
    max_moves: maxMoves !== null ? Math.max(1, Math.floor(maxMoves)) : null,
    bg_image: normalizeBackground(config),
  };
}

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
export function normalizeConnectPairsConfig(
  config: Record<string, unknown>,
): ConnectPairsConfig {
  const rawPairs = Array.isArray(config.pairs)
    ? config.pairs
    : Array.isArray(config.cp_pairs)
      ? config.cp_pairs
      : [];
  const seen = new Set<string>();

  const pairs = rawPairs
    .map((pair, index): ConnectPairsPair | null => {
      const record = asRecord(pair);
      if (!record) {
        return null;
      }

      const left =
        normalizeMemoryFace(record.left) ??
        normalizeMemoryFace(record.a) ??
        normalizeMemoryFace(record.first);
      const right =
        normalizeMemoryFace(record.right) ??
        normalizeMemoryFace(record.b) ??
        normalizeMemoryFace(record.second);

      if (!left || !right) {
        return null;
      }

      // Taps are told apart by pair id, so two pairs may never share one.
      let id = extractText(record.id) ?? `pair_${index + 1}`;
      while (seen.has(id)) {
        id = `${id}_${index + 1}`;
      }
      seen.add(id);

      return { id, left, right };
    })
    .filter((pair): pair is ConnectPairsPair => Boolean(pair))
    .slice(0, CONNECT_PAIRS_MAX);

  const ids = pairs.map((pair) => pair.id);
  const leftOrder = shuffle(ids);
  const bg = normalizeBackground(config);
  const pictures = pairs.flatMap((pair) =>
    [pair.left, pair.right].filter((face) => face.type === "image").map((face) => face.value),
  );

  return {
    pairs,
    leftOrder,
    rightOrder: shuffleAcross(leftOrder),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    bg_image: bg,
    imageUris: Array.from(new Set(bg ? [...pictures, bg] : pictures)),
  };
}

/** A shuffle of `order` where no id keeps its position (for two ids or more). */
function shuffleAcross(order: readonly string[]): string[] {
  if (order.length < 2) {
    return [...order];
  }

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const next = shuffle(order);
    if (next.every((id, index) => id !== order[index])) {
      return next;
    }
  }

  // Practically unreachable; a rotation never keeps a position either.
  return [...order.slice(1), order[0]];
}

const DEFAULT_SVG_VIEW_BOX: SvgViewBox = { minX: 0, minY: 0, width: 100, height: 100 };

export function parseSvgViewBox(svg: unknown): SvgViewBox {
  if (typeof svg !== "string") {
    return { ...DEFAULT_SVG_VIEW_BOX };
  }

  const match = svg.match(
    /viewBox\s*=\s*["']\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)\s*["']/i,
  );

  if (match) {
    const [, minX, minY, width, height] = match.map(Number);
    return { minX, minY, width: width || 100, height: height || 100 };
  }

  const widthMatch = svg.match(/\bwidth\s*=\s*["']([\d.]+)/i);
  const heightMatch = svg.match(/\bheight\s*=\s*["']([\d.]+)/i);

  return {
    minX: 0,
    minY: 0,
    width: widthMatch ? Number(widthMatch[1]) || 100 : 100,
    height: heightMatch ? Number(heightMatch[1]) || 100 : 100,
  };
}

function normalizeSlotId(value: unknown): string | null {
  const text = extractText(value);
  if (!text) {
    return null;
  }

  const trimmed = text.trim();
  // Authors may type just the number; map "1" -> "slot_1" to match the scene ids.
  if (/^\d+$/.test(trimmed)) {
    return `slot_${Number(trimmed)}`;
  }

  return trimmed;
}

const SVG_REMOTE_HREF = /\b(?:xlink:)?href\s*=\s*(["'])(https?:\/\/[^"']+)\1/gi;

/** The http(s) pictures an SVG's `<image>` elements load, in document order. */
export function extractSvgImageUris(svg: string | null | undefined): string[] {
  if (!svg) {
    return [];
  }

  const uris: string[] = [];
  for (const match of svg.matchAll(SVG_REMOTE_HREF)) {
    uris.push(match[2].replace(/&amp;/g, "&"));
  }
  return uris;
}

export function normalizeSvgAssembleConfig(
  game: AuthoredGame,
  config: Record<string, unknown>,
): SvgAssembleConfig {
  const sceneSvg =
    extractText(config.question_svg) ??
    extractText(config.scene_svg) ??
    extractText(config.scene) ??
    extractText(config.svg) ??
    null;
  const viewBox = parseSvgViewBox(sceneSvg);

  const buildSlot = (raw: unknown, index: number): SvgAssembleSlot | null => {
    const record = asRecord(raw);
    if (!record) {
      return null;
    }

    return {
      id: normalizeSlotId(record.id) ?? `slot_${index + 1}`,
      x: extractNumber(record.x) ?? 0,
      y: extractNumber(record.y) ?? 0,
      width: extractNumber(record.width) ?? extractNumber(record.w) ?? viewBox.width,
      height: extractNumber(record.height) ?? extractNumber(record.h) ?? viewBox.height,
    };
  };

  // Preferred: a `slots` array (multi-slot). Fall back to the legacy single `slot`.
  let slots = (Array.isArray(config.slots) ? config.slots : [])
    .map((slot, index) => buildSlot(slot, index))
    .filter((slot): slot is SvgAssembleSlot => Boolean(slot));

  if (slots.length === 0) {
    const rawSlot =
      asRecord(config.slot) ?? asRecord(config.answer_slot) ?? asRecord(config.scene_slot);
    const single = rawSlot
      ? buildSlot(rawSlot, 0)
      : { id: "slot_1", x: 0, y: 0, width: viewBox.width, height: viewBox.height };
    slots = single ? [single] : [];
  }

  const slotIds = new Set(slots.map((slot) => slot.id));

  // Sent only for a composed scene, whose pictures carry these ids in the markup.
  const layers = Array.isArray(config.layers)
    ? config.layers
      .map((raw, index): SvgAssembleSlot | null => {
        const slot = buildSlot(raw, index);
        return slot ? { ...slot, id: extractText(asRecord(raw)?.id) ?? `layer_${index + 1}` } : null;
      })
      .filter((layer): layer is SvgAssembleSlot => Boolean(layer))
    : null;

  const rawAnswers = Array.isArray(config.answers)
    ? config.answers
    : extractOptionsSource(config);
  const answers = rawAnswers
    .map((answer, index): SvgAssembleAnswer | null => {
      const record = asRecord(answer);
      if (!record) {
        return null;
      }

      const svg =
        extractText(record.svg) ??
        extractText(record.answer_svg) ??
        extractText(record.piece_svg) ??
        extractText(record.image_svg);

      if (!svg) {
        return null;
      }

      const slotId = normalizeSlotId(
        record.slot ?? record.slot_id ?? record.target ?? record.target_slot ?? record.answer_slot,
      );

      return {
        id: extractText(record.id) ?? extractText(record.key) ?? `${game.id}-answer-${index}`,
        svg,
        label:
          extractText(record.label) ??
          extractText(record.title) ??
          extractText(record.name) ??
          null,
        isCorrect:
          extractBoolean(record.is_correct) ??
          extractBoolean(record.correct) ??
          extractBoolean(record.isCorrect) ??
          false,
        // Only keep a binding the scene can actually satisfy.
        slotId: slotId && slotIds.has(slotId) ? slotId : null,
      };
    })
    .filter((answer): answer is SvgAssembleAnswer => Boolean(answer));

  const correctAnswers = answers.filter((answer) => answer.isCorrect);
  // Legacy single-correct content carries no per-answer binding: route the one
  // correct piece into the first slot so older lessons keep working.
  if (
    !correctAnswers.some((answer) => answer.slotId) &&
    correctAnswers.length > 0 &&
    slots.length > 0
  ) {
    correctAnswers[0].slotId = slots[0].id;
  }

  // Drop correct pieces with no reachable slot: they could never be placed, so
  // showing them would unfairly punish a tap. Distractors (not correct) stay.
  const playableAnswers = answers.filter((answer) => !answer.isCorrect || answer.slotId);

  const requiredSlotIds = [
    ...new Set(
      playableAnswers
        .filter((answer) => answer.isCorrect)
        .map((answer) => answer.slotId)
        .filter((id): id is string => Boolean(id) && slotIds.has(id as string)),
    ),
  ];

  return {
    questionSvg: sceneSvg,
    viewBox,
    slots,
    layers,
    requiredSlotIds,
    slot: slots[0],
    answers: playableAnswers,
    imageUris: [
      ...new Set([
        ...extractSvgImageUris(sceneSvg),
        ...playableAnswers.flatMap((answer) => extractSvgImageUris(answer.svg)),
      ]),
    ],
    bg_image: normalizeBackground(config),
    time_limit:
      extractNumber(config.time_limit) ?? extractNumber(config.svg_assemble_time_limit) ?? 60,
    lives: Math.max(
      1,
      Math.floor(
        extractNumber(config.lives) ?? extractNumber(config.svg_assemble_lives) ?? 3,
      ),
    ),
  };
}

export function createClientEventId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Fisher-Yates. Card order is part of the game, so both platforms must shuffle
 * the same way rather than each reaching for its own helper.
 */
export function shuffle<T>(items: readonly T[]): T[] {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [next[index], next[swap]] = [next[swap], next[index]];
  }

  return next;
}

// ---------------------------------------------------------------------------
// Play rules both renderers must agree on.
//
// Everything below used to live in the two players as local constants and
// helpers, and had drifted: the same drop counted as a hit on one platform and
// a miss on the other, a mistake cost the first-attempt bonus in the app but
// not on the web, a zone sat on the artwork on one screen and beside it on the
// other. Keeping the numbers here is the only way to keep them equal.
// ---------------------------------------------------------------------------

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Why a game ended without a pass. Stored with the attempt; the web player
 * maps each one to a message.
 */
export type GameFailureReason = "timeout" | "lives_out" | "wrong_catch" | "moves_out";

export const FAILURE_REASON = {
  timeout: "timeout",
  livesOut: "lives_out",
  /** Catch Correct only: the last life went on a wrong catch (on a right item let fall it is `livesOut`). */
  wrongCatch: "wrong_catch",
  movesOut: "moves_out",
} as const satisfies Record<string, GameFailureReason>;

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
export const HELP_LADDER = { narrowFrom: 2, showFrom: 3, sayAgainAfterMs: 1000 } as const;

export const GENTLE_PLAY_AGE_MAX = 5;

export type HelpStep = "none" | "narrow" | "show";

/** The help a step has earned after this many mistakes on it. */
export function helpStepAfter(mistakesOnStep: number): HelpStep {
  if (!(mistakesOnStep >= HELP_LADDER.narrowFrom)) return "none";
  return mistakesOnStep >= HELP_LADDER.showFrom ? "show" : "narrow";
}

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
export type ExplainPart = { text: string; show: string[]; keep: boolean };

/** One explanation as a game's answer sends it, in the game's language. */
export type ExplainLine = { parts: ExplainPart[]; clip: string; starts: number[] };

const EXPLAIN_MARK = /\{(\+?)([^{}]*)\}/g;

/** A line's parts: its words, each with what it lights. Words before the first mark light nothing. */
export function parseExplainLine(markup: string): ExplainPart[] {
  const parts: ExplainPart[] = [];
  let show: string[] = [];
  let keep = false;
  let from = 0;
  const push = (text: string) => {
    if (text.trim() !== "") parts.push({ text, show, keep });
  };

  for (const mark of String(markup ?? "").matchAll(EXPLAIN_MARK)) {
    push(markup.slice(from, mark.index));
    keep = mark[1] === "+";
    show = mark[2].split(",").map((key) => key.trim()).filter((key) => key !== "");
    from = (mark.index ?? 0) + mark[0].length;
  }
  push(String(markup ?? "").slice(from));

  return parts;
}

/** The words of a line as the voice reads them: the marks taken out, the spaces tidied. */
export function explainSpokenText(markup: string): string {
  return parseExplainLine(markup).map((part) => part.text).join("").replace(/\s+/g, " ").trim();
}

/** Every key a line lights, once each, in order. */
export function explainLineKeys(markup: string): string[] {
  return [...new Set(parseExplainLine(markup).flatMap((part) => part.show))];
}

/** The part being said at this second of the clip, -1 before the first. */
export function explainPartAt(starts: readonly number[], seconds: number): number {
  let now = -1;
  starts.forEach((start, index) => {
    if (seconds + EXPLAIN_TIMING.leadSeconds >= start) now = index;
  });
  return now;
}

/**
 * What lights an element as the words that name it are said: `leadSeconds`
 * ahead of them, so the eye finds it as the ear hears it.
 */
export const EXPLAIN_TIMING = { leadSeconds: 0.05, afterWrongMs: 350, betweenLinesMs: 250 } as const;

/**
 * What a step's mistake brings beside its line (docs/mistake-explanations.md):
 *
 * - played gently (2–5): from the second mistake what was tapped goes away
 *   (`leave`); from the third the right answer is shown and explained (`show`);
 * - 5+: nothing goes away; from the second mistake the right answer is shown;
 * - either way it is shown at once when no wrong answer of the step is left
 *   untried (`wrongLeft` 0) — nothing else is left to choose.
 */
export const EXPLAIN_LADDER = { showFromOlder: 2 } as const;

export function explainLadder(input: { gentle: boolean; mistakesOnStep: number; wrongLeft?: number | null }): { leave: boolean; show: boolean } {
  const mistakes = Number.isFinite(input.mistakesOnStep) ? input.mistakesOnStep : 0;
  const noneLeft = input.wrongLeft === 0;
  if (input.gentle) {
    return { leave: mistakes >= HELP_LADDER.narrowFrom, show: mistakes >= HELP_LADDER.showFrom || (mistakes >= 1 && noneLeft) };
  }
  return { leave: false, show: mistakes >= EXPLAIN_LADDER.showFromOlder || (mistakes >= 1 && noneLeft) };
}

/** Whether an age group plays gently: its ages end by 5. A group with no end ("5+") does not. */
export function playsGently(ageMax: number | null | undefined): boolean {
  return typeof ageMax === "number" && Number.isFinite(ageMax) && ageMax > 0 && ageMax <= GENTLE_PLAY_AGE_MAX;
}

/**
 * The smallest a thing to tap may be, in pixels (owner, 2026-12-08, from the
 * platform's critical analysis: pictures of a scene were tapped in boxes of 30
 * and less): 48, and 64 for the youngest — the games played gently, ages 2–5.
 * A smaller picture keeps its size; the box that takes its tap grows round it.
 */
export const MIN_TAP_TARGET = { all: 48, young: 64 } as const;

export type TapBox = { left: number; top: number; width: number; height: number };

/** The box that takes a thing's tap: the thing's own, grown round its middle to at least `min` each way. */
export function tapBoxAround(rect: TapBox, min: number): TapBox {
  const width = Math.max(rect.width, min);
  const height = Math.max(rect.height, min);
  return {
    left: rect.left - (width - rect.width) / 2,
    top: rect.top - (height - rect.height) / 2,
    width,
    height,
  };
}

/**
 * The "halfway there" cheer. Fires once, when the child reaches the midpoint
 * of a game with more than two steps, and never on the last step — the win
 * sound covers that. A two-step game gets the ordinary "correct" instead:
 * cheering "halfway" after the first of two is noise.
 */
export function shouldPlayHalfway(next: number, total: number): boolean {
  return total > 2 && next >= Math.ceil(total / 2) && next < total;
}

/**
 * Whether an authored label is a picture (URL or path) rather than text.
 * Catch Correct items may be either, and both renderers must draw the same
 * thing for the same label.
 */
export function isImageReference(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }

  return (
    /^https?:\/\//i.test(trimmed) ||
    // A letter drawn in code comes as the picture itself (letterPictureUri).
    /^data:image\//i.test(trimmed) ||
    trimmed.startsWith("/") ||
    /\.(jpe?g|gif|png|svg|webp)(\?.*)?$/i.test(trimmed)
  );
}

// --- Catch Correct ----------------------------------------------------------

/** Spawn interval floor: below this the screen fills faster than a child can look. */
export const CATCH_CORRECT_MIN_FREQUENCY_MS = 500;
/**
 * Fall duration bounds: faster is unplayable, slower is boring. The slowest was 6840 ms, so
 * every speed under about 66 fell alike and an author's slower 50–60 did nothing; 9000 ms lets
 * them be slower (owner, 2026-11-21: «подними предел до 9 секунд»).
 */
export const CATCH_CORRECT_MIN_FALL_MS = 2400;
export const CATCH_CORRECT_MAX_FALL_MS = 9000;

/** Demo items for a game authored without any, so it is still playable. */
export const DEFAULT_CATCH_CORRECT_ITEMS: ReadonlyArray<{ label: string; correct: boolean }> = [
  { label: "🍎", correct: true },
  { label: "🍌", correct: true },
  { label: "👟", correct: false },
  { label: "🚗", correct: false },
];

/**
 * How long one item takes to cross the stage, from the authored `speed`: a
 * tenth quicker than it was, the slowest fall too (owner, 2026-11-03, "совсем
 * чуть-чуть"). A right item that falls past costs a life in both players, as a
 * wrong catch does; the last life lost so ends the game as `livesOut`.
 */
export function catchCorrectFallDurationMs(speed: number): number {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 120;
  return Math.round(
    clampNumber((100000 / safeSpeed) * 4.5, CATCH_CORRECT_MIN_FALL_MS, CATCH_CORRECT_MAX_FALL_MS),
  );
}

/**
 * Catch Correct played gently (HELP_LADDER): no lives, and each mistake — a
 * wrong catch, a right thing let fall — makes what falls after it a quarter
 * slower, twice as slow at most.
 */
export function gentleCatchFallFactor(mistakes: number): number {
  const count = Number.isFinite(mistakes) && mistakes > 0 ? mistakes : 0;
  return Math.min(2, 1 + 0.25 * count);
}

// --- Sort Bins --------------------------------------------------------------

export type SquaresFit = { side: number; columns: number; rows: number };

/**
 * The biggest squares `count` things can be in a box, `gap` apart: the grid
 * is chosen for them, the fewer rows when two grids give the same.
 */
export function fitSquares(width: number, height: number, count: number, gap = 0): SquaresFit {
  const total = Math.max(1, Math.floor(count));
  let best: SquaresFit = { side: 0, columns: total, rows: 1 };

  if (width <= 0 || height <= 0) {
    return best;
  }

  for (let columns = 1; columns <= total; columns += 1) {
    const rows = Math.ceil(total / columns);
    const side = Math.floor(
      Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows),
    );

    if (side > best.side || (side === best.side && side > 0 && rows < best.rows)) {
      best = { side: Math.max(0, side), columns, rows };
    }
  }

  return best;
}

/** No tile of the tray is longer than this on a side: a big screen makes no giants. */
export const SORT_BINS_TILE_MAX = 190;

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
export function layoutSortBinsTray(
  width: number,
  height: number,
  count: number,
  reserveLeft = 0,
): SortBinsTrayLayout {
  if (width <= 0 || height <= 0) {
    return { tile: 0, columns: Math.max(1, Math.floor(count)), gap: 0, left: 0, width: 0 };
  }

  const reserve = clampNumber(reserveLeft, 0, width);
  const gap = Math.round(clampNumber(Math.min(width, height) * 0.07, 6, 14));
  const fit = fitSquares(width - reserve, height, count, gap);
  const tile = Math.min(fit.side, SORT_BINS_TILE_MAX);
  const block = fit.columns * tile + (fit.columns - 1) * gap;

  return {
    tile,
    columns: fit.columns,
    gap,
    left: Math.round(Math.max(reserve, (width - block) / 2)),
    width: block,
  };
}

/**
 * The side of a thing lying in its group (`width` x `height`, the room for
 * the group's things). It fills that room: `most`, the most things one group
 * ends with, are as big as they can all be in it, so the first thing sorted
 * already has its place's size and none shrinks as the group fills. Kept to
 * the tray's tile it was too small on a phone on its side: a group had the
 * room for things twice that size and showed them as icons. Before the room
 * is measured, a thing is as big as a tile (`tile`).
 */
export function sortBinsSortedSide(width: number, height: number, most: number, tile: number, gap = 4): number {
  if (width <= 0 || height <= 0) {
    return Math.max(0, Math.floor(tile));
  }

  return Math.max(0, Math.min(SORT_BINS_TILE_MAX, fitSquares(width, height, most, gap).side));
}

// --- Image Order ------------------------------------------------------------

/** No tile of the order game is longer than this on a side: a big screen makes no giants. */
export const IMAGE_ORDER_TILE_MAX = 220;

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
export function layoutImageOrder(
  width: number,
  height: number,
  count: number,
  bankCount: number,
  reserveLeft = 0,
): ImageOrderLayout {
  const total = Math.max(1, Math.floor(count));
  const bank = Math.max(0, Math.min(total, Math.floor(bankCount)));
  const empty: ImageOrderLayout = {
    tile: 0,
    columns: total,
    slotRows: 1,
    bankRows: bank > 0 ? 1 : 0,
    gap: 0,
    padding: 0,
    sectionGap: 0,
    panelWidth: 0,
    slotPanelHeight: 0,
    bankPanelHeight: 0,
    left: 0,
    top: 0,
  };

  if (width <= 0 || height <= 0) {
    return empty;
  }

  const reserve = clampNumber(reserveLeft, 0, width);
  const gap = Math.round(clampNumber(Math.min(width, height) * 0.03, 6, 14));
  const padding = gap;
  const sectionGap = bank > 0 ? gap : 0;
  const panels = bank > 0 ? 2 : 1;
  let best = { tile: 0, columns: total, slotRows: 1, bankRows: bank > 0 ? 1 : 0 };

  for (let columns = 1; columns <= total; columns += 1) {
    const slotRows = Math.ceil(total / columns);
    const bankRows = bank > 0 ? Math.ceil(bank / columns) : 0;
    const across = (width - reserve - padding * 2 - gap * (columns - 1)) / columns;
    const down =
      (height - panels * padding * 2 - sectionGap - gap * (slotRows - 1) - gap * Math.max(0, bankRows - 1)) /
      (slotRows + bankRows);
    const tile = Math.max(0, Math.floor(Math.min(across, down, IMAGE_ORDER_TILE_MAX)));
    const rows = slotRows + bankRows;

    if (tile > best.tile || (tile === best.tile && tile > 0 && rows < best.slotRows + best.bankRows)) {
      best = { tile, columns, slotRows, bankRows };
    }
  }

  if (best.tile <= 0) {
    return { ...empty, gap, padding, sectionGap };
  }

  const panelWidth = best.columns * best.tile + gap * (best.columns - 1) + padding * 2;
  const slotPanelHeight = best.slotRows * best.tile + gap * (best.slotRows - 1) + padding * 2;
  const bankPanelHeight =
    best.bankRows > 0 ? best.bankRows * best.tile + gap * (best.bankRows - 1) + padding * 2 : 0;

  return {
    ...best,
    gap,
    padding,
    sectionGap,
    panelWidth,
    slotPanelHeight,
    bankPanelHeight,
    left: Math.round(Math.max(reserve, (width - panelWidth) / 2)),
    top: Math.round(Math.max(0, (height - slotPanelHeight - sectionGap - bankPanelHeight) / 2)),
  };
}

// --- Memory Cards -----------------------------------------------------------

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
export const MEMORY_CARD_MAX_SIDE = 230;
/** A card fills its cell, but is never more than this much longer one way than the other. */
const MEMORY_CARD_STRETCH = 1.3;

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
export function layoutMemoryCards(
  width: number,
  height: number,
  count: number,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): MemoryCardsLayout {
  const total = Math.max(1, Math.floor(count));

  if (width <= 0 || height <= 0) {
    return { columns: total, rows: 1, cardWidth: 0, cardHeight: 0, gap: 0, left: 0, top: 0, width: 0, height: 0 };
  }

  const edge = clampNumber(Math.min(width, height) * 0.025, 6, 20);
  const frame = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    right: width - (insets.right ?? 0) - edge,
    bottom: height - (insets.bottom ?? 0) - edge,
  };
  const gap = Math.round(
    clampNumber(Math.min(frame.right - frame.left, frame.bottom - frame.top) * 0.03, 6, 18),
  );

  type Area = { left: number; top: number; right: number; bottom: number };
  type Fit = MemoryCardsLayout & { side: number };

  const fit = (area: Area): Fit | null => {
    const areaWidth = area.right - area.left;
    const areaHeight = area.bottom - area.top;
    let best: { columns: number; rows: number; w: number; h: number } | null = null;

    for (let columns = 1; columns <= total; columns += 1) {
      const rows = Math.ceil(total / columns);
      const cellWidth = (areaWidth - gap * (columns - 1)) / columns;
      const cellHeight = (areaHeight - gap * (rows - 1)) / rows;

      if (cellWidth < 1 || cellHeight < 1) {
        continue;
      }

      const w = Math.floor(Math.min(cellWidth, cellHeight * MEMORY_CARD_STRETCH, MEMORY_CARD_MAX_SIDE));
      const h = Math.floor(Math.min(cellHeight, w * MEMORY_CARD_STRETCH, MEMORY_CARD_MAX_SIDE));
      const side = Math.min(w, h);
      const bestSide = best ? Math.min(best.w, best.h) : 0;

      // The picture on a card is as big as the card's shorter side: that first,
      // then the bigger card, then the fewer rows.
      if (
        !best ||
        side > bestSide ||
        (side === bestSide && w * h > best.w * best.h) ||
        (side === bestSide && w * h === best.w * best.h && rows < best.rows)
      ) {
        best = { columns, rows, w, h };
      }
    }

    if (!best) {
      return null;
    }

    const gridWidth = best.columns * best.w + (best.columns - 1) * gap;
    const gridHeight = best.rows * best.h + (best.rows - 1) * gap;

    return {
      columns: best.columns,
      rows: best.rows,
      cardWidth: best.w,
      cardHeight: best.h,
      gap,
      left: Math.round(area.left + (areaWidth - gridWidth) / 2),
      top: Math.round(area.top + (areaHeight - gridHeight) / 2),
      width: gridWidth,
      height: gridHeight,
      side: Math.min(best.w, best.h),
    };
  };

  const under = (grid: Fit) =>
    controls.some(
      (control) =>
        grid.left < control.left + control.width + gap &&
        grid.left + grid.width > control.left - gap &&
        grid.top < control.top + control.height + gap &&
        grid.top + grid.height > control.top - gap,
    );
  const strip = ({ side: _side, ...layout }: Fit): MemoryCardsLayout => layout;

  const whole = fit(frame);

  if (!whole) {
    return { columns: total, rows: 1, cardWidth: 0, cardHeight: 0, gap, left: 0, top: 0, width: 0, height: 0 };
  }

  if (!under(whole)) {
    return strip(whole);
  }

  // Beside the corner's controls, or above them.
  const reachRight = Math.max(...controls.map((control) => control.left + control.width));
  const reachTop = Math.min(...controls.map((control) => control.top));
  const beside = fit({ ...frame, left: Math.max(frame.left, reachRight + gap) });
  const above = fit({ ...frame, bottom: Math.min(frame.bottom, reachTop - gap) });
  const moved = [beside, above]
    .filter((candidate): candidate is Fit => candidate !== null)
    .sort((a, b) => b.side - a.side || b.cardWidth * b.cardHeight - a.cardWidth * a.cardHeight)[0];

  return strip(moved ?? whole);
}

/**
 * The backs of the cards, toy colours a card has by where it lies — never by
 * what it hides, so a back tells nothing. `from` and `to` are the back's
 * gradient, `ink` the mark drawn on it, `soft` the rim of the card's face.
 */
export const MEMORY_CARD_COLORS = [
  { from: "#5cc8ff", to: "#2f8fff", ink: "#1d6fe0", soft: "#cfe9ff" },
  { from: "#ff9cba", to: "#f2548b", ink: "#d63a72", soft: "#ffdbe7" },
  { from: "#ffd766", to: "#ff9f2e", ink: "#d97400", soft: "#ffeec2" },
  { from: "#86e59a", to: "#2fbf71", ink: "#1f9d5a", soft: "#d3f5dc" },
  { from: "#bca4ff", to: "#7c5cff", ink: "#6442e6", soft: "#e4dbff" },
] as const;

export type MemoryCardColor = (typeof MEMORY_CARD_COLORS)[number];

/** The colour of the card at `index` of a grid of `columns`: no two neighbours alike. */
export function memoryCardColor(index: number, columns: number): MemoryCardColor {
  const perRow = Math.max(1, Math.floor(columns));
  const position = Math.max(0, Math.floor(index));
  const column = position % perRow;
  const row = Math.floor(position / perRow);

  return MEMORY_CARD_COLORS[(column + row * 2) % MEMORY_CARD_COLORS.length];
}

// --- Pattern Next -----------------------------------------------------------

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

/** A row keeps to one line unless two lines make its pictures this much bigger. */
const PATTERN_NEXT_ONE_LINE_SHARE = 0.8;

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
export function layoutPatternNext(
  width: number,
  height: number,
  rowCount: number,
  choiceCount: number,
  counting = false,
): PatternNextLayout {
  const count = Math.max(1, Math.floor(rowCount));
  const cards = Math.max(1, Math.floor(choiceCount));

  if (width <= 0 || height <= 0) {
    return { item: 0, perLine: count, itemGap: 0, choice: 0, choiceGap: 0, rowGap: 0 };
  }

  const rowGap = clampNumber(height * 0.09, 10, 44);
  // Whole from the start: a gap rounded up afterwards made a row that filled the width a few pixels too wide for it.
  const itemGap = Math.round(clampNumber(width * 0.014, 6, 18));
  const choiceGap = clampNumber(width * 0.022, 10, 28);
  const widestChoice = Math.max(0, (width - (cards - 1) * choiceGap) / cards);
  const tallestChoice = Math.min(height * (counting ? 0.46 : 0.42), counting ? 260 : 220, widestChoice);
  const room = height - rowGap - tallestChoice;
  const tallestItem = Math.min(height * (counting ? 0.44 : 0.38), counting ? 230 : 190);

  const fit = (lines: number) => {
    const perLine = Math.ceil(count / lines);

    return {
      perLine,
      item: Math.max(
        0,
        Math.min(tallestItem, (width - (perLine - 1) * itemGap) / perLine, (room - (lines - 1) * itemGap) / lines),
      ),
    };
  };

  const oneLine = fit(1);
  const twoLines = count > 3 ? fit(2) : oneLine;
  const row = oneLine.item >= twoLines.item * PATTERN_NEXT_ONE_LINE_SHARE ? oneLine : twoLines;

  return {
    item: Math.floor(row.item),
    perLine: row.perLine,
    itemGap,
    // A card is the bigger of the two, but not out of scale with the row.
    choice: Math.floor(Math.min(tallestChoice, row.item * 1.35)),
    choiceGap: Math.round(choiceGap),
    rowGap: Math.round(rowGap),
  };
}

// --- Shadow Match -----------------------------------------------------------

/** A drop counts when its centre is within this fraction of the target's longer side. */
export const SHADOW_MATCH_DROP_TOLERANCE = 0.42;
/** A picture is on another one's shadow when its centre is within this fraction of that shadow. */
export const SHADOW_MATCH_MISS_TOLERANCE = 0.5;

export function isShadowMatchHit(distance: number, targetWidth: number, targetHeight: number): boolean {
  return distance <= Math.max(targetWidth, targetHeight) * SHADOW_MATCH_DROP_TOLERANCE;
}

export function isShadowMatchNearMiss(
  distance: number,
  targetWidth: number,
  targetHeight: number,
): boolean {
  return distance <= Math.max(targetWidth, targetHeight) * SHADOW_MATCH_MISS_TOLERANCE;
}

/**
 * What letting go of a picture was. On its own shadow it is placed. On another
 * picture's shadow it is a mistake: a life, and `hadMistake`. Anywhere else it
 * was let slip on the way — a small hand does that — so it goes back to where
 * it waited and nothing is counted, no life and no sound.
 */
export type ShadowMatchDrop = "hit" | "wrong" | "stray";

export function judgeShadowMatchDrop(onOwnShadow: boolean, onAnotherShadow: boolean): ShadowMatchDrop {
  if (onOwnShadow) {
    return "hit";
  }

  return onAnotherShadow ? "wrong" : "stray";
}

// --- Board geometry ---------------------------------------------------------

export type StageSize = { width: number; height: number };
export type BoardRect = { left: number; top: number; width: number; height: number };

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

export function getDragDropMatchSceneMetrics(
  viewportWidth: number,
  viewportHeight: number,
  sourceWidth: number,
  sourceHeight: number,
): DragDropMatchSceneMetrics | null {
  if (viewportWidth <= 0 || viewportHeight <= 0 || sourceWidth <= 0 || sourceHeight <= 0) {
    return null;
  }

  const coverScale = Math.max(viewportWidth / sourceWidth, viewportHeight / sourceHeight);
  const renderWidth = sourceWidth * coverScale;
  const renderHeight = sourceHeight * coverScale;
  const shortestSide = Math.max(Math.min(viewportWidth, viewportHeight), 1);

  return {
    viewportWidth,
    viewportHeight,
    sourceWidth,
    sourceHeight,
    coverScale,
    renderWidth,
    renderHeight,
    offsetX: (viewportWidth - renderWidth) / 2,
    offsetY: (viewportHeight - renderHeight) / 2,
    leftSafeInset: viewportWidth > viewportHeight ? Math.max(shortestSide * 0.19, 1) : 0,
    minZoneWidth: viewportWidth < 640 ? shortestSide * 0.14 : 0,
  };
}

export function getDragDropMatchZoneRect(
  zone: Pick<DragDropMatchZone, "x" | "y" | "width" | "height">,
  metrics: DragDropMatchSceneMetrics,
): BoardRect {
  const visualWidth = Math.max((zone.width / 100) * metrics.sourceWidth * metrics.coverScale, 1);
  const visualHeight = Math.max((zone.height / 100) * metrics.sourceHeight * metrics.coverScale, 1);
  const visualLeft = metrics.offsetX + (zone.x / 100) * metrics.renderWidth;
  const visualTop = metrics.offsetY + (zone.y / 100) * metrics.renderHeight;
  const finalWidth = Math.max(visualWidth, metrics.minZoneWidth);

  return {
    left: clampNumber(
      visualLeft - (finalWidth - visualWidth) / 2,
      metrics.leftSafeInset,
      Math.max(metrics.viewportWidth - finalWidth, metrics.leftSafeInset),
    ),
    top: clampNumber(visualTop, 0, Math.max(metrics.viewportHeight - visualHeight, 0)),
    width: finalWidth,
    height: visualHeight,
  };
}

/** Zone rectangles in stage pixels, in `config.zones` order. Raw percentages until the stage is measured. */
export function layoutDragDropMatchZones(
  stage: StageSize,
  config: Pick<DragDropMatchConfig, "zones" | "board_width" | "board_height">,
): BoardRect[] {
  const metrics = getDragDropMatchSceneMetrics(
    stage.width,
    stage.height,
    Math.max(config.board_width, 1),
    Math.max(config.board_height, 1),
  );

  return config.zones.map((zone) =>
    metrics
      ? getDragDropMatchZoneRect(zone, metrics)
      : {
          left: (zone.x / 100) * stage.width,
          top: (zone.y / 100) * stage.height,
          width: (zone.width / 100) * stage.width,
          height: (zone.height / 100) * stage.height,
        },
  );
}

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

export function getSelectOptionSceneMetrics(
  viewportWidth: number,
  viewportHeight: number,
  sourceWidth: number,
  sourceHeight: number,
): SelectOptionSceneMetrics | null {
  if (viewportWidth <= 0 || viewportHeight <= 0 || sourceWidth <= 0 || sourceHeight <= 0) {
    return null;
  }

  const coverScale = Math.max(viewportWidth / sourceWidth, viewportHeight / sourceHeight);
  const containScale = Math.min(viewportWidth / sourceWidth, viewportHeight / sourceHeight);
  const renderWidth = sourceWidth * coverScale;
  const renderHeight = sourceHeight * coverScale;
  const shortestSide = Math.max(Math.min(viewportWidth, viewportHeight), 1);
  const visualScaleBoost = clampNumber(520 / shortestSide, 1, 1.36);
  const minTouchSize = viewportWidth < 640 ? shortestSide * 0.14 : 0;
  const safeInset = Math.max(shortestSide * 0.035, 1);
  const leftSafeInset =
    viewportWidth > viewportHeight ? Math.max(shortestSide * 0.19, safeInset) : safeInset;
  const bottomSafeInset = Math.max(shortestSide * 0.1, safeInset);
  const minVisualExtent = shortestSide * (viewportWidth < 640 ? 0.18 : 0.08);
  const maxVisualExtent = shortestSide * (viewportWidth < 640 ? 0.28 : 0.2);

  return {
    viewportWidth,
    viewportHeight,
    sourceWidth,
    sourceHeight,
    renderWidth,
    renderHeight,
    offsetX: (viewportWidth - renderWidth) / 2,
    offsetY: (viewportHeight - renderHeight) / 2,
    containScale,
    visualScaleBoost,
    minTouchWidth: minTouchSize,
    minTouchHeight: minTouchSize,
    safeInset,
    leftSafeInset,
    bottomSafeInset,
    minVisualExtent,
    maxVisualExtent,
  };
}

/** The touch box (`left/top/width/height`) plus the picture drawn centred inside it. */
export type SelectOptionItemRect = BoardRect & { visualWidth: number; visualHeight: number };

export function getSelectOptionItemRect(
  item: Pick<SelectOptionItem, "x" | "y" | "width" | "height">,
  metrics: SelectOptionSceneMetrics,
): SelectOptionItemRect {
  const baseVisualWidth = Math.max((item.width / 100) * metrics.sourceWidth * metrics.containScale, 1);
  const baseVisualHeight = Math.max(
    (item.height / 100) * metrics.sourceHeight * metrics.containScale,
    1,
  );
  const baseVisualExtent = Math.max(baseVisualWidth, baseVisualHeight);
  const visualScale = clampNumber(
    metrics.visualScaleBoost * Math.max(1, metrics.minVisualExtent / baseVisualExtent),
    1,
    metrics.maxVisualExtent / baseVisualExtent,
  );
  const visualWidth = baseVisualWidth * visualScale;
  const visualHeight = baseVisualHeight * visualScale;
  const visualLeft = metrics.offsetX + (item.x / 100) * metrics.renderWidth;
  const visualTop = metrics.offsetY + (item.y / 100) * metrics.renderHeight;
  const hitWidth = Math.max(visualWidth, metrics.minTouchWidth);
  const hitHeight = Math.max(visualHeight, metrics.minTouchHeight);

  return {
    left: clampNumber(
      visualLeft - (hitWidth - visualWidth) / 2,
      metrics.leftSafeInset,
      Math.max(metrics.viewportWidth - hitWidth - metrics.safeInset, metrics.leftSafeInset),
    ),
    top: clampNumber(
      visualTop - (hitHeight - visualHeight) / 2,
      metrics.safeInset,
      Math.max(metrics.viewportHeight - hitHeight - metrics.bottomSafeInset, metrics.safeInset),
    ),
    width: hitWidth,
    height: hitHeight,
    visualWidth,
    visualHeight,
  };
}

/** Item touch boxes in stage pixels, in `config.items` order. Empty until the stage is measured. */
export function layoutSelectOptionItems(
  stage: StageSize,
  config: Pick<SelectOptionConfig, "items" | "board_width" | "board_height">,
): Array<{ id: string } & SelectOptionItemRect> {
  const metrics = getSelectOptionSceneMetrics(
    stage.width,
    stage.height,
    Math.max(config.board_width, 1),
    Math.max(config.board_height, 1),
  );

  if (!metrics) {
    return [];
  }

  return config.items.map((item) => ({ id: item.id, ...getSelectOptionItemRect(item, metrics) }));
}

// --- Feedback timings -------------------------------------------------------

/**
 * How long each game waits between an action and its consequence, in ms. Not
 * a rule in the scoring sense, but a child who gets 650 ms to see a mistake on
 * one device and 900 ms on another is playing two different games.
 */
export const GAME_TIMINGS = {
  answerChoice: { wrongFeedbackSingleMs: 700, wrongFeedbackMultiMs: 850, successSettleMs: 120 },
  catchCorrect: { wrongShakeMs: 100, completionDelayMs: 0 },
  /**
   * A connected pair glows and bounces for `matchFeedbackMs` while its line is
   * drawn over `lineDrawMs`; a wrong pair flashes red for `wrongFeedbackMs`;
   * the last pair gets `successSettleMs` to be seen before the win.
   */
  connectPairs: { matchFeedbackMs: 650, lineDrawMs: 350, wrongFeedbackMs: 600, successSettleMs: 700 },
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
  countPick: {
    wrongFeedbackMs: 600,
    countedPopMs: 320,
    countedHoldMs: 1200,
    hintDelayMs: 1200,
    hintBeatMs: 1100,
    hintIdleMs: 6000,
    inviteDelayMs: 600,
    inviteEveryMs: 2400,
    inviteStaggerMs: 140,
    inviteMoveMs: 720,
    pressMs: 340,
  },
  dragDropMatch: { wrongFeedbackMs: 420, successSettleMs: 140 },
  imagesOrder: { wrongFillFeedbackMs: 900 },
  jigsaw: { wrongFlashMs: 500, successSettleMs: 400 },
  memoryCards: { matchRevealMs: 500, mismatchFlipBackMs: 1000 },
  patternNext: { wrongFeedbackMs: 600, successSettleMs: 450 },
  selectOption: { wrongFeedbackMs: 600, successSettleMs: 180, livesOutDelayMs: 260 },
  shadowMatch: {
    correctLockMs: 220,
    successSettleMs: 220,
    wrongFeedbackMs: 620,
    wrongReturnMs: 220,
    wrongUnlockMs: 560,
    livesOutDelayMs: 640,
  },
  sizeOrder: { successSettleMs: 350 },
  sortBins: { wrongFeedbackMs: 600, successSettleMs: 350 },
  svgAssemble: {
    wrongFeedbackMs: 560,
    flyMs: 620,
    successSettleMs: 260,
    timeoutSettleMs: 320,
    livesOutDelayMs: 320,
  },
  /**
   * A right card flies into its place over `flyMs`; a wrong one shakes for
   * `wrongFeedbackMs`. The finished example stays `successSettleMs` so the
   * child sees it whole before the win.
   */
  /**
   * A wrong answer shakes for `wrongFeedbackMs` and stays crossed out. The
   * right one stays lit `successSettleMs` before the win.
   */
  textChoice: { wrongFeedbackMs: 560, successSettleMs: 600, livesOutDelayMs: 320 },
  /**
   * A wrong number shakes in its place for `wrongFeedbackMs` and is then
   * wiped. The right one stays `successSettleMs` so the child sees the
   * example whole before the win.
   */
  mathInput: { wrongFeedbackMs: 620, successSettleMs: 700, livesOutDelayMs: 320 },
  /**
   * A right letter flies to its place over `flyMs`; a wrong one shakes for
   * `wrongFeedbackMs`. The word stays `successSettleMs` once built, so the
   * child reads it whole before the win.
   */
  wordBuild: { wrongFeedbackMs: 520, flyMs: 420, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * A wrong card shakes for `wrongFeedbackMs`. Once every part is named the
   * scene stays `successSettleMs`, so the child sees it whole with its legend.
   */
  labelDiagram: { wrongFeedbackMs: 520, successSettleMs: 1000, livesOutDelayMs: 320 },
  /**
   * A wrong answer shakes for `wrongFeedbackMs`. A right one stays lit for
   * `nextQuestionMs` before the next question comes; after the last, the
   * game waits `successSettleMs`.
   */
  readingText: { wrongFeedbackMs: 560, nextQuestionMs: 700, successSettleMs: 700, livesOutDelayMs: 320 },
  wordProblem: { wrongFeedbackMs: 620, successSettleMs: 700, livesOutDelayMs: 320 },
  /**
   * A piece flies between the purse and the counter over `flyMs`; one that
   * would take the counter past the sum shakes for `wrongFeedbackMs` and stays.
   * The counter is seen whole `successSettleMs` before the win.
   */
  moneyPay: { wrongFeedbackMs: 560, flyMs: 360, successSettleMs: 800, livesOutDelayMs: 320 },
  /**
   * A hand turns to its number over `turnMs`. A wrong time shakes the clock (or
   * the card) for `wrongFeedbackMs`; the right one is seen `successSettleMs`.
   */
  clockSet: { wrongFeedbackMs: 560, turnMs: 320, successSettleMs: 800, livesOutDelayMs: 320 },
  /**
   * A part tapped fills over `fillMs`. A wrong answer shakes for
   * `wrongFeedbackMs`; the right one is seen `successSettleMs`.
   */
  fractionPick: { wrongFeedbackMs: 560, fillMs: 180, successSettleMs: 800, livesOutDelayMs: 320 },
  /**
   * As word_build: a right word flies to its place over `flyMs`; a wrong one
   * shakes for `wrongFeedbackMs`. The sentence stays `successSettleMs` once
   * built, so the child reads it whole before the win.
   */
  sentenceBuild: { wrongFeedbackMs: 520, flyMs: 420, successSettleMs: 1100, livesOutDelayMs: 320 },
  /**
   * syllable_build: a syllable out of its turn shakes for `wrongFeedbackMs`; a right one flies to its
   * place for `flyMs`, its tile fading as it lands. The word stays `successSettleMs` once whole.
   */
  syllableBuild: { wrongFeedbackMs: 520, flyMs: 460, successSettleMs: 1100, livesOutDelayMs: 320 },
  /**
   * word_dictation: a wrong word stays on its cells, its wrong letters red, for `wrongFeedbackMs`, then is
   * wiped from the first of them. A right word stays `successSettleMs`.
   */
  wordDictation: { wrongFeedbackMs: 1000, successSettleMs: 900, livesOutDelayMs: 600 },
  /**
   * letter_trace: the dot runs a stroke in `demoMs` to show the way; a line left blinks for
   * `wrongFeedbackMs`; a round traced stays `roundSettleMs` before the next; the last one `successSettleMs`.
   */
  letterTrace: { demoMs: 1600, wrongFeedbackMs: 600, roundSettleMs: 900, successSettleMs: 1200 },
  /**
   * text_order: a strip out of its turn shakes for `wrongFeedbackMs`; a right one rises to its row
   * over `flyMs` as the rest slide down. The column stays `successSettleMs` once in order, read whole.
   */
  textOrder: { wrongFeedbackMs: 520, flyMs: 480, successSettleMs: 1400, livesOutDelayMs: 320 },
  /**
   * text_gaps: a word out of place shakes for `wrongFeedbackMs`; a right one flies into its gap over
   * `flyMs`. The paragraph stays `successSettleMs` once every gap is filled, read whole.
   */
  textGaps: { wrongFeedbackMs: 520, flyMs: 420, successSettleMs: 1400, livesOutDelayMs: 320 },
  /**
   * text_find: a word or a sentence tapped that is not to be found shakes for `wrongFeedbackMs`; one
   * found is underlined (or lit) over `markMs`, a misspelt word turning into its right form over it.
   * The text stays `successSettleMs` once everything is found, read whole.
   */
  textFind: { wrongFeedbackMs: 520, markMs: 360, successSettleMs: 1400, livesOutDelayMs: 320 },
  /**
   * punctuation: a mark put where the place does not lack it shakes for `wrongFeedbackMs`; a right one
   * drops into its place over `flyMs` as the words after it on its line move apart. The text stays
   * `successSettleMs` once every mark is in, read whole.
   */
  punctuation: { wrongFeedbackMs: 520, flyMs: 380, successSettleMs: 1400, livesOutDelayMs: 320 },
  /**
   * table_fill: a word put in a cell it does not belong to makes the cell shake for `wrongFeedbackMs`; a
   * right one flies into its cell over `flyMs`. The table stays `successSettleMs` once every cell is filled.
   */
  tableFill: { wrongFeedbackMs: 520, flyMs: 420, successSettleMs: 1400, livesOutDelayMs: 320 },
  /**
   * crossword: a row's last letter is seen for `checkDelayMs` before the row is checked; a wrong word stays red
   * and shakes for `wrongFeedbackMs`, then the row is wiped. Once every row is right the key word lights and the
   * grid stays `successSettleMs`.
   */
  crossword: { checkDelayMs: 260, wrongFeedbackMs: 900, successSettleMs: 2000, livesOutDelayMs: 600 },
  /**
   * word_form: a wrong form stays red and shakes for `wrongFeedbackMs`, then the gap is wiped. A right one stands
   * green in its sentence for `rightSettleMs`, then the next sentence comes in its place over `nextMs`; after the
   * last the sentence stays `successSettleMs`.
   */
  wordForm: { wrongFeedbackMs: 900, rightSettleMs: 1100, nextMs: 420, successSettleMs: 1300, livesOutDelayMs: 600 },
  /**
   * A right word flies into its basket over `flyMs` and the next comes;
   * a wrong tap shakes the card for `wrongFeedbackMs`. After the last word
   * the baskets are seen `successSettleMs`.
   */
  wordSort: { wrongFeedbackMs: 520, flyMs: 380, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * The marker slides to the tick tapped over `moveMs`; a wrong tick shakes for
   * `wrongFeedbackMs`. The right one is seen `successSettleMs`.
   */
  numberLine: { wrongFeedbackMs: 560, moveMs: 300, successSettleMs: 800, livesOutDelayMs: 320 },
  /**
   * A right answer lights for `nextMs` before the next statement; a wrong one
   * shakes and the right button glows for `wrongFeedbackMs` first. After the
   * last the game waits `successSettleMs`.
   */
  trueFalse: { wrongFeedbackMs: 1100, nextMs: 450, successSettleMs: 600, livesOutDelayMs: 320 },
  /**
   * The hero steps a square over `stepMs`; a move into a rock or off the grid
   * shakes it for `wrongFeedbackMs`. On the treasure, or on the right square
   * in follow mode, the game waits `successSettleMs`.
   */
  gridRoute: { wrongFeedbackMs: 520, stepMs: 220, successSettleMs: 800, livesOutDelayMs: 320 },
  /**
   * A wrong bar or number shakes for `wrongFeedbackMs` and the question stays;
   * a right one shows for `nextQuestionMs` before the next, and the last for
   * `successSettleMs`.
   */
  chartRead: { wrongFeedbackMs: 560, nextQuestionMs: 700, successSettleMs: 700, livesOutDelayMs: 320 },
  /** A miss rings the tap red for `wrongFeedbackMs`; once the last is found the game waits `successSettleMs`. */
  /** A thing found flies into its slot of the strip over `flyMs`; the last one lands before `successSettleMs` ends the game. */
  findInScene: { wrongFeedbackMs: 600, flyMs: 560, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * A miss shows its cross for `wrongFeedbackMs`, the copies taking no tap
   * meanwhile; a difference found lights up and hops over `foundMs`, and the
   * last one is seen for `successSettleMs` before the game ends.
   */
  spotDifference: { wrongFeedbackMs: 650, foundMs: 500, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * A tile turns over in `tileFlipMs`; a wrong card shakes for `wrongFeedbackMs`,
   * crossed out from then on. The right one clears the tiles left one after
   * another, `clearStaggerMs` apart, and the picture, whole, says its name
   * over `successSettleMs` before the game ends.
   */
  peekReveal: { tileFlipMs: 380, wrongFeedbackMs: 650, clearStaggerMs: 45, successSettleMs: 1600, livesOutDelayMs: 320 },
  /**
   * A card taken away flies off over `leaveMs`; one that still fits shakes for
   * `wrongFeedbackMs`. The clue done, its ring fills and the next is said after
   * `clueSettleMs`; the answer comes to the middle and says its name over
   * `successSettleMs`. A clue's clip that never says it ended frees the cards
   * after `voiceWaitLimitMs`.
   */
  clueGuess: { leaveMs: 450, wrongFeedbackMs: 650, clueSettleMs: 750, successSettleMs: 2200, livesOutDelayMs: 320, voiceWaitLimitMs: 20000 },
  /**
   * A wrong card shakes for `wrongFeedbackMs`, crossed out from then on, and the
   * sound plays again after it; the right one turns the "?" card over to the
   * answer in `revealMs`, seen while its name is said over `successSettleMs`. A
   * sound that never says it ended is let go after `soundWaitLimitMs`.
   */
  soundGuess: { wrongFeedbackMs: 650, revealMs: 450, successSettleMs: 1800, livesOutDelayMs: 320, soundWaitLimitMs: 15000 },
  /**
   * A card put on its pin flies there over `flyMs`; one on another pin shakes
   * it for `wrongFeedbackMs` and goes back. The last one put waits `successSettleMs`.
   */
  mapPlace: { wrongFeedbackMs: 520, flyMs: 280, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * A step done shows for `stepMs` before the next piece; a thing carried goes
   * to its place over `carryMs`. Nothing is wrong in a story, and it has no lives.
   */
  storyScene: { stepMs: 700, carryMs: 320, successSettleMs: 1000, livesOutDelayMs: 320 },
  /** The card lifts, the light flies to its place in the row, the next question comes. */
  hiddenLight: { wrongFeedbackMs: 560, revealMs: 650, flyMs: 700, nextQuestionMs: 500, successSettleMs: 900, livesOutDelayMs: 320 },
  /**
   * A card whose name does not sound so shakes for `wrongFeedbackMs` and stays
   * crossed out. The last right one stays lit `successSettleMs` before the win —
   * `spokenSettleMs` when it says its name as it is tapped, so that the word is
   * heard to its end before the win cuts in.
   */
  soundMatch: { wrongFeedbackMs: 560, successSettleMs: 700, spokenSettleMs: 1400, livesOutDelayMs: 320 },
  mathEquation: {
    wrongFeedbackMs: 560,
    flyMs: 620,
    successSettleMs: 600,
    livesOutDelayMs: 320,
  },
} as const;

// --- Connect the pairs ------------------------------------------------------

/** More pairs than this do not fit a phone at a size a child can hit. */
export const CONNECT_PAIRS_MAX = 6;

export type ConnectPairsSide = "left" | "right";

/** A card the child tapped: which group, and the pair it belongs to. */
export type ConnectPairsPick = { side: ConnectPairsSide; pairId: string };

export type ConnectPairsTapResult =
  /** A card already connected: nothing happens. */
  | { type: "ignored" }
  /** Nothing was picked, or another card of the same group was: this one is picked now. */
  | { type: "select"; pick: ConnectPairsPick }
  /** The picked card again: the pick is dropped. */
  | { type: "deselect" }
  /** Partners: the pair is connected, the pick is dropped. */
  | { type: "match"; pairId: string }
  /** Not partners: a mistake, the pick is dropped. */
  | { type: "mismatch"; leftPairId: string; rightPairId: string };

/**
 * What a tap on a card does, given the card picked so far and the pairs
 * already connected. The whole play rule of the game, so both players follow
 * it tap for tap: a card of the other group checks the pair, a card of the
 * same group takes over the pick, the picked card again drops it.
 */
export function resolveConnectPairsTap(
  picked: ConnectPairsPick | null,
  connected: Iterable<string>,
  tap: ConnectPairsPick,
): ConnectPairsTapResult {
  if (new Set(connected).has(tap.pairId)) {
    return { type: "ignored" };
  }

  if (!picked) {
    return { type: "select", pick: tap };
  }

  if (picked.side === tap.side) {
    return picked.pairId === tap.pairId ? { type: "deselect" } : { type: "select", pick: tap };
  }

  const leftPairId = picked.side === "left" ? picked.pairId : tap.pairId;
  const rightPairId = picked.side === "left" ? tap.pairId : picked.pairId;

  return leftPairId === rightPairId
    ? { type: "match", pairId: leftPairId }
    : { type: "mismatch", leftPairId, rightPairId };
}

export const CONNECT_PAIRS_LAYOUT = {
  /** A card never grows past this, in px, however large the stage. */
  maxCard: 200,
  /** Space between neighbouring cards of a group, as a share of a card: at least, at most. */
  minGap: 0.14,
  maxGap: 0.5,
  /**
   * The lane between the two groups, where the lines run, as a share of a card: at least, at most.
   * On a phone on its side the lane is what the cards' size is paid from: at 0.9 of a card
   * three pairs stood small with room to spare, at 0.6 a line is still plain to see.
   */
  minLane: 0.6,
  maxLane: 3,
  /** Kept clear along the stage's edges, as a share of its shorter side. */
  margin: 0.03,
} as const;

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
export function layoutConnectPairs(
  width: number,
  height: number,
  count: number,
  insets: SceneInsets = {},
): ConnectPairsLayout {
  const n = clampNumber(Math.floor(count), 0, CONNECT_PAIRS_MAX);
  const spec = CONNECT_PAIRS_LAYOUT;
  const margin = Math.max(0, Math.min(width, height)) * spec.margin;
  const originX = (insets.left ?? 0) + margin;
  const originY = (insets.top ?? 0) + margin;
  const freeWidth = Math.max(0, width - (insets.left ?? 0) - (insets.right ?? 0) - margin * 2);
  const freeHeight = Math.max(0, height - (insets.top ?? 0) - (insets.bottom ?? 0) - margin * 2);

  if (n === 0) {
    return { orientation: "columns", card: 0, left: [], right: [] };
  }

  // Cards and gaps along a group; two cards and the lane across both.
  const along = n + (n - 1) * spec.minGap;
  const across = 2 + spec.minLane;
  const columnsCard = Math.min(freeHeight / along, freeWidth / across);
  const rowsCard = Math.min(freeWidth / along, freeHeight / across);
  const orientation: ConnectPairsOrientation = rowsCard > columnsCard ? "rows" : "columns";
  const card = Math.max(0, Math.min(spec.maxCard, Math.max(columnsCard, rowsCard)));

  const alongSpace = orientation === "columns" ? freeHeight : freeWidth;
  const acrossSpace = orientation === "columns" ? freeWidth : freeHeight;
  const gap =
    n > 1 ? clampNumber((alongSpace - n * card) / (n - 1), card * spec.minGap, card * spec.maxGap) : 0;
  const lane = clampNumber(acrossSpace - 2 * card, card * spec.minLane, card * spec.maxLane);
  const alongStart = (alongSpace - (n * card + (n - 1) * gap)) / 2;
  const acrossStart = (acrossSpace - (2 * card + lane)) / 2;

  const slot = (group: 0 | 1, index: number): BoardRect => {
    const alongOffset = alongStart + index * (card + gap);
    const acrossOffset = acrossStart + group * (card + lane);
    return orientation === "columns"
      ? { left: originX + acrossOffset, top: originY + alongOffset, width: card, height: card }
      : { left: originX + alongOffset, top: originY + acrossOffset, width: card, height: card };
  };

  return {
    orientation,
    card,
    left: Array.from({ length: n }, (_, index) => slot(0, index)),
    right: Array.from({ length: n }, (_, index) => slot(1, index)),
  };
}

/**
 * A card of connect_pairs that holds words instead of a picture — a word to a
 * picture, a syllable to a syllable, `6 × 7` to `42` — the same in both
 * players, in shares of its side: the room inside its edge, and its words,
 * `text` at most (a lone letter as big as a picture of it), `maxLines` lines
 * broken at word spaces only.
 */
export const CONNECT_PAIRS_CARD = { padding: 0.08, text: 0.42, maxLines: 3, lineHeight: 1.2 } as const;

/**
 * A connect_pairs card's words fitted inside its room, a card `card` across:
 * its numbers kept whole (`keepNumbersWhole`), set as big as they fit. The
 * players draw them with their letters (`DrawnText`), as wide as
 * `textLineAdvance` says, so what fits here fits there (owner, 2026-11-27:
 * words a child reads are drawn, never type — the reading course reads them
 * on these cards).
 */
export function connectPairsTextFit(text: string, card: number): TextFit {
  const face = CONNECT_PAIRS_CARD;
  const room = Math.max(0, card * (1 - face.padding * 2));

  return fitTextInBox(keepNumbersWhole(text), room * 0.92, room, Math.max(1, card * face.text), {
    maxLines: face.maxLines,
    lineHeight: face.lineHeight,
  });
}

/**
 * The line that joins two connected cards: from the middle of the left card's
 * edge facing the right group to the middle of the right card's facing edge.
 */
export function connectPairsLink(
  orientation: ConnectPairsOrientation,
  left: BoardRect,
  right: BoardRect,
): { from: { x: number; y: number }; to: { x: number; y: number } } {
  return orientation === "columns"
    ? {
        from: { x: left.left + left.width, y: left.top + left.height / 2 },
        to: { x: right.left, y: right.top + right.height / 2 },
      }
    : {
        from: { x: left.left + left.width / 2, y: left.top + left.height },
        to: { x: right.left + right.width / 2, y: right.top },
      };
}

// --- Math equation ----------------------------------------------------------
//
// An example — `1 + ? = 3`, `3 ? 5`, `6 × 7 = ?`, three cows `= ?` — with one or
// two places left for the child. A card is right when, put in the place being
// filled, the example can still be made true with the cards that are left. So
// `5 > ?` takes a 3 or a 4 alike, and `? + ? = 5` takes 1 then 4 or 4 then 1:
// the child is never told off for an answer that is right.

/** The most places an example leaves to fill: more is a puzzle, not a sum. */
export const MATH_EQUATION_BLANKS_MAX = 2;
/** Number cards offered: below two there is no choice, above four the tray outgrows a phone. */
export const MATH_EQUATION_CHOICES_MIN = 2;
export const MATH_EQUATION_CHOICES_MAX = 4;
/** The most copies of a picture one number shows: counting to ten. */
export const MATH_EQUATION_PICTURES_MAX = 10;
/**
 * The largest number an example holds, and a typed answer: six digits, the
 * fourth grade's numbers to a million (owner, 2026-11-15; 9999 before). A
 * number of five digits or more is written in groups of three with a thin
 * space between (`44 294`), as the Georgian and Russian textbooks write it.
 */
export const MATH_EQUATION_NUMBER_MAX = 999999;
/**
 * The most rows an example has, brackets counted: `4 × (3 + 5) = 4 × 3 + 4 × 5`
 * is fifteen. The server's import refuses more (its twin, `me_terms` rows).
 */
export const MATH_EQUATION_TERMS_MAX = 15;

/** The signs a missing `+` or `−` is chosen among… */
const MATH_SUMS: readonly MathEquationSign[] = ["+", "-"];
/** …and the ones offered once the example multiplies or divides anywhere. */
const MATH_OPERATIONS: readonly MathEquationSign[] = ["+", "-", "×", "÷"];
const MATH_COMPARISONS: readonly MathEquationSign[] = ["<", "=", ">"];
const MATH_SIGN_ORDER: readonly MathEquationSign[] = ["+", "-", "×", "÷", "<", "=", ">"];
const MATH_GLYPHS: readonly MathEquationGlyph[] = [
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "-", "×", "÷", "=", "<", ">", "(", ")", "?",
];

/** Whether a sign compares the two sides (`<`, `=`, `>`) rather than working a number out. */
export function isMathComparison(sign: MathEquationSign): boolean {
  return sign === "<" || sign === "=" || sign === ">";
}

/** Whether a sign multiplies or divides: done before the adding and taking away around it. */
export function isMathProduct(sign: MathEquationSign): boolean {
  return sign === "×" || sign === "÷";
}

/** Whether a sign is a bracket, `(` or `)`: what it holds is worked out first. Never a place to fill. */
export function isMathBracket(sign: MathEquationSign): boolean {
  return sign === "(" || sign === ")";
}

function normalizeMathSign(value: unknown): MathEquationSign | null {
  const text = extractText(value);
  if (!text) {
    return null;
  }

  const raw = text.trim();
  const symbols: Record<string, MathEquationSign> = {
    "+": "+", "-": "-", "−": "-", "–": "-", "—": "-", "=": "=", "<": "<", ">": ">",
    // Times: the cross, the star of a keyboard, the letter x (Latin or Cyrillic) and the dot of a textbook.
    "×": "×", "*": "×", "x": "×", "X": "×", "х": "×", "Х": "×", "·": "×", "⋅": "×", "∙": "×",
    // Divided by: the obelus, the slash and the colon.
    "÷": "÷", "/": "÷", ":": "÷", "∶": "÷",
    // Brackets, round or square.
    "(": "(", ")": ")", "[": "(", "]": ")",
  };
  if (symbols[raw]) return symbols[raw];

  const word = raw.toLowerCase().replace(/[\s_-]+/g, "_");
  if (["plus", "add"].includes(word)) return "+";
  if (["minus", "subtract"].includes(word)) return "-";
  if (["times", "multiply", "multiplied_by", "mul"].includes(word)) return "×";
  if (["divide", "divided_by", "div"].includes(word)) return "÷";
  if (["equals", "equal", "eq"].includes(word)) return "=";
  if (["less", "less_than", "lt", "smaller"].includes(word)) return "<";
  if (["greater", "greater_than", "gt", "more", "more_than", "bigger"].includes(word)) return ">";
  if (["open", "open_bracket", "bracket_open", "left_bracket", "opening_bracket", "lparen"].includes(word)) return "(";
  if (["close", "close_bracket", "bracket_close", "right_bracket", "closing_bracket", "rparen"].includes(word)) return ")";
  return null;
}

/** The glyphs a number is written with: 15 is "1" then "5". The thin space of a long number is not one: see `mathDigitSpans`. */
export function mathNumberGlyphs(value: number): MathEquationGlyph[] {
  return String(Math.max(0, Math.floor(value))).split("") as MathEquationGlyph[];
}

/** Whether a number of so many digits is written in groups of three: from five digits (`44 294`); four stay together (`2974`). */
export function mathDigitsGrouped(count: number): boolean {
  return count >= 5;
}

/**
 * How wide so many digits are written, as a share of their height: a digit's
 * cell each (`MATH_EQUATION_LAYOUT.digit`) and, in a number of five digits or
 * more, a thin space between its thousands and its units.
 */
export function mathDigitsUnits(count: number): number {
  const digits = Math.max(0, Math.floor(count));
  const groups = mathDigitsGrouped(digits) ? Math.ceil(digits / 3) : 1;
  return digits * MATH_EQUATION_LAYOUT.digit + (groups - 1) * MATH_EQUATION_LAYOUT.groupGap;
}

/**
 * Where each of so many digits stands, left to right, in fractions of the
 * width `mathDigitsUnits(count)`: four digits share it evenly; from five, the
 * groups of three counted from the right stand a thin space apart. Both
 * players write every number with it, so `396 425` is the same on a card,
 * in an example and on a pad's place.
 */
export function mathDigitSpans(count: number): Array<{ left: number; width: number }> {
  const digits = Math.max(0, Math.floor(count));
  const width = Math.max(mathDigitsUnits(digits), 1e-6);
  const { digit, groupGap } = MATH_EQUATION_LAYOUT;
  const grouped = mathDigitsGrouped(digits);
  let x = 0;

  return Array.from({ length: digits }, (_, index) => {
    // A thin space before every group of three, counted from the right.
    if (grouped && index > 0 && (digits - index) % 3 === 0) x += groupGap;
    const span = { left: x / width, width: digit / width };
    x += digit;
    return span;
  });
}

/**
 * A number as text, as the players write it: `44 294`, `396 425`, `2974`. The
 * space is the narrow no-break one (U+202F), so a line never breaks inside a
 * number (`MATH_NUMBER_SPACE`).
 */
export function formatMathNumber(value: number): string {
  const text = String(Math.max(0, Math.floor(value)));
  return mathDigitsGrouped(text.length) ? text.replace(/\B(?=(\d{3})+$)/g, MATH_NUMBER_SPACE) : text;
}

/** The thin space between the thousands and the units of a long number: narrow and no-break. */
export const MATH_NUMBER_SPACE = " ";

/**
 * A text with its long numbers written as the players write them: a number of
 * five digits or more in groups of three a thin space apart, whether the
 * author wrote it whole (`396425`) or with spaces (`396 425`). Four digits
 * stay together (`2974`, `2 974` as written). A word problem's text is
 * written so.
 */
export function groupMathNumbersInText(text: string): string {
  // No lookbehind: the app's engine is older than the site's. What stands before is caught and put back.
  return text
    .replace(/(^|[^\d.,])(\d{1,3}(?:[    ]\d{3})+)(?!\d|[.,]\d)/g, (match, before: string, number: string) => {
      const digits = number.replace(/\D/g, "");
      return mathDigitsGrouped(digits.length) ? before + formatMathNumber(Number(digits)) : match;
    })
    .replace(/(^|[^\d.,])(\d{5,15})(?!\d|[.,]\d)/g, (_match, before: string, number: string) => before + formatMathNumber(Number(number)));
}

/** A number drawn as pictures: only a count a child can see, one to ten. */
function mathPictureFor(image: string | null, value: number): string | null {
  return image && value >= 1 && value <= MATH_EQUATION_PICTURES_MAX ? image : null;
}

type MathValue = { kind: "number"; value: number } | { kind: "sign"; value: MathEquationSign };

/**
 * One side of an example worked out the way a child reckons it, from `start`:
 * brackets first, then the multiplying and dividing, left to right, then the
 * adding and taking away, left to right. Null when it is no sum — a number
 * missing, a bracket left open, a division with a remainder or by zero, a
 * total that goes below zero on the way — and `end` where the reading stopped.
 * With `reckon` false only the shape is read: the numbers are not worked out.
 */
function readMathSide(
  values: ReadonlyArray<MathValue>,
  start: number,
  reckon = true,
): { value: number; end: number } | null {
  let at = start;
  const signAt = (index: number): MathEquationSign | null => {
    const item = values[index];
    return item && item.kind === "sign" ? item.value : null;
  };

  // A number, or a bracket and what it holds.
  const factor = (): number | null => {
    const item = values[at];
    if (!item) return null;
    if (item.kind === "number") {
      at += 1;
      return item.value;
    }
    if (item.value !== "(") return null;
    at += 1;
    const inner = sum();
    if (inner === null || signAt(at) !== ")") return null;
    at += 1;
    return inner;
  };

  // Factors joined by × and ÷.
  const product = (): number | null => {
    let value = factor();
    while (value !== null) {
      const sign = signAt(at);
      if (sign === null || !isMathProduct(sign)) break;
      at += 1;
      const next = factor();
      if (next === null) return null;
      if (!reckon) continue;
      if (sign === "×") {
        value *= next;
      } else {
        if (next === 0 || value % next !== 0) return null;
        value /= next;
      }
    }
    return value;
  };

  // Products joined by + and −; never below zero on the way.
  const sum = (): number | null => {
    let value = product();
    while (value !== null) {
      const sign = signAt(at);
      if (sign !== "+" && sign !== "-") break;
      at += 1;
      const next = product();
      if (next === null) return null;
      if (!reckon) continue;
      value = sign === "+" ? value + next : value - next;
      if (value < 0) return null;
    }
    return value;
  };

  const value = sum();
  return value === null ? null : { value, end: at };
}

/**
 * Whether an example reads true, the way a child reckons it: two sides and
 * exactly one comparison between them, never inside a bracket. Each side is
 * worked out as at school — brackets first, then × and ÷, then + and −, each
 * left to right. A division that leaves a remainder, or by zero, is no
 * example, and neither is one whose running total goes below zero.
 */
function isMathStatementTrue(values: ReadonlyArray<MathValue>): boolean {
  const left = readMathSide(values, 0);
  const comparison = left ? values[left.end] : undefined;
  if (!left || !comparison || comparison.kind !== "sign" || !isMathComparison(comparison.value)) {
    return false;
  }

  const right = readMathSide(values, left.end + 1);
  if (!right || right.end !== values.length) {
    return false;
  }

  const sign = comparison.value;
  return sign === "=" ? left.value === right.value : sign === "<" ? left.value < right.value : left.value > right.value;
}

/**
 * Whether the terms are an example at all, whatever their numbers: two sides
 * around one comparison, every bracket closed, numbers and signs where a
 * child expects them. What the import's Check asks first.
 */
export function isMathExampleShape(terms: ReadonlyArray<Pick<MathEquationTerm, "kind" | "value">>): boolean {
  const values = terms.map((term): MathValue =>
    term.kind === "number" ? { kind: "number", value: Number(term.value) } : { kind: "sign", value: term.value as MathEquationSign },
  );
  const left = readMathSide(values, 0, false);
  const comparison = left ? values[left.end] : undefined;
  if (!left || !comparison || comparison.kind !== "sign" || !isMathComparison(comparison.value)) {
    return false;
  }
  const right = readMathSide(values, left.end + 1, false);
  return Boolean(right && right.end === values.length);
}

/**
 * What an example worked out with its brackets taken away: `4 × (3 + 5)` read
 * as `4 × 3 + 5`, 17 — the slip a child makes who does not do the brackets
 * first. Null when there are no brackets or it is no sum.
 */
function mathWithoutBrackets(values: ReadonlyArray<MathValue>): number | null {
  const bare = values.filter((item) => item.kind !== "sign" || !isMathBracket(item.value));
  if (bare.length === values.length) return null;
  const side = readMathSide(bare, 0);
  return side && side.end === bare.length ? side.value : null;
}

/**
 * Wrong answers worth offering before the numbers next to the right one, the
 * likeliest first. For an example with brackets whose answer stands alone on
 * its side, what it comes to with the brackets left out (`4 × (3 + 5) = ?`
 * answered 17). For a product asked for (`7 × 8 = ?`) its neighbours in the
 * times table; for an answer past twenty the number a ten away, past two
 * hundred the one a hundred away, past two thousand a thousand away and past
 * twenty thousand ten thousand away. None for the small sums a child counts out.
 */
function mathSlips(terms: ReadonlyArray<MathEquationTerm>, answers: ReadonlyArray<number>): number[] {
  const slips: number[] = [];

  const values = terms.map((term): MathValue =>
    term.kind === "number" ? { kind: "number", value: term.value } : { kind: "sign", value: term.value },
  );
  const comparisonAt = values.findIndex((item) => item.kind === "sign" && isMathComparison(item.value));
  if (comparisonAt > 0 && terms[comparisonAt].value === "=") {
    const sides = [terms.slice(0, comparisonAt), terms.slice(comparisonAt + 1)];
    sides.forEach((_side, index) => {
      const other = sides[1 - index];
      if (other.length !== 1 || other[0].kind !== "number" || !other[0].missing) return;
      const slip = mathWithoutBrackets(index === 0 ? values.slice(0, comparisonAt) : values.slice(comparisonAt + 1));
      if (slip !== null) slips.push(slip);
    });
  }

  terms.forEach((term, index) => {
    const sign = terms[index + 1];
    const other = terms[index + 2];
    if (
      term.kind !== "number" || term.missing || !other || other.kind !== "number" || other.missing
      || !sign || sign.kind !== "sign" || sign.value !== "×" || !answers.includes(term.value * other.value)
    ) {
      return;
    }

    slips.push(term.value * (other.value - 1), term.value * (other.value + 1), (term.value - 1) * other.value, (term.value + 1) * other.value);
  });

  answers.forEach((answer) => {
    if (answer > 20) slips.push(answer - 10, answer + 10);
    if (answer >= 200) slips.push(answer - 100, answer + 100);
    if (answer >= 2000) slips.push(answer - 1000, answer + 1000);
    if (answer >= 20000) slips.push(answer - 10000, answer + 10000);
  });

  return slips.filter((value, index) => value >= 0 && !answers.includes(value) && slips.indexOf(value) === index);
}

/** A card fits a place when it is the same kind — and, for a sign, the same family of signs. */
function mathCardFits(term: MathEquationTerm, card: MathEquationCard): boolean {
  if (term.kind === "number") {
    return card.kind === "number";
  }

  return card.kind === "sign" && isMathComparison(card.value) === isMathComparison(term.value);
}

/**
 * How many ways the places still open can be filled from the cards not yet
 * used so that the example reads true, counting no further than `limit`.
 * `placed` maps a filled place to the card in it.
 */
export function countMathEquationCompletions(
  config: Pick<MathEquationConfig, "terms" | "cards">,
  placed: Readonly<Record<string, string>> = {},
  limit = Number.POSITIVE_INFINITY,
): number {
  const cardsById = new Map(config.cards.map((card) => [card.id, card]));
  const open = config.terms.filter((term) => term.missing && !placed[term.id]);
  const assignment: Record<string, MathEquationCard> = {};

  for (const [termId, cardId] of Object.entries(placed)) {
    const card = cardsById.get(cardId);
    if (card) assignment[termId] = card;
  }

  const used = new Set(Object.values(placed));
  let count = 0;

  const visit = (depth: number) => {
    if (count >= limit) return;

    if (depth === open.length) {
      const values = config.terms.map((term): MathValue | null => {
        const card = term.missing ? assignment[term.id] : null;
        if (term.missing && !card) return null;
        const source = card ?? term;
        return source.kind === "number"
          ? { kind: "number", value: source.value }
          : { kind: "sign", value: source.value };
      });

      if (values.every((value): value is MathValue => value !== null) && isMathStatementTrue(values)) {
        count += 1;
      }
      return;
    }

    const term = open[depth];
    for (const card of config.cards) {
      if (used.has(card.id) || !mathCardFits(term, card)) continue;
      used.add(card.id);
      assignment[term.id] = card;
      visit(depth + 1);
      delete assignment[term.id];
      used.delete(card.id);
    }
  };

  visit(0);
  return count;
}

/**
 * The example as the players draw it.
 *
 * `terms` are the places left to right, each a number (`value`, optionally an
 * `image` to show it as that many pictures) or a sign, and `missing` for the
 * one or two the child fills. With none marked, the last number is missing.
 *
 * The cards: every missing number, then the author's `wrong_answers`, then
 * numbers near the answer that cannot complete the example, until there are
 * `choice_count` number cards. A missing sign brings all the signs of its
 * family: `<`, `=`, `>` for a comparison; `+`, `−` for a sum, and `×`, `÷` with
 * them once the example multiplies or divides anywhere — a child who has not
 * met those signs is never shown them. `answer_image` draws the number cards
 * as that many pictures instead of digits.
 */
/** The authored `terms` as places of an example, `missing` as marked; what is neither a number nor a sign is dropped. */
function readMathTerms(source: unknown): MathEquationTerm[] {
  const rawTerms = Array.isArray(source) ? source : [];
  const terms: MathEquationTerm[] = [];

  rawTerms.forEach((raw, index) => {
    const record = asRecord(raw);
    const rawValue = record ? record.value : raw;
    const type = record ? extractText(record.type)?.toLowerCase() ?? null : null;
    const id = `term_${index + 1}`;
    const missing = record ? extractBoolean(record.missing) ?? false : false;

    const sign = type === "number" ? null : normalizeMathSign(rawValue);
    if (sign) {
      // A bracket stands in the example; it is never a place to fill.
      terms.push({ id, kind: "sign", value: sign, missing: missing && !isMathBracket(sign) });
      return;
    }

    const number = type === "sign" ? null : extractNumber(rawValue);
    if (number !== null && number >= 0) {
      const value = Math.min(MATH_EQUATION_NUMBER_MAX, Math.floor(number));
      terms.push({
        id,
        kind: "number",
        value,
        image: mathPictureFor(record ? extractMediaUrl(record.image) : null, value),
        missing,
      });
    }
  });

  return terms;
}

export function normalizeMathEquationConfig(config: Record<string, unknown>): MathEquationConfig {
  const terms = readMathTerms(config.terms);

  // One or two places to fill, the first ones marked; none marked means the answer.
  let missingSeen = 0;
  terms.forEach((term) => {
    if (term.missing) {
      missingSeen += 1;
      term.missing = missingSeen <= MATH_EQUATION_BLANKS_MAX;
    }
  });
  if (missingSeen === 0) {
    const last = [...terms].reverse().find((term) => term.kind === "number");
    if (last) last.missing = true;
  }

  const blanks = terms.filter((term) => term.missing);
  const answerImage = extractMediaUrl(config.answer_image);
  const numberCards: MathEquationCard[] = [];
  const addNumber = (value: number) => {
    if (numberCards.some((card) => card.value === value)) return;
    numberCards.push({ id: `number_${value}`, kind: "number", value, image: mathPictureFor(answerImage, value) });
  };

  const multiplies = terms.some((term) => term.kind === "sign" && isMathProduct(term.value));
  const signs = new Set<MathEquationSign>();
  blanks.forEach((term) => {
    if (term.kind === "number") {
      addNumber(term.value);
    } else {
      (isMathComparison(term.value) ? MATH_COMPARISONS : multiplies ? MATH_OPERATIONS : MATH_SUMS)
        .forEach((sign) => signs.add(sign));
    }
  });
  const signCards: MathEquationCard[] = MATH_SIGN_ORDER
    .filter((sign) => signs.has(sign))
    .map((sign) => ({ id: `sign_${sign}`, kind: "sign", value: sign }));

  const numberBlanks = blanks.filter((term) => term.kind === "number");
  if (numberBlanks.length > 0) {
    const rawWrong = typeof config.wrong_answers === "string"
      ? config.wrong_answers.split(/[\s,;]+/)
      : Array.isArray(config.wrong_answers) ? config.wrong_answers : [];
    rawWrong
      .map((value) => extractNumber(value))
      .filter((value): value is number => value !== null && value >= 0 && value <= MATH_EQUATION_NUMBER_MAX)
      .forEach((value) => {
        if (numberCards.length < MATH_EQUATION_CHOICES_MAX) addNumber(Math.floor(value));
      });

    const wanted = Math.max(
      numberCards.length > MATH_EQUATION_CHOICES_MAX ? numberCards.length : 0,
      Math.min(
        MATH_EQUATION_CHOICES_MAX,
        Math.max(MATH_EQUATION_CHOICES_MIN, numberBlanks.length + 1, Math.floor(extractNumber(config.choice_count) ?? 3)),
      ),
    );

    // Numbers near the answer, nearest first, that add no new way to complete
    // the example: a card that is also right would not be a wrong answer.
    const answers = numberBlanks.map((term) => term.value);
    const lowest = answerImage ? 1 : 0;
    const highest = answerImage
      ? MATH_EQUATION_PICTURES_MAX
      : Math.min(MATH_EQUATION_NUMBER_MAX, Math.max(10, ...answers.map((value) => value + 5)));
    const completions = (cards: MathEquationCard[]) =>
      countMathEquationCompletions({ terms, cards: [...cards, ...signCards] }, {}, 4);

    const offer = (candidate: number, ceiling: number) => {
      if (numberCards.length >= wanted) return;
      if (candidate < lowest || candidate > ceiling || numberCards.some((card) => card.value === candidate)) return;
      const before = completions(numberCards);
      const trial = [...numberCards, { id: `number_${candidate}`, kind: "number" as const, value: candidate, image: null }];
      if (completions(trial) === before) addNumber(candidate);
    };

    // The slips a child really makes come first: the next line of the times
    // table (7 × 8 answered 48 or 63, not 55), and a ten or a hundred too many
    // or too few in a number that has them (473 answered 463 or 573).
    if (!answerImage) {
      mathSlips(terms, answers).forEach((candidate) => offer(candidate, MATH_EQUATION_NUMBER_MAX));
    }

    for (let distance = 1; numberCards.length < wanted && distance <= highest; distance += 1) {
      for (const answer of answers) {
        for (const candidate of [answer - distance, answer + distance]) {
          offer(candidate, highest);
        }
      }
    }
  }

  const cards = [...shuffle(numberCards), ...signCards];
  const glyphSource = asRecord(config.glyphs) ?? {};
  const glyphs: Partial<Record<MathEquationGlyph, string>> = {};
  MATH_GLYPHS.forEach((glyph) => {
    const url = extractMediaUrl(glyphSource[glyph]);
    if (url) glyphs[glyph] = url;
  });

  // Only the pictures this example actually draws.
  const drawn = new Set<MathEquationGlyph>();
  const note = (item: MathEquationTerm | MathEquationCard) => {
    if (item.kind === "sign") drawn.add(item.value);
    else if (!item.image) mathNumberGlyphs(item.value).forEach((glyph) => drawn.add(glyph));
  };
  terms.forEach(note);
  cards.forEach(note);
  if (blanks.length > 0) drawn.add("?");

  const bg = extractMediaUrl(config.bg_image);
  const imageUris = [
    bg,
    ...terms.map((term) => (term.kind === "number" ? term.image : null)),
    ...cards.map((card) => (card.kind === "number" ? card.image : null)),
    ...MATH_GLYPHS.filter((glyph) => drawn.has(glyph)).map((glyph) => glyphs[glyph] ?? null),
  ].filter((uri): uri is string => Boolean(uri));

  return {
    terms,
    blankIds: blanks.map((term) => term.id),
    cards,
    glyphs,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set(imageUris)],
  };
}

export type MathEquationTapResult =
  /** Nothing left to fill, or the card is already in the example. */
  | { type: "ignored" }
  /** The card goes into `termId`; `complete` when that was the last place. */
  | { type: "place"; termId: string; complete: boolean }
  /** The card cannot make the example true in `termId`: a mistake. */
  | { type: "wrong"; termId: string };

/** The place the child fills next: the first missing one still empty, or null when all are filled. */
export function nextMathEquationBlank(
  config: Pick<MathEquationConfig, "blankIds">,
  placed: Readonly<Record<string, string>>,
): string | null {
  return config.blankIds.find((id) => !placed[id]) ?? null;
}

/**
 * What a tap on a card does. The places are filled left to right; the card
 * goes into the next one when, with it there, the cards left can still make
 * the example true. The whole play rule, so both players follow it tap for tap.
 */
export function resolveMathEquationTap(
  config: Pick<MathEquationConfig, "terms" | "blankIds" | "cards">,
  placed: Readonly<Record<string, string>>,
  cardId: string,
): MathEquationTapResult {
  const termId = nextMathEquationBlank(config, placed);
  const card = config.cards.find((item) => item.id === cardId);
  const term = config.terms.find((item) => item.id === termId);

  if (!termId || !term || !card || Object.values(placed).includes(cardId)) {
    return { type: "ignored" };
  }

  const next = { ...placed, [termId]: cardId };
  if (!mathCardFits(term, card) || countMathEquationCompletions(config, next, 1) === 0) {
    return { type: "wrong", termId };
  }

  return { type: "place", termId, complete: nextMathEquationBlank(config, next) === null };
}

/**
 * Proportions of the example and its cards. Widths and heights are shares of
 * the height they are drawn at: a digit of a row 100 px high is 80 px wide.
 */
export const MATH_EQUATION_LAYOUT = {
  /** One digit's cell. The library digits are about 0.65–0.8 as wide as they are high. */
  digit: 0.8,
  /** The thin space between the groups of three of a number of five digits or more: `44 294`. */
  groupGap: 0.3,
  /** A sign's cell, and the height its picture is fitted into. */
  sign: 0.78,
  signHeight: 0.62,
  /** A bracket's cell: narrow, and as tall as the row, so it stands a little over the digits it holds. */
  bracket: 0.5,
  bracketHeight: 1,
  /** The "?" in an empty place. */
  blankMark: 0.62,
  /**
   * A copy of a picture in a number drawn as pictures. Every copy in a game is
   * the same size, so a count never looks like a size question: big, in one
   * row, while no number in the game shows more than `pictureLargeUpTo`;
   * otherwise small, in two rows.
   */
  pictureLarge: 0.9,
  pictureSmall: 0.5,
  pictureLargeUpTo: 3,
  /** Space between two places of the example; inside a bracket, next to it, less: `(3 + 5)`. */
  gap: 0.16,
  bracketGap: 0.04,
  /** The panel's padding around the example. */
  pad: 0.18,
  /** The row never grows past this, in px… */
  maxRow: 170,
  /** …nor its panel past this share of the free height. */
  maxPanelShare: 0.42,
  /** A card's number, next to the example's: a little smaller, so the example reads first. */
  cardShare: 0.8,
  /** A card's number never grows past this, in px, nor past this share of the free height. */
  maxCard: 110,
  maxCardShare: 0.26,
  /** In px: the card's colour around its white tile, the tile around the number, between cards, the tray around them. */
  cardPad: 10,
  tilePad: 6,
  cardGap: 12,
  trayPad: 8,
} as const;

/** Something drawn in one box: a number, a sign, or an empty place. */
export type MathEquationItem =
  | { kind: "number"; value: number; image?: string | null }
  | { kind: "sign"; value: MathEquationSign }
  | { kind: "blank" };

/**
 * The size of one copy for every number a game draws as pictures, as a share
 * of the height it is drawn at: see `MATH_EQUATION_LAYOUT.pictureLarge`.
 */
export function mathEquationPictureCell(config: Pick<MathEquationConfig, "terms" | "cards">): number {
  const counts = [...config.terms, ...config.cards].map((item) => (item.kind === "number" && item.image ? item.value : 0));
  const { pictureLarge, pictureSmall, pictureLargeUpTo } = MATH_EQUATION_LAYOUT;
  return Math.max(0, ...counts) <= pictureLargeUpTo ? pictureLarge : pictureSmall;
}

/** Rows of copies, top first: one row while they are big or few, else two with the fuller one below. */
function mathPictureRows(count: number, cell: number): number[] {
  if (cell >= MATH_EQUATION_LAYOUT.pictureLarge || count <= 2) {
    return [Math.max(1, count)];
  }
  return [Math.floor(count / 2), Math.ceil(count / 2)];
}

/** How wide an item is drawn, as a share of its height; `pictureCell` from `mathEquationPictureCell`. */
export function mathEquationItemUnits(
  item: MathEquationItem,
  pictureCell: number = MATH_EQUATION_LAYOUT.pictureLarge,
): number {
  if (item.kind === "sign" && isMathBracket(item.value)) {
    return MATH_EQUATION_LAYOUT.bracket;
  }

  if (item.kind === "sign" || item.kind === "blank") {
    return MATH_EQUATION_LAYOUT.sign;
  }

  return item.image
    ? Math.max(...mathPictureRows(item.value, pictureCell)) * pictureCell
    : mathDigitsUnits(mathNumberGlyphs(item.value).length);
}

/**
 * The space after each place of an example but the last, as a share of the
 * row's height: `MATH_EQUATION_LAYOUT.gap`, and less just inside a bracket,
 * so `(3 + 5)` holds together.
 */
export function mathEquationGaps(terms: ReadonlyArray<Pick<MathEquationTerm, "kind" | "value">>): number[] {
  const { gap, bracketGap } = MATH_EQUATION_LAYOUT;
  return terms.slice(0, -1).map((term, index) => {
    const next = terms[index + 1];
    return (term.kind === "sign" && term.value === "(") || (next.kind === "sign" && next.value === ")") ? bracketGap : gap;
  });
}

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
export function mathEquationPieces(
  item: MathEquationItem,
  units: number,
  pictureCell: number = MATH_EQUATION_LAYOUT.pictureLarge,
): MathEquationPiece[] {
  const width = Math.max(units, 1e-6);
  const { sign, signHeight, blankMark, bracket, bracketHeight } = MATH_EQUATION_LAYOUT;
  const centred = (glyph: MathEquationGlyph, w: number, h: number, key: string): MathEquationPiece => ({
    key,
    glyph,
    image: null,
    box: { left: (width - w) / 2 / width, top: (1 - h) / 2, width: w / width, height: h },
  });

  if (item.kind === "blank") {
    return [centred("?", Math.min(sign, width), blankMark, "blank")];
  }

  if (item.kind === "sign" && isMathBracket(item.value)) {
    return [centred(item.value, Math.min(bracket, width), bracketHeight, `sign-${item.value}`)];
  }

  if (item.kind === "sign") {
    return [centred(item.value, Math.min(sign, width), signHeight, `sign-${item.value}`)];
  }

  if (item.image) {
    const rows = mathPictureRows(item.value, pictureCell);
    const inset = (pictureCell * PICTURE_COPIES_GAP) / 2;
    const size = pictureCell - inset * 2;
    const top = (1 - rows.length * pictureCell) / 2;
    const image = item.image;
    return rows.flatMap((inRow, row) => {
      const start = (width - inRow * pictureCell) / 2;
      return Array.from({ length: inRow }, (_, column): MathEquationPiece => ({
        key: `copy-${row}-${column}`,
        glyph: null,
        image,
        box: {
          left: (start + column * pictureCell + inset) / width,
          top: top + row * pictureCell + inset,
          width: size / width,
          height: size,
        },
      }));
    });
  }

  // The digits, a thin space between the groups of a long number, in the middle of the box.
  const glyphs = mathNumberGlyphs(item.value);
  const written = mathDigitsUnits(glyphs.length);
  const start = (width - written) / 2;
  const spans = mathDigitSpans(glyphs.length);
  return glyphs.map((glyph, index) => ({
    key: `digit-${index}`,
    glyph,
    image: null,
    box: { left: (start + spans[index].left * written) / width, top: 0, width: (spans[index].width * written) / width, height: 1 },
  }));
}

export type MathEquationLayout = {
  /** The panel the example sits on, floating on the background. */
  panel: BoardRect;
  /** Height of the example's row, in px. */
  row: number;
  /** Each place of the example, in `terms` order; an empty place is the slot a card flies into. */
  terms: Array<BoardRect & { id: string; units: number }>;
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
export function layoutMathEquation(
  stageWidth: number,
  stageHeight: number,
  config: Pick<MathEquationConfig, "terms" | "cards">,
  insets: SceneInsets = {},
): MathEquationLayout | null {
  const L = MATH_EQUATION_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.terms.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);

  const pictureCell = mathEquationPictureCell(config);
  const cardUnits = config.cards.map((card) => mathEquationItemUnits(card, pictureCell));
  const widestOf = (kind: MathEquationCard["kind"]) =>
    Math.max(0, ...config.cards.map((card, index) => (card.kind === kind ? cardUnits[index] : 0)));
  const numberSlot = Math.max(L.digit, widestOf("number"));
  const termUnits = config.terms.map((term) =>
    term.missing ? (term.kind === "number" ? numberSlot : L.sign) : mathEquationItemUnits(term, pictureCell),
  );
  const contentUnits = Math.max(L.sign, ...cardUnits);
  const count = config.cards.length;

  const gaps = mathEquationGaps(config.terms);
  const rowUnits = termUnits.reduce((sum, units) => sum + units, 0) + gaps.reduce((sum, units) => sum + units, 0) + L.pad * 2;
  const panelUnitsHigh = 1 + L.pad * 2;
  const cardFrame = 2 * (L.cardPad + L.tilePad);
  const trayFixedWidth = count > 0 ? 2 * L.trayPad + L.cardGap * (count - 1) + count * cardFrame : 0;
  const trayFixedHeight = count > 0 ? 2 * L.trayPad + cardFrame : 0;

  let row = Math.min(areaWidth / rowUnits, (areaHeight * L.maxPanelShare) / panelUnitsHigh, L.maxRow);
  let content = count > 0
    ? Math.min(
        row * L.cardShare,
        L.maxCard,
        areaHeight * L.maxCardShare,
        Math.max(areaWidth - trayFixedWidth, count) / (count * contentUnits),
      )
    : 0;

  // Both have to fit one above the other with the gap between.
  const spare = areaHeight - (count > 0 ? gap + trayFixedHeight : 0);
  const needed = row * panelUnitsHigh + content;
  if (needed > spare && needed > 0) {
    const scale = Math.max(spare, 1) / needed;
    row *= scale;
    content *= scale;
  }
  row = Math.max(row, 1);

  const panelWidth = row * rowUnits;
  const panelHeight = row * panelUnitsHigh;
  const cardWidth = content * contentUnits + cardFrame;
  const cardHeight = content + cardFrame;
  const trayWidth = count > 0 ? count * cardWidth + L.cardGap * (count - 1) + 2 * L.trayPad : 0;
  const trayHeight = count > 0 ? cardHeight + 2 * L.trayPad : 0;
  const free = Math.max(0, areaHeight - panelHeight - trayHeight - (count > 0 ? gap : 0));

  const panel: BoardRect = {
    left: originX + edge + (areaWidth - panelWidth) / 2,
    top: originY + edge + free * 0.4,
    width: panelWidth,
    height: panelHeight,
  };

  let x = panel.left + L.pad * row;
  const terms = config.terms.map((term, index) => {
    const rect = { id: term.id, units: termUnits[index], left: x, top: panel.top + L.pad * row, width: termUnits[index] * row, height: row };
    x += rect.width + (gaps[index] ?? 0) * row;
    return rect;
  });

  const tray: BoardRect = {
    left: originX + edge + (areaWidth - trayWidth) / 2,
    top: panel.top + panelHeight + (count > 0 ? gap : 0) + free * 0.3,
    width: trayWidth,
    height: trayHeight,
  };

  const cards: BoardRect[] = [];
  const tiles: BoardRect[] = [];
  const contents: BoardRect[] = [];
  for (let index = 0; index < count; index += 1) {
    const card = { left: tray.left + L.trayPad + index * (cardWidth + L.cardGap), top: tray.top + L.trayPad, width: cardWidth, height: cardHeight };
    const tile = { left: card.left + L.cardPad, top: card.top + L.cardPad, width: cardWidth - 2 * L.cardPad, height: cardHeight - 2 * L.cardPad };
    cards.push(card);
    tiles.push(tile);
    contents.push({ left: tile.left + L.tilePad, top: tile.top + L.tilePad, width: tile.width - 2 * L.tilePad, height: tile.height - 2 * L.tilePad });
  }

  return { panel, row, terms, tray, cards, tiles, contents, contentUnits, pictureCell };
}

// --- Written words ----------------------------------------------------------
//
// Words a child reads are not set in plain type: every letter has a colour of
// its own, as every digit has, so "ა" is the same "ა" wherever it is written.
// The colours are the players' (ten tones, the digits' own); which letter gets
// which is decided here, so a word looks the same on the site and in the app.

/** How many tones the players' palette of letters has. */
export const LETTER_TONE_COUNT = 10;

/** The alphabets of the three languages, in their own order. */
export const LETTER_ALPHABETS = {
  ka: "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ",
  ru: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
  en: "abcdefghijklmnopqrstuvwxyz",
} as const;

/**
 * The tone of a character, 0 to `LETTER_TONE_COUNT - 1`: a letter by its place in its
 * alphabet, stepped so that neighbours in the alphabet are far apart in the
 * palette; a digit its own number, as in a math example. Null for anything
 * else — a space, a comma, a sign — which the players draw in the signs' grey.
 * A capital has its small letter's tone.
 */
export function letterToneIndex(char: string): number | null {
  const letter = char.toLowerCase();

  for (const alphabet of Object.values(LETTER_ALPHABETS)) {
    const index = alphabet.indexOf(letter);
    if (letter !== "" && index >= 0) {
      return (index * 7) % LETTER_TONE_COUNT;
    }
  }

  return /^[0-9]$/.test(letter) ? Number(letter) : null;
}

/**
 * How a line of writing is drawn, in shares of its letters' size (the em):
 * the box it is drawn in is `lineHeight` high with the baseline `baseline`
 * from its top, which leaves room for a tall letter, a tail and the outline;
 * `pad` is the room for the outline at each end.
 */
export const TEXT_ART = { lineHeight: 1.42, baseline: 1.02, pad: 0.1 } as const;

/**
 * How wide a line of writing is, in ems: the letters are our own outlines
 * (letters.ts), so this is what the players draw and not an estimate.
 */
export function textLineAdvance(text: string): number {
  return [...text].reduce((sum, char) => sum + textCharAdvance(char), 0);
}

/** How wide the box of a line is for its height: see `TEXT_ART`. */
export function textLineUnits(text: string): number {
  return (textLineAdvance(text) + TEXT_ART.pad * 2) / TEXT_ART.lineHeight;
}

/**
 * Whether a character ends a word of a line of writing: a space, but never
 * the thin one inside a long number (`396 425`, `MATH_NUMBER_SPACE`). The
 * players colour a sentence word by word with it.
 */
export function isWordSpace(char: string): boolean {
  return char !== MATH_NUMBER_SPACE && /^\s$/.test(char);
}

/**
 * A text broken into at most `maxLines` lines at its spaces, as evenly as
 * it goes: of every way to break it the one whose longest line is shortest.
 * A text of fewer words has fewer lines; a word is never split, nor a long
 * number at its thin space.
 */
export function breakTextLines(text: string, maxLines: number): string[] {
  const words = text.trim().split(/[^\S ]+/).filter(Boolean);
  const lines = Math.max(1, Math.min(Math.floor(maxLines), words.length));

  if (words.length === 0) {
    return [];
  }

  const space = textLineAdvance(" ");
  const sums = [0];
  words.forEach((word) => sums.push(sums[sums.length - 1] + textLineAdvance(word)));
  // The width of words[from..to) set as one line.
  const span = (from: number, to: number) => sums[to] - sums[from] + space * (to - from - 1);

  // best[k][i]: the longest line when words[i..] are set in k lines, and where the first of them ends.
  const best: Array<Array<{ longest: number; end: number }>> = [];
  for (let k = 1; k <= lines; k += 1) {
    best[k] = [];
    for (let i = words.length - k; i >= 0; i -= 1) {
      if (k === 1) {
        best[k][i] = { longest: span(i, words.length), end: words.length };
        continue;
      }

      let choice = { longest: Number.POSITIVE_INFINITY, end: i + 1 };
      for (let end = i + 1; end <= words.length - (k - 1); end += 1) {
        const longest = Math.max(span(i, end), best[k - 1][end].longest);
        if (longest < choice.longest - 1e-9) choice = { longest, end };
      }
      best[k][i] = choice;
    }
  }

  const result: string[] = [];
  let start = 0;
  for (let k = lines; k >= 1; k -= 1) {
    const { end } = best[k][start];
    result.push(words.slice(start, end).join(" "));
    start = end;
  }

  return result;
}

// --- A label kept whole -----------------------------------------------------
//
// A falling circle of the catch game and a card of the memory game may hold
// words or a number instead of a picture. Game Forge writes a number with a
// plain space between its groups (`375 900`, `45 000`, `5 000 + 300`), where a
// line may break, and a child then reads `375` over `900`: two numbers. Both
// players pass such a label through `keepNumbersWhole` and set it at the size
// and in the lines a fit below gives, so it stays inside its circle or card.

/**
 * A label with its numbers kept whole: a long number in groups of three a thin
 * no-break space apart, however the author spaced it (`groupMathNumbersInText`),
 * and a four-digit one an author wrote with a space (`5 000`) joined by the same
 * space — the thousands stay apart, as they were written, and the line never
 * breaks there. `2974` stays as it is. A picture's address is left untouched.
 */
export function keepNumbersWhole(label: string): string {
  if (typeof label !== "string" || isImageReference(label)) {
    return label;
  }

  // No lookbehind: the app's engine is older than the site's. What stands before is caught and put back.
  return groupMathNumbersInText(label).replace(
    /(^|[^\d., ])(\d)[   ](\d{3})(?![\d ]|[.,]\d|[   ]\d{3}(?!\d))/g,
    (_match, before: string, thousands: string, units: string) => `${before}${thousands}${MATH_NUMBER_SPACE}${units}`,
  );
}

/** A label set to fit: its size and its lines, broken at word spaces and never inside a number. */
export type TextFit = {
  /** The size of its letters, in the same units as the room it was fitted to. */
  fontSize: number;
  /** One entry a line, top to bottom. */
  lines: string[];
  /** How far apart the lines stand, in ems: the player sets them so. */
  lineHeight: number;
};

/** How tall the ink of a line is around its middle, in ems: a digit, a capital, a Georgian letter's body. */
const LABEL_INK_HEIGHT = 0.8;

/** A line is taken on only if it makes the letters this much bigger: one line reads best. */
const LABEL_LINE_GAIN = 1.1;

function pickTextFit(
  text: string,
  maxFontSize: number,
  maxLines: number,
  lineHeight: number,
  sizeFor: (lines: string[]) => number,
): TextFit {
  const ceiling = Math.max(1, Number.isFinite(maxFontSize) ? maxFontSize : 1);
  let best: TextFit = { fontSize: ceiling, lines: text.trim() ? [text.trim()] : [], lineHeight };
  let bestSize = -1;

  for (let count = 1; count <= Math.max(1, Math.floor(maxLines)); count += 1) {
    const lines = breakTextLines(text, count);
    if (lines.length < count) break;
    const size = Math.min(ceiling, Math.max(0, sizeFor(lines)));
    if (bestSize < 0 || size > bestSize * LABEL_LINE_GAIN) {
      best = { fontSize: size, lines, lineHeight };
      bestSize = size;
    }
    if (size >= ceiling) break;
  }

  return { ...best, fontSize: Math.max(1, Math.floor(best.fontSize * 10) / 10) };
}

/**
 * A label set in a circle `diameter` across: the biggest size up to
 * `maxFontSize` at which it fits, on one line or broken at its word spaces into
 * as many as `maxLines` (`5 000` over `+ 300`), a little off the rim. Each line's
 * ink is a box around its middle whose far corners must lie inside the circle.
 * Widths are our letters' (`textLineAdvance`), a hair wider than a phone's own
 * bold digits, so what is fitted here fits there.
 */
export function fitTextInCircle(
  text: string,
  diameter: number,
  maxFontSize: number,
  { maxLines = 3, lineHeight = 1.1 }: { maxLines?: number; lineHeight?: number } = {},
): TextFit {
  const radius = (Math.max(0, diameter) / 2) * 0.92;

  return pickTextFit(text, maxFontSize, maxLines, lineHeight, (lines) =>
    lines.reduce((size, line, index) => {
      const halfWidth = textLineAdvance(line) / 2;
      const farEdge = Math.abs(index - (lines.length - 1) / 2) * lineHeight + LABEL_INK_HEIGHT / 2;
      return Math.min(size, radius / Math.hypot(halfWidth, farEdge));
    }, Number.POSITIVE_INFINITY),
  );
}

/**
 * A label set in a box `width` by `height`: the biggest size up to
 * `maxFontSize` at which its lines, as many as `maxLines`, fit both ways.
 */
export function fitTextInBox(
  text: string,
  width: number,
  height: number,
  maxFontSize: number,
  { maxLines = 4, lineHeight = 1.25 }: { maxLines?: number; lineHeight?: number } = {},
): TextFit {
  return pickTextFit(text, maxFontSize, maxLines, lineHeight, (lines) => {
    const widest = Math.max(...lines.map((line) => textLineAdvance(line)), 1e-6);
    return Math.min(Math.max(0, width) / widest, Math.max(0, height) / (lines.length * lineHeight));
  });
}

/**
 * The size a falling label of the catch game is set at, at most, on a stage so
 * big: a share of its short side, a little smaller on a wide, shallow stage (a
 * phone on its side), where its circles are smaller too. `fitTextInCircle`
 * makes a long label smaller still.
 */
export function catchLabelFontSize(width: number, height: number): number {
  const shortestSide = Math.max(Math.min(width, height), 1);
  const compact = height < width * 0.58 || shortestSide < width * 0.34;
  return Math.round(shortestSide * (compact ? 0.09 : 0.096));
}

/**
 * A memory card, the same in both players, in shares of its short side: the
 * white rim of its face (never under 3 px), the room inside it, and its words —
 * `text` at most, never under `textMin` unless a long label needs it.
 */
export const MEMORY_CARD_FACE = { rim: 0.045, rimMin: 3, padding: 0.05, text: 0.17, textMin: 15, lineHeight: 1.25 } as const;

/** A memory card's words fitted to its face, inside its rim and room: see `MEMORY_CARD_FACE`. */
export function memoryCardTextFit(text: string, width: number, height: number): TextFit {
  const side = Math.max(0, Math.min(width, height));
  const face = MEMORY_CARD_FACE;
  const edge = Math.max(face.rimMin, Math.round(side * face.rim)) + side * face.padding;

  return fitTextInBox(
    text,
    (width - edge * 2) * 0.92,
    height - edge * 2,
    Math.max(face.textMin, side * face.text),
    { maxLines: 4, lineHeight: face.lineHeight },
  );
}

// --- Text choice ------------------------------------------------------------
//
// A question the child reads — the voice says the same — and two to four
// answers in words. It is the game of a child who reads: what is asked is
// what the child knows, and nothing on the screen gives it away. One answer
// is right, or several ("tap every bird"): the game is passed once every
// right one is found. A wrong one is crossed out and costs a life.

export const TEXT_CHOICE_ANSWERS_MIN = 2;
/** More than four answers in words do not fit a phone at a size a child reads. */
export const TEXT_CHOICE_ANSWERS_MAX = 4;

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
export function normalizeTextChoiceConfig(
  game: AuthoredGame,
  config: Record<string, unknown>,
): TextChoiceConfig {
  const rawAnswers = Array.isArray(config.answers) ? config.answers : [];
  const all = rawAnswers
    .map((answer, index): TextChoiceOption | null => {
      const record = asRecord(answer);
      const text = (record ? extractText(record.text) ?? extractText(record.label) : extractText(answer))?.trim();

      if (!text) {
        return null;
      }

      return {
        id: record ? extractText(record.id) ?? `${game.id}-answer-${index}` : `${game.id}-answer-${index}`,
        // A number is never split: `120 500` is not `120` over `500` (keepNumbersWhole).
        text: keepNumbersWhole(text),
        isCorrect: record ? extractBoolean(record.is_correct) ?? extractBoolean(record.correct) ?? false : false,
      };
    })
    .filter((answer): answer is TextChoiceOption => Boolean(answer));
  const kept = [...all.filter((answer) => answer.isCorrect), ...all.filter((answer) => !answer.isCorrect)]
    .slice(0, TEXT_CHOICE_ANSWERS_MAX);
  const answers = shuffle(kept);
  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    question: keepNumbersWhole(extractText(config.question)?.trim() ?? ""),
    questionImage,
    bg_image: bg,
    answers,
    correctOptionIds: answers.filter((answer) => answer.isCorrect).map((answer) => answer.id),
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

export type TextChoiceTapResult =
  /** An answer already found or already crossed out, or one the game does not have. */
  | { type: "ignored" }
  /** A right answer; `complete` when it was the last one to find. */
  | { type: "right"; complete: boolean }
  /** A wrong answer: it is crossed out, and a life is lost. */
  | { type: "wrong" };

/**
 * What a tap on an answer does: the whole play rule, so both players follow
 * it tap for tap. `found` are the right answers tapped so far, `crossed` the
 * wrong ones.
 */
export function resolveTextChoiceTap(
  config: Pick<TextChoiceConfig, "answers" | "correctOptionIds">,
  found: readonly string[],
  crossed: readonly string[],
  optionId: string,
): TextChoiceTapResult {
  const option = config.answers.find((answer) => answer.id === optionId);

  if (!option || found.includes(optionId) || crossed.includes(optionId)) {
    return { type: "ignored" };
  }

  if (!option.isCorrect) {
    return { type: "wrong" };
  }

  const left = config.correctOptionIds.filter((id) => id !== optionId && !found.includes(id));
  return { type: "right", complete: left.length === 0 };
}

/** Proportions of the question and its answers. Paddings are shares of the line they surround. */
export const TEXT_CHOICE_LAYOUT = {
  /** The most of the free height the question may take… */
  questionShare: 0.4,
  /** …and the most lines it is broken into. */
  questionLines: 3,
  /** A line of the question never grows past this, in px. */
  maxQuestionLine: 76,
  /** The question's picture: a square of this share of the free height, at most this share of the width. */
  pictureShare: 0.34,
  pictureWidthShare: 0.24,
  /** An answer is broken into at most this many lines. */
  answerLines: 3,
  /** A line of an answer never grows past this, in px. */
  maxAnswerLine: 88,
  /** Around the question, and around an answer on its card. */
  panelPadX: 0.36,
  panelPadY: 0.2,
  cardPadX: 0.42,
  cardPadY: 0.26,
  /** In px: between cards. */
  cardGap: 12,
} as const;

/** A line of writing where it is drawn: a box `textLineUnits` wide for its height. */
export type TextLineBox = BoardRect & { text: string };

export type TextChoiceLayout = {
  /** The panel the question sits on; null when the game has neither a written question nor a picture. */
  panel: BoardRect | null;
  picture: BoardRect | null;
  question: TextLineBox[];
  /** In `answers` order: the card and the lines of its answer. Every answer is written at one size. */
  cards: Array<BoardRect & { id: string; lines: TextLineBox[] }>;
};

/** The lines of a text set at `size` px a line, centred in `area` one under the other. */
function placeTextLines(lines: readonly string[], size: number, area: BoardRect): TextLineBox[] {
  const top = area.top + (area.height - lines.length * size) / 2;

  return lines.map((text, index) => {
    const width = Math.min(textLineUnits(text) * size, area.width);
    return { text, left: area.left + (area.width - width) / 2, top: top + index * size, width, height: size };
  });
}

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
export function layoutTextChoice(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TextChoiceConfig, "question" | "questionImage" | "answers">,
  insets: SceneInsets = {},
  limits: Partial<Record<keyof typeof TEXT_CHOICE_LAYOUT, number>> = {},
): TextChoiceLayout | null {
  const L = { ...TEXT_CHOICE_LAYOUT, ...limits };
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.answers.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);
  const hasQuestion = config.question !== "";
  const hasPicture = Boolean(config.questionImage);
  const hasPanel = hasQuestion || hasPicture;

  // The question: its picture is a square, the text beside it as big as its lines allow.
  const pictureSide = hasPicture ? Math.min(areaHeight * L.pictureShare, areaWidth * L.pictureWidthShare) : 0;
  const questionBudget = areaHeight * L.questionShare;
  let questionLines: string[] = [];
  let questionSize = 0;
  let panelWidth = 0;
  let panelHeight = 0;

  if (hasPanel) {
    const pictureRoom = hasPicture ? pictureSide + gap * 0.5 : 0;

    if (hasQuestion) {
      for (let count = 1; count <= L.questionLines; count += 1) {
        const lines = breakTextLines(config.question, count);
        const units = Math.max(...lines.map((line) => textLineUnits(line)));
        const size = Math.min(
          (areaWidth - pictureRoom) / (units + L.panelPadX * 2),
          Math.max(questionBudget, pictureSide) / (lines.length + L.panelPadY * 2),
          L.maxQuestionLine,
        );
        if (size > questionSize + 1e-9) {
          questionSize = size;
          questionLines = lines;
        }
      }
    }

    const textWidth = hasQuestion
      ? Math.max(...questionLines.map((line) => textLineUnits(line))) * questionSize + L.panelPadX * 2 * questionSize
      : 0;
    const textHeight = hasQuestion ? (questionLines.length + L.panelPadY * 2) * questionSize : 0;
    panelWidth = Math.min(areaWidth, pictureRoom + textWidth + (hasQuestion ? 0 : gap * 0.5));
    panelHeight = Math.max(textHeight, hasPicture ? pictureSide + gap * 0.5 : 0);
  }

  // The answers: one size for all of them, the arrangement that makes it biggest.
  const count = config.answers.length;
  const answersHeight = Math.max(areaHeight - panelHeight - (hasPanel ? gap : 0), 1);
  const columnChoices = [...new Set([count, Math.min(count, 2), 1])];
  let best: { size: number; columns: number; rows: number; lines: string[][]; units: number; high: number } | null = null;

  for (const columns of columnChoices) {
    const rows = Math.ceil(count / columns);
    const cellWidth = (areaWidth - L.cardGap * (columns - 1)) / columns;
    const cellHeight = (answersHeight - L.cardGap * (rows - 1)) / rows;

    for (let lineCount = 1; lineCount <= L.answerLines; lineCount += 1) {
      const lines = config.answers.map((answer) => breakTextLines(answer.text, lineCount));
      const units = Math.max(...lines.flat().map((line) => textLineUnits(line)));
      const high = Math.max(...lines.map((own) => own.length));
      const size = Math.min(
        cellWidth / (units + L.cardPadX * 2),
        cellHeight / (high + L.cardPadY * 2),
        L.maxAnswerLine,
      );

      // Bigger wins; of two as big, fewer rows of cards, then fewer lines.
      if (
        !best || size > best.size + 0.5
        || (Math.abs(size - best.size) <= 0.5 && (rows < best.rows || (rows === best.rows && high < best.high)))
      ) {
        best = { size, columns, rows, lines, units, high };
      }
    }
  }

  if (!best) {
    return null;
  }

  const size = Math.max(best.size, 1);
  const cardWidth = Math.min((best.units + L.cardPadX * 2) * size, (areaWidth - L.cardGap * (best.columns - 1)) / best.columns);
  const cardHeight = (best.high + L.cardPadY * 2) * size;
  const gridHeight = best.rows * cardHeight + L.cardGap * (best.rows - 1);
  const free = Math.max(0, areaHeight - panelHeight - gridHeight - (hasPanel ? gap : 0));

  const panel: BoardRect | null = hasPanel
    ? { left: originX + edge + (areaWidth - panelWidth) / 2, top: originY + edge + free * 0.4, width: panelWidth, height: panelHeight }
    : null;
  const picture: BoardRect | null = panel && hasPicture
    ? { left: panel.left + gap * 0.25, top: panel.top + (panel.height - pictureSide) / 2, width: pictureSide, height: pictureSide }
    : null;
  const question = panel && hasQuestion
    ? placeTextLines(questionLines, questionSize, {
        left: panel.left + (hasPicture ? pictureSide + gap * 0.5 : 0) + L.panelPadX * questionSize,
        top: panel.top,
        width: panel.width - (hasPicture ? pictureSide + gap * 0.5 : 0) - L.panelPadX * 2 * questionSize,
        height: panel.height,
      })
    : [];

  const gridTop = (panel ? panel.top + panel.height + gap : originY + edge) + free * (panel ? 0.3 : 0.5);
  const cards = config.answers.map((answer, index) => {
    const row = Math.floor(index / best.columns);
    // The last row may hold fewer cards: it is centred like the others.
    const inRow = Math.min(best.columns, count - row * best.columns);
    const rowWidth = inRow * cardWidth + L.cardGap * (inRow - 1);
    const card = {
      left: originX + edge + (areaWidth - rowWidth) / 2 + (index - row * best.columns) * (cardWidth + L.cardGap),
      top: gridTop + row * (cardHeight + L.cardGap),
      width: cardWidth,
      height: cardHeight,
    };

    return {
      ...card,
      id: answer.id,
      lines: placeTextLines(best.lines[index], size, {
        left: card.left + L.cardPadX * size,
        top: card.top,
        width: card.width - L.cardPadX * 2 * size,
        height: card.height,
      }),
    };
  });

  return { panel, picture, question, cards };
}

// --- Math input -------------------------------------------------------------
//
// A math example whose answer is typed: `7 × 8 = ?` and a pad of digits. It is
// the math example of a child who writes numbers — nothing to choose from, so
// nothing to guess from. One number of the example is missing; what the child
// types stands in its place as it is typed, and the tick asks whether the
// example now reads true. So `5 > ?` takes any number under five, as the
// example with cards does.

/** The keys of the pad, in the order they are laid out: the digits, wiping the last one, and the tick. */
export type MathInputKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "erase" | "enter";

/** Two rows of six read left to right: 1–5 and wipe, 6–0 and the tick. In three columns or four the same order runs on. */
export const MATH_INPUT_KEYS: readonly MathInputKey[] = [
  "1", "2", "3", "4", "5", "erase",
  "6", "7", "8", "9", "0", "enter",
];

/**
 * Where each key stands on a pad of so many columns, read row by row: the digits
 * in their order and wiping and the tick at the end, never wiping in the middle
 * of the digits (owner, 2026-10-25). Two rows of six keep the order above; four
 * rows of three are a phone's pad, with 0 between wiping and the tick.
 */
const MATH_INPUT_KEY_PLACES: Readonly<Record<number, readonly MathInputKey[]>> = {
  4: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "erase", "enter"],
  3: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "erase", "0", "enter"],
};

/** The place of `key` on a pad of `columns`, counted row by row from 0. */
export function mathInputKeyPlace(key: MathInputKey, columns: number): number {
  const order = MATH_INPUT_KEY_PLACES[columns] ?? MATH_INPUT_KEYS;
  return Math.max(0, order.indexOf(key));
}

/** The place always has room for two digits at least, so a one-digit answer is not told by its width. */
export const MATH_INPUT_DIGITS_MIN = 2;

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
export function normalizeMathInputConfig(config: Record<string, unknown>): MathInputConfig {
  const terms = readMathTerms(config.terms);
  const numbers = terms.filter((term) => term.kind === "number");
  const blank = numbers.find((term) => term.missing) ?? numbers[numbers.length - 1] ?? null;

  terms.forEach((term) => {
    term.missing = term === blank;
  });
  // The answer is typed in digits, whatever the other numbers are drawn with.
  if (blank && blank.kind === "number") blank.image = null;

  const longest = Math.max(0, ...numbers.map((term) => mathNumberGlyphs(term.value).length));
  const bg = extractMediaUrl(config.bg_image);
  const imageUris = [bg, ...terms.map((term) => (term.kind === "number" ? term.image : null))]
    .filter((uri): uri is string => Boolean(uri));

  return {
    terms,
    blankId: blank?.id ?? "",
    maxDigits: Math.max(MATH_INPUT_DIGITS_MIN, Math.min(mathNumberGlyphs(MATH_EQUATION_NUMBER_MAX).length, longest)),
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set(imageUris)],
  };
}

/**
 * What is typed after a key: a digit is added while there is room — a lone
 * zero is typed over, so no number starts with one — and wiping takes the last
 * digit away. The tick changes nothing here: see `resolveMathInputEntry`.
 */
export function pressMathInputKey(entry: string, key: MathInputKey, maxDigits: number): string {
  if (key === "enter") {
    return entry;
  }

  if (key === "erase") {
    return entry.slice(0, -1);
  }

  if (entry === "0") {
    return key;
  }

  return entry.length < maxDigits ? entry + key : entry;
}

export type MathInputEntryResult =
  /** Nothing is typed yet: the tick does nothing. */
  | { type: "ignored" }
  /** The number typed makes the example true. */
  | { type: "right"; value: number }
  /** It does not: a mistake. */
  | { type: "wrong"; value: number };

/** What the tick does with what is typed: the whole play rule, so both players follow it tap for tap. */
export function resolveMathInputEntry(
  config: Pick<MathInputConfig, "terms" | "blankId">,
  entry: string,
): MathInputEntryResult {
  if (!/^[0-9]+$/.test(entry)) {
    return { type: "ignored" };
  }

  const value = Number(entry);
  const values = config.terms.map((term): MathValue =>
    term.kind === "sign"
      ? { kind: "sign", value: term.value }
      : { kind: "number", value: term.id === config.blankId ? value : term.value },
  );

  return isMathStatementTrue(values) ? { type: "right", value } : { type: "wrong", value };
}

/** Proportions of the pad; the example above it is a math example's (`MATH_EQUATION_LAYOUT`). */
export const MATH_INPUT_LAYOUT = {
  /** The most of the free height the example's panel takes. */
  maxPanelShare: 0.4,
  /** A key is never taller than this, in px, nor wider than this many times its height. */
  maxKey: 96,
  keyAspect: 1.5,
  /** Under this a key is hard for a small finger to hit: the example gives up height first. */
  minKey: 46,
  /** In px: between keys. */
  keyGap: 10,
  /** The ways the twelve keys can stand: columns by rows, the widest first. */
  grids: [[6, 2], [4, 3], [3, 4]],
} as const;

export type MathInputLayout = {
  /** The panel the example sits on, floating on the background. */
  panel: BoardRect;
  /** Height of the example's row, in px. */
  row: number;
  /** Each place of the example, in `terms` order; the missing one is the place the typed number stands in. */
  terms: Array<BoardRect & { id: string; units: number }>;
  /** The pad, and its keys in `MATH_INPUT_KEYS` order. */
  pad: BoardRect;
  keys: Array<BoardRect & { key: MathInputKey }>;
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
export function layoutMathInput(
  stageWidth: number,
  stageHeight: number,
  config: Pick<MathInputConfig, "terms" | "maxDigits">,
  insets: SceneInsets = {},
): MathInputLayout | null {
  const E = MATH_EQUATION_LAYOUT;
  const L = MATH_INPUT_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.terms.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);

  const pictureCell = mathEquationPictureCell({ terms: config.terms, cards: [] });
  const termUnits = config.terms.map((term) =>
    term.missing ? mathDigitsUnits(config.maxDigits) : mathEquationItemUnits(term, pictureCell),
  );
  const gaps = mathEquationGaps(config.terms);
  const rowUnits = termUnits.reduce((sum, units) => sum + units, 0) + gaps.reduce((sum, units) => sum + units, 0) + E.pad * 2;
  const panelUnitsHigh = 1 + E.pad * 2;

  // The keys of a grid, given the height the example leaves them.
  const keysFor = (columns: number, rows: number, height: number) => {
    const keyHeight = Math.min((height - L.keyGap * (rows - 1)) / rows, L.maxKey);
    const keyWidth = Math.min((areaWidth - L.keyGap * (columns - 1)) / columns, keyHeight * L.keyAspect);
    return { columns, rows, keyWidth, keyHeight: Math.min(keyHeight, keyWidth) > 0 ? keyHeight : 0 };
  };
  const bestGrid = (height: number) =>
    L.grids
      .map(([columns, rows]) => keysFor(columns, rows, height))
      // The tallest keys win; of two as tall, the wider.
      .reduce((best, grid) =>
        grid.keyHeight > best.keyHeight + 0.5 || (Math.abs(grid.keyHeight - best.keyHeight) <= 0.5 && grid.keyWidth > best.keyWidth)
          ? grid
          : best,
      );

  let row = Math.min(areaWidth / rowUnits, (areaHeight * L.maxPanelShare) / panelUnitsHigh, E.maxRow);
  let grid = bestGrid(areaHeight - row * panelUnitsHigh - gap);

  // Keys too small to hit: the example gives up height until they are not, or it has given up half.
  if (grid.keyHeight < L.minKey) {
    const tallest = L.grids.reduce((most, [, rows]) => Math.min(most, rows), Number.POSITIVE_INFINITY);
    const wanted = tallest * L.minKey + L.keyGap * (tallest - 1);
    row = Math.max(row * 0.5, Math.min(row, (areaHeight - gap - wanted) / panelUnitsHigh));
    grid = bestGrid(areaHeight - row * panelUnitsHigh - gap);
  }
  row = Math.max(row, 1);

  const keyWidth = Math.max(grid.keyWidth, 1);
  const keyHeight = Math.max(grid.keyHeight, 1);
  const panelWidth = row * rowUnits;
  const panelHeight = row * panelUnitsHigh;
  const padWidth = grid.columns * keyWidth + L.keyGap * (grid.columns - 1);
  const padHeight = grid.rows * keyHeight + L.keyGap * (grid.rows - 1);
  const free = Math.max(0, areaHeight - panelHeight - padHeight - gap);

  const panel: BoardRect = {
    left: originX + edge + (areaWidth - panelWidth) / 2,
    top: originY + edge + free * 0.4,
    width: panelWidth,
    height: panelHeight,
  };

  let x = panel.left + E.pad * row;
  const terms = config.terms.map((term, index) => {
    const rect = { id: term.id, units: termUnits[index], left: x, top: panel.top + E.pad * row, width: termUnits[index] * row, height: row };
    x += rect.width + (gaps[index] ?? 0) * row;
    return rect;
  });

  const pad: BoardRect = {
    left: originX + edge + (areaWidth - padWidth) / 2,
    top: panel.top + panelHeight + gap + free * 0.3,
    width: padWidth,
    height: padHeight,
  };
  const keys = MATH_INPUT_KEYS.map((key) => ({
    key,
    left: pad.left + (mathInputKeyPlace(key, grid.columns) % grid.columns) * (keyWidth + L.keyGap),
    top: pad.top + Math.floor(mathInputKeyPlace(key, grid.columns) / grid.columns) * (keyHeight + L.keyGap),
    width: keyWidth,
    height: keyHeight,
  }));

  return { panel, row, terms, pad, keys, pictureCell };
}

// --- Word build -------------------------------------------------------------
//
// A word put together from its letters: a picture of a cow, five empty places
// and the letters of "ძროხა" lying mixed below, with a few that do not belong.
// The child taps the letter that comes next; a right one flies to its place, a
// wrong one shakes and costs a life. It is the game of a child who reads and
// is learning to spell — in Georgian, Russian or English, whichever the word
// is in.

/** A word of one letter is nothing to build, and more than eight do not fit a phone at a size a child reads. */
export const WORD_BUILD_LETTERS_MIN = 2;
export const WORD_BUILD_LETTERS_MAX = 8;
/** The most letters that do not belong: more and the tray is a search, not a spelling. */
export const WORD_BUILD_EXTRA_MAX = 4;

/**
 * How wide a letter's box is for its height so that the widest letter of the
 * three alphabets fits it ("ლ"): drawn in a box of this shape, every letter of
 * a word is written at one size, whichever tile it stands on.
 */
export const WORD_BUILD_LETTER_UNITS = Math.max(
  ...Object.values(LETTER_ALPHABETS).flatMap((set) => [...set].map((char) => textLineUnits(char))),
);

/** The ink of the three alphabets, in ems: the widest letter, and from the top of the tallest to the foot of the deepest. */
const WORD_BUILD_INK = Object.values(LETTER_ALPHABETS)
  .flatMap((set) => [...set])
  .reduce(
    (ink, char) => {
      const shape = glyphShape(char);
      return shape
        ? {
            width: Math.max(ink.width, shape.box.width / OUTLINE_EM),
            top: Math.min(ink.top, shape.box.y / OUTLINE_EM),
            bottom: Math.max(ink.bottom, (shape.box.y + shape.box.height) / OUTLINE_EM),
          }
        : ink;
    },
    { width: 0, top: 0, bottom: 0 },
  );
/** What the players' brush adds round a letter, in ems: its outline and the thickness under it. */
const WORD_BUILD_BRUSH = 0.14;

/**
 * The box a letter is drawn in on a tile whose face is `width` × `height`:
 * a line's box (`TEXT_ART`), sized so that every letter of the three
 * alphabets is written at one size — the biggest at which the widest ("ლ")
 * and the tallest keep inside the face, outline and all. A line's box has air
 * round its letters, so the box itself may be larger than the face: it is
 * centred on it and only air hangs over.
 */
export function wordBuildLetterBox(width: number, height: number): { width: number; height: number } {
  const em = Math.max(
    0,
    Math.min(width / (WORD_BUILD_INK.width + WORD_BUILD_BRUSH), height / (WORD_BUILD_INK.bottom - WORD_BUILD_INK.top + WORD_BUILD_BRUSH)),
  );
  const lineHeight = em * TEXT_ART.lineHeight;

  return { width: lineHeight * WORD_BUILD_LETTER_UNITS, height: lineHeight };
}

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

/** The letters of a word: only letters of the three alphabets count, a capital as its small letter. */
function readWordLetters(source: unknown): string[] {
  const known = Object.values(LETTER_ALPHABETS).join("");
  return [...(extractText(source) ?? "").toLowerCase()].filter((char) => known.includes(char));
}

/**
 * The game as the players draw it. `word` arrives already in the language of
 * the game. `extra_letters` is how many letters that do not belong lie among
 * the tiles (a number: they are drawn from the word's own alphabet, none of
 * them a letter of the word) or the letters themselves (a text). The tiles
 * are mixed so that they do not already spell the word.
 */
export function normalizeWordBuildConfig(config: Record<string, unknown>): WordBuildConfig {
  const letters = readWordLetters(config.word).slice(0, WORD_BUILD_LETTERS_MAX);
  const alphabet = Object.values(LETTER_ALPHABETS).find((set) => letters.length > 0 && set.includes(letters[0])) ?? "";

  const wanted = extractNumber(config.extra_letters);
  const extra = wanted !== null
    ? shuffle([...alphabet].filter((char) => !letters.includes(char))).slice(0, Math.max(0, Math.floor(wanted)))
    : readWordLetters(config.extra_letters).filter((char) => !letters.includes(char));
  const all = letters.length > 0 ? [...letters, ...[...new Set(extra)].slice(0, WORD_BUILD_EXTRA_MAX)] : [];

  let order = shuffle(all.map((letter, index) => ({ id: `tile_${index + 1}`, letter })));
  // Mixed is mixed: a tray that reads as the word already gives it away.
  for (let attempt = 0; attempt < 6 && all.length > 1 && order.slice(0, letters.length).every((tile, index) => tile.letter === letters[index]); attempt += 1) {
    order = shuffle(order);
  }

  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    letters,
    tiles: order,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

export type WordBuildTapResult =
  /** The word is built already, the tile is in it, or the game does not have it. */
  | { type: "ignored" }
  /** The letter that comes next: it goes to `slot`; `complete` when that was the last. */
  | { type: "place"; slot: number; complete: boolean }
  /** Not the letter that comes next: a mistake. */
  | { type: "wrong"; slot: number };

/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The word is built left to right; `placed` are the tiles in it
 * so far, in order. Any tile of the right letter is right — "მამა" has two of
 * each, and either goes first.
 */
export function resolveWordBuildTap(
  config: Pick<WordBuildConfig, "letters" | "tiles">,
  placed: readonly string[],
  tileId: string,
): WordBuildTapResult {
  const slot = placed.length;
  const tile = config.tiles.find((item) => item.id === tileId);

  if (!tile || slot >= config.letters.length || placed.includes(tileId)) {
    return { type: "ignored" };
  }

  if (tile.letter !== config.letters[slot]) {
    return { type: "wrong", slot };
  }

  return { type: "place", slot, complete: slot + 1 === config.letters.length };
}

/** Proportions of the word and its tiles. Shares are of the height of a letter's place. */
export const WORD_BUILD_LAYOUT = {
  /** A letter's place and a tile: this wide for its height. */
  aspect: 0.86,
  /** A place never grows past this, in px, nor a tile past its own. */
  maxSlot: 116,
  maxTile: 100,
  /** Under this a tile is hard for a small finger to hit: the word gives up height first. */
  minTile: 46,
  /** Between two places, and around the word on its panel. */
  slotGap: 0.1,
  pad: 0.18,
  /** The picture: a square this many places high, with this much room before the word. */
  picture: 1.45,
  pictureGap: 0.3,
  /** The most of the free height the word's panel takes. */
  maxPanelShare: 0.46,
  /** In px: between tiles. */
  tileGap: 10,
} as const;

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
export function layoutWordBuild(
  stageWidth: number,
  stageHeight: number,
  config: Pick<WordBuildConfig, "letters" | "tiles" | "questionImage">,
  insets: SceneInsets = {},
): WordBuildLayout | null {
  const L = WORD_BUILD_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const count = config.letters.length;
  const tileCount = config.tiles.length;

  if (usableWidth <= 0 || usableHeight <= 0 || count === 0 || tileCount === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);
  const hasPicture = Boolean(config.questionImage);

  // The panel in places: as wide and as high as its picture and its word ask.
  const unitsWide = (hasPicture ? L.picture + L.pictureGap : 0) + count * L.aspect + (count - 1) * L.slotGap + L.pad * 2;
  const unitsHigh = (hasPicture ? L.picture : 1) + L.pad * 2;

  // The tiles, given the height the word leaves them: one row, or two when there are many.
  const tilesFor = (height: number) =>
    [1, 2]
      .filter((rows) => rows === 1 || tileCount > 4)
      .map((rows) => {
        const columns = Math.ceil(tileCount / rows);
        const size = Math.min(
          L.maxTile,
          (height - L.tileGap * (rows - 1)) / rows,
          (areaWidth - L.tileGap * (columns - 1)) / columns / L.aspect,
        );
        return { rows, columns, size };
      })
      // The bigger tiles win; of two as big, the single row.
      .reduce((best, grid) => (grid.size > best.size + 0.5 ? grid : best));

  let slot = Math.min(L.maxSlot, areaWidth / unitsWide, (areaHeight * L.maxPanelShare) / unitsHigh);
  let grid = tilesFor(areaHeight - slot * unitsHigh - gap);

  // Tiles too small to hit: the word gives up height until they are not, or it has given up half.
  if (grid.size < L.minTile) {
    const wanted = 2 * L.minTile + L.tileGap;
    slot = Math.max(slot * 0.5, Math.min(slot, (areaHeight - gap - wanted) / unitsHigh));
    grid = tilesFor(areaHeight - slot * unitsHigh - gap);
  }
  slot = Math.max(slot, 1);

  const tile = Math.max(grid.size, 1);
  const tileWidth = tile * L.aspect;
  const panelWidth = slot * unitsWide;
  const panelHeight = slot * unitsHigh;
  const trayHeight = grid.rows * tile + L.tileGap * (grid.rows - 1);
  const free = Math.max(0, areaHeight - panelHeight - trayHeight - gap);

  const panel: BoardRect = {
    left: originX + edge + (areaWidth - panelWidth) / 2,
    top: originY + edge + free * 0.4,
    width: panelWidth,
    height: panelHeight,
  };
  const picture: BoardRect | null = hasPicture
    ? { left: panel.left + L.pad * slot, top: panel.top + L.pad * slot, width: L.picture * slot, height: L.picture * slot }
    : null;
  const wordLeft = panel.left + L.pad * slot + (hasPicture ? (L.picture + L.pictureGap) * slot : 0);
  const slots = config.letters.map((_, index): BoardRect => ({
    left: wordLeft + index * (L.aspect + L.slotGap) * slot,
    top: panel.top + (panelHeight - slot) / 2,
    width: L.aspect * slot,
    height: slot,
  }));

  const trayTop = panel.top + panelHeight + gap + free * 0.3;
  const tiles = config.tiles.map((_, index): BoardRect => {
    const row = Math.floor(index / grid.columns);
    // The last row may hold fewer tiles: it is centred like the others.
    const inRow = Math.min(grid.columns, tileCount - row * grid.columns);
    const rowWidth = inRow * tileWidth + L.tileGap * (inRow - 1);
    return {
      left: originX + edge + (areaWidth - rowWidth) / 2 + (index - row * grid.columns) * (tileWidth + L.tileGap),
      top: trayTop + row * (tile + L.tileGap),
      width: tileWidth,
      height: tile,
    };
  });
  const trayLeft = Math.min(...tiles.map((rect) => rect.left));
  const trayRight = Math.max(...tiles.map((rect) => rect.left + rect.width));

  return {
    panel,
    picture,
    slots,
    tray: { left: trayLeft, top: trayTop, width: trayRight - trayLeft, height: trayHeight },
    tiles,
  };
}

// --- word_dictation: a word heard and typed ----------------------------------
//
// The «კარნახი» of the first grade (owner, 2026-11-27): the voice says a word —
// «დაწერე სიტყვა: დათვი» — and the child types it on a pad of letter keys,
// with nothing of the word laid out to pick from. A cell stands for every
// letter (owner: cells always, the word's length is a fair hint at this age);
// what is typed fills them left to right, the arrow wipes the last letter, and
// the tick — once every cell is filled — checks the word (owner: checked at
// the end, as a dictation is). A wrong word costs a life: its wrong letters
// turn red, and the word is wiped from the first of them, so the child writes
// on from there. The keys are the letters the author lists (a reading course
// gives those already opened) or the word's whole alphabet, in the alphabet's
// order, never a computer's keyboard; every letter of the word is among them.

/** A word has 2 to this many letters. */
export const WORD_DICTATION_LETTERS = { min: 2, max: 10 } as const;

/** What a key of the pad types: a letter, or wiping the last one, or the tick. */
export type WordDictationKey = string;
export const WORD_DICTATION_ERASE = "erase";
export const WORD_DICTATION_ENTER = "enter";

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
export function normalizeWordDictationConfig(config: Record<string, unknown>): WordDictationConfig {
  const read = readWordLetters(config.word);
  const letters = read.length >= WORD_DICTATION_LETTERS.min ? read.slice(0, WORD_DICTATION_LETTERS.max) : [];
  const alphabet = Object.values(LETTER_ALPHABETS).find((set) => letters.length > 0 && set.includes(letters[0])) ?? "";
  const given = readWordLetters(Array.isArray(config.keys) ? config.keys.join("") : config.keys).filter((char) => alphabet.includes(char));
  const wanted = new Set(given.length > 0 ? [...given, ...letters] : [...alphabet]);
  const keys = letters.length > 0 ? [...alphabet].filter((char) => wanted.has(char)) : [];

  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    letters,
    keys,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

/**
 * What is typed after a key: a letter fills the next cell while one is
 * empty, wiping takes the last letter away. The tick changes nothing here:
 * see `resolveWordDictationEntry`.
 */
export function pressWordDictationKey(entry: readonly string[], key: WordDictationKey, cells: number): string[] {
  if (key === WORD_DICTATION_ENTER) {
    return [...entry];
  }
  if (key === WORD_DICTATION_ERASE) {
    return entry.slice(0, -1);
  }
  return entry.length < cells ? [...entry, key] : [...entry];
}

export type WordDictationEntryResult =
  /** A cell is still empty: the tick does nothing yet. */
  | { type: "ignored" }
  | { type: "right" }
  /** `wrongAt` are the cells whose letter is not the word's; `keep` how many letters stay — those before the first of them. */
  | { type: "wrong"; wrongAt: number[]; keep: number };

/** Whether the word typed is the word: asked by the tick, once every cell is filled. */
export function resolveWordDictationEntry(
  config: Pick<WordDictationConfig, "letters">,
  entry: readonly string[],
): WordDictationEntryResult {
  if (config.letters.length === 0 || entry.length < config.letters.length) {
    return { type: "ignored" };
  }

  const wrongAt = config.letters.map((letter, index) => (entry[index] === letter ? -1 : index)).filter((index) => index >= 0);

  return wrongAt.length === 0 ? { type: "right" } : { type: "wrong", wrongAt, keep: wrongAt[0] };
}

/** Proportions of the word's cells and the pad. Shares are of the height of a cell. */
export const WORD_DICTATION_LAYOUT = {
  /** A cell: this wide for its height, never higher than `maxCell` px. */
  cellAspect: 0.86,
  maxCell: 96,
  /** Between two cells, and around the word on its panel. */
  cellGap: 0.1,
  pad: 0.18,
  /** The picture: a square this many cells high, with this much room before the word. */
  picture: 1.45,
  pictureGap: 0.3,
  /** The most of the free height the word's panel takes. */
  maxPanelShare: 0.36,
  /** A key: this wide for its height, never higher than `maxKey` px; under `minKey` the word gives up height first. */
  keyAspect: 0.92,
  maxKey: 84,
  minKey: 40,
  /** In px: between keys. */
  keyGap: 8,
} as const;

export type WordDictationKeyRect = BoardRect & { key: WordDictationKey };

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
export function layoutWordDictation(
  stageWidth: number,
  stageHeight: number,
  config: Pick<WordDictationConfig, "letters" | "keys" | "questionImage">,
  insets: SceneInsets = {},
): WordDictationLayout | null {
  const L = WORD_DICTATION_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const count = config.letters.length;
  const keys: WordDictationKey[] = [...config.keys, WORD_DICTATION_ERASE, WORD_DICTATION_ENTER];

  if (usableWidth <= 0 || usableHeight <= 0 || count === 0 || config.keys.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);
  const hasPicture = Boolean(config.questionImage);

  // The panel in cells: as wide and as high as its picture and its word ask.
  const unitsWide = (hasPicture ? L.picture + L.pictureGap : 0) + count * L.cellAspect + (count - 1) * L.cellGap + L.pad * 2;
  const unitsHigh = (hasPicture ? L.picture : 1) + L.pad * 2;

  // The keys, given the height the word leaves them: the number of columns that stands them biggest.
  const keysFor = (height: number) => {
    let best = { columns: keys.length, rows: 1, size: 0 };
    for (let columns = Math.ceil(keys.length / 6); columns <= keys.length; columns += 1) {
      const rows = Math.ceil(keys.length / columns);
      const size = Math.min(
        L.maxKey,
        (height - L.keyGap * (rows - 1)) / rows,
        (areaWidth - L.keyGap * (columns - 1)) / columns / L.keyAspect,
      );
      // The bigger keys win; of two as big, the fewer rows.
      if (size > best.size + 0.5) {
        best = { columns, rows, size };
      }
    }
    return best;
  };

  let cell = Math.min(L.maxCell, areaWidth / unitsWide, (areaHeight * L.maxPanelShare) / unitsHigh);
  let grid = keysFor(areaHeight - cell * unitsHigh - gap);

  // Keys too small to hit: the word gives up height until they are not, or it has given up half.
  if (grid.size < L.minKey) {
    const wanted = grid.rows * L.minKey + L.keyGap * (grid.rows - 1);
    cell = Math.max(cell * 0.5, Math.min(cell, (areaHeight - gap - wanted) / unitsHigh));
    grid = keysFor(areaHeight - cell * unitsHigh - gap);
  }
  cell = Math.max(cell, 1);

  const key = Math.max(grid.size, 1);
  const keyWidth = key * L.keyAspect;
  const panelWidth = cell * unitsWide;
  const panelHeight = cell * unitsHigh;
  const padHeight = grid.rows * key + L.keyGap * (grid.rows - 1);
  const free = Math.max(0, areaHeight - panelHeight - padHeight - gap);

  const panel: BoardRect = {
    left: originX + edge + (areaWidth - panelWidth) / 2,
    top: originY + edge + free * 0.4,
    width: panelWidth,
    height: panelHeight,
  };
  const picture: BoardRect | null = hasPicture
    ? { left: panel.left + L.pad * cell, top: panel.top + L.pad * cell, width: L.picture * cell, height: L.picture * cell }
    : null;
  const wordLeft = panel.left + L.pad * cell + (hasPicture ? (L.picture + L.pictureGap) * cell : 0);
  const cells = config.letters.map((_, index): BoardRect => ({
    left: wordLeft + index * (L.cellAspect + L.cellGap) * cell,
    top: panel.top + (panelHeight - cell) / 2,
    width: L.cellAspect * cell,
    height: cell,
  }));

  const padTop = panel.top + panelHeight + gap + free * 0.3;
  const placed = keys.map((name, index): WordDictationKeyRect => {
    const row = Math.floor(index / grid.columns);
    // The last row may hold fewer keys: it is centred like the others.
    const inRow = Math.min(grid.columns, keys.length - row * grid.columns);
    const rowWidth = inRow * keyWidth + L.keyGap * (inRow - 1);
    return {
      key: name,
      left: originX + edge + (areaWidth - rowWidth) / 2 + (index - row * grid.columns) * (keyWidth + L.keyGap),
      top: padTop + row * (key + L.keyGap),
      width: keyWidth,
      height: key,
    };
  });
  const padLeft = Math.min(...placed.map((rect) => rect.left));
  const padRight = Math.max(...placed.map((rect) => rect.left + rect.width));

  return {
    panel,
    picture,
    cells,
    pad: { left: padLeft, top: padTop, width: padRight - padLeft, height: padHeight },
    keys: placed,
  };
}

// --- letter_trace: a letter traced with a finger ------------------------------
//
// The copybook of the reading course «კითხვა და წერა» (owner, 2026-11-27): a
// Georgian letter stands big on its lines, and the child traces it with a
// finger along its strokes, in the order and the direction Georgian school
// handwriting writes them (LETTER_STROKES, checked by the owner letter by
// letter). Before each stroke a dot runs along it once to show the way, and
// again when the child goes the wrong way (owner: yes, a dot shows it). The
// letter is traced twice (owner): over a dotted line with the start's dot and
// arrow, then once more with the letter's outline and the start's dot alone.
// Going off the line costs nothing (owner): the ink stops there, the line
// blinks, and the child goes on from the same place; it is noted as a mistake
// for the first-try bonus, but there are no lives — only the clock. A short
// word can be traced the same way, letter after letter.

/** How many times the letter is traced (owner: twice — dotted, then by itself), and how many letters at most. */
export const LETTER_TRACE_ROUNDS = 2;
export const LETTER_TRACE_LETTERS_MAX = 4;

/** What each round shows: the dotted path with its arrows, then the outline alone. */
export type LetterTraceGuide = "dots" | "outline";
export const LETTER_TRACE_GUIDES: readonly LetterTraceGuide[] = ["dots", "outline"];

/**
 * How near the finger has to keep, in the units of a letter's outline (a line
 * is OUTLINE_EM tall): `tolerance` from the path to move along it, `off` to be
 * counted off the line, `touch` from where it stopped to take the stroke up,
 * `lookahead` points ahead (20 units apart) the finger may reach in one move,
 * `endSlack` points short of the end that finish a stroke.
 */
export const LETTER_TRACE = { tolerance: 115, off: 190, touch: 170, lookahead: 9, endSlack: 1 } as const;

export type LetterTracePoint = { x: number; y: number };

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
export function normalizeLetterTraceConfig(config: Record<string, unknown>): LetterTraceConfig {
  const source = extractText(config.text ?? config.letter) ?? "";
  const chars = [...source.trim()].filter((char) => Object.prototype.hasOwnProperty.call(LETTER_STROKES, char)).slice(0, LETTER_TRACE_LETTERS_MAX);
  const text = chars.join("");
  const line = layoutTextLine(text);
  const letters: LetterTraceLetter[] = chars.map((char, index) => ({
    char,
    x: line.glyphs[index].x * OUTLINE_EM,
    path: glyphShape(char)?.path ?? "",
  }));
  const strokes = letters.flatMap((letter, index) =>
    LETTER_STROKES[letter.char].map((flat): LetterTraceStroke => {
      const points: LetterTracePoint[] = [];
      for (let k = 0; k + 1 < flat.length; k += 2) points.push({ x: flat[k] + letter.x, y: flat[k + 1] });
      return { letter: index, points };
    }),
  );
  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    text,
    letters,
    strokes,
    width: line.width * OUTLINE_EM,
    rounds: LETTER_TRACE_ROUNDS,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

const tracePointDistance = (a: LetterTracePoint, b: LetterTracePoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** Where a round's tracing stands: the stroke traced now, and the last point of it reached. */
export type LetterTraceProgress = { stroke: number; point: number };

/**
 * Whether a finger put down at `p` (in the line's units) takes the stroke up:
 * near where it stopped — its start, or where the ink ends.
 */
export function letterTraceTouch(config: Pick<LetterTraceConfig, "strokes">, progress: LetterTraceProgress, p: LetterTracePoint): boolean {
  const stroke = config.strokes[progress.stroke];
  return Boolean(stroke) && tracePointDistance(p, stroke.points[Math.min(progress.point, stroke.points.length - 1)]) <= LETTER_TRACE.touch;
}

export type LetterTraceMoveResult =
  /** The finger keeps to the line: the ink reaches `point`; `done` when the stroke is traced to its end. */
  | { type: "move"; point: number; done: boolean }
  /** The finger has left the line: the ink stays at `point`. */
  | { type: "off"; point: number };

/**
 * What a finger moved to `p` does, in the middle of a stroke: the whole play
 * rule, so both players follow it move for move. The ink goes on along the
 * path, never back and never jumping a loop: only the next `lookahead` points
 * can be reached, and the farthest of them within `tolerance` is.
 */
export function resolveLetterTraceMove(
  config: Pick<LetterTraceConfig, "strokes">,
  progress: LetterTraceProgress,
  p: LetterTracePoint,
): LetterTraceMoveResult {
  const T = LETTER_TRACE;
  const points = config.strokes[progress.stroke]?.points ?? [];
  const last = points.length - 1;
  const from = Math.min(progress.point, last);
  let reached = from;
  let nearest = Infinity;

  for (let index = from; index <= Math.min(last, from + T.lookahead); index++) {
    const distance = tracePointDistance(p, points[index]);
    nearest = Math.min(nearest, distance);
    if (distance <= T.tolerance) reached = index;
  }

  if (nearest > T.off) {
    return { type: "off", point: from };
  }

  return { type: "move", point: reached, done: reached >= last - T.endSlack };
}

/** Proportions of the board. Units are the letters' (a line is OUTLINE_EM tall). */
export const LETTER_TRACE_LAYOUT = {
  /** The lines the letters stand on, in units from the baseline: up to the tallest, down to the deepest. */
  top: -805,
  bottom: 285,
  /**
   * The lines drawn: the top of a tall letter, the middle line, the baseline, the bottom of a deep one —
   * Noto Sans Georgian Bold's (owner, 2026-11-29): tall letters reach -760…-770, the small ones' flat tops
   * -546 (round ones -556), the deep ones 250.
   */
  lines: [-765, -546, 0, 250],
  /** Room round the letters on the panel, in units. */
  padX: 140,
  padY: 60,
  /** The picture: a square this many units high, with this much room before the letters. */
  picture: 520,
  pictureGap: 90,
  /** A unit is never bigger than this, in px. */
  maxScale: 0.62,
  /**
   * The ink, in units: a stroke this broad along the pen's path, clipped to the letter's outline, so the
   * letter itself fills with colour behind the finger, not a line through it (owner, 2026-11-29). The ink of
   * Noto Sans Georgian Bold reaches 85–105 units from the paths; what lies further (the stem in ო's valley,
   * the inner bars of ლ) fills as the letter is done — `letterTraceLettersDone`.
   */
  ink: 200,
} as const;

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
export function letterTraceToStage(layout: Pick<LetterTraceLayout, "scale" | "origin">, p: LetterTracePoint): LetterTracePoint {
  return { x: layout.origin.x + p.x * layout.scale, y: layout.origin.y + p.y * layout.scale };
}
export function letterTraceFromStage(layout: Pick<LetterTraceLayout, "scale" | "origin">, p: LetterTracePoint): LetterTracePoint {
  return { x: (p.x - layout.origin.x) / layout.scale, y: (p.y - layout.origin.y) / layout.scale };
}

/**
 * Where the sheet with the letters goes: as big as the stage less `insets`
 * holds it, centred, its picture at the letters' left when it has one.
 */
export function layoutLetterTrace(
  stageWidth: number,
  stageHeight: number,
  config: Pick<LetterTraceConfig, "width" | "questionImage" | "letters">,
  insets: SceneInsets = {},
): LetterTraceLayout | null {
  const L = LETTER_TRACE_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.letters.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const hasPicture = Boolean(config.questionImage);
  const unitsWide = L.padX * 2 + config.width + (hasPicture ? L.picture + L.pictureGap : 0);
  const unitsHigh = L.bottom - L.top + L.padY * 2;
  const scale = Math.max(0.01, Math.min(L.maxScale, (usableWidth - edge * 2) / unitsWide, (usableHeight - edge * 2) / unitsHigh));
  const panel: BoardRect = {
    left: originX + (usableWidth - unitsWide * scale) / 2,
    top: originY + (usableHeight - unitsHigh * scale) / 2,
    width: unitsWide * scale,
    height: unitsHigh * scale,
  };
  const lineLeft = panel.left + (L.padX + (hasPicture ? L.picture + L.pictureGap : 0)) * scale;
  const baseline = panel.top + (L.padY - L.top) * scale;
  const picture: BoardRect | null = hasPicture
    ? { left: panel.left + L.padX * scale, top: baseline + ((L.top + L.bottom) / 2 - L.picture / 2) * scale, width: L.picture * scale, height: L.picture * scale }
    : null;

  return {
    panel,
    picture,
    scale,
    origin: { x: lineLeft, y: baseline },
    lines: L.lines.map((y) => baseline + y * scale),
  };
}

/** A path of points as an SVG path's text, in the line's units. */
/**
 * Which letters are traced whole — each of their strokes before the one traced now, or the game done — to be
 * drawn whole and in their colours, as a letter of every other game is.
 */
export function letterTraceLettersDone(
  config: Pick<LetterTraceConfig, "letters" | "strokes">,
  progress: LetterTraceProgress,
  traced = false,
): boolean[] {
  return config.letters.map((_letter, index) => {
    if (traced) return true;
    let last = -1;
    config.strokes.forEach((stroke, strokeIndex) => {
      if (stroke.letter === index) last = strokeIndex;
    });
    return last >= 0 && last < progress.stroke;
  });
}

export function letterTracePathData(points: readonly LetterTracePoint[]): string {
  return points.map((p, index) => `${index === 0 ? "M" : "L"}${Math.round(p.x)} ${Math.round(p.y)}`).join(" ");
}

/** Where along a stroke a running dot is, `t` from 0 to 1, by length: the dot that shows the way. */
export function letterTracePointAt(points: readonly LetterTracePoint[], t: number): LetterTracePoint {
  if (points.length === 0) return { x: 0, y: 0 };
  const lengths = [0];
  for (let index = 1; index < points.length; index++) lengths.push(lengths[index - 1] + tracePointDistance(points[index - 1], points[index]));
  const target = Math.max(0, Math.min(1, t)) * lengths[lengths.length - 1];
  for (let index = 1; index < points.length; index++) {
    if (lengths[index] >= target) {
      const span = lengths[index] - lengths[index - 1] || 1;
      const f = (target - lengths[index - 1]) / span;
      return { x: points[index - 1].x + (points[index].x - points[index - 1].x) * f, y: points[index - 1].y + (points[index].y - points[index - 1].y) * f };
    }
  }
  return points[points.length - 1];
}

// --- text_order: strips of writing put in their order -------------------------
//
// «დაალაგე რიგით» of the reading course «კითხვა და წერა» (owner, 2026-11-29):
// three to five strips of writing — the sentences of a story just read, the
// steps of a recipe, the words of a dictionary — stand mixed in one column, and
// the child taps them in their order. The column sorts itself (owner: a column,
// tapped): the strip tapped in its turn rises to the top among those placed,
// its number lit, and the rest slide down under it; a strip out of its turn
// shakes and costs a life (owner), so a strip in place is always right and
// nothing is taken back. The author may stand the first in place from the
// start as an example (`show_example`, owner). Each strip arrives in the
// language the game is played in, at most 60 characters (owner), and is
// written on one line or more, whichever writes the column biggest, so all of
// it fits the smallest phone on its side (owner); a picture may stand at the
// column's left (owner). Nothing is read aloud but the instruction: the child
// reads. Every word is drawn by DrawnText.

/** Strips a game has, and the most characters a strip holds (the Check refuses more). */
export const TEXT_ORDER_STRIPS_MIN = 3;
export const TEXT_ORDER_STRIPS_MAX = 5;
export const TEXT_ORDER_CHARS_MAX = 60;

export type TextOrderStrip = { id: string; text: string };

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

/** The strips of a text, a line each, or of a list. */
function readTextOrderStrips(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readTextOrderStrips(
      item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>).text : item,
    ));
  }
  return (extractText(source) ?? "").split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Two strips are the same strip when they read the same, whatever their case. */
function sameTextOrderStrip(a: string, b: string): boolean {
  return a.toLocaleLowerCase() === b.toLocaleLowerCase();
}

/** Whether the author asked for the first strip to stand in place: 1, true, "yes". */
function readTextOrderExample(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === "string" && /^(true|yes|on)$/i.test(value.trim())) return true;
  return (extractNumber(value) ?? 0) >= 1;
}

/**
 * The game as the players draw it. `strips` (a list, or a text a strip a
 * line) arrive in the language of the game, in the order that is right;
 * `show_example` stands the first in place from the start. The others are
 * mixed so that they neither stand in their order already nor have the one
 * that comes next on top, where a child tapping down the column finds it.
 * Fewer than two strips are no game.
 */
export function normalizeTextOrderConfig(config: Record<string, unknown>): TextOrderConfig {
  const read = readTextOrderStrips(config.strips).slice(0, TEXT_ORDER_STRIPS_MAX);
  const order = read.length >= 2 ? read : [];
  const example = order.length >= TEXT_ORDER_STRIPS_MIN && readTextOrderExample(config.show_example) ? 1 : 0;
  const all = order.map((text, index) => ({ id: `strip_${index + 1}`, text }));
  const rest = all.slice(example);
  const restOrder = order.slice(example);
  const giveaway = (strips: TextOrderStrip[]) => strips.length > 1
    && (sameTextOrderStrip(strips[0].text, restOrder[0]) || strips.every((strip, index) => sameTextOrderStrip(strip.text, restOrder[index])));

  let mixed = shuffle(rest);
  for (let attempt = 0; attempt < 12 && giveaway(mixed); attempt += 1) {
    mixed = shuffle(rest);
  }
  // Turned by one, the order is never its own, nor the first on top.
  if (giveaway(mixed)) {
    mixed = [...rest.slice(1), ...rest.slice(0, 1)];
  }

  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    order,
    strips: [...all.slice(0, example), ...mixed],
    example,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

/** The strips in place as the game starts: the example, when there is one. */
export function textOrderStartPlaced(config: Pick<TextOrderConfig, "strips" | "example">): string[] {
  return config.strips.slice(0, config.example).map((strip) => strip.id);
}

/** The strips top to bottom: those placed, in their order, then the rest as they stood. */
export function textOrderRows(config: Pick<TextOrderConfig, "strips">, placed: readonly string[]): string[] {
  return [...placed, ...config.strips.filter((strip) => !placed.includes(strip.id)).map((strip) => strip.id)];
}

export type TextOrderTapResult =
  /** The strips are all in place, the strip is placed already, or the game does not have it. */
  | { type: "ignored" }
  /** The strip that comes next: it goes to row `slot`; `complete` when that was the last. */
  | { type: "place"; slot: number; complete: boolean }
  /** Not the strip that comes next: a mistake. */
  | { type: "wrong"; slot: number };

/**
 * What a tap on a strip does: the whole play rule, so both players follow it
 * tap for tap. The strips are put in order from the first; `placed` are the
 * strips in place so far, in order (the example among them). Any strip that
 * reads as the one that comes next is right.
 */
export function resolveTextOrderTap(
  config: Pick<TextOrderConfig, "order" | "strips">,
  placed: readonly string[],
  stripId: string,
): TextOrderTapResult {
  const slot = placed.length;
  const strip = config.strips.find((item) => item.id === stripId);

  if (!strip || slot >= config.order.length || placed.includes(stripId)) {
    return { type: "ignored" };
  }

  if (!sameTextOrderStrip(strip.text, config.order[slot])) {
    return { type: "wrong", slot };
  }

  return { type: "place", slot, complete: slot + 1 === config.order.length };
}

/** Proportions of the column. Shares in lines are of a line of writing's height. */
export const TEXT_ORDER_LAYOUT = {
  /** A line of writing is never taller than this, in px. */
  maxLine: 42,
  /** A strip is never lower than this, in px: a small finger hits it. Given up only on a stage too short for it. */
  minRow: 44,
  /** The lowest a strip is made on such a stage, in px. */
  leastRow: 30,
  /** A strip's writing takes this many lines at most. */
  maxLines: 3,
  /** A strip's air round its writing, in lines: at either end, above and below. */
  padX: 0.5,
  padY: 0.3,
  /** The number's circle, in lines, and the air between it and the writing. */
  badge: 1.3,
  badgeGap: 0.4,
  /** Between strips, in lines, never under `minGap` px. */
  gap: 0.3,
  minGap: 6,
  /** The column is never narrower than this share of its room: a strip, not a button. */
  minColumnShare: 0.4,
  /** The picture's side is tried at these shares of the width, never over this share of the height. */
  pictureShares: [0.3, 0.24, 0.18],
  pictureMaxHeight: 0.8,
  /**
   * One line reads best, and a picture is better big: a layout of more lines,
   * or with a smaller picture, is taken only when it writes this much bigger,
   * a share for each line more and each step smaller.
   */
  linesBias: 0.1,
  pictureBias: 0.05,
} as const;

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
export function layoutTextOrder(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TextOrderConfig, "strips" | "questionImage">,
  insets: SceneInsets = {},
): TextOrderLayout | null {
  const L = TEXT_ORDER_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const count = config.strips.length;

  if (usableWidth <= 0 || usableHeight <= 0 || count === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const hasPicture = Boolean(config.questionImage);
  const pictureGap = hasPicture ? sceneGap(stageWidth, stageHeight) : 0;
  const widthOf = (lines: readonly string[], line: number) => Math.max(0, ...lines.map((part) => textLineUnits(part))) * line;

  // Everything at a line of `line` px, each strip in `maxLines` lines at most, the picture at `share` of the width; null when it does not fit.
  const place = (line: number, maxLines: number, share: number, minRow: number): TextOrderLayout | null => {
    const pictureSize = hasPicture ? Math.min(area.width * share, area.height * L.pictureMaxHeight) : 0;
    const room = area.width - pictureSize - pictureGap;
    const badge = line * L.badge;
    const chrome = (L.padX * 2 + L.badgeGap) * line + badge;
    const textRoom = room - chrome;
    if (textRoom <= 0) {
      return null;
    }

    const lines: string[][] = [];
    for (const strip of config.strips) {
      let chosen: string[] | null = null;
      for (let parts = 1; parts <= maxLines; parts += 1) {
        const broken = breakTextLines(strip.text, parts);
        if (widthOf(broken, line) <= textRoom + 1e-6) {
          chosen = broken;
          break;
        }
        // A strip of fewer words has no more lines to take.
        if (broken.length < parts) {
          break;
        }
      }
      if (!chosen) {
        return null;
      }
      lines.push(chosen);
    }

    const used = Math.max(1, ...lines.map((parts) => parts.length));
    const rowHeight = Math.max(minRow, (used + L.padY * 2) * line);
    const rowGap = Math.max(L.minGap, L.gap * line);
    const columnHeight = count * rowHeight + (count - 1) * rowGap;
    if (columnHeight > area.height + 1e-6) {
      return null;
    }

    const widest = Math.max(...lines.map((parts) => widthOf(parts, line)));
    const columnWidth = Math.min(room, Math.max(chrome + widest, room * L.minColumnShare));
    const groupWidth = (hasPicture ? pictureSize + pictureGap : 0) + columnWidth;
    const left = area.left + (area.width - groupWidth) / 2;
    const columnLeft = left + (hasPicture ? pictureSize + pictureGap : 0);
    const columnTop = area.top + (area.height - columnHeight) * 0.45;
    const rows: BoardRect[] = Array.from({ length: count }, (_, index) => ({
      left: columnLeft,
      top: columnTop + index * (rowHeight + rowGap),
      width: columnWidth,
      height: rowHeight,
    }));
    const pictureTop = Math.min(Math.max(columnTop + (columnHeight - pictureSize) / 2, area.top), area.top + area.height - pictureSize);
    const picture: BoardRect | null = hasPicture ? { left, top: pictureTop, width: pictureSize, height: pictureSize } : null;
    const top = Math.min(columnTop, picture ? picture.top : columnTop);
    const bottom = Math.max(columnTop + columnHeight, picture ? picture.top + picture.height : 0);

    return {
      rows,
      badge: { left: L.padX * line, top: (rowHeight - badge) / 2, width: badge, height: badge },
      textLeft: L.padX * line + badge + L.badgeGap * line,
      lines,
      textTops: lines.map((parts) => (rowHeight - parts.length * line) / 2),
      line,
      picture,
      bounds: { left, top, width: groupWidth, height: bottom - top },
    };
  };

  // The biggest writing of every way to break the strips and size the picture, a little in favour of fewer lines and a bigger picture.
  const search = (minRow: number): TextOrderLayout | null => {
    let best: { score: number; layout: TextOrderLayout } | null = null;
    const shares: readonly number[] = hasPicture ? L.pictureShares : [0];
    for (let maxLines = 1; maxLines <= L.maxLines; maxLines += 1) {
      shares.forEach((share, shareIndex) => {
        let low = 0;
        let high: number = L.maxLine;
        for (let step = 0; step < 18; step++) {
          const middle = (low + high) / 2;
          if (place(middle, maxLines, share, minRow)) low = middle; else high = middle;
        }
        const layout = low > 1 ? place(low, maxLines, share, minRow) : null;
        if (!layout) {
          return;
        }
        const used = Math.max(...layout.lines.map((parts) => parts.length));
        const score = layout.line * (1 - L.linesBias * (used - 1)) * (1 - L.pictureBias * shareIndex);
        if (!best || score > best.score + 1e-9) {
          best = { score, layout };
        }
      });
    }
    return (best as { score: number; layout: TextOrderLayout } | null)?.layout ?? null;
  };

  // A stage too short for five strips a finger's height each takes them lower rather than none.
  const leastRow = Math.max(L.leastRow, Math.min(L.minRow, (area.height - (count - 1) * L.minGap) / count));
  return search(L.minRow) ?? (leastRow < L.minRow ? search(leastRow) : null);
}

// --- text_gaps: a paragraph with gaps and a bank of words ----------------------
//
// «ჩასვი სიტყვა» of the reading course «კითხვა და წერა», grade 3 (owner,
// 2026-12-03): the workbook's «შეარჩიე და ჩაწერე სიტყვა». A paragraph of two
// to five sentences has three to five gaps, and under it stands a bank of
// words: the words of the gaps and one or two more (in a grammar lesson the
// same words in another form: «ჩემ» and «ჩემმა»). The gaps are filled in their
// order (owner): the next one glows and the child taps a word of the bank,
// which flies into it; a word out of place shakes and costs a life (owner), so
// a word in a gap is always right and nothing is taken back. A word placed
// stands in the gap on a green plate of the gap's width, and the lines never
// move (owner); every gap is as wide as the widest word the game has, so its
// width tells nothing. The bank stands under the paragraph (owner). The author
// may fill the first gap from the start as an example (`show_example`, owner):
// it stands grey and its word is not in the bank. The text arrives in the
// language the game is played in with the gaps' words in square brackets:
// «ციყვი თხილს [აგროვებს].» Nothing is read aloud but the instruction: the
// child reads. Every word is drawn by DrawnText.

/** Gaps a game has, the extra words of its bank, and the words of its paragraph (the Check holds them). */
export const TEXT_GAPS_GAPS_MIN = 3;
export const TEXT_GAPS_GAPS_MAX = 5;
export const TEXT_GAPS_EXTRA_MAX = 2;
export const TEXT_GAPS_WORDS_MAX = 60;

/** A part of a piece of the paragraph: writing as it stands, or a gap (its number, from 0, in order). */
export type TextGapsPart = { type: "text"; text: string } | { type: "gap"; gap: number };
/** A piece of the paragraph between two spaces, never broken across lines: a word, or a gap with the marks that cling to it. */
export type TextGapsPiece = { parts: TextGapsPart[] };
export type TextGapsChip = { id: string; text: string };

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

/** A space inside a gap's brackets, kept while the paragraph is cut at its spaces. */
const TEXT_GAPS_INNER_SPACE = "\uE000";

/**
 * A paragraph with its gaps' words in square brackets, as the author writes
 * it: «ციყვი თხილს [აგროვებს].» Its lines and spaces are made one; a gap may
 * hold two words, and gaps past the most a game has stand written in. A
 * bracket with nothing in it, or left open, is dropped.
 */
export function parseTextGaps(source: unknown): { pieces: TextGapsPiece[]; answers: string[] } {
  const text = (extractText(source) ?? "")
    .replace(/\s+/g, " ")
    .replace(/\[([^[\]]*)\]/g, (_match, inner: string) => `[${inner.trim().replace(/ /g, TEXT_GAPS_INNER_SPACE)}]`)
    .trim();
  const answers: string[] = [];
  const pieces: TextGapsPiece[] = [];
  const stray = (value: string) => value.replace(/[[\]]/g, "");

  for (const raw of text.split(" ")) {
    const parts: TextGapsPart[] = [];
    const pushText = (value: string) => {
      const clean = stray(value).replace(new RegExp(TEXT_GAPS_INNER_SPACE, "g"), " ");
      if (!clean) return;
      const last = parts[parts.length - 1];
      if (last && last.type === "text") last.text += clean; else parts.push({ type: "text", text: clean });
    };
    const pattern = /\[([^[\]]*)\]/g;
    let from = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(raw)) !== null) {
      pushText(raw.slice(from, match.index));
      const word = match[1].replace(new RegExp(TEXT_GAPS_INNER_SPACE, "g"), " ").trim();
      if (word && answers.length < TEXT_GAPS_GAPS_MAX) {
        parts.push({ type: "gap", gap: answers.length });
        answers.push(word);
      } else {
        pushText(word);
      }
      from = match.index + match[0].length;
    }
    pushText(raw.slice(from));
    if (parts.length > 0) pieces.push({ parts });
  }

  return { pieces, answers };
}

/** Two words are the same word when they read the same, whatever their case. */
function sameTextGapsWord(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
}

/** The extra words: a line each, or a list. */
function readTextGapsExtra(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readTextGapsExtra(item));
  }
  return (extractText(source) ?? "").split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/**
 * The game as the players draw it. `text` is the paragraph in the language of
 * the game with the gaps' words in brackets; `extra` the words that fill no
 * gap, a line each; `show_example` fills the first gap from the start. The
 * bank holds a word for every other gap and the extra ones (none that is a
 * gap's word, none twice, two at most), mixed so that the word of the next gap
 * is never first nor the words in their order. Fewer than two gaps are no game.
 */
export function normalizeTextGapsConfig(config: Record<string, unknown>): TextGapsConfig {
  const parsed = parseTextGaps(config.text);
  const playable = parsed.answers.length >= 2;
  const answers = playable ? parsed.answers : [];
  const pieces = playable ? parsed.pieces : [];
  const example = answers.length >= TEXT_GAPS_GAPS_MIN && readTextOrderExample(config.show_example) ? 1 : 0;

  const extra: string[] = [];
  for (const word of readTextGapsExtra(config.extra)) {
    if (extra.length >= TEXT_GAPS_EXTRA_MAX) break;
    if (answers.some((answer) => sameTextGapsWord(answer, word)) || extra.some((other) => sameTextGapsWord(other, word))) continue;
    extra.push(word);
  }

  const own = answers.slice(example).map((text, index) => ({ id: `word_${example + index + 1}`, text }));
  const all: TextGapsChip[] = answers.length > 0 ? [...own, ...extra.map((text, index) => ({ id: `extra_${index + 1}`, text }))] : [];
  const giveaway = (chips: TextGapsChip[]) => chips.length > 1 && own.length > 0
    && (sameTextGapsWord(chips[0].text, own[0].text) || own.every((chip, index) => sameTextGapsWord(chips[index].text, chip.text)));

  let bank = shuffle(all);
  for (let attempt = 0; attempt < 12 && giveaway(bank); attempt += 1) {
    bank = shuffle(all);
  }
  // Turned by one, the next gap's word is never first.
  if (giveaway(bank)) {
    bank = [...all.slice(1), ...all.slice(0, 1)];
  }

  const bg = normalizeBackground(config);

  return {
    pieces,
    answers,
    example,
    bank,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/** The gap that glows: the first not filled, or -1 once all are. `filled` are the bank's words placed, in order. */
export function textGapsNextGap(config: Pick<TextGapsConfig, "answers" | "example">, filled: readonly string[]): number {
  const gap = config.example + filled.length;
  return gap < config.answers.length ? gap : -1;
}

/** What stands in a gap: the example's word, the bank's word placed there (its chip's id), or nothing yet. */
export function textGapsInGap(
  config: Pick<TextGapsConfig, "answers" | "example">,
  filled: readonly string[],
  gap: number,
): { type: "example"; text: string } | { type: "chip"; chipId: string } | { type: "empty" } {
  if (gap < config.example) {
    return { type: "example", text: config.answers[gap] ?? "" };
  }
  const chipId = filled[gap - config.example];
  return chipId ? { type: "chip", chipId } : { type: "empty" };
}

export type TextGapsTapResult =
  /** The gaps are all filled, the word is placed already, or the game does not have it. */
  | { type: "ignored" }
  /** The word of the gap that glows: it goes to `gap`; `complete` when that was the last. */
  | { type: "place"; gap: number; complete: boolean }
  /** Not the word of the gap that glows: a mistake. */
  | { type: "wrong"; gap: number };

/**
 * What a tap on a word of the bank does: the whole play rule, so both players
 * follow it tap for tap. The gaps are filled from the first; `filled` are the
 * bank's words placed so far, in order (the example is not among them). Any
 * word that reads as the gap's word is right.
 */
export function resolveTextGapsTap(
  config: Pick<TextGapsConfig, "answers" | "example" | "bank">,
  filled: readonly string[],
  chipId: string,
): TextGapsTapResult {
  const gap = textGapsNextGap(config, filled);
  const chip = config.bank.find((item) => item.id === chipId);

  if (!chip || gap < 0 || filled.includes(chipId)) {
    return { type: "ignored" };
  }

  if (!sameTextGapsWord(chip.text, config.answers[gap])) {
    return { type: "wrong", gap };
  }

  return { type: "place", gap, complete: gap + 1 === config.answers.length };
}

/** Proportions of the paragraph and its bank. Shares in lines are of a line of writing's height. */
export const TEXT_GAPS_LAYOUT = {
  /** A line of writing is never taller than this, in px. */
  maxLine: 36,
  /** A line of the paragraph takes this many lines of writing: room for a gap's plate. */
  lineSpacing: 1.28,
  /** A gap's plate: its height, and the air at either end of the widest word, in lines. */
  gapHeight: 1.16,
  gapPad: 0.3,
  /** The sheet the paragraph is written on: its air round the writing, in lines. */
  sheetPadX: 0.6,
  sheetPadY: 0.35,
  /** Between the sheet and the bank, in lines, never under `minGap` px. */
  bankGap: 0.6,
  minGap: 8,
  /** A word of the bank: never lower than `minChip` px (a small finger hits it), else this many lines. */
  minChip: 44,
  chipHeight: 1.8,
  /** The lowest a word of the bank is made on a stage too short for `minChip`, in px. */
  leastChip: 32,
  /** A word of the bank: its air at either end, and between two words, in lines; never under `minChipGap` px apart. */
  chipPadX: 0.45,
  chipGap: 0.35,
  minChipGap: 6,
} as const;

export type TextGapsLayout = {
  /** The height of a line of writing: the paragraph's words and the bank's are drawn at it. */
  line: number;
  /** The sheet the paragraph is written on. */
  sheet: BoardRect;
  /** Each piece of writing of the paragraph and its box, in reading order: drawn by DrawnText at `line`. */
  texts: Array<{ text: string; rect: BoardRect }>;
  /** Each gap's plate, by its number: all of one size. */
  gaps: BoardRect[];
  /** Each word of the bank, in `bank` order: where it waits. */
  chips: BoardRect[];
  /** Around the sheet and the bank. */
  bounds: BoardRect;
};

/** How wide a space between two words is, in lines. */
function textGapsSpaceUnits(): number {
  return textLineAdvance(" ") / TEXT_ART.lineHeight;
}

/**
 * Where the paragraph and its bank go. The background covers the stage; in
 * what `insets` leave, the paragraph is written on a sheet and the bank stands
 * under it in rows, the two as one group a little above the middle. The
 * paragraph's pieces are set in lines as a book sets them, each gap the width
 * of the widest word the game has, at the biggest writing for which the sheet
 * and the bank both fit; the bank's words are as big as the paragraph's, each
 * a finger high.
 */
export function layoutTextGaps(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TextGapsConfig, "pieces" | "answers" | "bank">,
  insets: SceneInsets = {},
): TextGapsLayout | null {
  const L = TEXT_GAPS_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.pieces.length === 0 || config.answers.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const space = textGapsSpaceUnits();
  const widestWord = Math.max(...[...config.answers, ...config.bank.map((chip) => chip.text)].map((word) => textLineUnits(word)));
  const gapUnits = widestWord + L.gapPad * 2;
  const partUnits = (part: TextGapsPart) => (part.type === "gap" ? gapUnits : textLineUnits(part.text));
  const pieceUnits = config.pieces.map((piece) => piece.parts.reduce((sum, part) => sum + partUnits(part), 0));
  const chipUnits = config.bank.map((chip) => textLineUnits(chip.text) + L.chipPadX * 2);

  // Everything at a line of `line` px, the bank's words `minChip` px high at least; null when it does not fit.
  const place = (line: number, minChip: number): TextGapsLayout | null => {
    const textRoom = area.width - L.sheetPadX * 2 * line;
    if (textRoom <= 0 || pieceUnits.some((units) => units * line > textRoom + 1e-6)) {
      return null;
    }

    // The paragraph's lines, as a book sets them: as many pieces as go.
    const lines: number[][] = [];
    let width = 0;
    pieceUnits.forEach((units, index) => {
      const current = lines[lines.length - 1];
      if (current && (width + space + units) * line <= textRoom + 1e-6) {
        current.push(index);
        width += space + units;
      } else {
        lines.push([index]);
        width = units;
      }
    });
    const lineWidths = lines.map((indexes) => indexes.reduce((sum, index, at) => sum + pieceUnits[index] + (at > 0 ? space : 0), 0) * line);
    const row = line * L.lineSpacing;
    const sheetWidth = Math.max(...lineWidths) + L.sheetPadX * 2 * line;
    const sheetHeight = lines.length * row + L.sheetPadY * 2 * line;

    // The bank's rows: as many words as go across.
    const chipHeight = Math.max(minChip, L.chipHeight * line);
    const chipGap = Math.max(L.minChipGap, L.chipGap * line);
    const chipWidths = chipUnits.map((units) => units * line);
    if (chipWidths.some((chipWidth) => chipWidth > area.width + 1e-6)) {
      return null;
    }
    const bankRows: number[][] = [];
    let rowWidth = 0;
    chipWidths.forEach((chipWidth, index) => {
      const current = bankRows[bankRows.length - 1];
      if (current && rowWidth + chipGap + chipWidth <= area.width + 1e-6) {
        current.push(index);
        rowWidth += chipGap + chipWidth;
      } else {
        bankRows.push([index]);
        rowWidth = chipWidth;
      }
    });
    const bankHeight = bankRows.length > 0 ? bankRows.length * chipHeight + (bankRows.length - 1) * chipGap : 0;
    const between = bankRows.length > 0 ? Math.max(L.minGap, L.bankGap * line) : 0;
    const total = sheetHeight + between + bankHeight;
    if (total > area.height + 1e-6) {
      return null;
    }

    const top = area.top + (area.height - total) * 0.45;
    const sheet: BoardRect = { left: area.left + (area.width - sheetWidth) / 2, top, width: sheetWidth, height: sheetHeight };
    const texts: TextGapsLayout["texts"] = [];
    const gaps: BoardRect[] = [];
    const gapWidth = gapUnits * line;
    const gapHeight = L.gapHeight * line;
    lines.forEach((indexes, lineIndex) => {
      const rowTop = sheet.top + L.sheetPadY * line + lineIndex * row;
      let x = sheet.left + L.sheetPadX * line;
      indexes.forEach((pieceIndex, at) => {
        if (at > 0) x += space * line;
        for (const part of config.pieces[pieceIndex].parts) {
          if (part.type === "gap") {
            gaps[part.gap] = { left: x, top: rowTop + (row - gapHeight) / 2, width: gapWidth, height: gapHeight };
            x += gapWidth;
          } else {
            const partWidth = textLineUnits(part.text) * line;
            texts.push({ text: part.text, rect: { left: x, top: rowTop + (row - line) / 2, width: partWidth, height: line } });
            x += partWidth;
          }
        }
      });
    });

    const chips: BoardRect[] = [];
    bankRows.forEach((indexes, rowIndex) => {
      const across = indexes.reduce((sum, index, at) => sum + chipWidths[index] + (at > 0 ? chipGap : 0), 0);
      let x = area.left + (area.width - across) / 2;
      const rowTop = sheet.top + sheetHeight + between + rowIndex * (chipHeight + chipGap);
      indexes.forEach((index) => {
        chips[index] = { left: x, top: rowTop, width: chipWidths[index], height: chipHeight };
        x += chipWidths[index] + chipGap;
      });
    });

    const boundsLeft = Math.min(sheet.left, ...chips.map((chip) => chip.left));
    const boundsRight = Math.max(sheet.left + sheet.width, ...chips.map((chip) => chip.left + chip.width));

    return {
      line,
      sheet,
      texts,
      gaps,
      chips,
      bounds: { left: boundsLeft, top, width: boundsRight - boundsLeft, height: total },
    };
  };

  // The biggest writing that fits.
  const search = (minChip: number): TextGapsLayout | null => {
    let low = 0;
    let high: number = L.maxLine;
    for (let step = 0; step < 20; step++) {
      const middle = (low + high) / 2;
      if (place(middle, minChip)) low = middle; else high = middle;
    }
    return low > 1 ? place(low, minChip) : null;
  };

  // A stage too short for the bank's words a finger high each takes them lower rather than none.
  return search(L.minChip) ?? search(L.leastChip);
}

// --- text_find: words or a sentence found in a text ---------------------------
//
// «იპოვე ტექსტში» of the reading course «კითხვა და წერა», grade 3 (owner,
// 2026-12-03): the workbook's «ხაზი გაუსვი». A sentence or a paragraph stands
// on a sheet with the question over it — «შეეხე ყველა სიტყვას, რომელიც
// პასუხობს კითხვას: როგორი?», «იპოვე შეცდომით დაწერილი სიტყვა», «რომელი
// წინადადება გვიჩვენებს…?» — and the child taps what answers it, in any order.
// What is tapped is the author's choice (owner): its words, each a thing of its
// own, or its sentences, each tapped whole (`unit`). A word found is underlined
// green, a sentence found lights as a band; a misspelt word found turns into its
// right form (owner), so the child sees how it is written. A tap on anything
// else shakes and costs a life. Rings beside the question say how many are
// still hidden (owner: nothing to read). The author may give the first as an
// example (`show_example`), found from the start. The text arrives in the
// language the game is played in with what is to be found in square brackets,
// a misspelt word with its right form after a bar: «მეგობრებმა
// [ფიცარის|ფიცრის] დახმარებით…». Nothing is read aloud but the instruction,
// which is also the question written over the sheet; every word is drawn by
// DrawnText.

/** A text whose words are tapped, and one whose sentences are, in words (owner: a finger hits a word on a phone). */
export const TEXT_FIND_WORDS_MAX = 50;
export const TEXT_FIND_SENTENCE_WORDS_MAX = 90;
/** Words, and sentences, a game has to find. */
export const TEXT_FIND_WORD_TARGETS_MAX = 6;
export const TEXT_FIND_SENTENCE_TARGETS_MAX = 2;
/** A thing to find among words may be up to this many of them, tapped as one («ხან და ხან»). */
export const TEXT_FIND_TARGET_WORDS_MAX = 3;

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

/** A word that ends a sentence: its mark, and any quote or bracket closing after it. */
const TEXT_FIND_SENTENCE_END = /[.!?…][»"”“')\]]*$/;

/** What is tapped: sentences when the author says so, else words. */
function readTextFindUnit(value: unknown): TextFindUnit {
  const text = (extractText(value) ?? "").trim().toLocaleLowerCase();
  return /^(sentence|sentences|წინადადება|предложение)$/.test(text) ? "sentence" : "word";
}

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
export function parseTextFind(source: unknown, unit: TextFindUnit = "word"): Pick<TextFindConfig, "pieces" | "items" | "targets"> {
  const text = keepAuthorLines(extractText(source) ?? "");
  const most = unit === "sentence" ? TEXT_FIND_SENTENCE_TARGETS_MAX : TEXT_FIND_WORD_TARGETS_MAX;

  // Every character with the bracket it stands in (-1 outside one); each bracket's right form, if it has one.
  const chars: Array<{ ch: string; bracket: number }> = [];
  const fixes: Array<string | null> = [];
  const words: number[] = [];
  const pushOutside = (value: string) => {
    for (const ch of value.replace(/[[\]]/g, "")) chars.push({ ch, bracket: -1 });
  };
  const pattern = /\[([^[\]]*)\]/g;
  let from = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    pushOutside(text.slice(from, match.index));
    const [asWritten, ...rest] = match[1].split("|");
    const wrong = asWritten.trim();
    const right = rest.join("|").trim();
    const length = wrong.split(/\s+/).filter(Boolean).length;
    if (wrong && fixes.length < most && (unit === "sentence" || length <= TEXT_FIND_TARGET_WORDS_MAX)) {
      fixes.push(unit === "word" && right && right !== wrong ? right : null);
      words.push(length);
      for (const ch of wrong) chars.push({ ch, bracket: fixes.length - 1 });
    } else {
      pushOutside(wrong);
    }
    from = match.index + match[0].length;
  }
  pushOutside(text.slice(from));

  // Cut at the spaces; a word belongs to the bracket any of its letters stands in. A line break
  // before a word is kept with it: 1 a line, 2 a stanza.
  const cut: Array<{ chars: Array<{ ch: string; bracket: number }>; bracket: number; breakBefore: number }> = [];
  let current: Array<{ ch: string; bracket: number }> = [];
  let pending = 0;
  const close = () => {
    if (current.length > 0) {
      cut.push({ chars: current, bracket: current.find((item) => item.bracket >= 0)?.bracket ?? -1, breakBefore: cut.length > 0 ? pending : 0 });
      pending = 0;
    }
    current = [];
  };
  for (const item of chars) {
    if (item.ch === "\n") {
      close();
      pending = Math.min(pending + 1, 2);
    } else if (item.ch === " ") {
      close();
    } else {
      current.push(item);
    }
  }
  close();

  const pieces: TextFindPiece[] = [];
  const targets: number[] = [];
  const textOf = (list: Array<{ ch: string }>) => list.map((item) => item.ch).join("");
  // Only a piece that starts a line says so: a text with no line break is as it always was.
  const lineOf = (breakBefore: number): Pick<TextFindPiece, "newLine" | "stanza"> =>
    breakBefore > 0 ? { newLine: true, stanza: breakBefore > 1 } : {};

  if (unit === "word") {
    // A bracket's words are one piece: one thing to tap, its right form in place of what is written.
    for (let index = 0; index < cut.length; index += 1) {
      const word = cut[index];
      if (word.bracket < 0) {
        pieces.push({ text: textOf(word.chars), fixed: null, item: pieces.length, ...lineOf(word.breakBefore) });
        continue;
      }
      const group = [word];
      while (index + 1 < cut.length && cut[index + 1].bracket === word.bracket) {
        index += 1;
        group.push(cut[index]);
      }
      const all = group.flatMap((part, at) => (at > 0 ? [{ ch: " ", bracket: word.bracket }, ...part.chars] : part.chars));
      const first = all.findIndex((item) => item.bracket === word.bracket);
      const last = all.length - 1 - [...all].reverse().findIndex((item) => item.bracket === word.bracket);
      const right = fixes[word.bracket];
      targets.push(pieces.length);
      pieces.push({
        text: textOf(all),
        fixed: right ? textOf(all.slice(0, first)) + right + textOf(all.slice(last + 1)) : null,
        item: pieces.length,
        ...lineOf(word.breakBefore),
      });
    }
    return { pieces, items: pieces.length, targets };
  }

  // Among sentences: a bracket is one, and so is every sentence outside one.
  let item = -1;
  let inBracket: number | null = null;
  let ended = true;
  for (const word of cut) {
    const written = textOf(word.chars);
    // «რა ვქნა?» — ფიქრობდა ის: a dash after a question in quotes goes on with the same sentence.
    const fresh = word.bracket >= 0 ? word.bracket !== inBracket : inBracket !== -1 || (ended && !/^[—–]/.test(written));
    if (fresh) {
      item += 1;
      if (word.bracket >= 0) targets.push(item);
    }
    inBracket = word.bracket;
    ended = TEXT_FIND_SENTENCE_END.test(written);
    pieces.push({ text: written, fixed: null, item, ...lineOf(word.breakBefore) });
  }
  return { pieces, items: item + 1, targets };
}

/**
 * The game as the players draw it. `text` is the text in the language of the
 * game with what is to be found in brackets; `unit` says whether its words or
 * its sentences are tapped; `question` the instruction in that language, written
 * over the sheet; `show_example` finds the first from the start (never with only
 * one to find). A text with nothing to find is no game.
 */
export function normalizeTextFindConfig(config: Record<string, unknown>): TextFindConfig {
  const unit = readTextFindUnit(config.unit);
  const parsed = parseTextFind(config.text, unit);
  const playable = parsed.targets.length >= 1;
  const bg = normalizeBackground(config);

  return {
    unit,
    question: (extractText(config.question) ?? "").replace(/\s+/g, " ").trim(),
    pieces: playable ? parsed.pieces : [],
    items: playable ? parsed.items : 0,
    targets: playable ? parsed.targets : [],
    example: parsed.targets.length >= 2 && readTextOrderExample(config.show_example) ? 1 : 0,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/** How a thing of the text stands: found by the example, found by the child, or not (yet). `found` are the child's, in order. */
export function textFindItemState(
  config: Pick<TextFindConfig, "targets" | "example">,
  found: readonly number[],
  item: number,
): "example" | "found" | null {
  if (config.targets.slice(0, config.example).includes(item)) return "example";
  return found.includes(item) ? "found" : null;
}

/** What a piece shows: its right form once its thing is found, else as written. */
export function textFindPieceText(
  config: Pick<TextFindConfig, "targets" | "example">,
  found: readonly number[],
  piece: TextFindPiece,
): string {
  return piece.fixed && textFindItemState(config, found, piece.item) ? piece.fixed : piece.text;
}

/** The rings beside the question, one a thing to find: the example's, those found, then the hidden ones. */
export function textFindRings(
  config: Pick<TextFindConfig, "targets" | "example">,
  found: readonly number[],
): Array<"example" | "found" | "hidden"> {
  const child = config.targets.slice(config.example).filter((item) => found.includes(item)).length;
  return config.targets.map((_item, index) => (index < config.example ? "example" : index < config.example + child ? "found" : "hidden"));
}

export type TextFindTapResult =
  /** Everything is found, the thing is found already, or the text does not have it. */
  | { type: "ignored" }
  /** A thing to find: it is found; `complete` when it was the last. */
  | { type: "found"; item: number; complete: boolean }
  /** Not a thing to find: a mistake. */
  | { type: "wrong"; item: number };

/**
 * What a tap on a word or a sentence does: the whole play rule, so both players
 * follow it tap for tap. The things are found in any order; `found` are those the
 * child found so far (the example is not among them).
 */
export function resolveTextFindTap(
  config: Pick<TextFindConfig, "items" | "targets" | "example">,
  found: readonly number[],
  item: number,
): TextFindTapResult {
  const hidden = config.targets.slice(config.example).filter((target) => !found.includes(target));

  if (item < 0 || item >= config.items || hidden.length === 0 || textFindItemState(config, found, item)) {
    return { type: "ignored" };
  }

  if (!hidden.includes(item)) {
    return { type: "wrong", item };
  }

  return { type: "found", item, complete: hidden.length === 1 };
}

/** Proportions of the question, its rings and the text. Shares in lines are of a line of the text's writing. */
export const TEXT_FIND_LAYOUT = {
  /** A line of the text's writing is never taller than this, in px. */
  maxLine: 36,
  /** A line of the text takes this many lines of writing: room for a finger and the underline; a sentence's lines are closer. */
  wordSpacing: 1.72,
  sentenceSpacing: 1.45,
  /** The sheet the text is written on: its air round the writing, in lines. */
  sheetPadX: 0.6,
  sheetPadY: 0.3,
  /** The question: its writing to the text's, its lines' spacing, and the most lines it takes. */
  question: 0.86,
  questionSpacing: 1.22,
  questionLines: 3,
  /** A ring, and the air between two and before the question, in lines of the question's writing. */
  ring: 0.78,
  ringGap: 0.28,
  ringsGap: 0.6,
  /** Between the question and the sheet, in lines, never under `minGap` px. */
  headGap: 0.35,
  minGap: 6,
  /**
   * A word found is underlined: the line's thickness, and where its middle stands from the bottom of the
   * piece's box, in lines — just under the letters that hang below the line (ფ, ყ), where the workbook's pen goes.
   */
  underline: 0.13,
  underlineDrop: -0.06,
  /** A sentence's band: its height, and its air at either end, in lines. */
  band: 1.3,
  bandPad: 0.08,
  /** The air before a stanza of a poem, in lines of the text's writing. */
  stanzaGap: 0.5,
  /** A text in the author's lines keeps them whole unless breaking them writes it at least this much bigger (1 / 0.8). */
  wholeLines: 0.8,
} as const;

export type TextFindLayout = {
  /** The height of a line of the text's writing: its pieces are drawn at it. */
  line: number;
  /** The height of a line of the question's writing. */
  questionLine: number;
  /** The question's lines and their boxes: drawn by DrawnText at `questionLine`. */
  question: Array<{ text: string; rect: BoardRect }>;
  /** Each ring, in `textFindRings` order. */
  rings: BoardRect[];
  /** The sheet the text is written on. */
  sheet: BoardRect;
  /** Each piece's box, in `pieces` order: as wide as the widest of its two forms, its writing in the middle. */
  pieces: BoardRect[];
  /** Each piece's tap: its row's height, to the middle of the spaces beside it, to the sheet's edge at a line's ends. */
  hits: BoardRect[];
  /** Each thing's stretch on each line it holds: a sentence's band, a word's own. */
  bands: Array<{ item: number; rect: BoardRect }>;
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
export function layoutTextFind(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TextFindConfig, "unit" | "question" | "pieces" | "targets">,
  insets: SceneInsets = {},
): TextFindLayout | null {
  const L = TEXT_FIND_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.pieces.length === 0 || config.targets.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const space = textLineAdvance(" ") / TEXT_ART.lineHeight;
  const pieceUnits = config.pieces.map((piece) => Math.max(textLineUnits(piece.text), piece.fixed ? textLineUnits(piece.fixed) : 0));
  const questionWords = config.question.split(" ").filter(Boolean);
  const questionUnits = questionWords.map((word) => textLineUnits(word));
  const spacing = config.unit === "sentence" ? L.sentenceSpacing : L.wordSpacing;
  const rings = config.targets.length;

  const authored = config.pieces.some((piece) => piece.newLine);

  // Everything at a line of `line` px; null when it does not fit, or with `whole` when a line of the author's is broken.
  const place = (line: number, whole = false): TextFindLayout | null => {
    const textRoom = area.width - L.sheetPadX * 2 * line;
    if (textRoom <= 0 || pieceUnits.some((units) => units * line > textRoom + 1e-6)) {
      return null;
    }

    // The text's lines, as a book sets them: as many pieces as go, a new one where the author starts one.
    const lines: number[][] = [];
    // The air above each line: a stanza's, else none.
    const airs: number[] = [];
    let width = 0;
    let broken = false;
    pieceUnits.forEach((units, index) => {
      const current = lines[lines.length - 1];
      const piece = config.pieces[index];
      if (current && !piece.newLine && (width + space + units) * line <= textRoom + 1e-6) {
        current.push(index);
        width += space + units;
      } else {
        broken = broken || (current !== undefined && !piece.newLine);
        lines.push([index]);
        airs.push(current && piece.stanza ? L.stanzaGap * line : 0);
        width = units;
      }
    });
    if (whole && broken) {
      return null;
    }
    const lineWidths = lines.map((indexes) => indexes.reduce((sum, index, at) => sum + pieceUnits[index] + (at > 0 ? space : 0), 0) * line);
    const row = line * spacing;
    const rowTops: number[] = [];
    airs.reduce((top, air, index) => {
      rowTops[index] = top + air;
      return top + air + row;
    }, 0);
    const sheetWidth = Math.max(...lineWidths) + L.sheetPadX * 2 * line;
    const sheetHeight = rowTops[lines.length - 1] + row + L.sheetPadY * 2 * line;

    // The question's lines beside its rings.
    const questionLine = line * L.question;
    const ring = L.ring * questionLine;
    const ringGap = L.ringGap * questionLine;
    const ringsWidth = rings * ring + (rings - 1) * ringGap;
    const ringsGap = questionUnits.length > 0 ? L.ringsGap * questionLine : 0;
    const questionRoom = area.width - ringsWidth - ringsGap;
    if (questionUnits.some((units) => units * questionLine > questionRoom + 1e-6)) {
      return null;
    }
    // A line of the question is drawn whole: it is measured whole.
    const asked: string[] = [];
    questionWords.forEach((word) => {
      const last = asked[asked.length - 1];
      if (last !== undefined && textLineUnits(`${last} ${word}`) * questionLine <= questionRoom + 1e-6) {
        asked[asked.length - 1] = `${last} ${word}`;
      } else {
        asked.push(word);
      }
    });
    if (asked.length > L.questionLines) {
      return null;
    }
    const askedWidths = asked.map((text) => textLineUnits(text) * questionLine);
    const questionWidth = askedWidths.length > 0 ? Math.max(...askedWidths) : 0;
    const questionRow = questionLine * L.questionSpacing;
    const headHeight = Math.max(asked.length * questionRow, ring);
    const headWidth = Math.min(area.width, Math.max(sheetWidth, questionWidth + ringsGap + ringsWidth));
    const between = Math.max(L.minGap, L.headGap * line);
    const total = headHeight + between + sheetHeight;
    if (total > area.height + 1e-6) {
      return null;
    }

    const top = area.top + (area.height - total) * 0.45;
    const headLeft = area.left + (area.width - headWidth) / 2;
    const questionBox = headWidth - ringsWidth - ringsGap;
    const askedTop = top + (headHeight - asked.length * questionRow) / 2;
    const question = asked.map((text, lineIndex) => {
      const lineWidth = askedWidths[lineIndex];
      return {
        text,
        rect: {
          left: headLeft + (questionBox - lineWidth) / 2,
          top: askedTop + lineIndex * questionRow + (questionRow - questionLine) / 2,
          width: lineWidth,
          height: questionLine,
        },
      };
    });
    const ringRects: BoardRect[] = Array.from({ length: rings }, (_item, index) => ({
      left: headLeft + headWidth - ringsWidth + index * (ring + ringGap),
      top: top + (headHeight - ring) / 2,
      width: ring,
      height: ring,
    }));

    const sheet: BoardRect = { left: area.left + (area.width - sheetWidth) / 2, top: top + headHeight + between, width: sheetWidth, height: sheetHeight };
    const pieces: BoardRect[] = [];
    const hits: BoardRect[] = [];
    const bands: TextFindLayout["bands"] = [];
    const halfSpace = (space * line) / 2;
    const padX = L.sheetPadX * line;
    const padY = L.sheetPadY * line;
    const bandHeight = Math.min(row, L.band * line);
    const bandPad = L.bandPad * line;
    lines.forEach((indexes, lineIndex) => {
      const rowTop = sheet.top + padY + rowTops[lineIndex];
      let x = sheet.left + padX;
      indexes.forEach((pieceIndex, at) => {
        if (at > 0) x += space * line;
        const pieceWidth = pieceUnits[pieceIndex] * line;
        pieces[pieceIndex] = { left: x, top: rowTop + (row - line) / 2, width: pieceWidth, height: line };
        const hitLeft = at === 0 ? x - padX : x - halfSpace;
        const hitRight = at === indexes.length - 1 ? x + pieceWidth + padX : x + pieceWidth + halfSpace;
        // A stanza's air is shared by the rows on either side of it.
        const hitTop = lineIndex === 0 ? rowTop - padY : rowTop - airs[lineIndex] / 2;
        const hitBottom = lineIndex === lines.length - 1 ? rowTop + row + padY : rowTop + row + airs[lineIndex + 1] / 2;
        hits[pieceIndex] = { left: hitLeft, top: hitTop, width: hitRight - hitLeft, height: hitBottom - hitTop };

        const item = config.pieces[pieceIndex].item;
        const last = bands[bands.length - 1];
        if (at > 0 && last && last.item === item) {
          last.rect.width = x + pieceWidth + bandPad - last.rect.left;
        } else {
          bands.push({ item, rect: { left: x - bandPad, top: rowTop + (row - bandHeight) / 2, width: pieceWidth + bandPad * 2, height: bandHeight } });
        }
        x += pieceWidth;
      });
    });

    return {
      line,
      questionLine,
      question,
      rings: ringRects,
      sheet,
      pieces,
      hits,
      bands,
      bounds: { left: Math.min(headLeft, sheet.left), top, width: Math.max(headWidth, sheetWidth), height: total },
    };
  };

  // The biggest writing that fits: with the author's lines kept whole too, which wins unless it is much smaller.
  const biggest = (whole: boolean) => {
    let low = 0;
    let high: number = L.maxLine;
    for (let step = 0; step < 20; step++) {
      const middle = (low + high) / 2;
      if (place(middle, whole)) low = middle; else high = middle;
    }
    return low;
  };
  const free = biggest(false);
  const kept = authored ? biggest(true) : 0;
  if (kept > 1 && kept >= free * L.wholeLines) {
    return place(kept, true);
  }
  return free > 1 ? place(free) : null;
}

// --- punctuation: the marks of a text put in their places ---------------------
//
// «დასვი ნიშნები» of the reading course «კითხვა და წერა», grade 3 (owner,
// 2026-12-03, on mock screens): the workbook's «დასვი სასვენი ნიშნები, სადაც
// საჭიროა». A sentence, two or three, or the lines of a dialogue stand on a
// sheet with some of their marks left out, and under the sheet a tray holds the
// marks: those the text lacks and one or two more the author adds, always in
// one order (. , ? ! : ; — „ “ ” « »), each as many times as it is wanted.
// Every space between two words is a place, and so are a line's two ends
// (owner): nothing tells where a mark goes. The child taps a mark, which rises
// and stays chosen, then taps a place (owner); the mark goes in if the place
// lacks it, and the words of its line move apart to make room — the lines are
// set for the text with every mark in it, so no word ever goes to another line
// (owner). A mark the place does not lack, or a place that lacks none, is a
// mistake that costs a life. Each mark is a move of its own, the two quotation
// marks of a speech as well (owner): „ low before it, “ high after it. Several
// marks of one place stand in their order whatever order they come in («…?“ —»).
// A ring over the sheet for each mark to put fills as it goes in (owner). The
// author may give the first as an example (`show_example`): it stands from the
// start. The text arrives in the language of the game, written with that
// language's school marks (ka „…“, ru «…», en “…”), each mark to put in square
// brackets: «ვაშლი[,] მსხალი[,] ატამი და ქლიავი[.]»; a dialogue's lines stand on
// lines of their own. Nothing is read aloud but the instruction; every word and
// mark is drawn by DrawnText.

/** The marks a tray may hold, in the one order it shows them. */
export const PUNCTUATION_MARKS: readonly string[] = [".", ",", "?", "!", ":", ";", "—", "„", "“", "”", "«", "»"];
/** Marks a game has the child put (the Check holds the least; the most are read, the rest stand written). */
export const PUNCTUATION_MARKS_MIN = 2;
export const PUNCTUATION_MARKS_MAX = 8;
/** Marks the author adds to the tray that the text does not lack. */
export const PUNCTUATION_EXTRA_MAX = 2;
/** Words of the text, and the lines the author writes it in (a dialogue's), the Check holds. */
export const PUNCTUATION_WORDS_MAX = 40;
export const PUNCTUATION_LINES_MAX = 5;

/** A part of a piece of the text: a word, or a mark — written (`mark` null) or one to put (its number). */
export type PunctuationPart =
  | { type: "word"; word: number; text: string }
  | { type: "mark"; text: string; place: number; mark: number | null };
/** A piece of the text between two spaces, never broken across lines; `newLine` when a line of the author's starts with it. */
export type PunctuationPiece = { parts: PunctuationPart[]; newLine: boolean };
/** A mark to put: what it is and its place — the space before word `place` (the text's words count from 0; the last place is after the last word). */
export type PunctuationMarkToPut = { text: string; place: number };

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

/** A letter or a digit of the three alphabets: what words are made of. */
const PUNCTUATION_LETTER = /[0-9A-Za-z\u00C0-\u024F\u0400-\u04FF\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]/;

/** A mark of the game as it is put, or null: a hyphen or a short dash written for the long one is the long one. */
/** The marks that may stand at a line's start, before its first word: a speech's dash and the quotes that open one. */
export const PUNCTUATION_OPENERS: readonly string[] = ["—", "„", "«", "“"];

export function punctuationMarkOf(char: string): string | null {
  if (char === "–" || char === "-" || char === "―" || char === "‒") return "—";
  return PUNCTUATION_MARKS.includes(char) ? char : null;
}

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
export function parsePunctuation(source: unknown): { pieces: PunctuationPiece[]; words: string[]; marks: PunctuationMarkToPut[] } {
  let breaks = 0;
  const text = (typeof source === "string" ? source : extractText(source) ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n\s*/g, "\n")
    .trim()
    .replace(/\n/g, () => (++breaks < PUNCTUATION_LINES_MAX ? "\n" : " "));

  // Every character, and whether it is a mark to put.
  const chars: Array<{ ch: string; put: boolean }> = [];
  let toPut = 0;
  const pushWritten = (value: string) => {
    for (const ch of value.replace(/[[\]]/g, "")) chars.push({ ch, put: false });
  };
  const pattern = /\[([^[\]]*)\]/g;
  let from = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    pushWritten(text.slice(from, match.index));
    for (const ch of match[1]) {
      const mark = punctuationMarkOf(ch);
      if (mark && toPut < PUNCTUATION_MARKS_MAX) {
        chars.push({ ch: mark, put: true });
        toPut += 1;
      } else {
        chars.push({ ch, put: false });
      }
    }
    from = match.index + match[0].length;
  }
  pushWritten(text.slice(from));

  const pieces: PunctuationPiece[] = [];
  const words: string[] = [];
  const marks: PunctuationMarkToPut[] = [];
  let parts: PunctuationPart[] = [];
  let newLine = false;
  const close = (breakAfter: boolean) => {
    if (parts.length > 0) {
      pieces.push({ parts, newLine: newLine && pieces.length > 0 });
      newLine = false;
    }
    parts = [];
    if (breakAfter) newLine = true;
  };

  chars.forEach((item, index) => {
    const { ch } = item;
    if (!item.put && (ch === " " || ch === "\n")) {
      close(ch === "\n");
      return;
    }
    const last = parts[parts.length - 1];
    const next = chars[index + 1];
    // A hyphen or an apostrophe between two letters is the word's own: დაღლილ-დაქანცული, don't.
    const inWord = !item.put && (PUNCTUATION_LETTER.test(ch)
      || (/^[-'’]$/.test(ch) && last?.type === "word" && next !== undefined && !next.put && PUNCTUATION_LETTER.test(next.ch)));
    if (inWord) {
      if (last?.type === "word") {
        last.text += ch;
        words[last.word] += ch;
      } else {
        parts.push({ type: "word", word: words.length, text: ch });
        words.push(ch);
      }
      return;
    }
    // A mark stands in the space before the next word: as many words have gone by as its place's number.
    if (item.put) {
      parts.push({ type: "mark", text: ch, place: words.length, mark: marks.length });
      marks.push({ text: ch, place: words.length });
    } else {
      parts.push({ type: "mark", text: ch, place: words.length, mark: null });
    }
  });
  close(false);

  return { pieces, words, marks };
}

/** The extra marks of the tray: every mark written in the field (or a list), whatever stands between them. */
function readPunctuationExtra(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readPunctuationExtra(item));
  }
  return [...(extractText(source) ?? "")].map((ch) => punctuationMarkOf(ch)).filter((mark): mark is string => mark !== null);
}

/**
 * The game as the players draw it. `text` is the text in the language of the
 * game with the marks to put in brackets; `extra` the marks the tray offers that
 * the text does not lack (two at most); `show_example` puts the first from the
 * start (never when there is only one). A text with no mark to put, or no word,
 * is no game.
 */
export function normalizePunctuationConfig(config: Record<string, unknown>): PunctuationConfig {
  const parsed = parsePunctuation(config.text);
  const playable = parsed.marks.length >= 1 && parsed.words.length >= 1;
  const marks = playable ? parsed.marks : [];
  const needed = new Set(marks.map((mark) => mark.text));
  const extra: string[] = [];
  for (const mark of readPunctuationExtra(config.extra)) {
    if (extra.length >= PUNCTUATION_EXTRA_MAX) break;
    if (!needed.has(mark) && !extra.includes(mark)) extra.push(mark);
  }
  const bg = normalizeBackground(config);

  return {
    pieces: playable ? parsed.pieces : [],
    places: playable ? parsed.words.length + 1 : 0,
    marks,
    example: marks.length >= 2 && readTextOrderExample(config.show_example) ? 1 : 0,
    tray: playable ? PUNCTUATION_MARKS.filter((mark) => needed.has(mark) || extra.includes(mark)) : [],
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/** How a mark to put stands: the example's, put by the child, or not (yet). `placed` are the child's, in order. */
export function punctuationMarkState(
  config: Pick<PunctuationConfig, "example">,
  placed: readonly number[],
  mark: number,
): "example" | "placed" | null {
  if (mark < config.example) return "example";
  return placed.includes(mark) ? "placed" : null;
}

/** The rings over the sheet, one a mark to put: the example's, those put, then those still missing. */
export function punctuationRings(
  config: Pick<PunctuationConfig, "marks" | "example">,
  placed: readonly number[],
): Array<"example" | "placed" | "hidden"> {
  const child = placed.filter((mark) => mark >= config.example && mark < config.marks.length).length;
  return config.marks.map((_mark, index) => (index < config.example ? "example" : index < config.example + child ? "placed" : "hidden"));
}

export type PunctuationTapResult =
  /** Every mark is in, the place is not the text's, what was tapped is no mark, or the place holds that mark already. */
  | { type: "ignored" }
  /** The place lacks the mark: it goes in (`mark`, its number); `complete` when it was the last. */
  | { type: "place"; mark: number; complete: boolean }
  /** The place does not lack it: a mistake. */
  | { type: "wrong"; place: number; text: string };

/**
 * What putting the mark `text` in the place `place` does: the whole play rule,
 * so both players follow it move for move. The marks go in in any order; a
 * place may lack more than one, each a move of its own. `placed` are the marks
 * the child put so far (the example is not among them). A mark the place holds
 * already — written, or put a moment ago by a finger that tapped twice — costs
 * nothing.
 */
export function resolvePunctuationTap(
  config: Pick<PunctuationConfig, "pieces" | "places" | "marks" | "example">,
  placed: readonly number[],
  place: number,
  text: string,
): PunctuationTapResult {
  const mark = punctuationMarkOf(text);
  const standing = (index: number) => punctuationMarkState(config, placed, index) !== null;
  const missing = config.marks.filter((_item, index) => !standing(index)).length;

  if (!mark || missing === 0 || place < 0 || place >= config.places) {
    return { type: "ignored" };
  }

  const index = config.marks.findIndex((item, at) => item.place === place && item.text === mark && !standing(at));
  if (index < 0) {
    const holds = config.pieces.some((piece) => piece.parts.some((part) => part.type === "mark" && part.place === place
      && punctuationMarkOf(part.text) === mark && (part.mark === null || standing(part.mark))));
    return holds ? { type: "ignored" } : { type: "wrong", place, text: mark };
  }

  return { type: "place", mark: index, complete: missing === 1 };
}

/** Proportions of the rings, the text and the tray. Shares in lines are of a line of the text's writing. */
export const PUNCTUATION_LAYOUT = {
  /** A line of the text's writing is never taller than this, in px. */
  maxLine: 36,
  /**
   * A line of the text takes this many lines of writing: a finger's row, room for a place's bar; where
   * the stage has height to spare (a long text is held by the stage's width) up to `maxSpacing`.
   */
  lineSpacing: 1.72,
  maxSpacing: 2,
  /** The sheet the text is written on: its air round the writing, in lines. */
  sheetPadX: 0.6,
  sheetPadY: 0.3,
  /** A ring over the sheet, and the air between two, in lines; never smaller than `minRing` px. */
  ring: 0.56,
  ringGap: 0.26,
  minRing: 10,
  /** Between the rings and the sheet, and the sheet and the tray, in lines, never under `minGap` px. */
  headGap: 0.3,
  trayGap: 0.5,
  minGap: 6,
  /** A key of the tray, square: never smaller than `minKey` px (a small finger hits it), else this many lines. */
  minKey: 44,
  key: 1.8,
  /** The smallest a key is made on a stage too short for `minKey`, in px. */
  leastKey: 34,
  /** Between two keys, in lines, never under `minKeyGap` px. */
  keyGap: 0.35,
  minKeyGap: 6,
  /** A key's mark is drawn on a line of writing this many times the key's side, in its middle. */
  keyLine: 1.1,
  /** Where a place shows it waits: a short bar under its space, its width and height in lines, its top from the line's box. */
  slotWidth: 0.42,
  slotHeight: 0.13,
  slotTop: 0.78,
  /**
   * What flashes red where a mark did not belong: the space round its bar, this many lines wide and high, on the
   * writing's middle — never the place's whole tap, which runs to the next word's middle or to the sheet's edge
   * (owner, 2026-12-07: "слишком большое красное").
   */
  spaceWidth: 0.72,
  spaceHeight: 1.12,
} as const;

export type PunctuationLayout = {
  /** The height of a line of the text's writing: its words and marks are drawn at it. */
  line: number;
  /** Each ring, in `punctuationRings` order. */
  rings: BoardRect[];
  /** The sheet the text is written on. */
  sheet: BoardRect;
  /** Each word, in the text's order: drawn by DrawnText at `line`. */
  words: Array<{ text: string; rect: BoardRect }>;
  /** Every mark that stands now — written (`mark` null) or put (its number) — drawn by DrawnText at `line`; `key` is the same in every layout. */
  marks: Array<{ key: string; text: string; mark: number | null; rect: BoardRect }>;
  /** Each place's tap, on each line it touches: its row's height, from the middle of one word to the middle of the next, to the sheet's edge at a line's ends. */
  hits: Array<{ place: number; rect: BoardRect }>;
  /**
   * Where each place shows it waits, on each line it touches, in `hits`' order; its bar is drawn only where `shown`
   * (owner, 2026-12-07). Not where a mark already stands on that line — written, the example's or put («когда вставили
   * то прочерк должен исчезать», «там где уже стоит запятая или другой знак»), nor at a line's start («в начале
   * предложения не предлагало вставлять») unless the tray holds a mark that opens one (`PUNCTUATION_OPENERS`). Which
   * bars stand follows the text and the tray alone, never the answer. Every place keeps its tap.
   */
  slots: Array<{ place: number; rect: BoardRect; shown: boolean }>;
  /**
   * The space each place stands in, round its bar, on each line it touches, in `hits`' order: what flashes red where a
   * mark did not belong — the one tapped alone (owner, 2026-12-07: «почему 2 красные? ошибка та одна»).
   */
  spaces: Array<{ place: number; rect: BoardRect }>;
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
export function layoutPunctuation(
  stageWidth: number,
  stageHeight: number,
  config: Pick<PunctuationConfig, "pieces" | "places" | "marks" | "example" | "tray">,
  insets: SceneInsets = {},
  placed: readonly number[] = [],
): PunctuationLayout | null {
  const L = PUNCTUATION_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.pieces.length === 0 || config.marks.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  // In lines: what a text advances by, and the room for the outline at a piece's two ends.
  const advance = (text: string) => textLineAdvance(text) / TEXT_ART.lineHeight;
  const pad = TEXT_ART.pad / TEXT_ART.lineHeight;
  const space = advance(" ");
  const shown = (part: PunctuationPart) => part.type === "word" || part.mark === null || punctuationMarkState(config, placed, part.mark) !== null;
  const pieceUnits = (piece: PunctuationPiece, all: boolean) => {
    const parts = piece.parts.filter((part) => all || shown(part));
    return parts.length > 0 ? parts.reduce((sum, part) => sum + advance(part.text), 0) + pad * 2 : 0;
  };
  const finalUnits = config.pieces.map((piece) => pieceUnits(piece, true));
  const rings = config.marks.length;
  const keyCount = config.tray.length;

  // Everything at a line of `line` px, the keys `minKey` px at least; null when it does not fit.
  const place = (line: number, minKey: number): PunctuationLayout | null => {
    const textRoom = area.width - L.sheetPadX * 2 * line;
    if (textRoom <= 0 || finalUnits.some((units) => units * line > textRoom + 1e-6)) {
      return null;
    }

    // The text's lines with every mark in, as a book sets them; a line of the author's starts a new one.
    const lines: number[][] = [];
    let width = 0;
    finalUnits.forEach((units, index) => {
      const current = lines[lines.length - 1];
      if (current && !config.pieces[index].newLine && (width + space + units) * line <= textRoom + 1e-6) {
        current.push(index);
        width += space + units;
      } else {
        lines.push([index]);
        width = units;
      }
    });
    const lineWidths = lines.map((indexes) => indexes.reduce((sum, index, at) => sum + finalUnits[index] + (at > 0 ? space : 0), 0) * line);
    const sheetWidth = Math.max(...lineWidths) + L.sheetPadX * 2 * line;

    const ring = Math.max(L.minRing, L.ring * line);
    const ringGap = L.ringGap * line;
    const ringsWidth = rings * ring + (rings - 1) * ringGap;
    const headGap = Math.max(L.minGap, L.headGap * line);

    const key = Math.max(minKey, L.key * line);
    const keyGap = Math.max(L.minKeyGap, L.keyGap * line);
    const perRow = Math.max(1, Math.floor((area.width + keyGap) / (key + keyGap)));
    const keyRows = keyCount > 0 ? Math.ceil(keyCount / perRow) : 0;
    const keysHeight = keyRows > 0 ? keyRows * key + (keyRows - 1) * keyGap : 0;
    const trayGap = keyRows > 0 ? Math.max(L.minGap, L.trayGap * line) : 0;
    const around = ring + headGap + L.sheetPadY * 2 * line + trayGap + keysHeight;
    if (ringsWidth > area.width + 1e-6 || key > area.width + 1e-6 || around + lines.length * line * L.lineSpacing > area.height + 1e-6) {
      return null;
    }
    // The rows take the height to spare, up to `maxSpacing`: a taller row is an easier place to hit.
    const row = Math.min(line * L.maxSpacing, (area.height - around) / lines.length);
    const sheetHeight = lines.length * row + L.sheetPadY * 2 * line;
    const total = around - L.sheetPadY * 2 * line + sheetHeight;

    const top = area.top + (area.height - total) * 0.45;
    const ringsLeft = area.left + (area.width - ringsWidth) / 2;
    const ringRects: BoardRect[] = Array.from({ length: rings }, (_item, index) => ({
      left: ringsLeft + index * (ring + ringGap),
      top,
      width: ring,
      height: ring,
    }));
    const sheet: BoardRect = { left: area.left + (area.width - sheetWidth) / 2, top: top + ring + headGap, width: sheetWidth, height: sheetHeight };
    const padX = L.sheetPadX * line;
    const padY = L.sheetPadY * line;
    const rowTop = (lineIndex: number) => sheet.top + padY + lineIndex * row;

    // Each line as it stands now: a piece with nothing shown takes no room, nor the space before it.
    const words: PunctuationLayout["words"] = [];
    const marks: PunctuationLayout["marks"] = [];
    const wordLine: number[] = [];
    const wordPiece: number[] = [];
    const spans: Array<{ line: number; left: number; right: number } | undefined> = [];
    const shownOnLine: number[][] = [];
    lines.forEach((indexes, lineIndex) => {
      const boxTop = rowTop(lineIndex) + (row - line) / 2;
      let x = sheet.left + padX;
      const onLine: number[] = [];
      indexes.forEach((pieceIndex) => {
        const piece = config.pieces[pieceIndex];
        if (!piece.parts.some(shown)) return;
        if (onLine.length > 0) x += space * line;
        onLine.push(pieceIndex);
        const left = x;
        let ink = x + pad * line;
        piece.parts.forEach((part, partIndex) => {
          if (!shown(part)) return;
          const rect: BoardRect = { left: ink - pad * line, top: boxTop, width: textLineUnits(part.text) * line, height: line };
          if (part.type === "word") {
            words[part.word] = { text: part.text, rect };
            wordLine[part.word] = lineIndex;
            wordPiece[part.word] = pieceIndex;
          } else {
            marks.push({ key: `${pieceIndex}.${partIndex}`, text: part.text, mark: part.mark, rect });
          }
          ink += advance(part.text) * line;
        });
        x = ink + pad * line;
        spans[pieceIndex] = { line: lineIndex, left, right: x };
      });
      shownOnLine.push(onLine);
    });

    // The places: a tap from the middle of a word to the middle of the next, a bar in the space between.
    const band = (lineIndex: number) => {
      const bandTop = lineIndex === 0 ? sheet.top : rowTop(lineIndex);
      const bandBottom = lineIndex === lines.length - 1 ? sheet.top + sheet.height : rowTop(lineIndex) + row;
      return { top: bandTop, height: bandBottom - bandTop };
    };
    const middle = (word: number) => words[word].rect.left + words[word].rect.width / 2;
    const slotWidth = L.slotWidth * line;
    const slotHeight = L.slotHeight * line;
    const slotAt = (lineIndex: number, x: number): BoardRect => ({
      left: Math.min(Math.max(x - slotWidth / 2, sheet.left + 2), sheet.left + sheet.width - slotWidth - 2),
      top: rowTop(lineIndex) + (row - line) / 2 + L.slotTop * line,
      width: slotWidth,
      height: slotHeight,
    });
    const spaceWidth = L.spaceWidth * line;
    const spaceHeight = L.spaceHeight * line;
    const spaceAt = (lineIndex: number, x: number): BoardRect => ({
      left: Math.min(Math.max(x - spaceWidth / 2, sheet.left + 2), sheet.left + sheet.width - spaceWidth - 2),
      top: rowTop(lineIndex) + (row - spaceHeight) / 2,
      width: spaceWidth,
      height: spaceHeight,
    });
    // Where the space after a piece is: between it and the next piece shown on its line, or just after it.
    const spaceAfter = (pieceIndex: number) => {
      const span = spans[pieceIndex]!;
      const onLine = shownOnLine[span.line];
      const next = onLine[onLine.indexOf(pieceIndex) + 1];
      return next !== undefined ? (span.right + spans[next]!.left) / 2 : span.right + (space * line) / 2;
    };
    const spaceBefore = (pieceIndex: number) => spans[pieceIndex]!.left - (space * line) / 2;
    const hits: PunctuationLayout["hits"] = [];
    const slots: PunctuationLayout["slots"] = [];
    const spaces: PunctuationLayout["spaces"] = [];
    // A place's spot on a line holds a mark when a mark of that place stands on that line now: written, the example's or put.
    const held = new Set<string>();
    config.pieces.forEach((piece, pieceIndex) => {
      const span = spans[pieceIndex];
      if (!span) return;
      piece.parts.forEach((part) => {
        if (part.type === "mark" && shown(part)) held.add(`${part.place}:${span.line}`);
      });
    });
    const opensLine = config.tray.some((mark) => PUNCTUATION_OPENERS.includes(mark));
    const wait = (placeIndex: number, lineIndex: number, x: number, lineStart = false) => {
      const bar = !held.has(`${placeIndex}:${lineIndex}`) && (!lineStart || opensLine);
      slots.push({ place: placeIndex, rect: slotAt(lineIndex, x), shown: bar });
      spaces.push({ place: placeIndex, rect: spaceAt(lineIndex, x) });
    };
    const wordCount = config.places - 1;
    for (let placeIndex = 0; placeIndex < config.places; placeIndex += 1) {
      const before = placeIndex - 1;
      const after = placeIndex < wordCount ? placeIndex : -1;
      if (before >= 0 && after >= 0 && wordLine[before] === wordLine[after]) {
        const lineIndex = wordLine[before];
        const x = wordPiece[before] === wordPiece[after] ? words[after].rect.left + pad * line : spaceAfter(wordPiece[before]);
        hits.push({ place: placeIndex, rect: { left: middle(before), width: middle(after) - middle(before), ...band(lineIndex) } });
        wait(placeIndex, lineIndex, x);
        continue;
      }
      if (before >= 0) {
        const lineIndex = wordLine[before];
        hits.push({ place: placeIndex, rect: { left: middle(before), width: sheet.left + sheet.width - middle(before), ...band(lineIndex) } });
        wait(placeIndex, lineIndex, spaceAfter(wordPiece[before]));
      }
      if (after >= 0) {
        const lineIndex = wordLine[after];
        hits.push({ place: placeIndex, rect: { left: sheet.left, width: middle(after) - sheet.left, ...band(lineIndex) } });
        wait(placeIndex, lineIndex, spaceBefore(wordPiece[after]), true);
      }
    }

    const keys: BoardRect[] = [];
    for (let rowIndex = 0; rowIndex < keyRows; rowIndex += 1) {
      const count = Math.min(perRow, keyCount - rowIndex * perRow);
      const across = count * key + (count - 1) * keyGap;
      const keysTop = sheet.top + sheetHeight + trayGap + rowIndex * (key + keyGap);
      for (let index = 0; index < count; index += 1) {
        keys.push({ left: area.left + (area.width - across) / 2 + index * (key + keyGap), top: keysTop, width: key, height: key });
      }
    }

    const boundsLeft = Math.min(ringsLeft, sheet.left, ...keys.map((rect) => rect.left));
    const boundsRight = Math.max(ringsLeft + ringsWidth, sheet.left + sheet.width, ...keys.map((rect) => rect.left + rect.width));

    return {
      line,
      rings: ringRects,
      sheet,
      words,
      marks,
      hits,
      slots,
      spaces,
      keys,
      keyLine: key * L.keyLine,
      bounds: { left: boundsLeft, top, width: boundsRight - boundsLeft, height: total },
    };
  };

  // The biggest writing that fits.
  const search = (minKey: number): PunctuationLayout | null => {
    let low = 0;
    let high: number = L.maxLine;
    for (let step = 0; step < 20; step++) {
      const middle = (low + high) / 2;
      if (place(middle, minKey)) low = middle; else high = middle;
    }
    return low > 1 ? place(low, minKey) : null;
  };

  // A stage too short for keys a finger wide takes them smaller rather than none.
  return search(L.minKey) ?? search(L.leastKey);
}

/** The place a point of the sheet is in, or -1 off the text: what a tap on the sheet picks. */
export function punctuationPlaceAt(layout: Pick<PunctuationLayout, "hits">, x: number, y: number): number {
  const hit = layout.hits.find(({ rect }) => x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height);
  return hit ? hit.place : -1;
}

// --- table_fill: a table filled from a bank of words -------------------------
//
// «შეავსე ცხრილი» of the reading course «კითხვა და წერა», grade 4 (owner,
// 2026-12-04, on an interactive mock): the workbook's tables. A table stands on
// a sheet over the background — its columns' headers on top, its rows' headers
// at the left (either may be missing), two to four columns of cells and two to
// five rows. Some cells are written, three to eight are empty, and under the
// table stands a bank: the words of the empty cells and one or two more that
// fit none (in grammar the same stem in another form). The child taps a word —
// it rises and stays chosen, as a mark does in punctuation — then a cell, any
// cell in any order (owner). The word that belongs there flies in and stands
// green, leaving its empty outline in the bank; a word out of place makes the
// cell flash red and shake and costs a life (owner), the word staying chosen.
// The table holds two things at once, its row and its column: a verb by person
// and number (ვწერ / ვწერთ, წერ / წერთ, წერს / წერენ), one verb in three
// tenses, a noun's forms by its question, «word — synonym — antonym», «two
// words — the one word» (წითელი ნისკარტი → წითელნისკარტიანი). Its written cells
// are the example (owner: no `show_example`). The bank stands under the table,
// beside it only where under makes the writing smaller (owner); each column is as
// wide as its own longest word, and a cell of two or three words may take two
// lines (owner) — the Check keeps a row to 50 letters, 36 in a table of five
// rows. The table arrives in the language the game is played in, a row a line,
// its cells split by `|`, the first line the columns' headers (an empty first
// cell where the rows have headers), the word of each cell to fill in square
// brackets:
//   | მხოლობითი | მრავლობითი
//   I პირი | ვწერ | [ვწერთ]
// Nothing is read aloud but the instruction; every word is drawn by DrawnText.

/** Rows, columns (the rows' headers not counted) and cells to fill a table has; the extra words of its bank. */
export const TABLE_FILL_ROWS_MIN = 2;
export const TABLE_FILL_ROWS_MAX = 5;
export const TABLE_FILL_COLUMNS_MAX = 4;
export const TABLE_FILL_CELLS_MIN = 3;
export const TABLE_FILL_CELLS_MAX = 8;
export const TABLE_FILL_EXTRA_MIN = 1;
export const TABLE_FILL_EXTRA_MAX = 2;
/**
 * A cell holds three words at most, a word 18 letters at most; a row of the table — each column's longest cell,
 * its header too, in letters, spaces not counted — 50 letters at most, 36 in a table of five rows: what a phone
 * on its side (667×375) writes at a book's size with the bank beside or under it (owner: words of 16–18 letters fit).
 */
export const TABLE_FILL_CELL_WORDS_MAX = 3;
export const TABLE_FILL_WORD_LETTERS_MAX = 18;
export const TABLE_FILL_ROW_LETTERS_MAX = 50;
export const TABLE_FILL_TALL_ROW_LETTERS_MAX = 36;

/** How many letters a row of the table takes: each column's longest cell, its header too, spaces not counted. */
export function tableFillRowLetters(table: Pick<TableFillConfig, "columns" | "rows">): number {
  const width = table.rows[0]?.length ?? 0;
  const letters = (text: string) => [...text.replace(/\s+/g, "")].length;
  let sum = 0;
  for (let column = 0; column < width; column += 1) {
    sum += Math.max(letters(table.columns[column] ?? ""), ...table.rows.map((row) => letters(row[column]?.text ?? "")));
  }
  return sum;
}

/** A cell of the table's rows. */
export type TableFillCell = {
  /** Its words as written, or the word that goes in. */
  text: string;
  /** A cell the child fills: its number, from 0, row by row; null when written. */
  fill: number | null;
  /** The row's header: the first cell of a row where the table has them. */
  header: boolean;
};

export type TableFillChip = { id: string; text: string };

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
export type TableFillMove = { cell: number; chip: string };

/** A cell's writing as one line: its spaces made one, the brackets the author left stray dropped. */
function cleanTableFillCell(value: string): string {
  return value.replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * A table as the author writes it: a row a line, its cells split by `|`, the
 * first line the columns' headers — an empty first cell there where each row's
 * first cell is its header, every cell empty (`| |`) for a table with no
 * headers on top — and each cell the child fills in square brackets, the whole
 * cell: `II პირი | [წერ] | [წერთ]`. Rows of fewer cells are filled out with
 * empty ones; a header in brackets, a bracket round part of a cell, or cells
 * past the most a game has stand written.
 */
export function parseTableFill(source: unknown): Pick<TableFillConfig, "columns" | "rowHeaders" | "rows" | "answers"> {
  const lines = (extractText(source) ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { columns: [], rowHeaders: false, rows: [], answers: [] };
  }

  const head = lines[0].split("|").map(cleanTableFillCell);
  const bodies = lines.slice(1).map((line) => line.split("|").map((cell) => cell.trim()));
  const width = Math.max(head.length, ...bodies.map((cells) => cells.length));
  const hasHeads = head.some(Boolean);
  const rowHeaders = hasHeads && head[0] === "";
  const answers: string[] = [];

  const rows = bodies.map((cells) => Array.from({ length: width }, (_item, column): TableFillCell => {
    const raw = cells[column] ?? "";
    const header = rowHeaders && column === 0;
    const bracket = /^\[([^[\]]*)\]$/.exec(raw);
    const word = bracket ? cleanTableFillCell(bracket[1]) : "";
    if (bracket && word && !header && answers.length < TABLE_FILL_CELLS_MAX) {
      answers.push(word);
      return { text: word, fill: answers.length - 1, header };
    }
    return { text: cleanTableFillCell(raw), fill: null, header };
  }));

  return {
    columns: hasHeads ? Array.from({ length: width }, (_item, column) => head[column] ?? "") : [],
    rowHeaders,
    rows,
    answers,
  };
}

/** Two words are the same word when they read the same, whatever their case. */
function sameTableFillWord(a: string, b: string): boolean {
  return a.replace(/\s+/g, " ").trim().toLocaleLowerCase() === b.replace(/\s+/g, " ").trim().toLocaleLowerCase();
}

/**
 * The game as the players draw it. `text` is the table in the language of the
 * game; `extra` the words that fit no cell, a line each. The bank holds a word
 * for every cell to fill and the extra ones (none that is a cell's word, none
 * twice, two at most), mixed so that the words never stand in the cells'
 * order. Fewer than two cells to fill are no game.
 */
export function normalizeTableFillConfig(config: Record<string, unknown>): TableFillConfig {
  const parsed = parseTableFill(config.text);
  const playable = parsed.answers.length >= 2;
  const answers = playable ? parsed.answers : [];

  const extra: string[] = [];
  for (const word of readTextGapsExtra(config.extra)) {
    if (extra.length >= TABLE_FILL_EXTRA_MAX) break;
    if (answers.some((answer) => sameTableFillWord(answer, word)) || extra.some((other) => sameTableFillWord(other, word))) continue;
    extra.push(word);
  }

  const own = answers.map((text, index) => ({ id: `word_${index + 1}`, text }));
  const all: TableFillChip[] = answers.length > 0 ? [...own, ...extra.map((text, index) => ({ id: `extra_${index + 1}`, text }))] : [];
  const inOrder = (chips: TableFillChip[]) => own.length > 1 && own.every((chip, index) => sameTableFillWord(chips[index].text, chip.text));
  let bank = shuffle(all);
  for (let attempt = 0; attempt < 12 && inOrder(bank); attempt += 1) {
    bank = shuffle(all);
  }
  if (inOrder(bank)) {
    bank = [...all.slice(1), ...all.slice(0, 1)];
  }

  const bg = normalizeBackground(config);

  return {
    columns: playable ? parsed.columns : [],
    rowHeaders: playable && parsed.rowHeaders,
    rows: playable ? parsed.rows : [],
    answers,
    bank,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/** The chip a cell to fill holds, or null while it is empty. `placed` are the child's moves, in order. */
export function tableFillCellChip(placed: readonly TableFillMove[], cell: number): string | null {
  return placed.find((move) => move.cell === cell)?.chip ?? null;
}

export type TableFillTapResult =
  /** The word is in a cell already or not the game's, or the cell is no cell to fill or is filled. */
  | { type: "ignored" }
  /** The cell's word: it goes in; `complete` when that was the last cell. */
  | { type: "place"; cell: number; complete: boolean }
  /** Not the cell's word: a mistake. */
  | { type: "wrong"; cell: number };

/**
 * What putting the bank's word `chipId` in the cell to fill `cell` does: the
 * whole play rule, so both players follow it tap for tap. The cells are filled
 * in any order; any word that reads as the cell's is right, so two cells of one
 * word take either chip. `placed` are the moves so far.
 */
export function resolveTableFillTap(
  config: Pick<TableFillConfig, "answers" | "bank">,
  placed: readonly TableFillMove[],
  chipId: string,
  cell: number,
): TableFillTapResult {
  const chip = config.bank.find((item) => item.id === chipId);
  if (!chip || cell < 0 || cell >= config.answers.length
    || placed.some((move) => move.chip === chipId || move.cell === cell)) {
    return { type: "ignored" };
  }

  if (!sameTableFillWord(chip.text, config.answers[cell])) {
    return { type: "wrong", cell };
  }

  const filled = new Set(placed.map((move) => move.cell));
  filled.add(cell);
  return { type: "place", cell, complete: config.answers.every((_answer, index) => filled.has(index)) };
}

/** Proportions of the table and its bank. Shares in lines are of a line of the cells' writing. */
export const TABLE_FILL_LAYOUT = {
  /** A line of the cells' writing is never taller than this, in px. */
  maxLine: 34,
  /** The headers are written this many times smaller than the cells. */
  headScale: 0.84,
  /** A cell's air round its writing, in lines; a cell of two lines sets the second this far under the first. */
  cellPadX: 0.42,
  cellPadY: 0.26,
  lineStep: 0.92,
  /** A row of cells is never lower than `minRow` px (a small finger hits a cell), else `leastRow` on a stage too short. */
  minRow: 36,
  leastRow: 20,
  /** A line of the cells' writing lower than this, in px, is hard to read: the rows and the bank's words get lower first. */
  readLine: 16,
  /** The sheet the table is drawn on: its air round the cells, in lines. */
  sheetPad: 0.32,
  /** Between the sheet and the bank, in lines, never under `minGap` px. */
  bankGap: 0.6,
  minGap: 8,
  /** A word of the bank: never lower than `minChip` px, else this many lines; `leastChip` on a stage too short. */
  minChip: 44,
  chipHeight: 1.8,
  leastChip: 24,
  /** A word of the bank: its air at either end, and between two words, in lines; never under `minChipGap` px apart. */
  chipPadX: 0.45,
  chipGap: 0.35,
  minChipGap: 6,
  /** The bank goes beside the table only when its writing comes out this many times bigger there (owner: under first). */
  besideGain: 1.1,
} as const;

/** A cell's writing as it is drawn: a line of DrawnText in its box. */
export type TableFillText = { text: string; rect: BoardRect };

export type TableFillLayout = {
  /** The height of a line of the cells' writing, and of the headers': DrawnText draws at these. */
  line: number;
  headLine: number;
  /** The sheet the table is drawn on. */
  sheet: BoardRect;
  /** The columns' headers, by column: their box and writing (none where a header is empty or the table has none). */
  heads: Array<{ column: number; rect: BoardRect; lines: TableFillText[] }>;
  /** Every cell of the rows, row by row: its box and its writing — for a cell to fill, where its word stands once it is in. */
  cells: Array<{ row: number; column: number; fill: number | null; header: boolean; rect: BoardRect; lines: TableFillText[] }>;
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
export function layoutTableFill(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TableFillConfig, "columns" | "rowHeaders" | "rows" | "bank">,
  insets: SceneInsets = {},
): TableFillLayout | null {
  const L = TABLE_FILL_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const width = config.rows[0]?.length ?? 0;

  if (usableWidth <= 0 || usableHeight <= 0 || config.rows.length === 0 || width === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const heads = config.columns.length === width ? config.columns : [];
  const twoLines = (text: string) => breakTextLines(text, 2);
  const wordsOf = (text: string) => text.split(" ").filter(Boolean).length;
  // A column may set its cells of more than one word in two lines.
  const breakable = Array.from({ length: width }, (_item, column) =>
    [heads[column] ?? "", ...config.rows.map((cells) => cells[column].text)].some((text) => wordsOf(text) > 1));
  const linesOf = (text: string, broken: boolean) => (text === "" ? [] : broken ? twoLines(text) : [text]);
  const unitsOf = (lines: string[]) => Math.max(0, ...lines.map((text) => textLineUnits(text)));
  const chipUnits = config.bank.map((chip) => textLineUnits(chip.text) + L.chipPadX * 2);

  // Everything at a line of `line` px, the columns broken as `broken` says, rows and chips at least as given.
  const place = (line: number, broken: boolean[], beside: boolean, minRow: number, minChip: number): TableFillLayout | null => {
    const headLine = line * L.headScale;
    const padX = L.cellPadX * line;
    const padY = L.cellPadY * line;
    const headTexts = heads.map((text, column) => linesOf(text, broken[column]));
    const cellTexts = config.rows.map((cells) => cells.map((cell, column) => linesOf(cell.text, broken[column])));
    const columnWidths = Array.from({ length: width }, (_item, column) => Math.max(
      unitsOf(headTexts[column] ?? []) * headLine,
      ...cellTexts.map((texts, row) => unitsOf(texts[column]) * (config.rows[row][column].header ? headLine : line)),
      line,
    ) + padX * 2);
    const stack = (count: number, size: number) => (count > 0 ? size + (count - 1) * size * L.lineStep : 0);
    const headRows = headTexts.length > 0 ? Math.max(1, ...headTexts.map((texts) => texts.length)) : 0;
    const bodyLines = Math.max(1, ...cellTexts.flatMap((texts) => texts.map((lines) => lines.length)));
    const headHeight = headRows > 0 ? stack(headRows, headLine) + padY * 2 : 0;
    const rowHeight = Math.max(minRow, stack(bodyLines, line) + padY * 2);
    const sheetPad = L.sheetPad * line;
    const tableWidth = columnWidths.reduce((sum, size) => sum + size, 0);
    const tableHeight = headHeight + rowHeight * config.rows.length;
    const sheetWidth = tableWidth + sheetPad * 2;
    const sheetHeight = tableHeight + sheetPad * 2;

    const chipHeight = Math.max(minChip, L.chipHeight * line);
    const chipGap = Math.max(L.minChipGap, L.chipGap * line);
    const chipWidths = chipUnits.map((units) => units * line);
    const between = config.bank.length > 0 ? Math.max(L.minGap, L.bankGap * line) : 0;

    // The bank's rows under the table, or its columns beside it: indexes of the bank, a row or a column each.
    let groups: number[][] = [];
    let bankWidth = 0;
    let bankHeight = 0;
    if (!beside) {
      if (chipWidths.some((chipWidth) => chipWidth > area.width + 1e-6)) return null;
      let rowWidth = 0;
      chipWidths.forEach((chipWidth, index) => {
        const current = groups[groups.length - 1];
        if (current && rowWidth + chipGap + chipWidth <= area.width + 1e-6) {
          current.push(index);
          rowWidth += chipGap + chipWidth;
        } else {
          groups.push([index]);
          rowWidth = chipWidth;
        }
      });
      bankHeight = groups.length > 0 ? groups.length * chipHeight + (groups.length - 1) * chipGap : 0;
      if (sheetWidth > area.width + 1e-6 || sheetHeight + between + bankHeight > area.height + 1e-6) return null;
    } else {
      const perColumn = Math.max(1, Math.floor((area.height + chipGap) / (chipHeight + chipGap)));
      const count = Math.ceil(config.bank.length / perColumn);
      if (count > 2) return null;
      const each = Math.ceil(config.bank.length / Math.max(count, 1));
      groups = Array.from({ length: count }, (_item, column) =>
        config.bank.map((_chip, index) => index).slice(column * each, (column + 1) * each));
      const widths = groups.map((indexes) => Math.max(...indexes.map((index) => chipWidths[index])));
      bankWidth = widths.reduce((sum, size) => sum + size, 0) + Math.max(0, widths.length - 1) * chipGap;
      bankHeight = each * chipHeight + (each - 1) * chipGap;
      if (sheetWidth + between + bankWidth > area.width + 1e-6 || Math.max(sheetHeight, bankHeight) > area.height + 1e-6) return null;
    }

    const totalWidth = beside ? sheetWidth + between + bankWidth : Math.max(sheetWidth, ...groups.map((indexes) =>
      indexes.reduce((sum, index, at) => sum + chipWidths[index] + (at > 0 ? chipGap : 0), 0)));
    const totalHeight = beside ? Math.max(sheetHeight, bankHeight) : sheetHeight + between + bankHeight;
    const top = area.top + (area.height - totalHeight) * 0.45;
    const groupLeft = area.left + (area.width - totalWidth) / 2;
    const sheet: BoardRect = {
      left: beside ? groupLeft : area.left + (area.width - sheetWidth) / 2,
      top: beside ? top + (totalHeight - sheetHeight) / 2 : top,
      width: sheetWidth,
      height: sheetHeight,
    };

    // A cell's lines, set in its middle.
    const setLines = (texts: string[], rect: BoardRect, size: number): TableFillText[] => {
      const height = stack(texts.length, size);
      return texts.map((text, index) => {
        const textWidth = textLineUnits(text) * size;
        return {
          text,
          rect: {
            left: rect.left + (rect.width - textWidth) / 2,
            top: rect.top + (rect.height - height) / 2 + index * size * L.lineStep,
            width: textWidth,
            height: size,
          },
        };
      });
    };
    const columnLefts = columnWidths.map((_size, column) =>
      sheet.left + sheetPad + columnWidths.slice(0, column).reduce((sum, size) => sum + size, 0));
    const headCells: TableFillLayout["heads"] = [];
    headTexts.forEach((texts, column) => {
      if (texts.length === 0) return;
      const rect = { left: columnLefts[column], top: sheet.top + sheetPad, width: columnWidths[column], height: headHeight };
      headCells.push({ column, rect, lines: setLines(texts, rect, headLine) });
    });
    const cells: TableFillLayout["cells"] = [];
    config.rows.forEach((row, rowIndex) => row.forEach((cell, column) => {
      const rect = {
        left: columnLefts[column],
        top: sheet.top + sheetPad + headHeight + rowIndex * rowHeight,
        width: columnWidths[column],
        height: rowHeight,
      };
      cells.push({
        row: rowIndex,
        column,
        fill: cell.fill,
        header: cell.header,
        rect,
        lines: setLines(cellTexts[rowIndex][column], rect, cell.header ? headLine : line),
      });
    }));

    const chips: BoardRect[] = [];
    if (!beside) {
      groups.forEach((indexes, rowIndex) => {
        const across = indexes.reduce((sum, index, at) => sum + chipWidths[index] + (at > 0 ? chipGap : 0), 0);
        let x = area.left + (area.width - across) / 2;
        const rowTop = sheet.top + sheetHeight + between + rowIndex * (chipHeight + chipGap);
        indexes.forEach((index) => {
          chips[index] = { left: x, top: rowTop, width: chipWidths[index], height: chipHeight };
          x += chipWidths[index] + chipGap;
        });
      });
    } else {
      let x = sheet.left + sheetWidth + between;
      groups.forEach((indexes) => {
        const columnWidth = Math.max(...indexes.map((index) => chipWidths[index]));
        const columnHeight = indexes.length * chipHeight + (indexes.length - 1) * chipGap;
        indexes.forEach((index, at) => {
          chips[index] = {
            left: x,
            top: top + (totalHeight - columnHeight) / 2 + at * (chipHeight + chipGap),
            width: columnWidth,
            height: chipHeight,
          };
        });
        x += columnWidth + chipGap;
      });
    }

    const boundsLeft = Math.min(sheet.left, ...chips.map((chip) => chip.left));
    const boundsRight = Math.max(sheet.left + sheet.width, ...chips.map((chip) => chip.left + chip.width));

    return {
      line,
      headLine,
      sheet,
      heads: headCells,
      cells,
      chips,
      bankBeside: beside,
      bounds: { left: boundsLeft, top, width: boundsRight - boundsLeft, height: totalHeight },
    };
  };

  // The biggest writing that fits, of every way to break the columns that may be.
  const choices = Array.from({ length: 2 ** breakable.filter(Boolean).length }, (_item, mask) => {
    let bit = 0;
    return breakable.map((can) => (can ? ((mask >> bit++) & 1) === 1 : false));
  });
  const search = (beside: boolean, minRow: number, minChip: number): TableFillLayout | null => {
    let best: TableFillLayout | null = null;
    for (const broken of choices) {
      let low = 0;
      let high: number = L.maxLine;
      for (let step = 0; step < 18; step++) {
        const middle = (low + high) / 2;
        if (place(middle, broken, beside, minRow, minChip)) low = middle; else high = middle;
      }
      const found = low > 1 ? place(low, broken, beside, minRow, minChip) : null;
      // Fewer lines broken win a tie: the choices start with none.
      if (found && (!best || found.line > best.line + 1e-3)) best = found;
    }
    return best;
  };
  const arrange = (minRow: number, minChip: number): TableFillLayout | null => {
    const under = search(false, minRow, minChip);
    const beside = config.bank.length > 0 ? search(true, minRow, minChip) : null;
    if (under && (!beside || beside.line < under.line * L.besideGain)) return under;
    return beside ?? under;
  };

  // A stage too short for rows and words a finger high takes them lower, step by step, until the writing reads:
  // on a phone 320 high the table kept its rows and wrote its words 2 px high (2026-12-20).
  const steps = 6;
  let best: TableFillLayout | null = null;
  for (let step = 0; step <= steps; step += 1) {
    const lower = (from: number, to: number) => from + ((to - from) * step) / steps;
    const found = arrange(lower(L.minRow, L.leastRow), lower(L.minChip, L.leastChip));
    if (found && (!best || found.line > best.line + 1e-3)) best = found;
    if (best && best.line >= L.readLine) break;
  }
  return best;
}

// --- crossword: words found by their meaning, crossing a key word -------------
//
// «შეავსე კროსვორდი» of the reading course «კითხვა და წერა», grade 4 (owner,
// 2026-12-04, on an interactive mock): the workbook's crosswords. Four to six
// words lie across, one a row, each crossing a key word that runs down one
// column — ღამურა, ფრედი, ფერია — whose cells are marked and show its letters
// pale (owner: the workbook's help, but typed like the rest). Each row asks for
// its word: by its meaning, a synonym, an antonym, the sense of an expression,
// the form asked. The child taps a row, any row in any order (owner), reads its
// question and types the word on the letter keys of word_dictation — the whole
// alphabet of its language (owner: spelt letter by letter, nothing given away),
// the arrow wiping the last letter. A full row is checked at once (owner): right,
// its letters turn green and the next row not yet solved is chosen; wrong, it
// costs a life and the row is wiped. Once every row is right the key word
// lights. The crossword arrives in the language the game is played in: the key
// word, and a row a line, the word before a `|` and its question after it, the
// letter that crosses the key word in square brackets when the word has it more
// than once:
//   [ღ]ამით | როდის ფხიზლობს ღამურა?
//   ბრმ[ა] | როგორ დაახასიათებდი ღამურას მხედველობას?
// Nothing is read aloud but the instruction; every letter and every question is
// drawn by DrawnText.

/** The key word has 4 to 6 letters, a word of a row 2 to 10 (the letter keys' cells), its question 10 words; a grid is 15 cells wide at most. */
export const CROSSWORD_KEY_LETTERS = { min: 4, max: 6 } as const;
export const CROSSWORD_WORD_LETTERS = { min: 2, max: 10 } as const;
export const CROSSWORD_QUESTION_WORDS_MAX = 10;
export const CROSSWORD_COLUMNS_MAX = 15;

/** The key that wipes the last letter typed; every other key types its letter. */
export const CROSSWORD_ERASE = "erase";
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
export type CrosswordSourceRow = { letters: string[]; marked: number | null; question: string };

/**
 * The rows as written, a row a line: the word, a `|`, its question. The word is
 * read in small letters, every character that is no letter of the three
 * alphabets dropped; the first letter in square brackets is `marked`, the one
 * the author says crosses the key word. A line with no `|` is a word with no
 * question.
 */
export function parseCrosswordRows(source: unknown): CrosswordSourceRow[] {
  const known = Object.values(LETTER_ALPHABETS).join("");
  return (extractText(source) ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const bar = line.indexOf("|");
    const word = bar >= 0 ? line.slice(0, bar) : line;
    const question = bar >= 0 ? line.slice(bar + 1).replace(/\s+/g, " ").trim() : "";
    const letters: string[] = [];
    let marked: number | null = null;
    let inside = false;
    for (const char of [...word.toLowerCase()]) {
      if (char === "[") {
        inside = true;
      } else if (char === "]") {
        inside = false;
      } else if (known.includes(char)) {
        if (inside && marked === null) marked = letters.length;
        letters.push(char);
      }
    }
    return { letters, marked, question };
  });
}

/**
 * Which letter of a row's word crosses the key word, whose letter for the row
 * is `keyLetter`: the bracketed one when it is that letter, else the word's
 * only such letter — or, for a word that has it more than once and no
 * bracket, its first (the Check refuses that). -1: the word does not cross.
 */
export function crosswordCrossing(row: Pick<CrosswordSourceRow, "letters" | "marked">, keyLetter: string): number {
  if (row.marked !== null) {
    return row.letters[row.marked] === keyLetter ? row.marked : -1;
  }
  return row.letters.indexOf(keyLetter);
}

/**
 * The game as the players draw it. `key` is the key word and `rows` the rows,
 * a line each, in the language of the game. A row for every letter of the key
 * word, each crossing it: else there is no game (the Check refuses it). The
 * keys are the whole alphabet of the key word's language.
 */
export function normalizeCrosswordConfig(config: Record<string, unknown>): CrosswordConfig {
  const known = Object.values(LETTER_ALPHABETS).join("");
  const key = [...(extractText(config.key) ?? "").toLowerCase()].filter((char) => known.includes(char));
  const source = parseCrosswordRows(config.rows);
  const crossings = source.map((row, index) => crosswordCrossing(row, key[index] ?? ""));
  const playable = key.length >= 2 && source.length === key.length
    && crossings.every((cross) => cross >= 0) && source.every((row) => row.letters.length >= CROSSWORD_WORD_LETTERS.min);
  const keyColumn = playable ? Math.max(...crossings) : 0;
  const rows: CrosswordRow[] = playable
    ? source.map((row, index) => ({ letters: row.letters, cross: crossings[index], start: keyColumn - crossings[index], question: row.question }))
    : [];
  const columns = rows.length > 0 ? Math.max(...rows.map((row) => row.start + row.letters.length)) : 0;
  const alphabet = Object.values(LETTER_ALPHABETS).find((set) => key.length > 0 && set.includes(key[0])) ?? "";
  const bg = normalizeBackground(config);

  return {
    key: playable ? key : [],
    rows,
    columns,
    keyColumn,
    keys: rows.length > 0 ? [...alphabet] : [],
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/** What is typed in a row after a key: a letter fills its next cell while one is empty, the arrow wipes the last letter. */
export function pressCrosswordKey(entry: readonly string[], key: CrosswordKey, cells: number): string[] {
  if (key === CROSSWORD_ERASE) {
    return entry.slice(0, -1);
  }
  return entry.length < cells ? [...entry, key] : [...entry];
}

export type CrosswordEntryResult =
  /** A cell of the row is still empty: nothing to check yet. */
  | { type: "ignored" }
  | { type: "right" }
  /** `wrongAt` are the cells whose letter is not the word's: the row is wiped, a life lost. */
  | { type: "wrong"; wrongAt: number[] };

/** Whether what is typed in `row` is its word: asked as its last cell fills (owner: checked at once). */
export function resolveCrosswordEntry(
  config: Pick<CrosswordConfig, "rows">,
  row: number,
  entry: readonly string[],
): CrosswordEntryResult {
  const word = config.rows[row]?.letters;
  if (!word || entry.length < word.length) {
    return { type: "ignored" };
  }
  const wrongAt = word.map((letter, index) => (entry[index] === letter ? -1 : index)).filter((index) => index >= 0);
  return wrongAt.length === 0 ? { type: "right" } : { type: "wrong", wrongAt };
}

/** The row chosen after `from` is solved: the next not yet solved, going on from the first past the last; -1 when every row is. */
export function crosswordNextRow(solved: readonly boolean[], from: number): number {
  for (let step = 1; step <= solved.length; step += 1) {
    const row = (from + step) % solved.length;
    if (!solved[row]) return row;
  }
  return -1;
}

/** Proportions of the grid, the question and the keys. Shares in cells are of a cell's side, in lines of a line of the question. */
export const CROSSWORD_LAYOUT = {
  /** A cell's side, in px: never bigger than this; the search starts no smaller than `minCell`. */
  maxCell: 52,
  minCell: 10,
  /** The sheet under the grid: its air round the cells, in cells. */
  sheetPad: 0.3,
  /** A line of the question's writing: this many cells high, kept between `minLine` and `maxLine` px. */
  questionScale: 0.82,
  minLine: 18,
  maxLine: 30,
  /** A question takes this many lines at most, and a line of it this many of its heights at most. */
  questionLines: 4,
  questionMeasure: 18,
  /** The question's box: its air (in lines), the ring of the row's number (in lines) and the room after it. */
  questionPad: 0.42,
  badge: 1.2,
  badgeGap: 0.35,
  lineStep: 1.05,
  /** Between the question and the grid when it stands over it, in lines. */
  questionGap: 0.4,
  /** A key: this wide for its height, between `minKey` and `maxKey` px high (`leastKey` on a stage too short); the keys this far apart, in px. */
  keyAspect: 0.92,
  maxKey: 52,
  minKey: 34,
  leastKey: 28,
  keyGap: 6,
} as const;

export type CrosswordText = { text: string; rect: BoardRect };
export type CrosswordKeyRect = BoardRect & { key: CrosswordKey };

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
export function layoutCrossword(
  stageWidth: number,
  stageHeight: number,
  config: Pick<CrosswordConfig, "rows" | "columns" | "keys">,
  insets: SceneInsets = {},
  voice: { x: number; y: number } = { x: 0, y: 0 },
): CrosswordLayout | null {
  const L = CROSSWORD_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const rowsCount = config.rows.length;

  if (usableWidth <= 0 || usableHeight <= 0 || rowsCount === 0 || config.columns === 0 || config.keys.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const keys: CrosswordKey[] = [...config.keys, CROSSWORD_ERASE];
  const questions = config.rows.map((row) => row.question);
  // The speaker's corner: what stands below `cornerTop` starts at `clearLeft`.
  const hasVoice = voice.x > 0 && voice.y > 0;
  const clearLeft = hasVoice ? Math.max(area.left, voice.x + edge) : area.left;
  const cornerTop = hasVoice ? stageHeight - voice.y - edge : stageHeight;

  // Every question set in lines no wider than `width` at a line of `line` px: the fewest lines each takes.
  const setQuestions = (line: number, width: number): { lines: string[][]; widest: number } | null => {
    const lines: string[][] = [];
    let widest = 0;
    for (const question of questions) {
      let set: string[] | null = null;
      for (let count = 1; count <= L.questionLines && !set; count += 1) {
        const broken = breakTextLines(question, count);
        if (Math.max(0, ...broken.map((text) => textLineUnits(text))) * line <= width + 1e-6) set = broken;
      }
      if (!set) return null;
      lines.push(set);
      widest = Math.max(widest, ...set.map((text) => textLineUnits(text) * line));
    }
    return { lines, widest };
  };

  type Box = { width: number; height: number; line: number; lines: string[][] };
  // The question's box at a cell of `cell` px, no wider than `room`.
  const questionBox = (cell: number, room: number): Box | null => {
    const line = Math.min(L.maxLine, Math.max(L.minLine, cell * L.questionScale));
    const around = line * (L.questionPad * 2 + L.badge + L.badgeGap);
    const textRoom = Math.min(room - around, line * L.questionMeasure);
    if (textRoom < line * 3) return null;
    const set = setQuestions(line, textRoom);
    if (!set) return null;
    const most = Math.max(1, ...set.lines.map((lines) => lines.length));
    const textHeight = line + (most - 1) * line * L.lineStep;
    return {
      width: set.widest + around,
      height: Math.max(textHeight, line * L.badge) + line * L.questionPad * 2,
      line,
      lines: set.lines,
    };
  };

  const gridOf = (cell: number) => {
    const pad = cell * L.sheetPad;
    return { width: config.columns * cell + pad * 2, height: rowsCount * cell + pad * 2, pad };
  };

  type Fit = { cell: number; box: Box; beside: boolean };
  // The biggest cell at which the grid and the question fit `region`, the question beside the grid or over it.
  const biggest = (region: { width: number; height: number }, mayBeside: boolean): Fit | null => {
    const fits = (cell: number, beside: boolean): Fit | null => {
      const grid = gridOf(cell);
      if (beside) {
        if (grid.height > region.height + 1e-6) return null;
        const box = questionBox(cell, region.width - grid.width - gap);
        return box && box.height <= region.height + 1e-6 ? { cell, box, beside } : null;
      }
      if (grid.width > region.width + 1e-6) return null;
      const box = questionBox(cell, region.width);
      return box && box.height + box.line * L.questionGap + grid.height <= region.height + 1e-6 ? { cell, box, beside } : null;
    };
    let best: Fit | null = null;
    for (const beside of mayBeside ? [true, false] : [false]) {
      let low = 0;
      let high: number = L.maxCell;
      for (let step = 0; step < 20; step += 1) {
        const middle = (low + high) / 2;
        if (fits(middle, beside)) low = middle; else high = middle;
      }
      const found = low >= L.minCell ? fits(low, beside) : null;
      if (found && (!best || found.cell > best.cell + 1e-3)) best = found;
    }
    return best;
  };

  type Plan = Fit & { keysBeside: boolean; columns: number; rows: number; key: number; region: BoardRect };
  const plans = (minKey: number): Plan[] => {
    const found: Plan[] = [];
    // The keys in rows across the bottom.
    // The keys in rows across the bottom, clear of the speaker; the grid over them across the whole width unless it reaches as low.
    const keysWidth = area.left + area.width - clearLeft;
    for (let rows = 2; rows <= 4; rows += 1) {
      const columns = Math.ceil(keys.length / rows);
      const key = Math.min(L.maxKey, (keysWidth - L.keyGap * (columns - 1)) / columns / L.keyAspect);
      if (key < minKey) continue;
      const height = rows * key + (rows - 1) * L.keyGap;
      const bottom = area.top + area.height - height - gap;
      const left = bottom > cornerTop ? clearLeft : area.left;
      const region: BoardRect = { left, top: area.top, width: area.left + area.width - left, height: bottom - area.top };
      const fit = region.height > 0 ? biggest(region, true) : null;
      if (fit) found.push({ ...fit, keysBeside: false, columns, rows, key, region });
    }
    // The keys as a block at the right; the grid at the left, clear of the speaker's strip or above its corner.
    for (let columns = 4; columns <= 9; columns += 1) {
      const rows = Math.ceil(keys.length / columns);
      const key = Math.min(L.maxKey, (area.height - L.keyGap * (rows - 1)) / rows);
      if (key < minKey) continue;
      const width = columns * key * L.keyAspect + (columns - 1) * L.keyGap;
      const right = area.left + area.width - width - gap;
      const regions: BoardRect[] = [{ left: clearLeft, top: area.top, width: right - clearLeft, height: area.height }];
      if (hasVoice) regions.push({ left: area.left, top: area.top, width: right - area.left, height: Math.min(area.height, cornerTop - area.top) });
      for (const region of regions) {
        const fit = region.width > 0 && region.height > 0 ? biggest(region, false) : null;
        if (fit) found.push({ ...fit, keysBeside: true, columns, rows, key, region });
      }
    }
    return found;
  };

  // The biggest cells win; of two as big, the bigger keys.
  const choose = (found: Plan[]) => found.reduce<Plan | null>((best, plan) =>
    (!best || plan.cell > best.cell + 0.5 || (Math.abs(plan.cell - best.cell) <= 0.5 && plan.key > best.key + 1e-6) ? plan : best), null);
  const plan = choose(plans(L.minKey)) ?? choose(plans(L.leastKey));
  if (!plan) {
    return null;
  }

  const cell = plan.cell;
  const grid = gridOf(cell);
  const box = plan.box;
  const region = plan.region;
  let sheet: BoardRect;
  let question: BoardRect;
  if (plan.beside) {
    const total = grid.width + gap + box.width;
    const left = region.left + (region.width - total) / 2;
    sheet = { left, top: region.top + (region.height - grid.height) * 0.45, width: grid.width, height: grid.height };
    question = { left: left + grid.width + gap, top: region.top + (region.height - box.height) * 0.45, width: box.width, height: box.height };
  } else {
    const between = box.line * L.questionGap;
    const total = box.height + between + grid.height;
    const top = region.top + (region.height - total) * 0.45;
    question = { left: region.left + (region.width - box.width) / 2, top, width: box.width, height: box.height };
    sheet = { left: region.left + (region.width - grid.width) / 2, top: top + box.height + between, width: grid.width, height: grid.height };
  }

  const cells = config.rows.map((row, index) => row.letters.map((_letter, at): BoardRect => ({
    left: sheet.left + grid.pad + (row.start + at) * cell,
    top: sheet.top + grid.pad + index * cell,
    width: cell,
    height: cell,
  })));
  const rowBands = config.rows.map((_row, index): BoardRect => {
    const top = index === 0 ? sheet.top : sheet.top + grid.pad + index * cell;
    const bottom = index === rowsCount - 1 ? sheet.top + sheet.height : sheet.top + grid.pad + (index + 1) * cell;
    return { left: sheet.left, top, width: sheet.width, height: bottom - top };
  });

  const line = box.line;
  const pad = line * L.questionPad;
  const badgeSize = line * L.badge;
  const badge: BoardRect = { left: question.left + pad, top: question.top + (question.height - badgeSize) / 2, width: badgeSize, height: badgeSize };
  const textLeft = badge.left + badgeSize + line * L.badgeGap;
  const questionTexts = box.lines.map((lines) => {
    const height = line + (lines.length - 1) * line * L.lineStep;
    const top = question.top + (question.height - height) / 2;
    return lines.map((text, index): CrosswordText => ({
      text,
      rect: { left: textLeft, top: top + index * line * L.lineStep, width: textLineUnits(text) * line, height: line },
    }));
  });

  const keyHeight = plan.key;
  const keyWidth = keyHeight * L.keyAspect;
  let placed: CrosswordKeyRect[];
  if (plan.keysBeside) {
    const blockWidth = plan.columns * keyWidth + (plan.columns - 1) * L.keyGap;
    const blockHeight = plan.rows * keyHeight + (plan.rows - 1) * L.keyGap;
    const left = area.left + area.width - blockWidth;
    const top = area.top + (area.height - blockHeight) / 2;
    placed = keys.map((name, index) => ({
      key: name,
      left: left + (index % plan.columns) * (keyWidth + L.keyGap),
      top: top + Math.floor(index / plan.columns) * (keyHeight + L.keyGap),
      width: keyWidth,
      height: keyHeight,
    }));
  } else {
    const top = area.top + area.height - (plan.rows * keyHeight + (plan.rows - 1) * L.keyGap);
    placed = keys.map((name, index) => {
      const row = Math.floor(index / plan.columns);
      // The last row may hold fewer keys: it is centred like the others.
      const inRow = Math.min(plan.columns, keys.length - row * plan.columns);
      const rowWidth = inRow * keyWidth + L.keyGap * (inRow - 1);
      const across = area.left + area.width - clearLeft;
      return {
        key: name,
        left: clearLeft + (across - rowWidth) / 2 + (index - row * plan.columns) * (keyWidth + L.keyGap),
        top: top + row * (keyHeight + L.keyGap),
        width: keyWidth,
        height: keyHeight,
      };
    });
  }

  return {
    cell,
    sheet,
    cells,
    rowBands,
    question,
    badge,
    questionLine: line,
    questions: questionTexts,
    questionBeside: plan.beside,
    keys: placed,
    keysBeside: plan.keysBeside,
  };
}

// --- word_form: a word written in the form its sentence needs -----------------
//
// «ჩაწერე სწორი ფორმით» of the reading course «კითხვა და წერა», grade 4 (owner,
// 2026-12-04, on an interactive mock): the workbook's «ფრჩხილებში მოცემული
// სიტყვა ჩასვი მართებულად». Two to four sentences come one at a time (owner),
// each with a gap and, in a tag over the gap (owner), a word in its base form —
// «ჩემი», «ურემი», «ვლაპარაკობ», «მეგობარი» — and the child types the form the
// sentence needs on the letter keys of the whole alphabet: the noun's case, the
// verb's person or tense, a pronoun agreeing with its noun, the vocative. The
// gap is one width in every sentence of the game, as wide as its longest form
// and a little more (owner: its width tells nothing — ირემმა and ირემს would
// differ by a cell), the letters stand in it as they are typed, and the tick
// checks the form (owner). Right, the word stands green in its sentence and the
// next sentence comes in its place; wrong, its letters red, a life, the gap
// wiped. The sentences arrive in the language the game is played in, a line
// each: the sentence written whole with its form in square brackets, a `|`, the
// word as the brackets give it:
//   გზაზე [ურემმა] ჩამოიარა. | ურემი
//   [მეგობარო], ხვალ ჩემთან მოდი! | მეგობარი
// Nothing is read aloud but the instruction; every word is drawn by DrawnText.

/** Sentences a game has; letters of a form (the gap's letters); words of a sentence (the Check holds them). */
export const WORD_FORM_SENTENCES = { min: 2, max: 4 } as const;
export const WORD_FORM_LETTERS = { min: 2, max: 10 } as const;
export const WORD_FORM_SENTENCE_WORDS_MAX = 12;
/** Letters the gap takes past the game's longest form: a letter too many is the child's to type, and the tick's to find wrong. */
export const WORD_FORM_SPARE_LETTERS = 2;

/** What a key does: a letter, or wiping the last one, or the tick. */
export type WordFormKey = string;
export const WORD_FORM_ERASE = "erase";
export const WORD_FORM_ENTER = "enter";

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
export type WordFormSourceSentence = { pieces: TextGapsPiece[]; answers: string[]; base: string };

/**
 * The sentences as written, a line each: the sentence with its form in square
 * brackets, a `|`, the word in its base form — round brackets round it, as
 * the workbook writes it, are dropped. A line with no `|` has no base word.
 */
export function parseWordFormSentences(source: unknown): WordFormSourceSentence[] {
  const lines = Array.isArray(source) ? source.map((item) => extractText(item) ?? "") : (extractText(source) ?? "").split(/\r?\n/);
  return lines.map((line) => line.trim()).filter(Boolean).map((line) => {
    const bar = line.lastIndexOf("|");
    const sentence = bar >= 0 ? line.slice(0, bar) : line;
    const base = bar >= 0 ? line.slice(bar + 1).replace(/[()]/g, " ").replace(/\s+/g, " ").trim() : "";
    const parsed = parseTextGaps(sentence);
    return { pieces: parsed.pieces, answers: parsed.answers, base };
  });
}

/** Whether a word is letters of one alphabet alone — no space, no hyphen, no mark — and which alphabet. */
function wordFormAlphabet(word: string): string | null {
  const letters = [...word.toLowerCase()];
  if (letters.length === 0) return null;
  return Object.values(LETTER_ALPHABETS).find((set) => letters.every((char) => set.includes(char))) ?? null;
}

/**
 * The game as the players draw it. `sentences` arrive in the language of the
 * game, a line each (or a list). A sentence plays when it has one gap whose
 * form is one word of 2 to 10 letters and a base word, all its forms of one
 * alphabet — that of the first; the others are left out, and four at most are
 * kept (the Check refuses what is left out). The keys are that alphabet whole.
 */
export function normalizeWordFormConfig(config: Record<string, unknown>): WordFormConfig {
  let alphabet: string | null = null;
  const sentences: WordFormSentence[] = [];
  for (const source of parseWordFormSentences(config.sentences)) {
    if (sentences.length >= WORD_FORM_SENTENCES.max) break;
    const answer = source.answers.length === 1 ? source.answers[0] : "";
    const own = wordFormAlphabet(answer);
    const letters = [...answer.toLowerCase()];
    if (!own || !source.base || letters.length < WORD_FORM_LETTERS.min || letters.length > WORD_FORM_LETTERS.max) continue;
    if (alphabet !== null && own !== alphabet) continue;
    alphabet = own;
    sentences.push({ pieces: source.pieces, answer, letters, base: source.base });
  }

  const bg = normalizeBackground(config);
  const longest = Math.max(0, ...sentences.map((sentence) => sentence.letters.length));

  return {
    sentences,
    keys: alphabet ? [...alphabet] : [],
    slotLetters: sentences.length > 0 ? longest + WORD_FORM_SPARE_LETTERS : 0,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg].filter((uri): uri is string => Boolean(uri)),
  };
}

/**
 * What stands in the gap after a key: a letter goes after the last while the
 * gap takes one more (`slotLetters`), the arrow wipes the last letter. The
 * tick changes nothing here: see `resolveWordFormEntry`.
 */
export function pressWordFormKey(entry: readonly string[], key: WordFormKey, slotLetters: number): string[] {
  if (key === WORD_FORM_ENTER) {
    return [...entry];
  }
  if (key === WORD_FORM_ERASE) {
    return entry.slice(0, -1);
  }
  return entry.length < slotLetters ? [...entry, key] : [...entry];
}

export type WordFormEntryResult =
  /** Nothing typed yet: the tick does nothing. */
  | { type: "ignored" }
  | { type: "right" }
  /**
   * Not the form: a life, and the gap is wiped. `wrongAt` are the letters typed that are not the form's in their
   * place — a letter past its end among them; a form typed short has its own letters right and none of them red.
   */
  | { type: "wrong"; wrongAt: number[] };

/** Whether what stands in the gap of sentence `sentence` is its form: asked by the tick (owner). */
export function resolveWordFormEntry(
  config: Pick<WordFormConfig, "sentences">,
  sentence: number,
  entry: readonly string[],
): WordFormEntryResult {
  const letters = config.sentences[sentence]?.letters;
  if (!letters || entry.length === 0) {
    return { type: "ignored" };
  }
  if (entry.length === letters.length && entry.every((letter, index) => letter === letters[index])) {
    return { type: "right" };
  }
  const wrongAt = entry.map((letter, index) => (letter === letters[index] ? -1 : index)).filter((index) => index >= 0);
  return { type: "wrong", wrongAt };
}

/** Proportions of the sentence, its gap, the tag and the keys. Shares in lines are of a line of writing's height. */
export const WORD_FORM_LAYOUT = {
  /** A line of writing is never taller than this, in px: past it a sentence only breaks into more lines. */
  maxLine: 30,
  /** Writing this big, in px, reads well: past it a sentence set in fewer lines wins over bigger letters. */
  comfortLine: 24,
  /** Under this, in px, the keys give up their height first. */
  minLine: 14,
  /** A line of the sentence, in lines: room for the gap's plate. */
  lineSpacing: 1.34,
  /** The gap's plate: its height, the air at either end of its writing, and its room past the longest form, in lines. */
  gapHeight: 1.2,
  gapPad: 0.3,
  gapSpare: 0.9,
  /** The tag over the gap: its writing (in lines), its height and its air at either end (in lines), its tip and the room under it. */
  tagScale: 0.66,
  tagHeight: 1.02,
  tagPadX: 0.36,
  tagTip: 0.2,
  tagGap: 0.06,
  /** The sheet the sentence is written on: its air round the writing, in lines. */
  sheetPadX: 0.6,
  sheetPadY: 0.4,
  /** The dots over the sheet, a dot a sentence, in px: their size, the room between them and under them. */
  dot: 11,
  dotGap: 7,
  dotsBelow: 7,
  /** A key: this wide for its height, between `minKey` and `maxKey` px high (`leastKey` on a stage too short); the keys this far apart, in px. */
  keyAspect: 0.92,
  maxKey: 50,
  minKey: 34,
  leastKey: 28,
  keyGap: 6,
  /** Keys this high, in px, are a finger's whole: under the sheet they give up height past it for a sentence in fewer lines, never under it. */
  comfortKey: 42,
} as const;

export type WordFormText = { text: string; rect: BoardRect };
export type WordFormKeyRect = BoardRect & { key: WordFormKey };

export type WordFormSentenceLayout = {
  /** The sentence's writing, piece by piece in reading order, drawn by DrawnText at the layout's `line`. */
  texts: WordFormText[];
  /** The gap's plate: what is typed stands in it (`wordFormEntryRect`). */
  slot: BoardRect;
  /** The tag over the gap, the base word in it (drawn at `tagLine`), and the point under the gap its tip shows. */
  tag: BoardRect;
  tagText: WordFormText;
  tip: { x: number; y: number };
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
export function wordFormEntryRect(slot: BoardRect, line: number, text: string, centred = false): BoardRect {
  const pad = line * WORD_FORM_LAYOUT.gapPad;
  const units = Math.max(textLineUnits(text), 1e-6);
  const height = Math.min(line, (slot.width - pad * 2) / units, slot.height);
  const width = units * height;
  return {
    left: centred ? slot.left + (slot.width - width) / 2 : slot.left + pad,
    top: slot.top + (slot.height - height) / 2,
    width,
    height,
  };
}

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
export function layoutWordForm(
  stageWidth: number,
  stageHeight: number,
  config: Pick<WordFormConfig, "sentences" | "keys">,
  insets: SceneInsets = {},
  voice: { x: number; y: number } = { x: 0, y: 0 },
): WordFormLayout | null {
  const L = WORD_FORM_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const count = config.sentences.length;

  if (usableWidth <= 0 || usableHeight <= 0 || count === 0 || config.keys.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const keys: WordFormKey[] = [...config.keys, WORD_FORM_ERASE, WORD_FORM_ENTER];
  const hasVoice = voice.x > 0 && voice.y > 0;
  const clearLeft = hasVoice ? Math.max(area.left, voice.x + edge) : area.left;
  const cornerTop = hasVoice ? stageHeight - voice.y - edge : stageHeight;

  const space = textGapsSpaceUnits();
  const slotUnits = Math.max(...config.sentences.map((sentence) => textLineUnits(sentence.answer))) + L.gapPad * 2 + L.gapSpare;
  const partUnits = (part: TextGapsPart) => (part.type === "gap" ? slotUnits : textLineUnits(part.text));
  const pieceUnits = config.sentences.map((sentence) => sentence.pieces.map((piece) => piece.parts.reduce((sum, part) => sum + partUnits(part), 0)));
  const tagUnits = config.sentences.map((sentence) => textLineUnits(sentence.base) * L.tagScale + L.tagPadX * 2);
  const dotsHeight = L.dot + L.dotsBelow;
  const tagRoom = L.tagHeight + L.tagTip + L.tagGap;

  // Each sentence set in lines no wider than `room` (in lines of writing): the pieces of each line, and where the gap is.
  type Set = { lines: number[][]; gapLine: number; widths: number[]; width: number; height: number };
  const setSentence = (index: number, room: number): Set | null => {
    if (pieceUnits[index].some((units) => units > room + 1e-9) || tagUnits[index] > room + 1e-9) return null;
    const lines: number[][] = [];
    let width = 0;
    pieceUnits[index].forEach((units, piece) => {
      const current = lines[lines.length - 1];
      if (current && width + space + units <= room + 1e-9) {
        current.push(piece);
        width += space + units;
      } else {
        lines.push([piece]);
        width = units;
      }
    });
    const widths = lines.map((pieces) => pieces.reduce((sum, piece, at) => sum + pieceUnits[index][piece] + (at > 0 ? space : 0), 0));
    const gapLine = lines.findIndex((pieces) => pieces.some((piece) => config.sentences[index].pieces[piece].parts.some((part) => part.type === "gap")));
    return { lines, gapLine, widths, width: Math.max(...widths), height: lines.length * L.lineSpacing + tagRoom };
  };

  type Fit = { line: number; sets: Set[]; sheetWidth: number; sheetHeight: number; lines: number };
  // Every sentence at a line of `line` px in `region`; null when one does not fit.
  const fits = (line: number, region: BoardRect): Fit | null => {
    const room = region.width / line - L.sheetPadX * 2;
    if (room <= 0) return null;
    const sets: Set[] = [];
    for (let index = 0; index < count; index += 1) {
      const set = setSentence(index, room);
      if (!set) return null;
      sets.push(set);
    }
    const sheetWidth = (Math.max(...sets.map((set) => set.width)) + L.sheetPadX * 2) * line;
    const sheetHeight = (Math.max(...sets.map((set) => set.height)) + L.sheetPadY * 2) * line;
    if (sheetHeight + dotsHeight > region.height + 1e-6) return null;
    return { line, sets, sheetWidth, sheetHeight, lines: Math.max(...sets.map((set) => set.lines.length)) };
  };
  const biggest = (region: BoardRect): Fit | null => {
    if (region.width <= 0 || region.height <= 0) return null;
    const most = fits(L.maxLine, region);
    if (most) return most;
    let low = 0;
    let high: number = L.maxLine;
    for (let step = 0; step < 20; step += 1) {
      const middle = (low + high) / 2;
      if (fits(middle, region)) low = middle; else high = middle;
    }
    return low > 1 ? fits(low, region) : null;
  };

  type Plan = { fit: Fit; region: BoardRect; keysBeside: boolean; columns: number; rows: number; key: number };
  // A region at its biggest writing, and at the size that reads well where that sets the sentences in fewer lines.
  const fitsOf = (region: BoardRect): Fit[] => {
    const most = biggest(region);
    if (!most) return [];
    const comfortable = most.line > L.comfortLine + 0.5 ? fits(L.comfortLine, region) : null;
    return comfortable && comfortable.lines < most.lines ? [most, comfortable] : [most];
  };
  const plans = (minKey: number): Plan[] => {
    const found: Plan[] = [];
    // The keys in rows across the bottom, clear of the speaker; the sheet over them across the whole width unless it reaches as low.
    const keysWidth = area.left + area.width - clearLeft;
    for (let rows = 2; rows <= 4; rows += 1) {
      const columns = Math.ceil(keys.length / rows);
      const widest = Math.min(L.maxKey, (keysWidth - L.keyGap * (columns - 1)) / columns / L.keyAspect);
      // As wide as the row lets them, or lower, down to a finger's whole, to leave the sentence more height.
      const sizes = [widest];
      for (let lower = widest - 2; lower >= Math.max(minKey, L.comfortKey); lower -= 2) sizes.push(lower);
      for (const key of sizes) {
        if (key < minKey) continue;
        const height = rows * key + (rows - 1) * L.keyGap;
        const bottom = area.top + area.height - height - gap;
        const left = bottom > cornerTop ? clearLeft : area.left;
        const region: BoardRect = { left, top: area.top, width: area.left + area.width - left, height: bottom - area.top };
        fitsOf(region).forEach((fit) => found.push({ fit, region, keysBeside: false, columns, rows, key }));
      }
    }
    // The keys as a block at the right; the sheet at the left, clear of the speaker's strip or above its corner.
    for (let columns = 4; columns <= 9; columns += 1) {
      const rows = Math.ceil(keys.length / columns);
      const key = Math.min(L.maxKey, (area.height - L.keyGap * (rows - 1)) / rows);
      if (key < minKey) continue;
      const width = columns * key * L.keyAspect + (columns - 1) * L.keyGap;
      const right = area.left + area.width - width - gap;
      const regions: BoardRect[] = [{ left: clearLeft, top: area.top, width: right - clearLeft, height: area.height }];
      if (hasVoice) regions.push({ left: area.left, top: area.top, width: right - area.left, height: Math.min(area.height, cornerTop - area.top) });
      for (const region of regions) {
        fitsOf(region).forEach((fit) => found.push({ fit, region, keysBeside: true, columns, rows, key }));
      }
    }
    return found;
  };

  // The biggest writing wins up to a size that reads well; past it the fewer lines (a sentence read whole, not a
  // word a line), then the bigger keys up to a finger's whole, then the bigger keys, then the bigger writing.
  const better = (plan: Plan, best: Plan) => {
    const comfort = (fit: Fit) => Math.min(fit.line, L.comfortLine);
    if (Math.abs(comfort(plan.fit) - comfort(best.fit)) > 0.5) return comfort(plan.fit) > comfort(best.fit);
    if (plan.fit.lines !== best.fit.lines) return plan.fit.lines < best.fit.lines;
    const finger = (candidate: Plan) => Math.min(candidate.key, L.comfortKey);
    if (Math.abs(finger(plan) - finger(best)) > 0.5) return finger(plan) > finger(best);
    if (Math.abs(plan.key - best.key) > 0.5) return plan.key > best.key;
    return plan.fit.line > best.fit.line + 1e-6;
  };
  const choose = (found: Plan[]) => found.reduce<Plan | null>((best, plan) => (!best || better(plan, best) ? plan : best), null);
  let plan = choose(plans(L.minKey));
  if (!plan || plan.fit.line < L.minLine) {
    plan = choose(plans(L.leastKey)) ?? plan;
  }
  if (!plan) {
    return null;
  }

  const { fit, region } = plan;
  const line = fit.line;
  const tagLine = line * L.tagScale;
  const groupHeight = dotsHeight + fit.sheetHeight;
  const groupTop = region.top + (region.height - groupHeight) * 0.45;
  const sheet: BoardRect = {
    left: region.left + (region.width - fit.sheetWidth) / 2,
    top: groupTop + dotsHeight,
    width: fit.sheetWidth,
    height: fit.sheetHeight,
  };
  const dotsWidth = count * L.dot + (count - 1) * L.dotGap;
  const dots = config.sentences.map((_sentence, index): BoardRect => ({
    left: sheet.left + (sheet.width - dotsWidth) / 2 + index * (L.dot + L.dotGap),
    top: groupTop,
    width: L.dot,
    height: L.dot,
  }));

  const row = line * L.lineSpacing;
  const slotWidth = slotUnits * line;
  const slotHeight = L.gapHeight * line;
  const innerLeft = sheet.left + L.sheetPadX * line;
  const innerRight = sheet.left + sheet.width - L.sheetPadX * line;
  const sentences = config.sentences.map((sentence, index): WordFormSentenceLayout => {
    const set = fit.sets[index];
    const blockWidth = set.width * line;
    const blockHeight = set.height * line;
    const blockLeft = sheet.left + (sheet.width - blockWidth) / 2;
    let top = sheet.top + (sheet.height - blockHeight) / 2;
    const texts: WordFormText[] = [];
    let slot: BoardRect = { left: blockLeft, top, width: slotWidth, height: slotHeight };
    set.lines.forEach((pieces, lineIndex) => {
      // The tag stands over the gap: its line has the room for it above.
      if (lineIndex === set.gapLine) top += tagRoom * line;
      let x = blockLeft;
      pieces.forEach((pieceIndex, at) => {
        if (at > 0) x += space * line;
        for (const part of sentence.pieces[pieceIndex].parts) {
          if (part.type === "gap") {
            slot = { left: x, top: top + (row - slotHeight) / 2, width: slotWidth, height: slotHeight };
            x += slotWidth;
          } else {
            const width = textLineUnits(part.text) * line;
            texts.push({ text: part.text, rect: { left: x, top: top + (row - line) / 2, width, height: line } });
            x += width;
          }
        }
      });
      top += row;
    });

    // The tag over the gap, kept on the sheet; its tip points at the gap's middle.
    const tagWidth = tagUnits[index] * line;
    const tagLeft = Math.min(Math.max(slot.left + (slot.width - tagWidth) / 2, innerLeft), innerRight - tagWidth);
    const tagTop = slot.top - (L.tagGap + L.tagTip + L.tagHeight) * line;
    const tag: BoardRect = { left: tagLeft, top: tagTop, width: tagWidth, height: L.tagHeight * line };
    const baseWidth = textLineUnits(sentence.base) * tagLine;
    return {
      texts,
      slot,
      tag,
      tagText: {
        text: sentence.base,
        rect: { left: tag.left + (tag.width - baseWidth) / 2, top: tag.top + (tag.height - tagLine) / 2, width: baseWidth, height: tagLine },
      },
      tip: { x: Math.min(Math.max(slot.left + slot.width / 2, tag.left + line * 0.3), tag.left + tag.width - line * 0.3), y: slot.top - L.tagGap * line },
    };
  });

  const keyHeight = plan.key;
  const keyWidth = keyHeight * L.keyAspect;
  let placed: WordFormKeyRect[];
  if (plan.keysBeside) {
    const blockWidth = plan.columns * keyWidth + (plan.columns - 1) * L.keyGap;
    const blockHeight = plan.rows * keyHeight + (plan.rows - 1) * L.keyGap;
    const left = area.left + area.width - blockWidth;
    const top = area.top + (area.height - blockHeight) / 2;
    placed = keys.map((name, index) => ({
      key: name,
      left: left + (index % plan!.columns) * (keyWidth + L.keyGap),
      top: top + Math.floor(index / plan!.columns) * (keyHeight + L.keyGap),
      width: keyWidth,
      height: keyHeight,
    }));
  } else {
    const top = area.top + area.height - (plan.rows * keyHeight + (plan.rows - 1) * L.keyGap);
    const across = area.left + area.width - clearLeft;
    placed = keys.map((name, index) => {
      const rowIndex = Math.floor(index / plan!.columns);
      // The last row may hold fewer keys: it is centred like the others.
      const inRow = Math.min(plan!.columns, keys.length - rowIndex * plan!.columns);
      const rowWidth = inRow * keyWidth + L.keyGap * (inRow - 1);
      return {
        key: name,
        left: clearLeft + (across - rowWidth) / 2 + (index - rowIndex * plan!.columns) * (keyWidth + L.keyGap),
        top: top + rowIndex * (keyHeight + L.keyGap),
        width: keyWidth,
        height: keyHeight,
      };
    });
  }

  return { line, tagLine, sheet, sentences, dots, keys: placed, keysBeside: plan.keysBeside };
}

// --- Label diagram ----------------------------------------------------------
//
// A picture whose parts are named: a map, the parts of a plant, the animals
// of a farm. It lies whole on the stage like a sheet on a desk, with numbered
// pins on what is to be named — a point of the picture itself, or a picture
// the author stood on it — and the words that name them wait on cards beside
// it. The parts are asked one after another, left to right: the pin of the
// one asked pulses, and the child taps its name. A right card takes the pin's
// number and stays, so a legend grows as the game goes; a wrong one costs a
// life. It is the game of a child who reads, and its words arrive in the
// language it is played in.
//
// Unlike every scene game the picture is never cropped and nothing on it is
// moved: a pin on a map stands on its town or it stands for nothing.

export const LABEL_DIAGRAM_PARTS_MIN = 2;
/** More pins than this and their names do not fit a phone at a size a child reads. */
export const LABEL_DIAGRAM_PARTS_MAX = 6;
/** The most cards: the names of the parts and the ones that name nothing on the picture. */
export const LABEL_DIAGRAM_LABELS_MAX = 6;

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
  board: { width: number; height: number } | null;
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
export function normalizeLabelDiagramConfig(config: Record<string, unknown>): LabelDiagramConfig {
  const clampPercent = (value: number | null) => Math.max(0, Math.min(100, value ?? 0));
  const tidy = (value: unknown) => (extractText(value) ?? "").trim().replace(/\s+/g, " ");

  const placed = (Array.isArray(config.placements) ? config.placements : [])
    .map((raw) => {
      const record = asRecord(raw);
      if (!record) {
        return null;
      }
      const image = extractMediaUrl(record.image);
      const label = tidy(record.label) || null;
      const x = clampPercent(extractNumber(record.x));
      const y = clampPercent(extractNumber(record.y));
      const width = Math.min(100 - x, clampPercent(extractNumber(record.width)));
      const height = Math.min(100 - y, clampPercent(extractNumber(record.height)));
      // A point with no name is nothing at all: there is no picture to show for it.
      return width > 0 && height > 0 && (image || label) ? { image, x, y, width, height, label } : null;
    })
    .filter((part): part is NonNullable<typeof part> => Boolean(part));

  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);

  // Asked the way the picture runs: left to right across a map, top to bottom
  // down a plant — along whichever way the named parts are spread further.
  const middles = placed.map((part) => ({
    x: ((part.x + part.width / 2) / 100) * (boardWidth && boardWidth > 0 ? boardWidth : 100),
    y: ((part.y + part.height / 2) / 100) * (boardHeight && boardHeight > 0 ? boardHeight : 100),
  }));
  const namedIndexes = placed.map((part, index) => index).filter((index) => placed[index].label !== null);
  const spread = (axis: "x" | "y") =>
    namedIndexes.length > 0
      ? Math.max(...namedIndexes.map((index) => middles[index][axis])) - Math.min(...namedIndexes.map((index) => middles[index][axis]))
      : 0;
  const [first, second]: Array<"x" | "y"> = spread("y") > spread("x") ? ["y", "x"] : ["x", "y"];
  const named = namedIndexes
    .map((index) => ({ part: placed[index], index }))
    .sort(
      (a, b) =>
        middles[a.index][first] - middles[b.index][first] ||
        middles[a.index][second] - middles[b.index][second] ||
        a.index - b.index,
    )
    .slice(0, LABEL_DIAGRAM_PARTS_MAX);
  const numberOf = new Map(named.map(({ index }, turn) => [index, turn + 1]));

  const parts = placed
    .map((part, index): LabelDiagramPart => ({
      id: `part_${index + 1}`,
      ...part,
      label: numberOf.has(index) ? part.label : null,
      number: numberOf.get(index) ?? 0,
    }))
    // A point past the last one asked has neither a name nor a picture left.
    .filter((part) => part.image !== null || part.label !== null);
  const own = named.map(({ part }) => part.label as string);
  const extra = (Array.isArray(config.extra_labels) ? config.extra_labels : [])
    .map(tidy)
    .filter((text, index, all) => text !== "" && !own.includes(text) && all.indexOf(text) === index)
    .slice(0, Math.max(0, LABEL_DIAGRAM_LABELS_MAX - own.length));

  const bg = extractMediaUrl(config.bg_image);

  return {
    parts,
    order: named.map(({ index }) => `part_${index + 1}`),
    labels: shuffle([...own, ...extra].map((text, index) => ({ id: `label_${index + 1}`, text }))),
    board:
      parts.length > 0 && boardWidth && boardHeight && boardWidth > 0 && boardHeight > 0
        ? { width: boardWidth, height: boardHeight }
        : null,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set([bg, ...parts.map((part) => part.image)].filter((uri): uri is string => Boolean(uri)))],
  };
}

export type LabelDiagramTapResult =
  /** Every part is named already, the card is used, or the game does not have it. */
  | { type: "ignored" }
  /** The name of the part asked: the card is its; `complete` when that was the last part. */
  | { type: "right"; partId: string; complete: boolean }
  /** Not its name: a mistake. */
  | { type: "wrong"; partId: string };

/**
 * What a tap on a card does: the whole play rule, so both players follow it
 * tap for tap. `used` are the cards given to parts so far, in the order the
 * parts are asked — so the part asked now is `order[used.length]`. Any card of
 * the right word is right: a picture with two cows has two cards "cow", and
 * either names either.
 */
export function resolveLabelDiagramTap(
  config: Pick<LabelDiagramConfig, "parts" | "order" | "labels">,
  used: readonly string[],
  labelId: string,
): LabelDiagramTapResult {
  const partId = config.order[used.length];
  const part = config.parts.find((item) => item.id === partId);
  const label = config.labels.find((item) => item.id === labelId);

  if (!part || !label || used.includes(labelId)) {
    return { type: "ignored" };
  }

  if (label.text !== part.label) {
    return { type: "wrong", partId: part.id };
  }

  return { type: "right", partId: part.id, complete: used.length + 1 === config.order.length };
}

/** Proportions of the cards and the pins. Shares are of the height of a line of a card's writing. */
export const LABEL_DIAGRAM_LAYOUT = {
  /** A line of a name never grows past this, in px; under `minLine` a child no longer reads it. */
  maxLine: 40,
  minLine: 18,
  /** A name is broken into at most this many lines. */
  lines: 2,
  /** Around a card's writing. */
  cardPadX: 0.4,
  cardPadY: 0.24,
  /** The round place for the pin's number at the left of a card, and the room after it. */
  badge: 1.1,
  badgeGap: 0.3,
  /** In px: between cards. */
  cardGap: 8,
  /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
  sheetRim: 6,
  /** The most of the free width a column of cards takes, and of the free height a row of them. */
  columnShare: 0.4,
  rowShare: 0.36,
  /**
   * A pin on a picture: this share of the sheet's shorter side across, so every
   * pin of a sheet is one size whatever its picture. On a point: as big as the
   * point. Both between these sizes in px.
   */
  pinSheetShare: 0.15,
  minPin: 34,
  maxPin: 58,
  /**
   * A pin on a picture stands at its edge, not on it (owner, 2026-11-10: the
   * numbers covered the animals): this share of the pin lies over the picture's
   * box, the rest outside it, on whichever side or corner covers the least of
   * the other pictures and pins.
   */
  pinHold: 0.3,
} as const;

export type LabelDiagramLayout = {
  /** The picture, whole and never cropped: the players draw it with a rim of `sheetRim` round it. */
  sheet: BoardRect;
  /** Everything on the sheet in stage pixels, in `parts` order, exactly where the author put it. */
  parts: BoardRect[];
  /** A pin for every named part, in the order the parts are asked: on a point, or at the edge of a picture. */
  pins: Array<BoardRect & { partId: string; number: number }>;
  /** The cards stand in a column at the right of the sheet or in a row under it. */
  arrangement: "row" | "column";
  /** Around the cards. */
  tray: BoardRect;
  /** A card for every name, in `labels` order: its box, the place of its number and its writing line by line. */
  cards: Array<BoardRect & { id: string; badge: BoardRect; lines: TextLineBox[] }>;
};

/**
 * Where everything of a picture to name goes on its stage: the sheet and the
 * cards, two areas a gap apart, both inside the stage less `insets` and an
 * edge margin. The cards are tried four ways — a column at the right of the
 * sheet or a row under it, their names on one line or broken in two — each as
 * big as it goes, and the way is taken that keeps both the sheet and the
 * writing big, the writing first. Nothing on the sheet is ever moved.
 */
export function layoutLabelDiagram(
  stageWidth: number,
  stageHeight: number,
  config: Pick<LabelDiagramConfig, "parts" | "order" | "labels" | "board">,
  insets: SceneInsets = {},
): LabelDiagramLayout | null {
  const L = LABEL_DIAGRAM_LAYOUT;
  const board = config.board;
  const count = config.labels.length;

  if (!board || count === 0 || config.parts.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaLeft = (insets.left ?? 0) + edge;
  const areaTop = (insets.top ?? 0) + edge;
  const areaWidth = stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2;
  const areaHeight = stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2;

  if (areaWidth <= 0 || areaHeight <= 0) {
    return null;
  }

  const chrome = L.cardPadX * 2 + L.badge + L.badgeGap;
  const breaks = config.labels.some((label) => label.text.includes(" ")) ? [1, L.lines] : [1];
  const gaps = L.cardGap * (count - 1);

  let best: {
    score: number;
    arrangement: "row" | "column";
    line: number;
    texts: string[][];
    widths: number[];
    cardHeight: number;
    tray: { width: number; height: number };
    sheet: { width: number; height: number };
  } | null = null;

  for (const arrangement of ["column", "row"] as const) {
    for (const maxLines of breaks) {
      const texts = config.labels.map((label) => breakTextLines(label.text, maxLines));
      const rows = Math.max(...texts.map((lines) => lines.length), 1);
      // A card's width and height, in lines' heights.
      const unitsWide = texts.map((lines) => chrome + Math.max(...lines.map((text) => textLineUnits(text)), 0));
      const unitsHigh = rows + L.cardPadY * 2;
      const widest = Math.max(...unitsWide);

      const line = Math.min(
        L.maxLine,
        arrangement === "column"
          ? Math.min((areaWidth * L.columnShare) / widest, (areaHeight - gaps) / (count * unitsHigh))
          : Math.min((areaWidth - gaps) / unitsWide.reduce((sum, units) => sum + units, 0), (areaHeight * L.rowShare) / unitsHigh),
      );

      if (!(line > 1)) {
        continue;
      }

      const cardHeight = unitsHigh * line;
      // In a column every card is as wide as the widest, like the lines of a legend.
      const widths = unitsWide.map((units) => (arrangement === "column" ? widest : units) * line);
      const tray = arrangement === "column"
        ? { width: widths[0], height: count * cardHeight + gaps }
        : { width: widths.reduce((sum, width) => sum + width, 0) + gaps, height: cardHeight };
      const roomWidth = areaWidth - L.sheetRim * 2 - (arrangement === "column" ? tray.width + gap : 0);
      const roomHeight = areaHeight - L.sheetRim * 2 - (arrangement === "row" ? tray.height + gap : 0);

      if (roomWidth <= 0 || roomHeight <= 0) {
        continue;
      }

      const scale = Math.min(roomWidth / board.width, roomHeight / board.height);
      const sheet = { width: board.width * scale, height: board.height * scale };
      // A big sheet and big writing both count, the writing twice: a name a child
      // cannot read is no name. Writing under `minLine` is the last choice.
      const score = sheet.width * sheet.height * (line / L.maxLine) ** 2 * (line < L.minLine ? 0.25 : 1);

      if (!best || score > best.score * (1 + 1e-9)) {
        best = { score, arrangement, line, texts, widths, cardHeight, tray, sheet };
      }
    }
  }

  if (!best) {
    return null;
  }

  const { arrangement, line, texts, widths, cardHeight } = best;
  const framed = { width: best.sheet.width + L.sheetRim * 2, height: best.sheet.height + L.sheetRim * 2 };

  // The sheet and the cards, centred together in what the stage leaves free.
  const groupWidth = arrangement === "column" ? framed.width + gap + best.tray.width : Math.max(framed.width, best.tray.width);
  const groupHeight = arrangement === "row" ? framed.height + gap + best.tray.height : Math.max(framed.height, best.tray.height);
  const groupLeft = areaLeft + (areaWidth - groupWidth) / 2;
  const groupTop = areaTop + (areaHeight - groupHeight) / 2;

  const sheet: BoardRect = {
    left: (arrangement === "column" ? groupLeft : groupLeft + (groupWidth - framed.width) / 2) + L.sheetRim,
    top: (arrangement === "row" ? groupTop : groupTop + (groupHeight - framed.height) / 2) + L.sheetRim,
    width: best.sheet.width,
    height: best.sheet.height,
  };
  const tray: BoardRect = {
    left: arrangement === "column" ? groupLeft + framed.width + gap : groupLeft + (groupWidth - best.tray.width) / 2,
    top: arrangement === "row" ? groupTop + framed.height + gap : groupTop + (groupHeight - best.tray.height) / 2,
    width: best.tray.width,
    height: best.tray.height,
  };

  const badge = L.badge * line;
  let cursor = 0;
  const cards = config.labels.map((label, index) => {
    const left = tray.left + (arrangement === "column" ? 0 : cursor);
    const top = tray.top + (arrangement === "column" ? cursor : 0);
    cursor += (arrangement === "column" ? cardHeight : widths[index]) + L.cardGap;

    const textLeft = left + (L.cardPadX + L.badge + L.badgeGap) * line;
    const textTop = top + (cardHeight - texts[index].length * line) / 2;

    return {
      id: label.id,
      left,
      top,
      width: widths[index],
      height: cardHeight,
      badge: { left: left + L.cardPadX * line, top: top + (cardHeight - badge) / 2, width: badge, height: badge },
      lines: texts[index].map((text, row): TextLineBox => ({
        text,
        left: textLeft,
        top: textTop + row * line,
        width: textLineUnits(text) * line,
        height: line,
      })),
    };
  });

  const parts = config.parts.map((part): BoardRect => ({
    left: sheet.left + (part.x / 100) * sheet.width,
    top: sheet.top + (part.y / 100) * sheet.height,
    width: (part.width / 100) * sheet.width,
    height: (part.height / 100) * sheet.height,
  }));

  const area = (a: BoardRect, b: BoardRect) =>
    Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left))
    * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));
  // A pin never leaves the sheet.
  const onSheet = (left: number, top: number, size: number): BoardRect => ({
    left: Math.min(Math.max(left, sheet.left), sheet.left + sheet.width - size),
    top: Math.min(Math.max(top, sheet.top), sheet.top + sheet.height - size),
    width: size,
    height: size,
  });
  const pictureSize = Math.max(L.minPin, Math.min(L.maxPin, Math.min(sheet.width, sheet.height) * L.pinSheetShare));
  // A point is where its pin goes: those are placed first, the pictures' pins around them.
  const placed: BoardRect[] = [];
  const pinRects = new Map<string, BoardRect>();

  config.order.forEach((partId) => {
    const index = config.parts.findIndex((part) => part.id === partId);
    const rect = parts[index];
    if (rect && config.parts[index].image === null) {
      const size = Math.max(L.minPin, Math.min(L.maxPin, Math.min(rect.width, rect.height)));
      const pin = onSheet(rect.left + rect.width / 2 - size / 2, rect.top + rect.height / 2 - size / 2, size);
      pinRects.set(partId, pin);
      placed.push(pin);
    }
  });

  config.order.forEach((partId) => {
    const index = config.parts.findIndex((part) => part.id === partId);
    const rect = parts[index];
    if (!rect || config.parts[index].image === null) {
      return;
    }
    const size = pictureSize;
    const out = size * (1 - L.pinHold);
    const midX = rect.left + rect.width / 2 - size / 2;
    const midY = rect.top + rect.height / 2 - size / 2;
    const leftX = rect.left - out;
    const rightX = rect.left + rect.width - size + out;
    const topY = rect.top - out;
    const bottomY = rect.top + rect.height - size + out;
    // The corners first — a pin there hides least of an animal — then the sides; the first of two as good wins.
    const candidates: Array<[number, number]> = [
      [rightX, topY], [leftX, topY], [rightX, bottomY], [leftX, bottomY],
      [midX, topY], [rightX, midY], [leftX, midY], [midX, bottomY],
    ];
    const others = parts.filter((_, other) => other !== index && config.parts[other].image !== null);
    let best: { pin: BoardRect; cost: number } | null = null;

    for (const [x, y] of candidates) {
      const pin = onSheet(x, y, size);
      const cost = area(pin, rect)
        + others.reduce((sum, other) => sum + area(pin, other) * 1.5, 0)
        + placed.reduce((sum, other) => sum + area(pin, other) * 4, 0);
      if (!best || cost < best.cost - 1e-6) {
        best = { pin, cost };
      }
    }

    if (best) {
      pinRects.set(partId, best.pin);
      placed.push(best.pin);
    }
  });

  const pins = config.order
    .map((partId) => {
      const index = config.parts.findIndex((part) => part.id === partId);
      const pin = pinRects.get(partId);
      return pin ? { partId, number: config.parts[index].number, ...pin } : null;
    })
    .filter((pin): pin is NonNullable<typeof pin> => Boolean(pin));

  return { sheet, parts, pins, arrangement, tray, cards };
}

// --- Reading text -----------------------------------------------------------
//
// A short text the child reads, and questions about it asked one after
// another — the game of a child who reads a story and understands it. The
// text stays on the screen the whole game; each question has two or three
// answers in words and one of them is right. A right answer brings the next
// question; a wrong one is crossed out and costs a life. Everything written
// arrives in the language the game is played in: the server has chosen it.
// A poem keeps its lines and stanzas as the author wrote them (2026-12-04):
// the line, the rhyme at its end and the stanza are what grade 4 learns of it.

/**
 * A text in the lines its author set it in, for a text a child reads (a poem's
 * lines, a story's paragraphs): a line break starts a line, an empty line
 * between two starts a stanza (several are one), and the spaces of a line are
 * made one. A text with no line break is one line of words, as it always was.
 */
export function keepAuthorLines(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const READING_TEXT_QUESTIONS_MAX = 3;
export const READING_TEXT_ANSWERS_MIN = 2;
/** Beside a text, a fourth answer would not fit a phone at a size a child reads. */
export const READING_TEXT_ANSWERS_MAX = 3;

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
export function normalizeReadingTextConfig(
  game: AuthoredGame,
  config: Record<string, unknown>,
): ReadingTextConfig {
  const rawQuestions = Array.isArray(config.questions) ? config.questions : [];
  const questions = rawQuestions
    .map((raw, questionIndex): ReadingTextQuestion | null => {
      const record = asRecord(raw);
      if (!record) {
        return null;
      }

      const question = keepNumbersWhole((extractText(record.question) ?? extractText(record.text) ?? "").trim());
      const id = extractText(record.id) ?? `${game.id}-question-${questionIndex}`;
      const rawAnswers = Array.isArray(record.answers) ? record.answers : [];
      const answers = rawAnswers
        .map((answer, index): TextChoiceOption | null => {
          const item = asRecord(answer);
          const text = (item ? extractText(item.text) ?? extractText(item.label) : extractText(answer))?.trim();

          if (!text) {
            return null;
          }

          return {
            id: item ? extractText(item.id) ?? `${id}-answer-${index}` : `${id}-answer-${index}`,
            text: keepNumbersWhole(text),
            isCorrect: item ? extractBoolean(item.is_correct) ?? extractBoolean(item.correct) ?? false : false,
          };
        })
        .filter((answer): answer is TextChoiceOption => Boolean(answer));
      const right = answers.find((answer) => answer.isCorrect);

      if (question === "" || !right) {
        return null;
      }

      const kept = [right, ...answers.filter((answer) => !answer.isCorrect)].slice(0, READING_TEXT_ANSWERS_MAX);
      if (kept.length < READING_TEXT_ANSWERS_MIN) {
        return null;
      }

      return { id, question, answers: shuffle(kept), correctId: right.id };
    })
    .filter((question): question is ReadingTextQuestion => Boolean(question))
    .slice(0, READING_TEXT_QUESTIONS_MAX);
  const bg = normalizeBackground(config);

  return {
    // The author's lines kept, the spaces of each made one. That reads U+202F as a space too;
    // keepNumbersWhole puts it back, so a number is never split.
    text: keepNumbersWhole(keepAuthorLines(extractText(config.text) ?? extractText(config.passage) ?? "")),
    questions,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

export type ReadingTextTapResult =
  /** An answer already crossed out, one of another question, or a game already answered. */
  | { type: "ignored" }
  /** The right answer; `complete` when it was the last question. */
  | { type: "right"; complete: boolean }
  /** A wrong answer: it is crossed out, and a life is lost. */
  | { type: "wrong" };

/**
 * What a tap on an answer does: the whole play rule, so both players follow
 * it tap for tap. `step` is the question asked now (its index), `crossed` the
 * wrong answers of it tapped so far.
 */
export function resolveReadingTextTap(
  config: Pick<ReadingTextConfig, "questions">,
  step: number,
  crossed: readonly string[],
  answerId: string,
): ReadingTextTapResult {
  const question = config.questions[step];
  const answer = question?.answers.find((item) => item.id === answerId);

  if (!question || !answer || crossed.includes(answerId)) {
    return { type: "ignored" };
  }

  if (answer.id !== question.correctId) {
    return { type: "wrong" };
  }

  return { type: "right", complete: step >= config.questions.length - 1 };
}

/** Proportions of the text and of its questions. Paddings are shares of the line they surround. */
export const READING_TEXT_LAYOUT = {
  /** A line of the text never grows past this, in px. */
  maxPassageLine: 46,
  /** Around the text on its sheet. */
  passagePadX: 0.7,
  passagePadY: 0.5,
  /** The text's share of the width when the questions stand beside it, tried in turn. */
  sideShares: [0.46, 0.52, 0.58, 0.64],
  /** Its share of the height when they stand under it. */
  stackShares: [0.42, 0.5, 0.58],
  /** The question and its answers: a text game of its own, its lines kept near the text's. */
  question: { maxQuestionLine: 50, maxAnswerLine: 56, answerLines: 2, questionShare: 0.42 },
  /** The air before a stanza, in lines of the text. */
  stanzaGap: 0.5,
  /**
   * A text set in the author's lines keeps them whole — a poem's line and its rhyme —
   * unless breaking them writes everything at least this much bigger (1 / 0.8: a quarter).
   */
  wholeLines: 0.8,
} as const;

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

/** A line of a text as it is set: its words, whether a stanza starts with it, whether it goes on with the author's line before it. */
type PassageLine = { text: string; stanza: boolean; continued: boolean };

/**
 * A text's words set from the left into lines no wider than `units`, as a
 * book sets them. `advances` are the words' own widths in ems, measured once;
 * `breaks` say where the author starts a line (1) or a stanza (2) before a word.
 */
function wrapTextLines(words: readonly string[], advances: readonly number[], breaks: readonly number[], units: number): PassageLine[] {
  const space = textLineAdvance(" ");
  // The widest a line's letters may be, in ems: `textLineUnits` turned round.
  const room = units * TEXT_ART.lineHeight - TEXT_ART.pad * 2;
  const lines: PassageLine[] = [];
  let from = 0;
  let width = 0;
  const close = (to: number) => {
    lines.push({ text: words.slice(from, to).join(" "), stanza: lines.length > 0 && breaks[from] === 2, continued: lines.length > 0 && breaks[from] === 0 });
    from = to;
  };

  words.forEach((word, index) => {
    if (index > from && (breaks[index] > 0 || width + space + advances[index] > room)) {
      close(index);
      width = advances[index];
    } else {
      width += (index > from ? space : 0) + advances[index];
    }
  });

  if (from < words.length) {
    close(words.length);
  }
  return lines;
}

/**
 * A text set as big as it goes into `width` × `height`, with its paddings:
 * the biggest size at which its lines, filled from the left and starting
 * where the author starts one, are no more than the height holds — found by
 * halving. `whole`: no line of the author's may be broken. `wrapped` when one
 * of a text set in the author's lines is.
 */
function fitAuthorPassage(text: string, width: number, height: number, whole = false): { lines: PassageLine[]; size: number; wrapped: boolean } {
  const L = READING_TEXT_LAYOUT;
  const words: string[] = [];
  const breaks: number[] = [];
  text.split("\n").forEach((line, index, all) => {
    line.split(" ").filter(Boolean).forEach((word, at) => {
      words.push(word);
      breaks.push(at > 0 || words.length === 1 ? 0 : index > 0 && all[index - 1] === "" ? 2 : 1);
    });
  });
  const none = { lines: [], size: 0, wrapped: false };

  if (words.length === 0) {
    return none;
  }

  const authored = breaks.some((item) => item > 0);
  const advances = words.map((word) => textLineAdvance(word));
  const widest = Math.max(...words.map((word) => textLineUnits(word)));
  const set = (size: number) => wrapTextLines(words, advances, breaks, width / size - L.passagePadX * 2);
  const fits = (size: number) => {
    if (widest > width / size - L.passagePadX * 2) {
      return false;
    }
    const lines = set(size);
    const stanzas = lines.filter((line) => line.stanza).length;
    return (!whole || !lines.some((line) => line.continued))
      && (lines.length + stanzas * L.stanzaGap + L.passagePadY * 2) * size <= height;
  };
  const result = (size: number) => {
    const lines = set(size);
    return { lines, size, wrapped: authored && lines.some((line) => line.continued) };
  };

  if (fits(L.maxPassageLine)) {
    return result(L.maxPassageLine);
  }

  let low = 0;
  let high: number = L.maxPassageLine;
  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return low > 0 ? result(low) : none;
}

/** A text of one paragraph (a problem, a statement, a caption) set as big as it goes into `width` × `height`: `fitAuthorPassage` with no line of the author's. */
function fitPassage(text: string, width: number, height: number): { lines: string[]; size: number } {
  const passage = fitAuthorPassage(text.replace(/\n/g, " "), width, height);
  return { lines: passage.lines.map((line) => line.text), size: passage.size };
}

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
export function layoutReadingText(
  stageWidth: number,
  stageHeight: number,
  config: Pick<ReadingTextConfig, "text" | "questions">,
  insets: SceneInsets = {},
): ReadingTextLayout | null {
  const L = READING_TEXT_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.text === "" || config.questions.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaLeft = originX + edge;
  const areaTop = originY + edge;
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);

  type Candidate = { score: number; layout: ReadingTextLayout };
  let best: Candidate | null = null;

  const tryArrangement = (arrangement: "side" | "stack", share: number) => {
    const slot: BoardRect = arrangement === "side"
      ? { left: areaLeft, top: areaTop, width: areaWidth * share - gap / 2, height: areaHeight }
      : { left: areaLeft, top: areaTop, width: areaWidth, height: areaHeight * share - gap / 2 };
    const column: BoardRect = arrangement === "side"
      ? { left: slot.left + slot.width + gap, top: areaTop, width: areaWidth - slot.width - gap, height: areaHeight }
      : { left: areaLeft, top: slot.top + slot.height + gap, width: areaWidth, height: areaHeight - slot.height - gap };

    if (slot.width <= 0 || slot.height <= 0 || column.width <= 0 || column.height <= 0) {
      return;
    }

    // A text in the author's lines is tried with none of them broken too.
    const set = fitAuthorPassage(config.text, slot.width, slot.height);
    if (set.size <= 0) {
      return;
    }
    const whole = set.wrapped ? fitAuthorPassage(config.text, slot.width, slot.height, true) : null;
    const passages = whole && whole.size > 0 ? [set, whole] : [set];

    // The question's own layout, given exactly the column: its edge is ours.
    const columnInsets: SceneInsets = {
      left: column.left - edge,
      top: column.top - edge,
      right: stageWidth - (column.left + column.width) - edge,
      bottom: stageHeight - (column.top + column.height) - edge,
    };
    const steps: TextChoiceLayout[] = [];
    let asked = Infinity;
    for (const question of config.questions) {
      const step = layoutTextChoice(
        stageWidth,
        stageHeight,
        { question: question.question, questionImage: null, answers: question.answers },
        columnInsets,
        L.question,
      );
      if (!step) {
        return;
      }
      steps.push(step);
      asked = Math.min(asked, step.question[0]?.height ?? asked, ...step.cards.map((card) => card.lines[0]?.height ?? asked));
    }

    for (const passage of passages) {
      const smallest = Math.min(passage.size, asked);
      const stanzas = passage.lines.filter((line) => line.stanza).length;
      const textWidth = Math.max(...passage.lines.map((line) => textLineUnits(line.text))) * passage.size;
      const sheetWidth = Math.min(slot.width, textWidth + L.passagePadX * 2 * passage.size);
      const sheetHeight = Math.min(slot.height, (passage.lines.length + stanzas * L.stanzaGap + L.passagePadY * 2) * passage.size);
      // Beside the questions the sheet stands in the middle of its height; over them, at the top.
      const sheet: BoardRect = {
        left: slot.left + (slot.width - sheetWidth) / 2,
        top: slot.top + (arrangement === "side" ? (slot.height - sheetHeight) / 2 : slot.height - sheetHeight),
        width: sheetWidth,
        height: sheetHeight,
      };
      let gaps = 0;
      const lines = passage.lines.map((line, index): TextLineBox => {
        gaps += line.stanza ? L.stanzaGap : 0;
        const width = Math.min(textLineUnits(line.text) * passage.size, sheet.width - L.passagePadX * 2 * passage.size);
        // A text is read from the left: its lines start at one edge.
        return {
          text: line.text,
          left: sheet.left + L.passagePadX * passage.size,
          top: sheet.top + L.passagePadY * passage.size + (index + gaps) * passage.size,
          width,
          height: passage.size,
        };
      });

      // Of two as good, the questions beside the text: a phone on its side has the width.
      // Where every writing is at its biggest already, the text in fewer lines. A line of
      // the author's broken costs the whole layout a share, so it wins only by being bigger.
      const score = (smallest + (arrangement === "side" ? 0.25 : 0) - passage.lines.length * 1e-3) * (passage.wrapped ? L.wholeLines : 1);
      if (!best || score > best.score + 1e-9) {
        best = { score, layout: { sheet, lines, arrangement, steps } };
      }
    }
  };

  L.sideShares.forEach((share) => tryArrangement("side", share));
  L.stackShares.forEach((share) => tryArrangement("stack", share));

  return (best as Candidate | null)?.layout ?? null;
}

// --- Word problem -----------------------------------------------------------
//
// A problem told in words — "Nino had 12 apples and gave 5 to Gio. How many
// are left?" — and its answer typed on the pad of digits: the math of a child
// who reads. The problem stays on its sheet the whole game; the child types
// the number, which stands in the answer's place as it is typed, and presses
// the tick. A right number stays; a wrong one shakes, is wiped and costs a
// life. Nothing is offered to choose from, so nothing can be guessed. The
// words arrive in the language the game is played in: the server has chosen
// them, the unit after the answer ("apples", "lari") too.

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
export function normalizeWordProblemConfig(config: Record<string, unknown>): WordProblemConfig {
  const raw = extractNumber(config.answer);
  const answer = raw !== null && Number.isFinite(raw) ? Math.round(raw) : NaN;
  const valid = Number.isFinite(answer) && answer >= 0 && answer <= MATH_EQUATION_NUMBER_MAX;
  const bg = normalizeBackground(config);

  return {
    // Its long numbers as the answer is written: `396 425`, never broken over two lines.
    // Four digits written with a space (`5 000`) are joined too, so no number is split.
    text: keepNumbersWhole((extractText(config.text) ?? extractText(config.problem) ?? "").replace(/\s+/g, " ").trim()),
    answer: valid ? answer : -1,
    unit: (extractText(config.unit) ?? "").replace(/\s+/g, " ").trim(),
    maxDigits: Math.max(MATH_INPUT_DIGITS_MIN, valid ? String(answer).length : MATH_INPUT_DIGITS_MIN),
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

export type WordProblemEntryResult =
  /** Nothing is typed yet: the tick does nothing. */
  | { type: "ignored" }
  /** The number typed is the answer. */
  | { type: "right"; value: number }
  /** It is not: a mistake. */
  | { type: "wrong"; value: number };

/**
 * What the tick does with what is typed: the whole play rule, so both players
 * follow it tap for tap. What a key types is `pressMathInputKey`, as in the
 * typed math example.
 */
export function resolveWordProblemEntry(
  config: Pick<WordProblemConfig, "answer">,
  entry: string,
): WordProblemEntryResult {
  if (!/^[0-9]+$/.test(entry) || config.answer < 0) {
    return { type: "ignored" };
  }

  const value = Number(entry);
  return value === config.answer ? { type: "right", value } : { type: "wrong", value };
}

/** Proportions of a word problem. The pad's keys are the typed example's (`MATH_INPUT_LAYOUT`). */
export const WORD_PROBLEM_LAYOUT = {
  /** The problem's share of the width when the answer and the pad stand beside it, tried in turn. */
  sideShares: [0.48, 0.54, 0.6, 0.66],
  /** Its share of the height when they stand under it. */
  stackShares: [0.34, 0.42, 0.5],
  /** The answer's place: as tall as a key, within these, in px. */
  minAnswer: 40,
  maxAnswer: 84,
  /** The unit after the answer, as a share of the answer's height. */
  unitShare: 0.6,
  /** In px: between the answer's place and the unit, and between the answer's row and the pad. */
  unitGap: 10,
  rowGap: 14,
} as const;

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
  keys: Array<BoardRect & { key: MathInputKey }>;
};

/** The pad's keys, as big as `width` × `height` lets them be, in the grid that makes them biggest. */
function fitMathInputKeys(width: number, height: number): { columns: number; rows: number; keyWidth: number; keyHeight: number } {
  const L = MATH_INPUT_LAYOUT;
  let best: { columns: number; rows: number; keyWidth: number; keyHeight: number } | null = null;

  for (const [columns, rows] of L.grids) {
    const tall = Math.min((height - L.keyGap * (rows - 1)) / rows, L.maxKey);
    const keyWidth = Math.min((width - L.keyGap * (columns - 1)) / columns, tall * L.keyAspect);
    const keyHeight = Math.min(tall, keyWidth) > 0 ? Math.min(tall, keyWidth) : 0;
    if (
      !best ||
      keyHeight > best.keyHeight + 0.5 ||
      (Math.abs(keyHeight - best.keyHeight) <= 0.5 && keyWidth > best.keyWidth)
    ) {
      best = { columns, rows, keyWidth: Math.max(keyWidth, 0), keyHeight };
    }
  }

  return best ?? { columns: 6, rows: 2, keyWidth: 0, keyHeight: 0 };
}

/**
 * Where everything of a word problem goes on its stage. The background covers
 * the whole stage; the problem is written on a sheet at the left — or at the
 * top, where the stage is tall — and beside it, a gap apart, the answer's
 * place with its unit and the pad of keys under it: two safe areas inside the
 * stage less `insets` and an edge margin. How much room the problem takes is
 * chosen so that its writing and the keys are both as big as they can be,
 * keys too small to hit a small finger's last.
 */
export function layoutWordProblem(
  stageWidth: number,
  stageHeight: number,
  config: Pick<WordProblemConfig, "text" | "unit" | "maxDigits">,
  insets: SceneInsets = {},
): WordProblemLayout | null {
  const L = WORD_PROBLEM_LAYOUT;
  const K = MATH_INPUT_LAYOUT;
  const E = MATH_EQUATION_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.text === "") {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaLeft = originX + edge;
  const areaTop = originY + edge;
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);
  const unitUnits = config.unit === "" ? 0 : textLineUnits(config.unit);
  // The place's width for its height: the digits with a little room either side.
  const answerUnits = mathDigitsUnits(config.maxDigits) + E.pad * 2;

  type Candidate = { score: number; layout: WordProblemLayout };
  let best: Candidate | null = null;

  const tryArrangement = (arrangement: "side" | "stack", share: number) => {
    const slot: BoardRect = arrangement === "side"
      ? { left: areaLeft, top: areaTop, width: areaWidth * share - gap / 2, height: areaHeight }
      : { left: areaLeft, top: areaTop, width: areaWidth, height: areaHeight * share - gap / 2 };
    const column: BoardRect = arrangement === "side"
      ? { left: slot.left + slot.width + gap, top: areaTop, width: areaWidth - slot.width - gap, height: areaHeight }
      : { left: areaLeft, top: slot.top + slot.height + gap, width: areaWidth, height: areaHeight - slot.height - gap };

    if (slot.width <= 0 || slot.height <= 0 || column.width <= 0 || column.height <= 0) {
      return;
    }

    const passage = fitPassage(config.text, slot.width, slot.height);
    if (passage.size <= 0) {
      return;
    }

    // The answer's row as tall as the keys will be, within its bounds and the column's width.
    const rowUnits = (height: number) => answerUnits * height + (unitUnits > 0 ? L.unitGap + unitUnits * height * L.unitShare : 0);
    let answerHeight = Math.min(L.maxAnswer, Math.max(L.minAnswer, column.height * 0.22));
    answerHeight = Math.min(
      answerHeight,
      (column.width - (unitUnits > 0 ? L.unitGap : 0)) / (answerUnits + unitUnits * L.unitShare),
    );
    let grid = fitMathInputKeys(column.width, column.height - answerHeight - L.rowGap);
    answerHeight = Math.max(Math.min(answerHeight, Math.max(L.minAnswer, grid.keyHeight * 1.1)), 1);
    while (rowUnits(answerHeight) > column.width && answerHeight > 12) {
      answerHeight *= 0.92;
    }
    grid = fitMathInputKeys(column.width, column.height - answerHeight - L.rowGap);
    if (grid.keyHeight <= 0) {
      return;
    }

    const keyWidth = grid.keyWidth;
    const keyHeight = grid.keyHeight;
    const padWidth = grid.columns * keyWidth + K.keyGap * (grid.columns - 1);
    const padHeight = grid.rows * keyHeight + K.keyGap * (grid.rows - 1);
    const rowWidth = rowUnits(answerHeight);
    const block = answerHeight + L.rowGap + padHeight;
    // Beside the problem the block stands in the middle of its height; under it, at the top.
    const blockTop = column.top + (arrangement === "side" ? Math.max(0, (column.height - block) / 2) : Math.max(0, (column.height - block) * 0.3));

    const answer: BoardRect = {
      left: column.left + (column.width - rowWidth) / 2,
      top: blockTop,
      width: answerUnits * answerHeight,
      height: answerHeight,
    };
    const unitHeight = answerHeight * L.unitShare;
    const unit: TextLineBox | null = unitUnits > 0
      ? {
          text: config.unit,
          left: answer.left + answer.width + L.unitGap,
          top: answer.top + (answerHeight - unitHeight) / 2,
          width: unitUnits * unitHeight,
          height: unitHeight,
        }
      : null;
    const pad: BoardRect = {
      left: column.left + (column.width - padWidth) / 2,
      top: blockTop + answerHeight + L.rowGap,
      width: padWidth,
      height: padHeight,
    };
    const keys = MATH_INPUT_KEYS.map((key) => ({
      key,
      left: pad.left + (mathInputKeyPlace(key, grid.columns) % grid.columns) * (keyWidth + K.keyGap),
      top: pad.top + Math.floor(mathInputKeyPlace(key, grid.columns) / grid.columns) * (keyHeight + K.keyGap),
      width: keyWidth,
      height: keyHeight,
    }));

    const textWidth = Math.max(...passage.lines.map((line) => textLineUnits(line))) * passage.size;
    const sheetWidth = Math.min(slot.width, textWidth + READING_TEXT_LAYOUT.passagePadX * 2 * passage.size);
    const sheetHeight = Math.min(slot.height, (passage.lines.length + READING_TEXT_LAYOUT.passagePadY * 2) * passage.size);
    const sheet: BoardRect = {
      left: slot.left + (slot.width - sheetWidth) / 2,
      top: slot.top + (arrangement === "side" ? (slot.height - sheetHeight) / 2 : slot.height - sheetHeight),
      width: sheetWidth,
      height: sheetHeight,
    };
    const lines = passage.lines.map((text, index): TextLineBox => ({
      text,
      left: sheet.left + READING_TEXT_LAYOUT.passagePadX * passage.size,
      top: sheet.top + READING_TEXT_LAYOUT.passagePadY * passage.size + index * passage.size,
      width: Math.min(textLineUnits(text) * passage.size, sheet.width - READING_TEXT_LAYOUT.passagePadX * 2 * passage.size),
      height: passage.size,
    }));

    // The writing and the keys both as big as they go; keys a small finger cannot hit lose first.
    const score = Math.min(passage.size, keyHeight * 0.6)
      + (keyHeight >= K.minKey ? 0 : -100 + keyHeight)
      + (arrangement === "side" ? 0.25 : 0)
      - passage.lines.length * 1e-3;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { sheet, lines, arrangement, answer, unit, pad, keys } };
    }
  };

  L.sideShares.forEach((share) => tryArrangement("side", share));
  L.stackShares.forEach((share) => tryArrangement("stack", share));

  return (best as Candidate | null)?.layout ?? null;
}

// --- money_pay: pay a price, or give the change, with lari ------------------
//
// Real money of Georgia: coins of 1 to 50 tetri, 1 and 2 lari, and notes of
// 5 to 100 lari, from the library's photographs — or drawn in code where a
// picture is missing. Something to buy stands with its price tag; the child
// taps money out of the purse onto the counter until it holds the price
// exactly. In change mode the buyer has paid already — the piece lies by the
// tag — and what goes on the counter is the change. A piece that takes the
// counter past the sum is a mistake and goes back; one tapped on the counter
// comes back to the purse for nothing. The running total is never shown:
// adding the pieces up is the game.

/** Every piece of money, in tetri: 100 tetri are a lari. */
export const MONEY_DENOMINATIONS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;
export type MoneyDenomination = (typeof MONEY_DENOMINATIONS)[number];

/** At most this many pieces lie in the purse: more do not fit a phone at a size a finger hits. */
export const MONEY_PAY_PIECES_MAX = 12;

/** The two words of the price, in the three languages: none of them changes with the number. */
export const MONEY_WORDS = {
  ka: { lari: "ლარი", tetri: "თეთრი" },
  ru: { lari: "лари", tetri: "тетри" },
  en: { lari: "lari", tetri: "tetri" },
} as const;
export type MoneyLanguage = keyof typeof MONEY_WORDS;

/** A coin up to 2 lari, a note from 5. */
export function moneyPieceKind(value: number): "coin" | "note" {
  return value <= 200 ? "coin" : "note";
}

/**
 * A sum as it is said: "3 ლარი 50 თეთრი", "50 тетри", "3 lari", one line a
 * part. The words are the game's language's, Georgian where it has none.
 */
export function formatMoneyLines(tetri: number, language: string): string[] {
  const words = MONEY_WORDS[(language in MONEY_WORDS ? language : "ka") as MoneyLanguage];
  const lari = Math.floor(Math.max(0, tetri) / 100);
  const rest = Math.max(0, tetri) % 100;
  const lines: string[] = [];

  if (lari > 0) {
    lines.push(`${lari} ${words.lari}`);
  }
  if (rest > 0 || lari === 0) {
    lines.push(`${rest} ${words.tetri}`);
  }

  return lines;
}

/** Whether some of `values` add up to `target` exactly. */
export function moneyPayReachable(values: readonly number[], target: number): boolean {
  if (!Number.isInteger(target) || target <= 0) {
    return false;
  }

  const sums = new Uint8Array(target + 1);
  sums[0] = 1;

  for (const value of values) {
    for (let sum = target; sum >= value; sum--) {
      if (sums[sum - value]) {
        sums[sum] = 1;
      }
    }
  }

  return sums[target] === 1;
}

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

function moneyValue(value: unknown): number | null {
  const number = extractNumber(value);
  return number !== null && (MONEY_DENOMINATIONS as readonly number[]).includes(Math.round(number)) ? Math.round(number) : null;
}

/**
 * The game as the players draw it. The purse comes as rows of a piece and
 * how many of it (`pieces: [{ value, count, image }]`, `value` in tetri),
 * and is laid out one entry a piece, at most `MONEY_PAY_PIECES_MAX`. A price
 * the purse cannot make exactly — or change that is none — is no game.
 */
export function normalizeMoneyPayConfig(config: Record<string, unknown>): MoneyPayConfig {
  const bg = normalizeBackground(config);
  const price = Math.round(extractNumber(config.price) ?? 0);
  const paidValue = moneyValue(asRecord(config.paid)?.value ?? config.paid);
  const paidImage = extractMediaUrl(asRecord(config.paid)?.image ?? config.paid_image);
  const paid: MoneyPayPiece | null = paidValue !== null
    ? { id: "paid", value: paidValue, kind: moneyPieceKind(paidValue), image: paidImage }
    : null;
  const mode = paid ? "change" : "pay";
  const pieces: MoneyPayPiece[] = [];
  const rows = Array.isArray(config.pieces) ? config.pieces : [];

  rows
    .map((row) => asRecord(row))
    .filter((row): row is Record<string, unknown> => row !== null)
    .map((row) => ({
      value: moneyValue(row.value),
      count: Math.max(1, Math.floor(extractNumber(row.count) ?? 1)),
      image: extractMediaUrl(row.image),
    }))
    .filter((row): row is { value: number; count: number; image: string | null } => row.value !== null)
    .sort((a, b) => b.value - a.value)
    .forEach((row) => {
      for (let copy = 0; copy < row.count && pieces.length < MONEY_PAY_PIECES_MAX; copy++) {
        pieces.push({ id: `piece-${row.value}-${copy + 1}`, value: row.value, kind: moneyPieceKind(row.value), image: row.image });
      }
    });

  const wanted = mode === "change" && paid ? paid.value - price : price;
  const target = price > 0 && moneyPayReachable(pieces.map((piece) => piece.value), wanted) ? wanted : -1;
  const itemImage = extractMediaUrl(config.item_image);
  const language = extractText(config.language) ?? "ka";
  const uris = [bg, itemImage, paid?.image ?? null, ...pieces.map((piece) => piece.image)]
    .filter((uri): uri is string => typeof uri === "string" && uri !== "");

  return {
    mode,
    price,
    paid,
    target,
    item_image: itemImage,
    pieces,
    language,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set(uris)],
  };
}

export type MoneyPayTapResult =
  /** Not a piece of this purse, or a game with nothing to make. */
  | { type: "ignored" }
  /** A piece on the counter went back to the purse. */
  | { type: "returned"; total: number }
  /** A piece went on the counter, and there is still some to make. */
  | { type: "placed"; total: number }
  /** It made the sum exactly: the game is won. */
  | { type: "right"; total: number }
  /** It would take the counter past the sum: a mistake, and it stays in the purse. */
  | { type: "over"; total: number };

/**
 * What a tap on a piece does, given what lies on the counter (`onCounter`,
 * in the order it was put there): the whole play rule, so both players follow
 * it tap for tap.
 */
export function resolveMoneyPayTap(
  config: Pick<MoneyPayConfig, "pieces" | "target">,
  onCounter: readonly string[],
  pieceId: string,
): MoneyPayTapResult {
  const piece = config.pieces.find((candidate) => candidate.id === pieceId);
  if (!piece || config.target <= 0) {
    return { type: "ignored" };
  }

  const values = new Map(config.pieces.map((candidate) => [candidate.id, candidate.value]));
  const total = onCounter.reduce((sum, id) => sum + (values.get(id) ?? 0), 0);

  if (onCounter.includes(pieceId)) {
    return { type: "returned", total: total - piece.value };
  }

  const next = total + piece.value;
  if (next > config.target) {
    return { type: "over", total };
  }

  return next === config.target ? { type: "right", total: next } : { type: "placed", total: next };
}

/** Proportions of the money game. */
export const MONEY_PAY_LAYOUT = {
  /** The shop's share of the width, at the left, when the counter and the purse stand beside it, tried in turn. */
  sideShares: [0.26, 0.3, 0.36, 0.42],
  /** Its share of the height, at the top, when they stand under it. */
  stackShares: [0.3, 0.38],
  /** The counter's share of the room beside the shop, tried in turn; the purse has the rest. */
  counterShares: [0.36, 0.44, 0.52],
  /** A note is this many times as wide as a coin, and as tall. */
  noteAspect: 2,
  /** Between pieces, as a share of a coin. */
  pieceGap: 0.16,
  /** A coin is never bigger than this, in px, nor smaller than a finger hits. */
  maxCoin: 96,
  minCoin: 40,
  /** The thing bought, as a share of the shop's height, and the tag's lines under it. */
  itemShare: 0.56,
  tagLine: 0.15,
  maxTagLine: 44,
  /** A price smaller than this, in px, is not read at a glance. */
  minTagLine: 20,
  /** Inside the counter, as a share of a coin, around its pieces. */
  counterPad: 0.2,
} as const;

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

function moneyPieceSize(kind: "coin" | "note", coin: number): { width: number; height: number } {
  return kind === "note" ? { width: coin * MONEY_PAY_LAYOUT.noteAspect, height: coin } : { width: coin, height: coin };
}

/**
 * Pieces in rows inside `box`, left to right, each row in the middle of the
 * box's width and the rows in the middle of its height; null when they do not
 * all fit.
 */
function flowMoneyPieces(
  pieces: readonly Pick<MoneyPayPiece, "id" | "kind">[],
  box: BoardRect,
  coin: number,
): Record<string, BoardRect> | null {
  const gap = coin * MONEY_PAY_LAYOUT.pieceGap;
  const rows: Array<{ items: Array<{ id: string; width: number; height: number }>; width: number }> = [];

  for (const piece of pieces) {
    const size = moneyPieceSize(piece.kind, coin);
    if (size.width > box.width) {
      return null;
    }
    const row = rows[rows.length - 1];
    if (row && row.width + gap + size.width <= box.width + 1e-6) {
      row.items.push({ id: piece.id, ...size });
      row.width += gap + size.width;
    } else {
      rows.push({ items: [{ id: piece.id, ...size }], width: size.width });
    }
  }

  const height = rows.length * coin + Math.max(0, rows.length - 1) * gap;
  if (height > box.height + 1e-6) {
    return null;
  }

  const places: Record<string, BoardRect> = {};
  rows.forEach((row, index) => {
    let left = box.left + (box.width - row.width) / 2;
    const top = box.top + (box.height - height) / 2 + index * (coin + gap);
    row.items.forEach((item) => {
      places[item.id] = { left, top, width: item.width, height: item.height };
      left += item.width + gap;
    });
  });

  return places;
}

/**
 * Where the pieces on the counter lie, in the order they were put there: in
 * rows, as in the purse, at the purse's size — the layout chose a size at
 * which every piece fits there, in any order.
 */
export function moneyPayCounterPlaces(
  layout: Pick<MoneyPayLayout, "counter" | "coin">,
  pieces: readonly Pick<MoneyPayPiece, "id" | "kind">[],
): Record<string, BoardRect> {
  const inner = insetRect(layout.counter, layout.coin * MONEY_PAY_LAYOUT.counterPad);
  return flowMoneyPieces(pieces, inner, layout.coin) ?? flowMoneyPieces(pieces, layout.counter, layout.coin * 0.8) ?? {};
}

/**
 * The fullest the counter can get: for every number of notes on it, those
 * notes and as many coins as still keep it within `target` (the cheapest
 * first, so the most pieces), each in the three orders that need the most
 * rows. With nothing to make, the whole purse.
 */
function moneyPayCounterWorstCases(pieces: readonly MoneyPayPiece[], target: number): MoneyPayPiece[][] {
  const notes = pieces.filter((piece) => piece.kind === "note").sort((a, b) => a.value - b.value);
  const coins = pieces.filter((piece) => piece.kind === "coin").sort((a, b) => a.value - b.value);
  const sets: MoneyPayPiece[][] = [];

  for (let noteCount = 0; noteCount <= notes.length; noteCount++) {
    const chosen = notes.slice(0, noteCount);
    let sum = chosen.reduce((total, piece) => total + piece.value, 0);
    if (target > 0 && sum > target) {
      break;
    }
    for (const coin of coins) {
      if (target > 0 && sum + coin.value > target) {
        break;
      }
      chosen.push(coin);
      sum += coin.value;
    }
    sets.push(chosen);
  }

  return sets.flatMap((set) => {
    const setNotes = set.filter((piece) => piece.kind === "note");
    const setCoins = set.filter((piece) => piece.kind === "coin");
    const turns: MoneyPayPiece[] = [];
    for (let index = 0; index < Math.max(setNotes.length, setCoins.length); index++) {
      if (setNotes[index]) turns.push(setNotes[index]);
      if (setCoins[index]) turns.push(setCoins[index]);
    }
    return [[...setNotes, ...setCoins], [...setCoins, ...setNotes], turns];
  });
}

function insetRect(rect: BoardRect, by: number): BoardRect {
  return { left: rect.left + by, top: rect.top + by, width: Math.max(rect.width - by * 2, 1), height: Math.max(rect.height - by * 2, 1) };
}

/**
 * Where everything of the money game goes. The background covers the stage;
 * the shop — what is bought, its tag, and in change mode what was paid —
 * stands at the left (at the top, where the stage is tall), and beside it the
 * counter over the purse. One size of coin for the whole game, the biggest at
 * which the purse holds every piece and the counter would too, whatever the
 * order they are put on it.
 */
export function layoutMoneyPay(
  stageWidth: number,
  stageHeight: number,
  config: Pick<MoneyPayConfig, "pieces" | "paid" | "price" | "target" | "language" | "item_image">,
  insets: SceneInsets = {},
): MoneyPayLayout | null {
  const L = MONEY_PAY_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.pieces.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const lines = formatMoneyLines(config.price, config.language);
  const lineUnits = Math.max(...lines.map((line) => textLineUnits(line)));
  // The counter only ever holds pieces worth no more than the sum: the most
  // of them there can be, with as many notes as fit in it, in the orders
  // that need the most rows — notes first, coins first, and taking turns.
  const orders = moneyPayCounterWorstCases(config.pieces, config.target);

  let best: { score: number; layout: MoneyPayLayout } | null = null;

  const tryArrangement = (arrangement: "side" | "stack", share: number, counterShare: number) => {
    const shop: BoardRect = arrangement === "side"
      ? { left: area.left, top: area.top, width: area.width * share - gap / 2, height: area.height }
      : { left: area.left, top: area.top, width: area.width, height: area.height * share - gap / 2 };
    const rest: BoardRect = arrangement === "side"
      ? { left: shop.left + shop.width + gap, top: area.top, width: area.width - shop.width - gap, height: area.height }
      : { left: area.left, top: shop.top + shop.height + gap, width: area.width, height: area.height - shop.height - gap };
    if (shop.width <= 0 || shop.height <= 0 || rest.width <= 0 || rest.height <= 0) {
      return;
    }

    const counter: BoardRect = { left: rest.left, top: rest.top, width: rest.width, height: rest.height * counterShare - gap / 2 };
    const purse: BoardRect = { left: rest.left, top: counter.top + counter.height + gap, width: rest.width, height: rest.height - counter.height - gap };

    // The biggest coin at which everything fits, found by halving.
    const fits = (coin: number) =>
      flowMoneyPieces(config.pieces, purse, coin) !== null
      && orders.every((order) => flowMoneyPieces(order, insetRect(counter, coin * L.counterPad), coin) !== null);
    let low = 0;
    let high: number = L.maxCoin;
    for (let step = 0; step < 18; step++) {
      const middle = (low + high) / 2;
      if (fits(middle)) low = middle; else high = middle;
    }
    const coin = low;
    if (coin <= 1) {
      return;
    }

    // The shop: the thing bought over its tag, and the paid piece under the tag.
    const paidSize = config.paid ? moneyPieceSize(config.paid.kind, Math.min(coin, shop.height * 0.22)) : null;
    const tagLine = Math.min(L.maxTagLine, shop.height * L.tagLine, (shop.width * 0.9) / (lineUnits + 0.6));
    const tag: BoardRect = { left: 0, top: 0, width: lineUnits * tagLine + tagLine * 0.6, height: lines.length * tagLine + tagLine * 0.5 };
    const room = shop.height - tag.height - (paidSize ? paidSize.height + gap * 0.6 : 0) - gap * 0.6;
    const itemSize = config.item_image ? Math.max(0, Math.min(shop.width * 0.9, shop.height * L.itemShare, room)) : 0;
    const column = itemSize + (itemSize > 0 ? gap * 0.6 : 0) + tag.height + (paidSize ? gap * 0.6 + paidSize.height : 0);
    let top = shop.top + Math.max(0, (shop.height - column) / 2);
    const item: BoardRect | null = itemSize > 0
      ? { left: shop.left + (shop.width - itemSize) / 2, top, width: itemSize, height: itemSize }
      : null;
    top += itemSize > 0 ? itemSize + gap * 0.6 : 0;
    tag.left = shop.left + (shop.width - tag.width) / 2;
    tag.top = top;
    const tagLines = lines.map((text, index): TextLineBox => ({
      text,
      left: tag.left + tagLine * 0.3,
      top: tag.top + tagLine * 0.25 + index * tagLine,
      width: textLineUnits(text) * tagLine,
      height: tagLine,
    }));
    top += tag.height + gap * 0.6;
    const paid: BoardRect | null = paidSize
      ? { left: shop.left + (shop.width - paidSize.width) / 2, top, width: paidSize.width, height: paidSize.height }
      : null;

    const homes = flowMoneyPieces(config.pieces, purse, coin) ?? {};
    // Coins as big as they go, and a price that can be read: a tag under
    // `minTagLine` or a coin under `minCoin` loses to any layout without one.
    const score = Math.min(coin, tagLine * 2)
      + (tagLine >= L.minTagLine ? 0 : -200 + tagLine)
      + (coin >= L.minCoin ? 0 : -100 + coin)
      + coin * 1e-3;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { arrangement, item, tag, tagLines, paid, counter, purse, coin, homes } };
    }
  };

  L.counterShares.forEach((counterShare) => {
    L.sideShares.forEach((share) => tryArrangement("side", share, counterShare));
    L.stackShares.forEach((share) => tryArrangement("stack", share, counterShare));
  });

  return (best as { score: number; layout: MoneyPayLayout } | null)?.layout ?? null;
}

// --- clock_set: set the hands of a clock, or read one ------------------------
//
// A clock face drawn in code, as the digits are. Set: a time is written
// ("7:30") and the child sets the hands — a tap on a number of the dial moves
// the hand that glows, the short one first and then the long one, by turns —
// and presses the tick. Read: the clock shows a time and the child taps the
// right one of three or four times written under it. Minutes go by five, as
// the dial's numbers do.

/** Minutes go by this much: one number of the dial. */
export const CLOCK_MINUTE_STEP = 5;

export type ClockTime = {
  /** 1 to 12. */
  hour: number;
  /** 0 to 55, by `CLOCK_MINUTE_STEP`. */
  minute: number;
};

/** A time as it is written: "7:30", "12:05". */
export function clockTimeLabel(time: ClockTime): string {
  return `${time.hour}:${String(time.minute).padStart(2, "0")}`;
}

/**
 * Where the hands point, in degrees clockwise from 12. The short hand moves
 * on with the minutes, as a real one does: at 7:30 it is half way to 8.
 */
export function clockHandAngles(time: { hour: number; minute: number }): { hour: number; minute: number } {
  return {
    hour: ((time.hour % 12) + time.minute / 60) * 30,
    minute: (time.minute % 60) * 6,
  };
}

/** A time from "7:30", { hour, minute } or the hour and minute apart; null when it is no time of the dial. */
function readClockTime(value: unknown, minuteValue?: unknown): ClockTime | null {
  let hour: number | null = null;
  let minute: number | null = null;
  const record = asRecord(value);

  if (typeof value === "string" && /^\s*\d{1,2}\s*:\s*\d{1,2}\s*$/.test(value)) {
    const [h, m] = value.split(":").map((part) => Number(part.trim()));
    hour = h;
    minute = m;
  } else if (record) {
    hour = extractNumber(record.hour);
    minute = extractNumber(record.minute) ?? 0;
  } else {
    hour = extractNumber(value);
    minute = extractNumber(minuteValue) ?? 0;
  }

  if (hour === null || minute === null || !Number.isInteger(hour) || !Number.isInteger(minute)) {
    return null;
  }

  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  if (hour < 0 || hour > 24 || minute < 0 || minute > 59 || minute % CLOCK_MINUTE_STEP !== 0) {
    return null;
  }

  return { hour: twelve, minute };
}

function sameClockTime(a: ClockTime, b: ClockTime): boolean {
  return a.hour === b.hour && a.minute === b.minute;
}

/**
 * Wrong times a child mistakes for `time`, the likeliest first: the hands
 * read the other way round (7:30 → 6:35), the hour before and after, a
 * quarter either side, and the half hour.
 */
export function clockConfusions(time: ClockTime): ClockTime[] {
  const wrap = (hour: number) => ((hour - 1 + 120) % 12) + 1;
  const swapped = readClockTime(time.minute === 0 ? 12 : time.minute / 5, ((time.hour % 12) * 5) % 60);
  const candidates: Array<ClockTime | null> = [
    swapped,
    { hour: wrap(time.hour + 1), minute: time.minute },
    { hour: wrap(time.hour - 1), minute: time.minute },
    { hour: time.hour, minute: (time.minute + 15) % 60 },
    { hour: time.hour, minute: (time.minute + 45) % 60 },
    { hour: time.hour, minute: (time.minute + 30) % 60 },
  ];
  const seen: ClockTime[] = [];

  for (const candidate of candidates) {
    if (candidate && !sameClockTime(candidate, time) && !seen.some((other) => sameClockTime(other, candidate))) {
      seen.push(candidate);
    }
  }

  return seen;
}

export type ClockSetOption = { id: string; time: ClockTime; label: string };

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
export const CLOCK_READ_OPTIONS = { min: 3, max: 4 } as const;

/**
 * The game as the players draw it. The time is `time` ("7:30") or `hour` and
 * `minute`, its minutes by five; read mode takes its wrong times from `wrong`
 * ("6:35" or { hour, minute }) and makes up the ones missing from
 * `clockConfusions`, three or four times in all, mixed.
 */
export function normalizeClockSetConfig(config: Record<string, unknown>): ClockSetConfig {
  const bg = normalizeBackground(config);
  const time = readClockTime(config.time ?? config.hour, config.minute);
  const mode = extractText(config.mode) === "read" ? "read" : "set";
  let options: ClockSetOption[] = [];

  if (mode === "read" && time) {
    const wrong: ClockTime[] = [];
    const add = (entry: ClockTime | null) => {
      if (entry && !sameClockTime(entry, time) && !wrong.some((other) => sameClockTime(other, entry))) {
        wrong.push(entry);
      }
    };
    (Array.isArray(config.wrong) ? config.wrong : []).forEach((item) => add(readClockTime(item)));
    // As many as were written, within three and four in all; the ones missing are made up.
    const count = Math.min(CLOCK_READ_OPTIONS.max, Math.max(CLOCK_READ_OPTIONS.min, wrong.length + 1));
    clockConfusions(time).forEach(add);
    options = shuffle(
      [time, ...wrong.slice(0, count - 1)].map((entry) => ({
        id: `time-${entry.hour}-${String(entry.minute).padStart(2, "0")}`,
        time: entry,
        label: clockTimeLabel(entry),
      })),
    );
  }

  return {
    mode,
    time,
    options,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

export type ClockCheckResult = { type: "ignored" } | { type: "right" } | { type: "wrong" };

/** Set mode: what the tick does with the hands as they stand. Nothing until both are set. */
export function resolveClockSetCheck(
  config: Pick<ClockSetConfig, "time">,
  hands: { hour: number | null; minute: number | null },
): ClockCheckResult {
  if (!config.time || hands.hour === null || hands.minute === null) {
    return { type: "ignored" };
  }

  return hands.hour === config.time.hour && hands.minute === config.time.minute ? { type: "right" } : { type: "wrong" };
}

/** Read mode: what a tap on a written time does. */
export function resolveClockReadTap(config: Pick<ClockSetConfig, "time" | "options">, optionId: string): ClockCheckResult {
  const option = config.options.find((candidate) => candidate.id === optionId);
  if (!option || !config.time) {
    return { type: "ignored" };
  }

  return sameClockTime(option.time, config.time) ? { type: "right" } : { type: "wrong" };
}

/**
 * Set mode: the hand a tap on the dial's number `n` (1–12) moves, and what it
 * then shows. The short hand takes the hour, the long one the minutes the
 * number stands for (3 is :15, 12 is :00); the other hand glows next.
 */
export function pressClockNumber(
  hands: { hour: number | null; minute: number | null; active: "hour" | "minute" },
  n: number,
): { hour: number | null; minute: number | null; active: "hour" | "minute" } {
  if (!Number.isInteger(n) || n < 1 || n > 12) {
    return hands;
  }

  return hands.active === "hour"
    ? { ...hands, hour: n, active: "minute" }
    : { ...hands, minute: (n % 12) * CLOCK_MINUTE_STEP, active: "hour" };
}

/** Proportions of the clock game. */
export const CLOCK_SET_LAYOUT = {
  /** The clock's share of the width when the rest stands beside it, tried in turn. */
  sideShares: [0.5, 0.56, 0.62],
  /** Its share of the height when the rest stands under it. */
  stackShares: [0.55, 0.62],
  /** The dial's numbers: their middle at this share of the radius, this tall. */
  numberRadius: 0.66,
  numberHeight: 0.17,
  /** A number's place to tap: a circle this share of the radius across, round its middle. */
  zoneShare: 0.4,
  /** The written time and the cards of read mode: a line this tall, within these. */
  minLine: 26,
  maxLine: 64,
  /** Around the written time on its card, as shares of its line. */
  cardPadX: 0.35,
  cardPadY: 0.2,
  /** The tick under the written time, as tall as this share of the line, within the key sizes. */
  checkShare: 1.4,
  /** Between the cards of read mode, as a share of a card. */
  cardGap: 0.18,
} as const;

export type ClockSetLayout = {
  arrangement: "side" | "stack";
  /** The clock, a square. */
  clock: BoardRect;
  /** The dial's numbers: where each is written, and the place a tap on it takes (set mode). */
  numbers: Array<{ n: number; glyph: BoardRect; zone: BoardRect }>;
  /** Set mode: the time to set, written on its card, and the tick under it; null in read mode. */
  target: TextLineBox | null;
  targetCard: BoardRect | null;
  check: BoardRect | null;
  /** Read mode: a card a time, in `options` order. */
  options: Array<BoardRect & { id: string; line: TextLineBox }>;
};

/**
 * Where everything of the clock game goes. The background covers the stage;
 * the clock stands as big as it can at the left (at the top on a tall
 * stage), and beside it the written time with its tick, or the cards to pick
 * from — two safe areas, apart, inside the stage less `insets`.
 */
export function layoutClockSet(
  stageWidth: number,
  stageHeight: number,
  config: Pick<ClockSetConfig, "mode" | "time" | "options">,
  insets: SceneInsets = {},
): ClockSetLayout | null {
  const L = CLOCK_SET_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || !config.time) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const labels = config.mode === "read" ? config.options.map((option) => option.label) : [clockTimeLabel(config.time)];
  const units = Math.max(...labels.map((label) => textLineUnits(label)));
  let best: { score: number; layout: ClockSetLayout } | null = null;

  const tryArrangement = (arrangement: "side" | "stack", share: number, columns: number) => {
    const slot: BoardRect = arrangement === "side"
      ? { left: area.left, top: area.top, width: area.width * share - gap / 2, height: area.height }
      : { left: area.left, top: area.top, width: area.width, height: area.height * share - gap / 2 };
    const rest: BoardRect = arrangement === "side"
      ? { left: slot.left + slot.width + gap, top: area.top, width: area.width - slot.width - gap, height: area.height }
      : { left: area.left, top: slot.top + slot.height + gap, width: area.width, height: area.height - slot.height - gap };
    if (slot.width <= 0 || slot.height <= 0 || rest.width <= 0 || rest.height <= 0) {
      return;
    }

    const size = Math.min(slot.width, slot.height);
    const clock: BoardRect = {
      left: slot.left + (slot.width - size) / 2,
      top: slot.top + (slot.height - size) / 2,
      width: size,
      height: size,
    };
    const radius = size / 2;
    const middle = { x: clock.left + radius, y: clock.top + radius };
    const numbers = Array.from({ length: 12 }, (_unused, index) => {
      const n = index + 1;
      const angle = (n * 30 * Math.PI) / 180;
      const x = middle.x + Math.sin(angle) * radius * L.numberRadius;
      const y = middle.y - Math.cos(angle) * radius * L.numberRadius;
      const glyphHeight = radius * L.numberHeight;
      const glyphWidth = glyphHeight * (n >= 10 ? 1.25 : 0.7);
      const zone = radius * L.zoneShare;
      return {
        n,
        glyph: { left: x - glyphWidth / 2, top: y - glyphHeight / 2, width: glyphWidth, height: glyphHeight },
        zone: { left: x - zone / 2, top: y - zone / 2, width: zone, height: zone },
      };
    });

    let target: TextLineBox | null = null;
    let targetCard: BoardRect | null = null;
    let check: BoardRect | null = null;
    let options: ClockSetLayout["options"] = [];
    let line = 0;

    if (config.mode === "set") {
      // The written time on its card, over its tick, in the middle of the room left.
      const padX = L.cardPadX;
      const padY = L.cardPadY;
      line = Math.min(L.maxLine, rest.width / (units + padX * 2), rest.height / (1 + padY * 2 + L.checkShare + 0.6));
      const keyHeight = Math.min(MATH_INPUT_LAYOUT.maxKey, Math.max(MATH_INPUT_LAYOUT.minKey, line * L.checkShare));
      const cardHeight = line * (1 + padY * 2);
      const block = cardHeight + gap * 0.6 + keyHeight;
      const top = rest.top + Math.max(0, (rest.height - block) / 2);
      const width = units * line;
      targetCard = { left: rest.left + (rest.width - width) / 2 - line * padX, top, width: width + line * padX * 2, height: cardHeight };
      target = { text: labels[0], left: targetCard.left + line * padX, top: top + line * padY, width, height: line };
      check = {
        left: rest.left + (rest.width - keyHeight * MATH_INPUT_LAYOUT.keyAspect) / 2,
        top: top + cardHeight + gap * 0.6,
        width: keyHeight * MATH_INPUT_LAYOUT.keyAspect,
        height: keyHeight,
      };
      if (check.top + check.height > rest.top + rest.height + 1e-6 || check.width > rest.width) {
        return;
      }
    } else {
      // The cards in a grid of `columns`, in the middle of the room left.
      const count = Math.max(config.options.length, 1);
      const rows = Math.ceil(count / columns);
      const cardGap = gap * 0.6;
      const cardPad = 0.9;
      const across = (rest.width - (columns - 1) * cardGap) / columns;
      const down = (rest.height - (rows - 1) * cardGap) / rows;
      line = Math.min(L.maxLine, across / (units + cardPad), down / (1 + cardPad));
      const cardWidth = Math.min(across, (units + cardPad) * line * 1.3);
      const cardHeight = Math.min(down, line * (1 + cardPad));
      const gridWidth = columns * cardWidth + (columns - 1) * cardGap;
      const gridHeight = rows * cardHeight + (rows - 1) * cardGap;
      options = config.options.map((option, index) => {
        const left = rest.left + (rest.width - gridWidth) / 2 + (index % columns) * (cardWidth + cardGap);
        const top = rest.top + (rest.height - gridHeight) / 2 + Math.floor(index / columns) * (cardHeight + cardGap);
        const width = textLineUnits(option.label) * line;
        return {
          id: option.id,
          left,
          top,
          width: cardWidth,
          height: cardHeight,
          line: { text: option.label, left: left + (cardWidth - width) / 2, top: top + (cardHeight - line) / 2, width, height: line },
        };
      });
    }

    // The clock as big as it goes, and the writing readable: a line under `minLine` loses.
    const score = Math.min(size / 6, line) + (line >= L.minLine ? 0 : -100 + line) + size * 1e-3;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { arrangement, clock, numbers, target, targetCard, check, options } };
    }
  };

  // The cards one under the other or two by two beside the clock; in a row, or two rows, under it.
  const count = Math.max(config.options.length, 1);
  const sideColumns = config.mode === "read" ? [1, 2] : [1];
  const stackColumns = config.mode === "read" ? [count, Math.ceil(count / 2)] : [1];
  L.sideShares.forEach((share) => sideColumns.forEach((columns) => tryArrangement("side", share, columns)));
  L.stackShares.forEach((share) => stackColumns.forEach((columns) => tryArrangement("stack", share, columns)));

  return (best as { score: number; layout: ClockSetLayout } | null)?.layout ?? null;
}

// --- fraction_pick: shade a fraction of a shape, or pick the shape that shows it
//
// A circle or a bar cut into equal parts, drawn in code. Shade: the fraction
// is written ("3 over 4") and the child taps parts to shade them — any of
// them, as many as the top number says — and presses the tick. Pick: three or
// four shapes, each with some parts shaded, and the child taps the one that
// shows the fraction written. No other shape offered shows the same amount:
// 2/4 is never beside 1/2.

/** A shape is cut into this many parts at least, and at most. */
export const FRACTION_PARTS = { min: 2, max: 12 } as const;

export type FractionShape = "circle" | "bar";

export type Fraction = {
  /** How many parts are shaded: the top number. */
  shaded: number;
  /** How many equal parts the whole is cut into: the bottom number. */
  parts: number;
};

/** A fraction from "3/4", { shaded, parts } or the two numbers; null when it is no fraction a shape shows. */
export function readFraction(value: unknown, partsValue?: unknown): Fraction | null {
  let shaded: number | null = null;
  let parts: number | null = null;
  const record = asRecord(value);

  if (typeof value === "string" && /^\s*\d+\s*\/\s*\d+\s*$/.test(value)) {
    [shaded, parts] = value.split("/").map((part) => Number(part.trim()));
  } else if (record) {
    shaded = extractNumber(record.shaded ?? record.numerator);
    parts = extractNumber(record.parts ?? record.denominator);
  } else {
    shaded = extractNumber(value);
    parts = extractNumber(partsValue);
  }

  if (shaded === null || parts === null || !Number.isInteger(shaded) || !Number.isInteger(parts)) {
    return null;
  }
  if (parts < FRACTION_PARTS.min || parts > FRACTION_PARTS.max || shaded < 1 || shaded > parts) {
    return null;
  }

  return { shaded, parts };
}

/** Whether two fractions are the same amount: 2/4 and 1/2 are. */
export function sameFractionValue(a: Fraction, b: Fraction): boolean {
  return a.shaded * b.parts === b.shaded * a.parts;
}

/**
 * Wrong fractions a child mistakes for `fraction`, the likeliest first: the
 * part left unshaded (3/4 → 1/4), one part more or fewer, the same top number
 * of a whole cut otherwise (1/3 → 1/4) — none of them the same amount, and
 * never the whole shape.
 */
export function fractionConfusions(fraction: Fraction): Fraction[] {
  const { shaded, parts } = fraction;
  const candidates: Array<Fraction | null> = [
    readFraction(parts - shaded, parts),
    readFraction(shaded + 1, parts),
    readFraction(shaded - 1, parts),
    readFraction(shaded, parts + 1),
    readFraction(shaded, parts - 1),
    readFraction(shaded + 2, parts),
    readFraction(1, parts === 2 ? 4 : 2),
  ];
  const seen: Fraction[] = [];

  for (const candidate of candidates) {
    // The whole shaded is no fraction to tell apart.
    if (candidate && candidate.shaded < candidate.parts && !sameFractionValue(candidate, fraction) && !seen.some((other) => sameFractionValue(other, candidate))) {
      seen.push(candidate);
    }
  }

  return seen;
}

export type FractionOption = { id: string; fraction: Fraction };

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
export const FRACTION_PICK_OPTIONS = { min: 3, max: 4 } as const;

/**
 * The game as the players draw it. The fraction is `fraction` ("3/4") or
 * `shaded` and `parts`; pick mode takes its wrong fractions from `wrong`
 * ("1/4" or { shaded, parts }) and makes up the ones missing from
 * `fractionConfusions`, three or four shapes in all, mixed. A wrong one of
 * the same amount as the right one is left out.
 */
export function normalizeFractionPickConfig(config: Record<string, unknown>): FractionPickConfig {
  const bg = normalizeBackground(config);
  const fraction = readFraction(config.fraction ?? config.shaded, config.parts);
  const mode = extractText(config.mode) === "pick" ? "pick" : "shade";
  const shape: FractionShape = extractText(config.shape) === "bar" ? "bar" : "circle";
  let options: FractionOption[] = [];

  if (mode === "pick" && fraction) {
    const wrong: Fraction[] = [];
    const add = (entry: Fraction | null) => {
      if (entry && !sameFractionValue(entry, fraction) && !wrong.some((other) => sameFractionValue(other, entry))) {
        wrong.push(entry);
      }
    };
    (Array.isArray(config.wrong) ? config.wrong : []).forEach((item) => add(readFraction(item)));
    // As many as were written, within three and four in all; the ones missing are made up.
    const count = Math.min(FRACTION_PICK_OPTIONS.max, Math.max(FRACTION_PICK_OPTIONS.min, wrong.length + 1));
    fractionConfusions(fraction).forEach(add);
    options = shuffle(
      [fraction, ...wrong.slice(0, count - 1)].map((entry) => ({ id: `fraction-${entry.shaded}-${entry.parts}`, fraction: entry })),
    );
  }

  return {
    mode,
    shape,
    fraction,
    options,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

/** Shade mode: a part tapped is shaded, or unshaded when it was. */
export function toggleFractionPart(shaded: readonly number[], index: number, parts: number): number[] {
  if (!Number.isInteger(index) || index < 0 || index >= parts) {
    return [...shaded];
  }
  return shaded.includes(index) ? shaded.filter((part) => part !== index) : [...shaded, index].sort((a, b) => a - b);
}

export type FractionCheckResult = { type: "ignored" } | { type: "right" } | { type: "wrong" };

/** Shade mode: what the tick does — right when as many parts are shaded as the top number says. Nothing before one is. */
export function resolveFractionShadeCheck(config: Pick<FractionPickConfig, "fraction">, shaded: readonly number[]): FractionCheckResult {
  if (!config.fraction || shaded.length === 0) {
    return { type: "ignored" };
  }
  return shaded.length === config.fraction.shaded ? { type: "right" } : { type: "wrong" };
}

/** Pick mode: what a tap on a shape does. */
export function resolveFractionPickTap(config: Pick<FractionPickConfig, "fraction" | "options">, optionId: string): FractionCheckResult {
  const option = config.options.find((candidate) => candidate.id === optionId);
  if (!option || !config.fraction) {
    return { type: "ignored" };
  }
  return sameFractionValue(option.fraction, config.fraction) ? { type: "right" } : { type: "wrong" };
}

/** A shape's own box: a circle in 100 × 100, a bar in 300 × 100. */
export function fractionShapeViewBox(shape: FractionShape): { width: number; height: number } {
  return shape === "bar" ? { width: 300, height: 100 } : { width: 100, height: 100 };
}

/**
 * The parts of a shape as SVG paths in its own box (`fractionShapeViewBox`):
 * a circle's slices from the top clockwise, a bar's from the left. Both
 * players draw these and nothing else, so a part is the same on both.
 */
export function fractionPartPaths(shape: FractionShape, parts: number): string[] {
  const count = Math.max(1, Math.min(FRACTION_PARTS.max, Math.floor(parts)));
  const round = (value: number) => Math.round(value * 100) / 100;

  if (shape === "bar") {
    const left = 4;
    const width = 292 / count;
    return Array.from({ length: count }, (_unused, index) => {
      const x = round(left + index * width);
      return `M${x} 4H${round(x + width)}V96H${x}Z`;
    });
  }

  if (count === 1) {
    return ["M50 4A46 46 0 1 1 49.99 4Z"];
  }

  const point = (step: number) => {
    const angle = (step / count) * Math.PI * 2;
    return `${round(50 + Math.sin(angle) * 46)} ${round(50 - Math.cos(angle) * 46)}`;
  };
  return Array.from({ length: count }, (_unused, index) =>
    `M50 50L${point(index)}A46 46 0 0 1 ${point(index + 1)}Z`,
  );
}

/**
 * Which part of a shape a point falls in, the point given as shares of the
 * shape's box (0 to 1 across and down); -1 outside the drawing. A player that
 * takes a tap on the whole shape asks this, so the parts are the same as
 * `fractionPartPaths` draws them.
 */
export function fractionPartAt(shape: FractionShape, parts: number, across: number, down: number): number {
  const count = Math.max(1, Math.min(FRACTION_PARTS.max, Math.floor(parts)));
  const view = fractionShapeViewBox(shape);
  const x = across * view.width;
  const y = down * view.height;

  if (shape === "bar") {
    if (x < 4 || x > 296 || y < 4 || y > 96) {
      return -1;
    }
    return Math.min(count - 1, Math.floor(((x - 4) / 292) * count));
  }

  const dx = x - 50;
  const dy = y - 50;
  if (Math.hypot(dx, dy) > 46) {
    return -1;
  }
  // Clockwise from the top, as the slices are cut.
  const turn = (Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1;
  return Math.min(count - 1, Math.floor(turn * count));
}

/** Proportions of the fraction game. */
export const FRACTION_PICK_LAYOUT = {
  /** The shape's share of the width (shade) or the fraction's column (pick), tried in turn. */
  sideShares: [0.56, 0.64, 0.72],
  stackShares: [0.55, 0.64],
  /** The written fraction: a number this tall within these, in px. */
  minNumber: 28,
  maxNumber: 70,
  /** The tick under the fraction, as tall as this share of a number, within the key sizes. */
  checkShare: 1.2,
  /** Between the shapes of pick mode, as a share of a shape's height. */
  optionGap: 0.16,
  /** A part tapped in shade mode is never thinner than this, in px, at its widest. */
  minPart: 40,
} as const;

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
  options: Array<BoardRect & { id: string }>;
};

function placeFractionCard(area: BoardRect, number: number, fraction: Fraction): FractionCard {
  const digits = Math.max(String(fraction.shaded).length, String(fraction.parts).length);
  const numberWidth = number * MATH_EQUATION_LAYOUT.digit * digits;
  const barHeight = Math.max(4, number * 0.1);
  const padX = number * 0.4;
  const padY = number * 0.25;
  const cardWidth = numberWidth + padX * 2;
  const cardHeight = number * 2 + barHeight + number * 0.3 + padY * 2;
  const card: BoardRect = {
    left: area.left + (area.width - cardWidth) / 2,
    top: area.top + (area.height - cardHeight) / 2,
    width: cardWidth,
    height: cardHeight,
  };
  const left = card.left + padX;
  const top: BoardRect = { left, top: card.top + padY, width: numberWidth, height: number };
  const bar: BoardRect = { left: left - number * 0.1, top: top.top + number + number * 0.15, width: numberWidth + number * 0.2, height: barHeight };
  const bottom: BoardRect = { left, top: bar.top + barHeight + number * 0.15, width: numberWidth, height: number };
  return { card, top, bar, bottom };
}

/**
 * Where everything of the fraction game goes. The background covers the
 * stage. Shade: the shape as big as it can be, and beside it the written
 * fraction with its tick. Pick: the written fraction at the left (the top on
 * a tall stage) and the shapes to pick from beside it, in a row or two by
 * two. Two safe areas, apart, inside the stage less `insets`.
 */
export function layoutFractionPick(
  stageWidth: number,
  stageHeight: number,
  config: Pick<FractionPickConfig, "mode" | "shape" | "fraction" | "options">,
  insets: SceneInsets = {},
): FractionPickLayout | null {
  const L = FRACTION_PICK_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const fraction = config.fraction;

  if (usableWidth <= 0 || usableHeight <= 0 || !fraction) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const view = fractionShapeViewBox(config.shape);
  const aspect = view.width / view.height;
  const digits = Math.max(String(fraction.shaded).length, String(fraction.parts).length);
  // The card's width and height for a number 1 px tall (see placeFractionCard).
  const cardUnitsX = MATH_EQUATION_LAYOUT.digit * digits + 0.8;
  const cardUnitsY = 2 + 0.1 + 0.3 + 0.5;
  let best: { score: number; layout: FractionPickLayout } | null = null;

  const fit = (box: BoardRect, ratio: number): BoardRect => {
    const width = Math.min(box.width, box.height * ratio);
    const height = width / ratio;
    return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
  };

  const tryArrangement = (arrangement: "side" | "stack", share: number, columns: number) => {
    const first: BoardRect = arrangement === "side"
      ? { left: area.left, top: area.top, width: area.width * share - gap / 2, height: area.height }
      : { left: area.left, top: area.top, width: area.width, height: area.height * share - gap / 2 };
    const second: BoardRect = arrangement === "side"
      ? { left: first.left + first.width + gap, top: area.top, width: area.width - first.width - gap, height: area.height }
      : { left: area.left, top: first.top + first.height + gap, width: area.width, height: area.height - first.height - gap };
    if (first.width <= 0 || first.height <= 0 || second.width <= 0 || second.height <= 0) {
      return;
    }

    if (config.mode === "shade") {
      // The shape in the first room; the fraction over its tick in the second.
      const shape = fit(first, aspect);
      const keyFor = (number: number) => Math.min(MATH_INPUT_LAYOUT.maxKey, Math.max(MATH_INPUT_LAYOUT.minKey, number * L.checkShare));
      let number = Math.min(L.maxNumber, second.width / cardUnitsX, second.height / (cardUnitsY + L.checkShare + 0.4));
      while (number > 8 && number * cardUnitsY + gap * 0.6 + keyFor(number) > second.height) {
        number *= 0.94;
      }
      const keyHeight = keyFor(number);
      const block = number * cardUnitsY + gap * 0.6 + keyHeight;
      const column: BoardRect = { left: second.left, top: second.top + Math.max(0, (second.height - block) / 2), width: second.width, height: number * cardUnitsY };
      const card = placeFractionCard(column, number, fraction);
      const check: BoardRect = {
        left: second.left + (second.width - keyHeight * MATH_INPUT_LAYOUT.keyAspect) / 2,
        top: card.card.top + card.card.height + gap * 0.6,
        width: keyHeight * MATH_INPUT_LAYOUT.keyAspect,
        height: keyHeight,
      };
      if (check.top + check.height > second.top + second.height + 1e-6 || check.width > second.width) {
        return;
      }
      // A part as wide as a finger: a circle's slice at its rim, a bar's strip.
      const partWidth = config.shape === "bar" ? (shape.width * 292) / 300 / fraction.parts : (Math.PI * shape.width * 0.92) / fraction.parts;
      const score = Math.min(shape.height / 3, number) + (number >= L.minNumber ? 0 : -100 + number)
        + (partWidth >= L.minPart ? 0 : -50 + partWidth / 10) + shape.height * 1e-3;
      if (!best || score > best.score + 1e-9) {
        best = { score, layout: { arrangement, fraction: card, shape, check, options: [] } };
      }
      return;
    }

    // Pick: the fraction in the first room — a narrow one — and the shapes in the second.
    const number = Math.min(L.maxNumber, first.width / cardUnitsX, first.height / cardUnitsY);
    const card = placeFractionCard(first, number, fraction);
    const count = Math.max(config.options.length, 1);
    const rows = Math.ceil(count / columns);
    const cellWidth = (second.width - (columns - 1) * gap * 0.6) / columns;
    const cellHeight = (second.height - (rows - 1) * gap * 0.6) / rows;
    const one = fit({ left: 0, top: 0, width: cellWidth, height: cellHeight }, aspect);
    const gridWidth = columns * one.width + (columns - 1) * gap * 0.6;
    const gridHeight = rows * one.height + (rows - 1) * gap * 0.6;
    const options = config.options.map((option, index) => ({
      id: option.id,
      left: second.left + (second.width - gridWidth) / 2 + (index % columns) * (one.width + gap * 0.6),
      top: second.top + (second.height - gridHeight) / 2 + Math.floor(index / columns) * (one.height + gap * 0.6),
      width: one.width,
      height: one.height,
    }));
    const score = Math.min(one.height, number * 2) + (number >= L.minNumber ? 0 : -100 + number) + one.height * 1e-3;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { arrangement, fraction: card, shape: null, check: null, options } };
    }
  };

  const count = Math.max(config.options.length, 1);
  if (config.mode === "shade") {
    L.sideShares.forEach((share) => tryArrangement("side", share, 1));
    L.stackShares.forEach((share) => tryArrangement("stack", share, 1));
  } else {
    // The fraction's column is narrow: what is left of the shares above.
    L.sideShares.forEach((share) => [1, 2, count].forEach((columns) => tryArrangement("side", 1 - share, columns)));
    L.stackShares.forEach((share) => [count, Math.ceil(count / 2)].forEach((columns) => tryArrangement("stack", 1 - share, columns)));
  }

  return (best as { score: number; layout: FractionPickLayout } | null)?.layout ?? null;
}

// --- sentence_build: a sentence put together from its words ------------------
//
// The twin of word_build one level up: a place for every word of a sentence,
// the words on tiles mixed below among a few that do not belong, and the word
// that comes next flying to its place. The sentence arrives already in the
// language the game is played in; its end mark (. ? !) stands after the last
// place from the start. Words are drawn by DrawnText.

/** A sentence has at most this many words, and at most this many that do not belong lie among them. */
export const SENTENCE_BUILD_WORDS_MAX = 10;
export const SENTENCE_BUILD_EXTRA_MAX = 3;

export type SentenceBuildTile = { id: string; word: string };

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

/** The words of a text, at its spaces. */
function readSentenceWords(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readSentenceWords(item));
  }
  return (extractText(source) ?? "").split(/[\s,;]+/).map((word) => word.trim()).filter(Boolean);
}

/** Two words are the same tile when they read the same, whatever their case. */
function sameSentenceWord(a: string, b: string): boolean {
  return a.toLocaleLowerCase() === b.toLocaleLowerCase();
}

/**
 * The game as the players draw it. `sentence` arrives already in the language
 * of the game; its end mark is cut off and stands after the last place.
 * `extra_words` (a text, or a list) are the words that do not belong — none of
 * them a word of the sentence. The tiles are mixed so that they do not
 * already read as the sentence.
 */
export function normalizeSentenceBuildConfig(config: Record<string, unknown>): SentenceBuildConfig {
  const text = (extractText(config.sentence) ?? "").replace(/\s+/g, " ").trim();
  const endMatch = text.match(/[.?!…]+$/);
  const ending = endMatch ? endMatch[0] : "";
  const words = readSentenceWords(ending ? text.slice(0, -ending.length) : text).slice(0, SENTENCE_BUILD_WORDS_MAX);
  const extra = readSentenceWords(config.extra_words)
    .filter((word) => !words.some((own) => sameSentenceWord(own, word)))
    .filter((word, index, all) => all.findIndex((other) => sameSentenceWord(other, word)) === index)
    .slice(0, SENTENCE_BUILD_EXTRA_MAX);
  const all = words.length > 1 ? [...words, ...extra] : [];

  let order = shuffle(all.map((word, index) => ({ id: `word_${index + 1}`, word })));
  // Mixed is mixed: a tray that reads as the sentence already gives it away.
  for (let attempt = 0; attempt < 6 && all.length > 1 && order.slice(0, words.length).every((tile, index) => sameSentenceWord(tile.word, words[index])); attempt += 1) {
    order = shuffle(order);
  }

  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    words: all.length > 0 ? words : [],
    ending,
    tiles: order,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

export type SentenceBuildTapResult =
  /** The sentence is built already, the tile is in it, or the game does not have it. */
  | { type: "ignored" }
  /** The word that comes next: it goes to `slot`; `complete` when that was the last. */
  | { type: "place"; slot: number; complete: boolean }
  /** Not the word that comes next: a mistake. */
  | { type: "wrong"; slot: number };

/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The sentence is built left to right; `placed` are the tiles in
 * it so far, in order. Any tile of the right word is right.
 */
export function resolveSentenceBuildTap(
  config: Pick<SentenceBuildConfig, "words" | "tiles">,
  placed: readonly string[],
  tileId: string,
): SentenceBuildTapResult {
  const slot = placed.length;
  const tile = config.tiles.find((item) => item.id === tileId);

  if (!tile || slot >= config.words.length || placed.includes(tileId)) {
    return { type: "ignored" };
  }

  if (!sameSentenceWord(tile.word, config.words[slot])) {
    return { type: "wrong", slot };
  }

  return { type: "place", slot, complete: slot + 1 === config.words.length };
}

/** Proportions of the sentence and its tiles. Shares are of a line of writing. */
export const SENTENCE_BUILD_LAYOUT = {
  /** A tile and a place: this tall for a line, and this much wider than its word. */
  tileHeight: 1.7,
  tilePadX: 0.7,
  /** A line of writing is never taller than this, in px. */
  maxLine: 46,
  /** Under this a tile is hard for a small finger to hit, in px. */
  minTile: 44,
  /** Between tiles and between places, and round the sentence on its panel. */
  gap: 0.35,
  pad: 0.45,
  /** The picture: a square this many tiles high at the panel's left. */
  picture: 2.2,
  /** The most of the free height the sentence's panel takes. */
  maxPanelShare: 0.55,
} as const;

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

/** Items of the given widths in rows no wider than `maxWidth`, in order; null when one is wider. */
function flowWidths(widths: readonly number[], maxWidth: number, gap: number): number[][] | null {
  const rows: number[][] = [];
  let used = 0;

  for (let index = 0; index < widths.length; index++) {
    if (widths[index] > maxWidth + 1e-6) {
      return null;
    }
    const row = rows[rows.length - 1];
    if (row && used + gap + widths[index] <= maxWidth + 1e-6) {
      row.push(index);
      used += gap + widths[index];
    } else {
      rows.push([index]);
      used = widths[index];
    }
  }

  return rows;
}

/**
 * Where everything of a sentence to build goes. The background covers the
 * stage; the sentence's places sit on a panel above, in one row or more, its
 * picture at their left when it has one; the tiles below, in rows. One size
 * of writing for both — the biggest at which they fit — two safe areas a gap
 * apart, inside the stage less `insets`.
 */
export function layoutSentenceBuild(
  stageWidth: number,
  stageHeight: number,
  config: Pick<SentenceBuildConfig, "words" | "tiles" | "ending" | "questionImage">,
  insets: SceneInsets = {},
): SentenceBuildLayout | null {
  const L = SENTENCE_BUILD_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.words.length === 0 || config.tiles.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const hasPicture = Boolean(config.questionImage);
  const endUnits = config.ending ? textLineUnits(config.ending) : 0;
  const widthOf = (word: string, line: number) => (textLineUnits(word) + L.tilePadX) * line;

  // Everything at a line of `line` px, or null when it does not fit.
  const place = (line: number): SentenceBuildLayout | null => {
    const tile = line * L.tileHeight;
    const between = line * L.gap;
    const pad = line * L.pad;
    const pictureSize = hasPicture ? tile * L.picture : 0;
    const wordsWidth = area.width - pad * 2 - (hasPicture ? pictureSize + between : 0);
    const slotWidths = config.words.map((word) => widthOf(word, line));
    // The end mark rides after the last place, in its row.
    const withEnding = endUnits > 0 ? [...slotWidths.slice(0, -1), slotWidths[slotWidths.length - 1] + endUnits * line] : slotWidths;
    const slotRows = flowWidths(withEnding, wordsWidth, between);
    const tileWidths = config.tiles.map((item) => widthOf(item.word, line));
    const tileRows = flowWidths(tileWidths, area.width, between);
    if (!slotRows || !tileRows) {
      return null;
    }

    const wordsHeight = slotRows.length * tile + (slotRows.length - 1) * between;
    const panelHeight = Math.max(pictureSize, wordsHeight) + pad * 2;
    const trayHeight = tileRows.length * tile + (tileRows.length - 1) * between;
    if (panelHeight > area.height * L.maxPanelShare + 1e-6 || panelHeight + gap + trayHeight > area.height + 1e-6) {
      return null;
    }

    const rowWidth = (row: number[], widths: readonly number[]) => row.reduce((sum, index) => sum + widths[index], 0) + (row.length - 1) * between;
    const widest = Math.max(...slotRows.map((row) => rowWidth(row, withEnding)));
    const panelWidth = pad * 2 + (hasPicture ? pictureSize + between : 0) + widest;
    const free = area.height - panelHeight - gap - trayHeight;
    const panel: BoardRect = { left: area.left + (area.width - panelWidth) / 2, top: area.top + free * 0.4, width: panelWidth, height: panelHeight };
    const picture: BoardRect | null = hasPicture
      ? { left: panel.left + pad, top: panel.top + (panelHeight - pictureSize) / 2, width: pictureSize, height: pictureSize }
      : null;
    const wordsLeft = panel.left + pad + (hasPicture ? pictureSize + between : 0);
    const wordsTop = panel.top + (panelHeight - wordsHeight) / 2;
    const slots: BoardRect[] = [];
    let ending: TextLineBox | null = null;
    slotRows.forEach((row, rowIndex) => {
      let left = wordsLeft + (widest - rowWidth(row, withEnding)) / 2;
      const top = wordsTop + rowIndex * (tile + between);
      row.forEach((index) => {
        slots[index] = { left, top, width: slotWidths[index], height: tile };
        if (index === slotWidths.length - 1 && endUnits > 0) {
          ending = { text: config.ending, left: left + slotWidths[index], top: top + (tile - line) / 2, width: endUnits * line, height: line };
        }
        left += withEnding[index] + between;
      });
    });

    const trayTop = panel.top + panelHeight + gap + free * 0.3;
    const tiles: BoardRect[] = [];
    tileRows.forEach((row, rowIndex) => {
      let left = area.left + (area.width - rowWidth(row, tileWidths)) / 2;
      row.forEach((index) => {
        tiles[index] = { left, top: trayTop + rowIndex * (tile + between), width: tileWidths[index], height: tile };
        left += tileWidths[index] + between;
      });
    });
    const tray: BoardRect = {
      left: Math.min(...tiles.map((rect) => rect.left)),
      top: trayTop,
      width: Math.max(...tiles.map((rect) => rect.left + rect.width)) - Math.min(...tiles.map((rect) => rect.left)),
      height: trayHeight,
    };

    return { panel, picture, slots, ending, tray, tiles, line };
  };

  // The biggest writing at which everything fits, found by halving.
  let low = 0;
  let high: number = L.maxLine;
  for (let step = 0; step < 18; step++) {
    const middle = (low + high) / 2;
    if (place(middle)) low = middle; else high = middle;
  }

  return low > 1 ? place(low) : null;
}

// --- syllable_build: a word put together from its syllables -----------------
//
// The twin of word_build one level up and of sentence_build one level down: a
// word cut into its syllables (დე-და, ბა-ყა-ყი), the syllables on tiles mixed
// among a few that do not belong, and the one that comes next flying to its
// place. The word's places are ONE word (owner, 2026-11-27): they stand side
// by side in a single strip with a dotted seam between the places still
// empty, and a syllable put in its place leaves its tile behind and stands as
// letters of the word, exactly where the whole word has them — so the word
// built is the word written, not syllables in a row. The word arrives in the
// language the game is played in; every syllable is drawn by DrawnText, a
// colour a letter. Nothing is said as a syllable is placed (owner,
// 2026-11-27): the voice names the word at the start, and that is all.

/** A word has 2 to this many syllables, and at most this many that do not belong lie among them. */
export const SYLLABLE_BUILD_SYLLABLES = { min: 2, max: 6 } as const;
export const SYLLABLE_BUILD_EXTRA_MAX = 3;

export type SyllableBuildTile = { id: string; syllable: string };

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

/** A syllable as the game reads it: its letters of the three alphabets alone, small. */
function readSyllable(source: string): string {
  const known = Object.values(LETTER_ALPHABETS).join("");
  return [...source.toLowerCase()].filter((char) => known.includes(char)).join("");
}

/** A word cut into its syllables at its hyphens: "დე-და" → ["დე", "და"]. */
function readSyllables(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readSyllables(item));
  }
  return (extractText(source) ?? "").split(/[-‐‑–—·\s]+/).map(readSyllable).filter(Boolean);
}

/** The syllables that do not belong, as written: space-, comma- or hyphen-separated. */
function readExtraSyllables(source: unknown): string[] {
  if (Array.isArray(source)) {
    return source.flatMap((item) => readExtraSyllables(item));
  }
  return (extractText(source) ?? "").split(/[\s,;\-‐‑–—·]+/).map(readSyllable).filter(Boolean);
}

/**
 * The game as the players draw it. `word` arrives already in the language of
 * the game, its syllables split by hyphens ("ბა-ყა-ყი"); `extra_syllables`
 * (a text, or a list) are the ones that do not belong — none of them a
 * syllable of the word. The tiles are mixed so that they do not already read
 * as the word. A word of one syllable is nothing to build: no places, no tiles.
 */
export function normalizeSyllableBuildConfig(config: Record<string, unknown>): SyllableBuildConfig {
  const read = readSyllables(config.word).slice(0, SYLLABLE_BUILD_SYLLABLES.max);
  const syllables = read.length >= SYLLABLE_BUILD_SYLLABLES.min ? read : [];
  const extra = readExtraSyllables(config.extra_syllables)
    .filter((syllable) => !syllables.includes(syllable))
    .filter((syllable, index, all) => all.indexOf(syllable) === index)
    .slice(0, SYLLABLE_BUILD_EXTRA_MAX);
  const all = syllables.length > 0 ? [...syllables, ...extra] : [];

  let order = shuffle(all.map((syllable, index) => ({ id: `syllable_${index + 1}`, syllable })));
  // Mixed is mixed: a tray that reads as the word already gives it away.
  for (let attempt = 0; attempt < 6 && all.length > 1 && order.slice(0, syllables.length).every((tile, index) => tile.syllable === syllables[index]); attempt += 1) {
    order = shuffle(order);
  }

  const questionImage = extractMediaUrl(config.question_image);
  const bg = normalizeBackground(config);

  return {
    syllables,
    word: syllables.join(""),
    tiles: order,
    questionImage,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, questionImage].filter((uri): uri is string => Boolean(uri)),
  };
}

export type SyllableBuildTapResult =
  /** The word is built already, the tile is in it, or the game does not have it. */
  | { type: "ignored" }
  /** The syllable that comes next: it goes to `slot`; `complete` when that was the last. */
  | { type: "place"; slot: number; complete: boolean }
  /** Not the syllable that comes next: a mistake. */
  | { type: "wrong"; slot: number };

/**
 * What a tap on a tile does: the whole play rule, so both players follow it
 * tap for tap. The word is built left to right; `placed` are the tiles in it
 * so far, in order. Any tile of the right syllable is right — "მა-მა" has two
 * of it, and either goes first.
 */
export function resolveSyllableBuildTap(
  config: Pick<SyllableBuildConfig, "syllables" | "tiles">,
  placed: readonly string[],
  tileId: string,
): SyllableBuildTapResult {
  const slot = placed.length;
  const tile = config.tiles.find((item) => item.id === tileId);

  if (!tile || slot >= config.syllables.length || placed.includes(tileId)) {
    return { type: "ignored" };
  }

  if (tile.syllable !== config.syllables[slot]) {
    return { type: "wrong", slot };
  }

  return { type: "place", slot, complete: slot + 1 === config.syllables.length };
}

/** Proportions of the word and its tiles. Shares are of a line of writing. */
export const SYLLABLE_BUILD_LAYOUT = {
  /** A tile and the word's strip: this tall for a line, and a tile this much wider than its syllable. */
  tileHeight: 1.45,
  tilePadX: 0.6,
  /** The strip's room before its first letter and after its last. */
  stripPad: 0.4,
  /** A line of writing is never taller than this, in px. */
  maxLine: 84,
  /** Between tiles, and round the word on its panel. */
  gap: 0.4,
  pad: 0.4,
  /** The picture: a square this many tiles high at the panel's left. */
  picture: 1.7,
  /** The most of the free height the word's panel takes. */
  maxPanelShare: 0.55,
} as const;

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
export function layoutSyllableBuild(
  stageWidth: number,
  stageHeight: number,
  config: Pick<SyllableBuildConfig, "syllables" | "tiles" | "questionImage">,
  insets: SceneInsets = {},
): SyllableBuildLayout | null {
  const L = SYLLABLE_BUILD_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.syllables.length === 0 || config.tiles.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const hasPicture = Boolean(config.questionImage);
  // In ems of the writing: where each syllable starts in the word, and the word's own width.
  const advances = config.syllables.map((syllable) => textLineAdvance(syllable));
  const starts = advances.map((_, index) => advances.slice(0, index).reduce((sum, value) => sum + value, 0));
  const wordAdvance = advances.reduce((sum, value) => sum + value, 0);

  // Everything at a line of `line` px, or null when it does not fit.
  const place = (line: number): SyllableBuildLayout | null => {
    const em = line / TEXT_ART.lineHeight;
    const tile = line * L.tileHeight;
    const between = line * L.gap;
    const pad = line * L.pad;
    const stripPad = line * L.stripPad;
    const pictureSize = hasPicture ? tile * L.picture : 0;
    const stripWidth = wordAdvance * em + stripPad * 2;
    const panelWidth = pad * 2 + (hasPicture ? pictureSize + between : 0) + stripWidth;
    const panelHeight = Math.max(pictureSize, tile) + pad * 2;
    const textWidths = config.tiles.map((item) => textLineUnits(item.syllable) * line);
    const tileWidths = textWidths.map((width) => width + L.tilePadX * line);
    const tileRows = flowWidths(tileWidths, area.width, between);
    if (!tileRows || panelWidth > area.width + 1e-6) {
      return null;
    }

    const trayHeight = tileRows.length * tile + (tileRows.length - 1) * between;
    if (panelHeight > area.height * L.maxPanelShare + 1e-6 || panelHeight + gap + trayHeight > area.height + 1e-6) {
      return null;
    }

    const free = area.height - panelHeight - gap - trayHeight;
    const panel: BoardRect = { left: area.left + (area.width - panelWidth) / 2, top: area.top + free * 0.4, width: panelWidth, height: panelHeight };
    const picture: BoardRect | null = hasPicture
      ? { left: panel.left + pad, top: panel.top + (panelHeight - pictureSize) / 2, width: pictureSize, height: pictureSize }
      : null;
    const strip: BoardRect = {
      left: panel.left + pad + (hasPicture ? pictureSize + between : 0),
      top: panel.top + (panelHeight - tile) / 2,
      width: stripWidth,
      height: tile,
    };
    // The first letter's pen in the strip: its room, less the padding of a line's box.
    const ink = strip.left + stripPad;
    const textTop = strip.top + (tile - line) / 2;
    const slotTexts = config.syllables.map((syllable, index): BoardRect => ({
      left: ink + starts[index] * em - TEXT_ART.pad * em,
      top: textTop,
      width: textLineUnits(syllable) * line,
      height: line,
    }));
    // The places cut the strip at the seams; the first and the last take its room at the ends.
    const slots = config.syllables.map((_, index): BoardRect => {
      const left = index === 0 ? strip.left : ink + starts[index] * em;
      const right = index === config.syllables.length - 1 ? strip.left + strip.width : ink + (starts[index] + advances[index]) * em;
      return { left, top: strip.top, width: right - left, height: tile };
    });

    const trayTop = panel.top + panelHeight + gap + free * 0.3;
    const rowWidth = (row: number[]) => row.reduce((sum, index) => sum + tileWidths[index], 0) + (row.length - 1) * between;
    const tiles: BoardRect[] = [];
    const tileTexts: BoardRect[] = [];
    tileRows.forEach((row, rowIndex) => {
      let left = area.left + (area.width - rowWidth(row)) / 2;
      row.forEach((index) => {
        const top = trayTop + rowIndex * (tile + between);
        tiles[index] = { left, top, width: tileWidths[index], height: tile };
        tileTexts[index] = { left: left + (tileWidths[index] - textWidths[index]) / 2, top: top + (tile - line) / 2, width: textWidths[index], height: line };
        left += tileWidths[index] + between;
      });
    });
    const tray: BoardRect = {
      left: Math.min(...tiles.map((rect) => rect.left)),
      top: trayTop,
      width: Math.max(...tiles.map((rect) => rect.left + rect.width)) - Math.min(...tiles.map((rect) => rect.left)),
      height: trayHeight,
    };

    return { panel, picture, strip, slots, slotTexts, tray, tiles, tileTexts, line };
  };

  // The biggest writing at which everything fits, found by halving.
  let low = 0;
  let high: number = L.maxLine;
  for (let step = 0; step < 18; step++) {
    const middle = (low + high) / 2;
    if (place(middle)) low = middle; else high = middle;
  }

  return low > 1 ? place(low) : null;
}

// --- word_sort: words sorted into baskets ------------------------------------
//
// Words come one at a time on a card — a thing, an action, a quality; living
// or not — and the child taps the basket the word belongs in, each basket
// named in words. A right tap sends the word into it, where it stays, listed;
// a wrong one shakes the card and costs a life. Everything arrives already in
// the language the game is played in, and is drawn by DrawnText.

/** Baskets: two or three. Words: four to eight. */
export const WORD_SORT_BINS = { min: 2, max: 3 } as const;
export const WORD_SORT_WORDS = { min: 4, max: 8 } as const;

export type WordSortBin = { id: string; label: string };
export type WordSortWord = { id: string; word: string; bin: string };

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
export function normalizeWordSortConfig(config: Record<string, unknown>): WordSortConfig {
  const bg = normalizeBackground(config);
  const rawBins = (Array.isArray(config.bins) ? config.bins : [])
    .map((bin) => extractText(asRecord(bin)?.label ?? bin))
    .slice(0, WORD_SORT_BINS.max);
  const binIndex = (value: unknown): number => {
    const number = extractNumber(value);
    if (number !== null && Number.isInteger(number)) {
      // Counted from 1 in an author's field, from 0 in code: 0 can only be the first.
      return number >= 1 && number <= rawBins.length ? number - 1 : number === 0 ? 0 : -1;
    }
    const text = extractText(value);
    return text ? rawBins.findIndex((label) => label?.toLocaleLowerCase() === text.toLocaleLowerCase()) : -1;
  };

  const rows = (Array.isArray(config.words) ? config.words : [])
    .map((row) => asRecord(row))
    .filter((row): row is Record<string, unknown> => row !== null)
    .map((row) => ({ word: keepNumbersWhole((extractText(row.word) ?? "").replace(/\s+/g, " ").trim()), bin: binIndex(row.bin) }))
    .filter((row) => row.word !== "" && row.bin >= 0 && rawBins[row.bin])
    .slice(0, WORD_SORT_WORDS.max);

  const used = new Set(rows.map((row) => row.bin));
  const bins: WordSortBin[] = rawBins
    .map((label, index) => ({ id: `bin_${index + 1}`, label: label ?? "", index }))
    .filter((bin) => bin.label !== "" && used.has(bin.index))
    // Matched to the words as written above; shown with its numbers whole.
    .map(({ id, label }) => ({ id, label: keepNumbersWhole(label) }));

  if (bins.length < WORD_SORT_BINS.min || rows.length < WORD_SORT_WORDS.min) {
    return { bins: [], words: [], bg_image: bg, time_limit: extractNumber(config.time_limit), lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)), imageUris: bg ? [bg] : [] };
  }

  const words = rows.map((row, index) => ({ id: `word_${index + 1}`, word: row.word, bin: `bin_${row.bin + 1}` }));
  // Mixed, and not three of one basket running: a child would stop reading.
  let order = shuffle(words);
  for (let attempt = 0; attempt < 8 && order.some((word, index) => index >= 2 && word.bin === order[index - 1].bin && word.bin === order[index - 2].bin); attempt++) {
    order = shuffle(words);
  }

  return {
    bins,
    words: order,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

export type WordSortTapResult =
  /** Every word is sorted already, or there is no such basket. */
  | { type: "ignored" }
  /** The word asked belongs there; `complete` when it was the last. */
  | { type: "right"; word: string; complete: boolean }
  /** It does not: a mistake, and the word waits for another tap. */
  | { type: "wrong"; word: string };

/** What a tap on a basket does, `sorted` words having been put away already: the whole play rule. */
export function resolveWordSortTap(config: Pick<WordSortConfig, "bins" | "words">, sorted: number, binId: string): WordSortTapResult {
  const word = config.words[sorted];
  if (!word || !config.bins.some((bin) => bin.id === binId)) {
    return { type: "ignored" };
  }

  return word.bin === binId
    ? { type: "right", word: word.id, complete: sorted + 1 === config.words.length }
    : { type: "wrong", word: word.id };
}

/** Proportions of the word game. Shares are of a line of writing. */
export const WORD_SORT_LAYOUT = {
  /** The word asked: its card this many lines high, a line within these, in px. */
  cardLines: 1.9,
  minLine: 26,
  maxLine: 60,
  /** A basket's name: this share of the word's line, under its rim. */
  labelShare: 0.7,
  /** A word put away: this share of the word's line, listed in its basket. */
  sortedShare: 0.55,
  /** Between the card and the baskets, and between baskets, in lines. */
  gap: 0.5,
  /** The card's share of the height, at most; the baskets take the rest. */
  maxCardShare: 0.34,
} as const;

export type WordSortLayout = {
  /** The card the word asked stands on, and its line. */
  card: BoardRect;
  line: number;
  /** In `bins` order: the basket, its name, and where its words go one under the other. */
  bins: Array<BoardRect & { id: string; label: TextLineBox; slots: BoardRect[] }>;
};

/**
 * Where everything of the word game goes. The background covers the stage;
 * the word asked stands on its card at the top, the baskets side by side
 * under it, each with its name under its rim and room for every word it can
 * get. Inside the stage less `insets`.
 */
export function layoutWordSort(
  stageWidth: number,
  stageHeight: number,
  config: Pick<WordSortConfig, "bins" | "words">,
  insets: SceneInsets = {},
): WordSortLayout | null {
  const L = WORD_SORT_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.bins.length === 0 || config.words.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const count = config.bins.length;
  const longestWord = Math.max(...config.words.map((word) => textLineUnits(word.word)));
  const longestLabel = Math.max(...config.bins.map((bin) => textLineUnits(bin.label)));
  const most = Math.max(...config.bins.map((bin) => config.words.filter((word) => word.bin === bin.id).length));

  const place = (line: number): WordSortLayout | null => {
    const gap = line * L.gap;
    const card: BoardRect = { left: 0, top: area.top, width: (longestWord + 1.2) * line, height: line * L.cardLines };
    card.left = area.left + (area.width - card.width) / 2;
    if (card.width > area.width || card.height > area.height * L.maxCardShare) {
      return null;
    }

    const binTop = card.top + card.height + gap;
    const binHeight = area.top + area.height - binTop;
    const binWidth = (area.width - (count - 1) * gap) / count;
    const label = line * L.labelShare;
    const sorted = line * L.sortedShare;
    // A basket holds its name and every word it can get, one under the other.
    const needed = label * 1.6 + most * sorted * 1.25 + line * 0.4;
    if (binHeight < needed || binWidth < Math.max(longestLabel * label, longestWord * sorted) + line * 0.6) {
      return null;
    }

    const bins = config.bins.map((bin, index) => {
      const left = area.left + index * (binWidth + gap);
      const labelWidth = textLineUnits(bin.label) * label;
      const slots = Array.from({ length: most }, (_unused, slot) => ({
        left: left + line * 0.3,
        top: binTop + label * 1.6 + slot * sorted * 1.25,
        width: binWidth - line * 0.6,
        height: sorted,
      }));
      return {
        id: bin.id,
        left,
        top: binTop,
        width: binWidth,
        height: binHeight,
        label: { text: bin.label, left: left + (binWidth - labelWidth) / 2, top: binTop + label * 0.3, width: labelWidth, height: label },
        slots,
      };
    });

    return { card, line, bins };
  };

  // The biggest writing at which everything fits, found by halving.
  let low = 0;
  let high: number = L.maxLine;
  for (let step = 0; step < 18; step++) {
    const middle = (low + high) / 2;
    if (place(middle)) low = middle; else high = middle;
  }

  return low > 1 ? place(low) : null;
}

// --- number_line: a number placed on a line, or a jump landed --------------------
//
// A number line drawn in code: from its start to its end, a tick every step,
// some of them numbered. Place: a number is written on a card and the child
// taps the tick where it lies. Jump: the line shows where a hop starts and the
// card says how far it goes ("+30", "−4"), and the child taps where it lands.
// The number asked is never written under its own tick. A wrong tick costs a
// life; the right one takes the marker and wins.

/** A line has at most this many ticks: more are too close for a finger. */
export const NUMBER_LINE_TICKS_MAX = 21;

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
export function normalizeNumberLineConfig(config: Record<string, unknown>): NumberLineConfig {
  const bg = normalizeBackground(config);
  const whole = (value: unknown, fallback: number) => {
    const number = extractNumber(value);
    return number !== null && Number.isFinite(number) ? Math.round(number) : fallback;
  };
  const start = whole(config.start, 0);
  const end = whole(config.end, 10);
  const step = Math.max(1, whole(config.step, 1));
  const labelEvery = Math.max(1, whole(config.label_every, 5));
  const count = end > start && (end - start) % step === 0 ? (end - start) / step + 1 : 0;
  const values = count >= 3 && count <= NUMBER_LINE_TICKS_MAX ? Array.from({ length: count }, (_unused, index) => start + index * step) : [];

  const fromValue = extractNumber(config.from);
  const jumpValue = extractNumber(config.jump);
  const isJump = fromValue !== null && jumpValue !== null && jumpValue !== 0;
  // A number asked is a whole one: 2.5 is between two ticks, not on one.
  const targetValue = extractNumber(config.target);
  const asked = isJump ? Math.round(fromValue) + Math.round(jumpValue) : targetValue !== null && Number.isInteger(targetValue) ? targetValue : Number.NaN;
  const target = values.includes(asked) && !(isJump && !values.includes(Math.round(fromValue))) ? asked : -1;

  return {
    start,
    end,
    step,
    ticks: values.map((value, index) => ({
      value,
      // The end too where it falls in step: a number squeezed in beside the last one is not read.
      labelled: value !== target && (index === 0 || index % labelEvery === 0),
    })),
    target: values.length > 0 ? target : -1,
    from: isJump && target >= 0 ? Math.round(fromValue) : null,
    jump: isJump && target >= 0 ? Math.round(jumpValue) : null,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: bg ? [bg] : [],
  };
}

export type NumberLineTapResult = { type: "ignored" } | { type: "right" } | { type: "wrong" };

/** What a tap on a tick does: the whole play rule. */
export function resolveNumberLineTap(config: Pick<NumberLineConfig, "ticks" | "target">, value: number): NumberLineTapResult {
  if (config.target < 0 || !config.ticks.some((tick) => tick.value === value)) {
    return { type: "ignored" };
  }
  return value === config.target ? { type: "right" } : { type: "wrong" };
}

/** Proportions of the number line. */
export const NUMBER_LINE_LAYOUT = {
  /** A tick's number: this tall within these, in px; the card's number twice as tall. */
  minNumber: 18,
  maxNumber: 36,
  card: 2,
  /** A tick, as a share of the number's height, and the line's thickness. */
  tick: 0.9,
  majorTick: 1.3,
  thickness: 0.22,
  /** A tick's place to tap: as wide as the room between ticks, this many numbers high. */
  zoneHeight: 3.2,
  /** The jump's arc rises this many numbers over the line. */
  arc: 2.2,
  /** Over the line, under the card: room for the marker, this many numbers high. */
  markerRoom: 2.2,
} as const;

export type NumberLineLayout = {
  /** The card with the number asked, or the jump. */
  card: BoardRect;
  /** The line's ends and its height on the stage. */
  line: { left: number; right: number; y: number; thickness: number };
  /** In `ticks` order: where each stands, its number's box (or null), and its place to tap. */
  ticks: Array<{ value: number; x: number; tickHeight: number; label: BoardRect | null; zone: BoardRect }>;
  /** A tick's number's height. */
  number: number;
  /** Jump mode: where the arc starts and how high it rises; null when placing a number. */
  arc: { fromX: number; height: number } | null;
};

/** How wide a number is written at a height of 1: its digits and its minus. */
function numberLineUnits(value: number): number {
  return (String(Math.abs(value)).length + (value < 0 ? 0.8 : 0)) * MATH_EQUATION_LAYOUT.digit;
}

/**
 * Where everything of the number line goes. The background covers the
 * stage; the card stands at the top, the line across the stage under it with
 * its ticks, their numbers under them and a place to tap round each — as big
 * as the widest number between two ticks lets them be.
 */
export function layoutNumberLine(
  stageWidth: number,
  stageHeight: number,
  config: Pick<NumberLineConfig, "ticks" | "target" | "from" | "jump">,
  insets: SceneInsets = {},
): NumberLineLayout | null {
  const L = NUMBER_LINE_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || config.ticks.length < 3 || config.target < 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const count = config.ticks.length;
  const widest = Math.max(...config.ticks.map((tick) => numberLineUnits(tick.value)));
  const cardText = config.jump !== null ? numberLineUnits(Math.abs(config.jump)) + MATH_EQUATION_LAYOUT.sign : numberLineUnits(config.target);
  const hasArc = config.from !== null;

  // The number as tall as the height lets it be, and narrow enough that two numbers side by side
  // never touch: the line runs between the middles of its end numbers.
  // From the card to the line: the gap and the arc's room, and never less than the marker needs.
  const rise = (number: number) => Math.max(gap + (hasArc ? number * L.arc : 0) + (number * L.majorTick) / 2, number * L.markerRoom);
  const fitsHeight = (number: number) => number * L.card * 1.5 + rise(number) + number * L.majorTick / 2 + number * 1.6 <= area.height;
  // Only numbered ticks need the room: the closest two of them, so many ticks apart.
  const labelled = config.ticks.map((tick, index) => (tick.labelled ? index : -1)).filter((index) => index >= 0);
  const apart = Math.max(1, Math.min(...labelled.slice(1).map((index, at) => index - labelled[at])));
  let number = Math.min(L.maxNumber, (apart * area.width) / (widest * (1.15 * (count - 1) + apart)));
  while (number > 6 && !fitsHeight(number)) {
    number *= 0.94;
  }

  const halfLabel = (widest * number) / 2;
  const left = area.left + halfLabel;
  const right = area.left + area.width - halfLabel;
  const between = (right - left) / (count - 1);
  // The block is the card, the arc's room, the line and the numbers under it, in the middle of the height.
  const cardHeight = number * L.card * 1.5;
  const block = cardHeight + rise(number) + number * L.majorTick / 2 + number * 1.6;
  const top = area.top + Math.max(0, (area.height - block) / 2);
  const cardWidth = (cardText + 0.8) * number * L.card;
  const card: BoardRect = { left: area.left + (area.width - cardWidth) / 2, top, width: cardWidth, height: cardHeight };
  const y = card.top + cardHeight + rise(number);

  const zoneFloor = card.top + cardHeight + gap / 2;
  const ticks = config.ticks.map((tick, index) => {
    const x = left + index * between;
    const tickHeight = number * (tick.labelled ? L.majorTick : L.tick);
    const labelWidth = numberLineUnits(tick.value) * number;
    const zoneHeight = number * L.zoneHeight;
    return {
      value: tick.value,
      x,
      tickHeight,
      label: tick.labelled ? { left: x - labelWidth / 2, top: y + (number * L.majorTick) / 2 + number * 0.25, width: labelWidth, height: number } : null,
      // Round its tick, but never up into the card.
      zone: { left: x - between / 2, top: Math.max(y - zoneHeight / 2, zoneFloor), width: between, height: y + zoneHeight / 2 - Math.max(y - zoneHeight / 2, zoneFloor) },
    };
  });

  const fromIndex = config.from !== null ? config.ticks.findIndex((tick) => tick.value === config.from) : -1;

  return {
    card,
    line: { left: left - number * 0.4, right: right + number * 0.4, y, thickness: Math.max(2, number * L.thickness) },
    ticks,
    number,
    arc: fromIndex >= 0 ? { fromX: ticks[fromIndex].x, height: number * L.arc } : null,
  };
}

// --- true_false: a series of statements, each true or not ----------------------
//
// Statements come one after another — three to eight — each read on a card,
// with a picture where one helps ("The whale is a fish."). The child taps ✓
// when it is true and ✗ when it is not. A right answer brings the next; a
// wrong one shakes, costs a life and shows the right button for a moment
// before the next comes, so the child learns it. The statements arrive in the
// language the game is played in, drawn by DrawnText.

/** A series has this many statements at least, and at most. */
export const TRUE_FALSE_STATEMENTS = { min: 3, max: 8 } as const;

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

function readTruth(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1 ? true : value === 0 ? false : null;
  const text = (extractText(value) ?? "").toLowerCase();
  if (["1", "true", "yes", "y", "კი", "да", "верно", "right"].includes(text)) return true;
  if (["0", "false", "no", "n", "არა", "нет", "неверно", "wrong"].includes(text)) return false;
  return null;
}

/**
 * The game as the players draw it. `statements` are { text, answer, image }
 * — `answer` true or false (a boolean, 1/0, or the word). A statement with no
 * text or no answer is left out, past the most too; fewer than three is no
 * game. A series all true, or all false, is as the author wrote it: the
 * server tells that off, the players play it.
 */
export function normalizeTrueFalseConfig(config: Record<string, unknown>): TrueFalseConfig {
  const bg = normalizeBackground(config);
  const statements = (Array.isArray(config.statements) ? config.statements : [])
    .map((row) => asRecord(row))
    .filter((row): row is Record<string, unknown> => row !== null)
    .map((row) => ({
      // The collapse reads U+202F as a space too; keepNumbersWhole puts it back, so `120 500` is never
      // `120` over `500`, nor drawn as two words of two colours.
      text: keepNumbersWhole((extractText(row.text) ?? "").replace(/\s+/g, " ").trim()),
      image: extractMediaUrl(row.image),
      answer: readTruth(row.answer),
    }))
    .filter((row): row is { text: string; image: string | null; answer: boolean } => row.text !== "" && row.answer !== null)
    .slice(0, TRUE_FALSE_STATEMENTS.max)
    .map((row, index) => ({ id: `statement_${index + 1}`, ...row }));
  const playable = statements.length >= TRUE_FALSE_STATEMENTS.min ? statements : [];

  return {
    statements: playable,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set([bg, ...playable.map((statement) => statement.image)].filter((uri): uri is string => Boolean(uri)))],
  };
}

export type TrueFalseTapResult =
  /** Every statement is answered already. */
  | { type: "ignored" }
  /** The answer is right; `complete` when the statement was the last. */
  | { type: "right"; complete: boolean }
  /** It is not: a mistake. The next statement still comes — `complete` when there is none. */
  | { type: "wrong"; complete: boolean };

/** What a tap on ✓ (`true`) or ✗ (`false`) does at the statement `index`: the whole play rule. */
export function resolveTrueFalseTap(config: Pick<TrueFalseConfig, "statements">, index: number, answer: boolean): TrueFalseTapResult {
  const statement = config.statements[index];
  if (!statement) {
    return { type: "ignored" };
  }
  const complete = index + 1 === config.statements.length;
  return statement.answer === answer ? { type: "right", complete } : { type: "wrong", complete };
}

/** Proportions of the true-or-false game. */
export const TRUE_FALSE_LAYOUT = {
  /** The picture's share of the width, beside the statement, when there is one. */
  pictureShare: 0.36,
  /** The two buttons: as tall as this, within these, in px; twice as wide as tall. */
  buttonShare: 0.3,
  minButton: 56,
  maxButton: 110,
  buttonAspect: 1.5,
} as const;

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
export function layoutTrueFalse(
  stageWidth: number,
  stageHeight: number,
  config: Pick<TrueFalseConfig, "statements">,
  index: number,
  insets: SceneInsets = {},
): TrueFalseLayout | null {
  const L = TRUE_FALSE_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const statement = config.statements[Math.min(index, config.statements.length - 1)];

  if (usableWidth <= 0 || usableHeight <= 0 || !statement) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const withPictures = config.statements.some((item) => item.image);
  // Beside the statement on a wide stage, over it on a tall one.
  const tall = area.height > area.width;
  const pictureSize = withPictures
    ? tall
      ? Math.min(area.height * L.pictureShare - gap / 2, area.width)
      : Math.min(area.width * L.pictureShare - gap / 2, area.height)
    : 0;
  const picture: BoardRect | null = withPictures
    ? tall
      ? { left: area.left + (area.width - pictureSize) / 2, top: area.top, width: pictureSize, height: pictureSize }
      : { left: area.left, top: area.top + (area.height - pictureSize) / 2, width: pictureSize, height: pictureSize }
    : null;
  const column: BoardRect = !withPictures
    ? area
    : tall
      ? { left: area.left, top: area.top + pictureSize + gap, width: area.width, height: area.height - pictureSize - gap }
      : { left: area.left + pictureSize + gap, top: area.top, width: area.width - pictureSize - gap, height: area.height };

  // Two buttons side by side, never wider than their half of the column.
  const button = Math.max(L.minButton, Math.min(L.maxButton, column.height * L.buttonShare, (column.width - gap) / 2 / L.buttonAspect));
  const buttonWidth = button * L.buttonAspect;
  const card: BoardRect = { left: column.left, top: column.top, width: column.width, height: column.height - button - gap };
  const passage = fitPassage(statement.text, card.width * 0.9, card.height * 0.86);
  const lines = passage.lines.map((text, line): TextLineBox => {
    const width = textLineUnits(text) * passage.size;
    return {
      text,
      left: card.left + (card.width - width) / 2,
      top: card.top + (card.height - passage.lines.length * passage.size) / 2 + line * passage.size,
      width,
      height: passage.size,
    };
  });
  const buttonsTop = card.top + card.height + gap;
  const middle = column.left + column.width / 2;

  return {
    picture,
    card,
    lines,
    yes: { left: middle - gap / 2 - buttonWidth, top: buttonsTop, width: buttonWidth, height: button },
    no: { left: middle + gap / 2, top: buttonsTop, width: buttonWidth, height: button },
  };
}

// --- grid_route: a hero steered across a grid, or a route followed ---------------
//
// A grid drawn in code, over a plan where there is one (a park, a room seen
// from above). Steer: the hero stands at the start and a treasure at the goal,
// rocks in the way; the child moves the hero a square at a time with four
// arrows, and reaches the treasure. A move into a rock or off the grid is a
// mistake. Follow: the route is written as steps — "2 ↑, 3 →" — and the child
// taps the square where it ends.

/** A grid has at most this many columns and rows. */
export const GRID_ROUTE_SIZE = { maxColumns: 8, maxRows: 5, minCells: 3 } as const;

export type GridDirection = "up" | "down" | "left" | "right";
export type GridCell = { column: number; row: number };
export type GridRouteStep = { direction: GridDirection; count: number };

export const GRID_DIRECTIONS: readonly GridDirection[] = ["up", "left", "right", "down"];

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

function readGridCell(value: unknown): GridCell | null {
  const record = asRecord(value);
  if (record) {
    const column = extractNumber(record.column ?? record.col ?? record.x);
    const row = extractNumber(record.row ?? record.y);
    return column !== null && row !== null && Number.isInteger(column) && Number.isInteger(row) ? { column, row } : null;
  }
  const text = extractText(value);
  const match = text?.match(/^\s*(\d+)\s*[,:x ]\s*(\d+)\s*$/);
  return match ? { column: Number(match[1]), row: Number(match[2]) } : null;
}

function readGridDirection(value: unknown): GridDirection | null {
  const text = (extractText(value) ?? "").toLowerCase();
  if (["up", "u", "↑", "north", "ზევით", "вверх"].includes(text)) return "up";
  if (["down", "d", "↓", "south", "ქვევით", "вниз"].includes(text)) return "down";
  if (["left", "l", "←", "west", "მარცხნივ", "влево"].includes(text)) return "left";
  if (["right", "r", "→", "east", "მარჯვნივ", "вправо"].includes(text)) return "right";
  return null;
}

/** Where a step of `count` squares in `direction` from `cell` lands. */
export function moveGridCell(cell: GridCell, direction: GridDirection, count = 1): GridCell {
  return {
    column: cell.column + (direction === "right" ? count : direction === "left" ? -count : 0),
    row: cell.row + (direction === "down" ? count : direction === "up" ? -count : 0),
  };
}

function sameGridCell(a: GridCell, b: GridCell): boolean {
  return a.column === b.column && a.row === b.row;
}

/**
 * The game as the players draw it. Squares are counted from 0: column from
 * the left, row from the top. `start` and `goal` are { column, row } or
 * "2,3"; `route` is [{ direction, count }]; `blocked` the rocks. A follow
 * game ends where its route does; a start or goal off the grid, on a rock, a
 * route that leaves the grid, or a goal at the start, is no game.
 */
export function normalizeGridRouteConfig(config: Record<string, unknown>): GridRouteConfig {
  const bg = normalizeBackground(config);
  const plan = extractMediaUrl(config.plan_image);
  const columns = Math.round(extractNumber(config.columns) ?? 5);
  const rows = Math.round(extractNumber(config.rows) ?? 4);
  const sized = columns >= 2 && rows >= 2 && columns <= GRID_ROUTE_SIZE.maxColumns && rows <= GRID_ROUTE_SIZE.maxRows && columns * rows >= GRID_ROUTE_SIZE.minCells;
  const inside = (cell: GridCell) => cell.column >= 0 && cell.row >= 0 && cell.column < columns && cell.row < rows;
  const mode = extractText(config.mode) === "follow" ? "follow" : "steer";
  const start = readGridCell(config.start) ?? { column: 0, row: 0 };
  const blocked = (Array.isArray(config.blocked) ? config.blocked : [])
    .map((cell) => readGridCell(cell))
    .filter((cell): cell is GridCell => cell !== null && inside(cell) && !sameGridCell(cell, start));
  const route = mode === "follow"
    ? (Array.isArray(config.route) ? config.route : [])
      .map((row) => asRecord(row))
      .map((row) => ({ direction: readGridDirection(row?.direction), count: Math.round(extractNumber(row?.count) ?? 1) }))
      .filter((step): step is GridRouteStep => step.direction !== null && step.count >= 1)
    : [];

  let goal: GridCell | null = null;
  if (mode === "follow") {
    let at = start;
    let fine = route.length > 0;
    for (const step of route) {
      at = moveGridCell(at, step.direction, step.count);
      fine = fine && inside(at);
    }
    goal = fine ? at : null;
  } else {
    goal = readGridCell(config.goal);
  }

  const blockedAt = (cell: GridCell) => blocked.some((rock) => sameGridCell(rock, cell));
  const playable = sized && inside(start) && goal !== null && inside(goal) && !sameGridCell(start, goal) && !blockedAt(goal);

  return {
    mode,
    columns: sized ? columns : 0,
    rows: sized ? rows : 0,
    start,
    goal: playable ? goal : null,
    route: playable ? route : [],
    blocked: playable ? blocked : [],
    plan_image: plan,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, plan].filter((uri): uri is string => Boolean(uri)),
  };
}

export type GridRouteMoveResult =
  /** No game, or the treasure is reached already. */
  | { type: "ignored" }
  /** The hero stepped; `arrived` when it stands on the treasure. */
  | { type: "moved"; at: GridCell; arrived: boolean }
  /** A rock or the edge: the hero stays, and it is a mistake. */
  | { type: "blocked"; at: GridCell };

/** Steer mode: what an arrow does with the hero at `at`. */
export function resolveGridRouteMove(config: Pick<GridRouteConfig, "columns" | "rows" | "goal" | "blocked">, at: GridCell, direction: GridDirection): GridRouteMoveResult {
  if (!config.goal || sameGridCell(at, config.goal)) {
    return { type: "ignored" };
  }
  const next = moveGridCell(at, direction);
  const off = next.column < 0 || next.row < 0 || next.column >= config.columns || next.row >= config.rows;
  if (off || config.blocked.some((rock) => sameGridCell(rock, next))) {
    return { type: "blocked", at };
  }
  return { type: "moved", at: next, arrived: sameGridCell(next, config.goal) };
}

/** Follow mode: what a tap on a square does. */
export function resolveGridRouteTap(config: Pick<GridRouteConfig, "columns" | "rows" | "goal">, cell: GridCell): { type: "ignored" } | { type: "right" } | { type: "wrong" } {
  if (!config.goal || cell.column < 0 || cell.row < 0 || cell.column >= config.columns || cell.row >= config.rows) {
    return { type: "ignored" };
  }
  return sameGridCell(cell, config.goal) ? { type: "right" } : { type: "wrong" };
}

/** The fewest moves from the start to the goal round the rocks; -1 when there is no way. */
export function gridRouteShortest(config: Pick<GridRouteConfig, "columns" | "rows" | "start" | "goal" | "blocked">): number {
  if (!config.goal) return -1;
  const key = (cell: GridCell) => `${cell.column},${cell.row}`;
  const seen = new Set([key(config.start)]);
  let frontier = [config.start];
  for (let steps = 1; frontier.length > 0; steps++) {
    const next: GridCell[] = [];
    for (const cell of frontier) {
      for (const direction of GRID_DIRECTIONS) {
        const to = moveGridCell(cell, direction);
        if (to.column < 0 || to.row < 0 || to.column >= config.columns || to.row >= config.rows) continue;
        if (config.blocked.some((rock) => sameGridCell(rock, to)) || seen.has(key(to))) continue;
        if (sameGridCell(to, config.goal)) return steps;
        seen.add(key(to));
        next.push(to);
      }
    }
    frontier = next;
  }
  return -1;
}

/** Proportions of the grid game. */
export const GRID_ROUTE_LAYOUT = {
  /** The grid's share of the width, the controls beside it, tried in turn. */
  sideShares: [0.6, 0.66, 0.72],
  /** An arrow button: as tall as this, within these, in px. */
  minButton: 52,
  maxButton: 96,
  /** A step of the route: a line this tall within these. */
  minStep: 28,
  maxStep: 56,
  /** A square to tap in follow mode is never smaller than this, in px. */
  minCell: 40,
} as const;

export type GridRouteLayout = {
  /** The grid, and one square's size. */
  grid: BoardRect;
  cell: number;
  /** Steer: the four arrows in a cross. */
  arrows: Array<BoardRect & { direction: GridDirection }>;
  /** Follow: the route's card and a box a step. */
  routeCard: BoardRect | null;
  steps: BoardRect[];
};

/** Where a square stands on the stage. */
export function gridRouteCellRect(layout: Pick<GridRouteLayout, "grid" | "cell">, cell: GridCell): BoardRect {
  return { left: layout.grid.left + cell.column * layout.cell, top: layout.grid.top + cell.row * layout.cell, width: layout.cell, height: layout.cell };
}

/**
 * Where everything of the grid game goes. The background covers the stage;
 * the grid stands as big as it can at the left, its squares square, and
 * beside it the four arrows in a cross (steer) or the route's steps one under
 * the other (follow). Inside the stage less `insets`.
 */
export function layoutGridRoute(
  stageWidth: number,
  stageHeight: number,
  config: Pick<GridRouteConfig, "mode" | "columns" | "rows" | "goal" | "route">,
  insets: SceneInsets = {},
): GridRouteLayout | null {
  const L = GRID_ROUTE_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);

  if (usableWidth <= 0 || usableHeight <= 0 || !config.goal || config.columns === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  let best: { score: number; layout: GridRouteLayout } | null = null;

  L.sideShares.forEach((share) => {
    const slot: BoardRect = { left: area.left, top: area.top, width: area.width * share - gap / 2, height: area.height };
    const rest: BoardRect = { left: slot.left + slot.width + gap, top: area.top, width: area.width - slot.width - gap, height: area.height };
    const cell = Math.min(slot.width / config.columns, slot.height / config.rows);
    const grid: BoardRect = {
      left: slot.left + (slot.width - cell * config.columns) / 2,
      top: slot.top + (slot.height - cell * config.rows) / 2,
      width: cell * config.columns,
      height: cell * config.rows,
    };

    let arrows: GridRouteLayout["arrows"] = [];
    let routeCard: BoardRect | null = null;
    let steps: BoardRect[] = [];
    let control = 0;

    if (config.mode === "steer") {
      // A cross three buttons wide and three high.
      const button = Math.min(L.maxButton, (rest.width - gap) / 3, (rest.height - gap) / 3);
      control = button;
      const middle = { x: rest.left + rest.width / 2, y: rest.top + rest.height / 2 };
      const at = (dx: number, dy: number, direction: GridDirection) => ({
        direction,
        left: middle.x - button / 2 + dx * (button + gap / 3),
        top: middle.y - button / 2 + dy * (button + gap / 3),
        width: button,
        height: button,
      });
      arrows = [at(0, -1, "up"), at(-1, 0, "left"), at(1, 0, "right"), at(0, 1, "down")];
    } else {
      // The steps one under the other on a card: an arrow and its count.
      const count = Math.max(config.route.length, 1);
      const line = Math.min(L.maxStep, (rest.height * 0.9) / (count * 1.3 + 0.4), (rest.width * 0.8) / 3);
      control = line;
      const cardHeight = line * (count * 1.3 + 0.4);
      const cardWidth = line * 3.4;
      routeCard = { left: rest.left + (rest.width - cardWidth) / 2, top: rest.top + (rest.height - cardHeight) / 2, width: cardWidth, height: cardHeight };
      steps = config.route.map((_step, index) => ({ left: routeCard!.left + line * 0.4, top: routeCard!.top + line * 0.3 + index * line * 1.3, width: line * 2.6, height: line }));
    }

    const enough = config.mode === "steer" ? control >= L.minButton : control >= L.minStep && cell >= L.minCell;
    const score = Math.min(cell, control * 1.5) + (enough ? 0 : -100) + cell * 1e-3;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { grid, cell, arrows, routeCard, steps } };
    }
  });

  return (best as { score: number; layout: GridRouteLayout } | null)?.layout ?? null;
}

/// --- chart_read: a chart read, and questions about it ---------------------------
//
// A chart the game draws: two to five bars, each with a library picture under
// it (apples, pears, plums picked). Bars: a coloured column against a numbered
// scale. Pictures: the picture itself stacked as many times as it counts — a
// pictograph, two abreast where that makes them bigger. One to three questions
// are asked in turn on a card beside it, in words of the game's language with
// the bars' pictures among them: which
// is the most, which the fewest (a tap on its bar), how many of one, how many
// more of one than of another (a tap on a number), which two make a number
// together (a tap on two bars). A wrong answer costs a life and the question
// stays.
//
// A pictograph can have a key, as the Georgian grade 3 textbook draws them
// (pp. 66, 74, 87): one sign — a library picture, a book, a fish, a star —
// stands for `unit` things (2 to 10), the same sign stacked in every bar and
// drawn once more under the chart, "sign = 3". The bars' pictures under them
// say whose or where (a child, a class, a basket); a bar's value is still the
// number of signs, and every answer is in things: a count is value × unit, a
// difference (a − b) × unit. With an even unit a bar may end in half a sign
// (3.5 signs of 2 books = 7). One question more is the key's own: "35 in all —
// how many does one sign stand for?", the key showing "?" until it is answered.

export const CHART_READ_SIZE = { minBars: 2, maxBars: 5, maxValue: 20, maxPictures: 10, maxQuestions: 3, maxUnit: 10 } as const;

/** The bars' colours, in turn: a toy's own, the same in both players. */
export const CHART_BAR_COLORS = ["#ff9f43", "#28bbf9", "#34d399", "#f472b6", "#a78bfa"] as const;

/**
 * The questions as each language says them; {a} and {b} are the bars'
 * pictures, {x} the number the question gives. `unit` is asked of a chart
 * with a key alone.
 */
export const CHART_WORDS = {
  ka: {
    most: "რომელი არის ყველაზე მეტი?", least: "რომელი არის ყველაზე ცოტა?", count: "რამდენია {a}?", difference: "რამდენით მეტია {a}, ვიდრე {b}?",
    pair: "რომელი ორი არის ერთად {x}?", unit: "სულ {x}-ია. რამდენს ნიშნავს ერთი სურათი?",
  },
  ru: {
    most: "Чего больше всего?", least: "Чего меньше всего?", count: "Сколько {a}?", difference: "На сколько {a} больше, чем {b}?",
    pair: "Каких двух вместе {x}?", unit: "Всего {x}. Сколько обозначает одна картинка?",
  },
  en: {
    most: "Which is the most?", least: "Which is the fewest?", count: "How many {a}?", difference: "How many more {a} than {b}?",
    pair: "Which two make {x} together?", unit: "{x} in all. How many does one picture stand for?",
  },
} as const;

/**
 * The questions of a chart whose key has a sign, {s}: the sign is what is
 * counted, the bars are whose it is ("how many books has Akaki?").
 */
export const CHART_KEY_WORDS = {
  ka: {
    most: "რომელს აქვს ყველაზე მეტი {s}?", least: "რომელს აქვს ყველაზე ნაკლები {s}?", count: "რამდენი {s} აქვს {a}-ს?",
    difference: "რამდენით მეტი {s} აქვს {a}-ს, ვიდრე {b}-ს?", pair: "რომელ ორს აქვს ერთად {x} {s}?", unit: "სულ {x} {s}-ია. რამდენს ნიშნავს ერთი {s}?",
  },
  ru: {
    most: "У кого больше всего {s}?", least: "У кого меньше всего {s}?", count: "Сколько {s} у {a}?",
    difference: "На сколько {s} больше у {a}, чем у {b}?", pair: "У каких двух вместе {x} {s}?", unit: "Всего {x} {s}. Сколько обозначает один {s}?",
  },
  en: {
    most: "Which has the most {s}?", least: "Which has the fewest {s}?", count: "How many {s} has {a}?",
    difference: "How many more {s} has {a} than {b}?", pair: "Which two have {x} {s} together?", unit: "{x} {s} in all. How many does one {s} stand for?",
  },
} as const;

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
export function chartQuestionTakesBar(question: Pick<ChartQuestion, "ask">): boolean {
  return question.ask === "most" || question.ask === "least" || question.ask === "pair";
}

/** Whether the key's number is "?" at the question `index`: while its own question is not answered. */
export function chartKeyHidden(config: Pick<ChartReadConfig, "questions">, index: number): boolean {
  return config.questions[index]?.ask === "unit";
}

/** How many things a bar counts: its signs times the key's unit. */
export function chartBarThings(config: Pick<ChartReadConfig, "unit">, bar: Pick<ChartBar, "value">): number {
  return Math.round(bar.value * config.unit);
}

/**
 * The numbers a child who misreads would pick: one off either way first, then
 * the other numbers of the question; three of them, none below 0.
 */
function chartConfusions(answer: number, near: number[]): number[] {
  return chartPick(answer, [answer + 1, answer - 1, ...near, answer + 2, answer - 2, answer + 3], 0);
}

/** The right number and the first three of `pool` that are whole, `least` or more and none of the others; smallest first. */
function chartPick(answer: number, pool: number[], least: number): number[] {
  const picked: number[] = [];
  for (const value of pool) {
    if (Number.isInteger(value) && value >= least && value !== answer && !picked.includes(value) && picked.length < 3) {
      picked.push(value);
    }
  }
  for (let step = 1; picked.length < 3; step += 1) {
    if (!picked.includes(answer + step)) picked.push(answer + step);
  }
  return [answer, ...picked].sort((a, b) => a - b);
}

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
export function normalizeChartReadConfig(config: Record<string, unknown>): ChartReadConfig {
  const bg = normalizeBackground(config);
  const style = extractText(config.style) === "pictures" ? "pictures" : "bars";
  const asksUnit = extractNumber(config.unit);
  const unit = style === "pictures" && asksUnit !== null && Number.isInteger(asksUnit) && asksUnit >= 2 && asksUnit <= CHART_READ_SIZE.maxUnit ? asksUnit : 1;
  const sign = unit > 1 ? extractMediaUrl(config.sign) : null;
  const halves = unit % 2 === 0;
  const most = style === "pictures" ? CHART_READ_SIZE.maxPictures : CHART_READ_SIZE.maxValue;
  const bars = (Array.isArray(config.bars) ? config.bars : [])
    .map((row) => asRecord(row))
    .map((row) => ({ image: extractMediaUrl(row?.image), value: extractNumber(row?.value) }))
    .filter((row): row is { image: string; value: number } => Boolean(row.image) && row.value !== null
      && (Number.isInteger(row.value) || (halves && Number.isInteger(row.value * 2))) && row.value >= 0 && row.value <= most)
    .slice(0, CHART_READ_SIZE.maxBars)
    .map((row, index) => ({ id: `bar_${index + 1}`, image: row.image, value: row.value, color: CHART_BAR_COLORS[index % CHART_BAR_COLORS.length] }));
  const values = bars.map((bar) => bar.value);
  const things = values.map((value) => Math.round(value * unit));
  const top = Math.max(0, ...values);
  const asked = extractNumber(config.scale_step);
  const scaleStep = asked !== null && Number.isInteger(asked) && asked >= 1 && asked <= 10 ? asked : top <= 10 ? 1 : 2;
  const scaleMax = Math.max(scaleStep, Math.ceil(top / scaleStep) * scaleStep);
  const barAt = (value: unknown): number | null => {
    const index = extractNumber(value);
    return index !== null && Number.isInteger(index) && index >= 0 && index < bars.length ? index : null;
  };
  const only = (target: number): number | null => (values.filter((value) => value === target).length === 1 ? values.indexOf(target) : null);
  // A keyed count's slips: a sign more or fewer, the signs counted and the key forgotten.
  const keyed = (answer: number, signs: number) => chartPick(answer, [answer - unit, answer + unit, signs, answer + unit * 2, answer - unit * 2, answer + 1, answer - 1], 0);

  const questions: ChartQuestion[] = [];
  for (const row of Array.isArray(config.questions) ? config.questions : []) {
    const record = asRecord(row);
    const ask = extractText(record?.ask);
    let question: Omit<ChartQuestion, "id"> | null = null;
    if (ask === "most" || ask === "least") {
      const answer = only(ask === "most" ? Math.max(...values) : Math.min(...values));
      question = answer === null ? null : { ask, bar: null, other: null, answer, options: [], total: null };
    } else if (ask === "count") {
      const bar = barAt(record?.bar);
      question = bar === null ? null : {
        ask, bar, other: null, answer: things[bar], total: null,
        options: unit > 1 ? keyed(things[bar], Math.ceil(values[bar])) : chartConfusions(values[bar], values.filter((_value, index) => index !== bar)),
      };
    } else if (ask === "difference") {
      const bar = barAt(record?.bar);
      const other = barAt(record?.other);
      question = bar === null || other === null || values[bar] <= values[other] ? null : {
        ask, bar, other, answer: things[bar] - things[other], total: null,
        options: unit > 1
          ? keyed(things[bar] - things[other], values[bar] - values[other])
          : chartConfusions(values[bar] - values[other], [values[bar], values[other]]),
      };
    } else if (ask === "pair") {
      const bar = barAt(record?.bar);
      const other = barAt(record?.other);
      if (bar !== null && other !== null && bar !== other) {
        const total = things[bar] + things[other];
        const low = Math.min(bar, other);
        const high = Math.max(bar, other);
        // No other two bars make the same together.
        const alone = things.every((first, i) => things.every((second, j) => j <= i || first + second !== total || (i === low && j === high)));
        question = alone ? { ask, bar, other, answer: bar, options: [], total } : null;
      }
    } else if (ask === "unit" && unit > 1 && !questions.some((item) => item.ask === "unit")) {
      const total = things.reduce((sum, value) => sum + value, 0);
      const signs = values.reduce((sum, value) => sum + value, 0);
      question = { ask, bar: null, other: null, answer: unit, total, options: chartPick(unit, [unit - 1, unit + 1, signs, unit + 2, unit - 2], 1) };
    }
    if (question && questions.length < CHART_READ_SIZE.maxQuestions) {
      // The key's own question goes first: it is no question once the key shows its number.
      const entry: ChartQuestion = { id: "", ...question };
      if (entry.ask === "unit") questions.unshift(entry);
      else questions.push(entry);
    }
  }
  questions.forEach((question, at) => {
    question.id = `question_${at + 1}`;
  });

  const playable = bars.length >= CHART_READ_SIZE.minBars && questions.length > 0;

  return {
    style,
    bars: playable ? bars : [],
    scaleMax,
    scaleStep,
    unit,
    sign,
    questions: playable ? questions : [],
    language: extractText(config.language) ?? "ka",
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set([bg, ...(playable ? [sign, ...bars.map((bar) => bar.image)] : [])].filter((uri): uri is string => Boolean(uri)))],
  };
}

export type ChartReadTapResult =
  /** Every question is answered already, or the tap is none of this question's. */
  | { type: "ignored" }
  /** Two bars asked: the first is held by its tap, or let go when tapped again. */
  | { type: "held" }
  | { type: "released" }
  /** The answer is right; `complete` when the question was the last. */
  | { type: "right"; complete: boolean }
  /** It is not: a mistake, and the question stays. */
  | { type: "wrong" };

/**
 * What a tap does at the question `index`: `pick` is the bar tapped (from 0)
 * where a bar is asked, the number tapped where a number is. Where two bars
 * are asked ("pair"), `held` is the bar the first tap holds: the second tap
 * answers.
 */
export function resolveChartReadTap(
  config: Pick<ChartReadConfig, "questions" | "bars">,
  index: number,
  pick: number,
  held: number | null = null,
): ChartReadTapResult {
  const question = config.questions[index];
  if (!question) {
    return { type: "ignored" };
  }
  const fits = chartQuestionTakesBar(question) ? pick >= 0 && pick < config.bars.length : question.options.includes(pick);
  if (!fits) {
    return { type: "ignored" };
  }
  const complete = index + 1 === config.questions.length;
  if (question.ask === "pair") {
    if (held === null || held < 0 || held >= config.bars.length) return { type: "held" };
    if (held === pick) return { type: "released" };
    const two = [held, pick].sort((a, b) => a - b);
    const right = [question.bar ?? -1, question.other ?? -1].sort((a, b) => a - b);
    return two[0] === right[0] && two[1] === right[1] ? { type: "right", complete } : { type: "wrong" };
  }
  return pick === question.answer ? { type: "right", complete } : { type: "wrong" };
}

/** A piece of a question as it is set on its card: a word, a bar's picture, or the key's sign. */
export type ChartQuestionPiece =
  | { text: string; bar?: undefined; sign?: undefined }
  | { bar: number; text?: undefined; sign?: undefined }
  | { sign: true; text?: undefined; bar?: undefined };

/**
 * The question in the game's language, Georgian where it has none, cut into
 * its words and pictures; `glued` marks a piece that follows the one before
 * with no space ("?" after a picture). `sign`: the chart's key has a sign,
 * and the question counts it (`CHART_KEY_WORDS`).
 */
export function chartQuestionPieces(
  question: Pick<ChartQuestion, "ask" | "bar" | "other"> & { total?: number | null },
  language: string,
  sign = false,
): Array<ChartQuestionPiece & { glued: boolean }> {
  const lang = (language in CHART_WORDS ? language : "ka") as keyof typeof CHART_WORDS;
  const words = (sign ? CHART_KEY_WORDS : CHART_WORDS)[lang];
  const pieces: Array<ChartQuestionPiece & { glued: boolean }> = [];
  for (const part of words[question.ask].split(/(\{a\}|\{b\}|\{s\})/)) {
    if (part === "{a}" || part === "{b}") {
      pieces.push({ bar: (part === "{a}" ? question.bar : question.other) ?? 0, glued: false });
      continue;
    }
    if (part === "{s}") {
      pieces.push({ sign: true, glued: false });
      continue;
    }
    part.replace(/\{x\}/g, String(question.total ?? 0)).split(/(\s+)/).forEach((word, at) => {
      if (word.trim() === "") return;
      pieces.push({ text: word, glued: at === 0 && pieces.length > 0 });
    });
  }
  return pieces;
}

/** Proportions of the chart game. */
export const CHART_READ_LAYOUT = {
  /** The chart's share of the width on a wide stage, of the height on a tall one. */
  chartShare: 0.58,
  /** The pictures under the bars: of the chart's height at most, and in px. */
  iconShare: 0.17,
  maxIcon: 72,
  /** A bar's column, of its slot's width. */
  barShare: 0.62,
  /** A number of the scale: this tall within these, and its box this many heights wide. */
  minScaleLine: 12,
  maxScaleLine: 26,
  scaleUnits: 1.9,
  /** The question's line, in px at most; a picture in it is this many lines wide. */
  maxCardLine: 44,
  pieceIcon: 1.3,
  /** A number to tap: no smaller than this, no bigger than that, this wide for its height. */
  minOption: 48,
  maxOption: 92,
  optionAspect: 1.4,
  /** The key under a pictograph's floor ("sign = 3"): of the chart's height, and in px. */
  keyShare: 0.13,
  minKey: 24,
  maxKey: 60,
} as const;

export type ChartReadBarLayout = {
  /** Bars: the coloured column (0 tall for 0). Pictures: null. */
  column: BoardRect | null;
  /** Pictures: one box a unit, from the bottom up; `part` 0.5 on half a sign, its left half shown. Bars: empty. */
  units: Array<BoardRect & { part?: number }>;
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
  scale: Array<{ value: number; y: number; label: BoardRect }>;
  bars: ChartReadBarLayout[];
  /** The question's card and its words and pictures. */
  card: BoardRect;
  pieces: Array<ChartQuestionPiece & BoardRect>;
  /** The numbers to tap, where a number is asked. */
  options: Array<BoardRect & { value: number }>;
  /** A pictograph's key under its floor: the sign, "=", and the number (or "?", `chartKeyHidden`). Null with no key. */
  key: { icon: BoardRect; equals: BoardRect; value: BoardRect } | null;
};

/**
 * Where everything of the question `index` goes. The background covers the
 * stage; the chart stands on a panel at the left (on top of a tall stage), the
 * question's card and the numbers to tap beside it. The chart and the card's
 * room are the same for every question, so nothing moves as they change.
 */
export function layoutChartRead(
  stageWidth: number,
  stageHeight: number,
  config: Pick<ChartReadConfig, "style" | "bars" | "scaleMax" | "scaleStep" | "questions" | "language"> & Partial<Pick<ChartReadConfig, "unit" | "sign">>,
  index: number,
  insets: SceneInsets = {},
): ChartReadLayout | null {
  const L = CHART_READ_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const question = config.questions[Math.min(index, config.questions.length - 1)];

  if (usableWidth <= 0 || usableHeight <= 0 || !question || config.bars.length === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: originX + edge,
    top: originY + edge,
    width: Math.max(usableWidth - edge * 2, 1),
    height: Math.max(usableHeight - edge * 2, 1),
  };
  const tall = area.height > area.width;
  const chart: BoardRect = tall
    ? { left: area.left, top: area.top, width: area.width, height: area.height * L.chartShare - gap / 2 }
    : { left: area.left, top: area.top, width: area.width * L.chartShare - gap / 2, height: area.height };
  const column: BoardRect = tall
    ? { left: area.left, top: chart.top + chart.height + gap, width: area.width, height: area.height - chart.height - gap }
    : { left: chart.left + chart.width + gap, top: area.top, width: area.width - chart.width - gap, height: area.height };

  // The chart: the scale at the left (bars), the pictures along the floor.
  const pad = Math.max(gap / 2, Math.min(chart.width, chart.height) * 0.05);
  const panel: BoardRect = { left: chart.left + pad, top: chart.top + pad, width: chart.width - pad * 2, height: chart.height - pad * 2 };
  // A pictograph's key takes a row at the bottom of the panel, under the bars' pictures.
  const unit = config.style === "pictures" && (config.unit ?? 1) > 1 ? (config.unit ?? 1) : 1;
  const keyLine = unit > 1 ? Math.max(L.minKey, Math.min(L.maxKey, panel.height * L.keyShare)) : 0;
  const keyGap = unit > 1 ? gap / 2 : 0;
  const inner: BoardRect = { ...panel, height: Math.max(panel.height - keyLine - keyGap, 1) };
  const count = config.bars.length;
  const lines = config.scaleMax / config.scaleStep + 1;
  const scaleLine = config.style === "bars"
    ? Math.max(L.minScaleLine, Math.min(L.maxScaleLine, (inner.height * (1 - L.iconShare)) / lines * 0.8))
    : 0;
  const scaleWidth = config.style === "bars" ? scaleLine * L.scaleUnits : 0;
  const slotRoom = inner.width - scaleWidth - (scaleWidth > 0 ? gap / 3 : 0);
  const slot = slotRoom / count;
  const icon = Math.min(L.maxIcon, inner.height * L.iconShare, slot * 0.8);
  const plot: BoardRect = {
    left: inner.left + inner.width - slotRoom,
    top: inner.top + scaleLine / 2,
    width: slotRoom,
    height: Math.max(inner.height - icon - gap / 2 - scaleLine / 2, 1),
  };
  const floor = plot.top + plot.height;
  const scale = config.style === "bars"
    ? Array.from({ length: lines }, (_unused, line) => {
      const value = line * config.scaleStep;
      const y = floor - (value / config.scaleMax) * plot.height;
      return { value, y, label: { left: inner.left, top: y - scaleLine / 2, width: scaleWidth, height: scaleLine } };
    })
    : [];
  // A pictograph stacks its pictures one above the other, or two abreast where that makes them bigger.
  const tallest = Math.max(1, ...config.bars.map((bar) => Math.ceil(bar.value)));
  const single = Math.min(slot * 0.8, plot.height / tallest);
  const paired = Math.min((slot * 0.8) / 2, plot.height / Math.ceil(tallest / 2));
  const abreast = config.style === "pictures" && paired > single * 1.15 ? 2 : 1;
  const box = config.style === "pictures" ? (abreast === 2 ? paired : single) : 0;
  const bars = config.bars.map((bar, at): ChartReadBarLayout => {
    const middle = plot.left + slot * (at + 0.5);
    const height = config.style === "bars" ? (bar.value / config.scaleMax) * plot.height : 0;
    return {
      column: config.style === "bars" ? { left: middle - (slot * L.barShare) / 2, top: floor - height, width: slot * L.barShare, height } : null,
      units: config.style === "pictures"
        ? Array.from({ length: Math.ceil(bar.value) }, (_unused, step) => ({
          left: middle - (box * abreast) / 2 + (step % abreast) * box + box * 0.04,
          top: floor - (Math.floor(step / abreast) + 1) * box + box * 0.04,
          width: box * 0.92,
          height: box * 0.92,
          ...(step + 1 > bar.value ? { part: 0.5 } : {}),
        }))
        : [],
      icon: { left: middle - icon / 2, top: floor + gap / 2, width: icon, height: icon },
      zone: { left: plot.left + slot * at, top: plot.top, width: slot, height: plot.height + gap / 2 + icon },
    };
  });

  // The numbers to tap, two in a row under the card, where any question asks one.
  const asksNumbers = config.questions.some((item) => !chartQuestionTakesBar(item));
  const optionHeight = asksNumbers
    ? Math.max(L.minOption, Math.min(L.maxOption, (column.width - gap) / 2 / L.optionAspect, (column.height * 0.55 - gap) / 2))
    : 0;
  const optionWidth = optionHeight * L.optionAspect;
  const optionsHeight = asksNumbers ? optionHeight * 2 + gap : 0;
  const card: BoardRect = { left: column.left, top: column.top, width: column.width, height: Math.max(column.height - optionsHeight - (asksNumbers ? gap : 0), 1) };
  const optionsTop = card.top + card.height + gap;
  const options = question.options.map((value, at) => {
    const row = Math.floor(at / 2);
    const inRow = Math.min(2, question.options.length - row * 2);
    const rowLeft = column.left + (column.width - (inRow * optionWidth + (inRow - 1) * gap)) / 2;
    return { value, left: rowLeft + (at % 2) * (optionWidth + gap), top: optionsTop + row * (optionHeight + gap), width: optionWidth, height: optionHeight };
  });

  // The question set as big as it goes on its card, in rows, every row in the middle.
  const pieces = chartQuestionPieces(question, config.language, unit > 1 && Boolean(config.sign));
  const room = { width: card.width * 0.9, height: card.height * 0.86 };
  const widthOf = (piece: ChartQuestionPiece, size: number) => (piece.text !== undefined ? textLineUnits(piece.text) * size : size * L.pieceIcon);
  const set = (size: number) => {
    const space = size * 0.22;
    const rows: Array<Array<{ piece: ChartQuestionPiece; width: number; before: number }>> = [[]];
    let used = 0;
    for (const piece of pieces) {
      const width = widthOf(piece, size);
      const before = rows[rows.length - 1].length === 0 ? 0 : piece.glued ? 0 : space;
      if (used + before + width > room.width && rows[rows.length - 1].length > 0 && !piece.glued) {
        rows.push([{ piece, width, before: 0 }]);
        used = width;
      } else {
        rows[rows.length - 1].push({ piece, width, before });
        used += before + width;
      }
    }
    return rows;
  };
  const fits = (size: number) => {
    const rows = set(size);
    const line = size * L.pieceIcon;
    return rows.length * line <= room.height && rows.every((row) => row.reduce((sum, item) => sum + item.before + item.width, 0) <= room.width + 1e-6);
  };
  let size: number = L.maxCardLine;
  if (!fits(size)) {
    let low = 0;
    let high: number = L.maxCardLine;
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;
      if (fits(middle)) low = middle;
      else high = middle;
    }
    size = low;
  }
  const rows = set(size);
  const line = size * L.pieceIcon;
  const placed: ChartReadLayout["pieces"] = [];
  rows.forEach((row, at) => {
    const rowWidth = row.reduce((sum, item) => sum + item.before + item.width, 0);
    let x = card.left + (card.width - rowWidth) / 2;
    const y = card.top + (card.height - rows.length * line) / 2 + at * line;
    for (const item of row) {
      x += item.before;
      const piece = item.piece;
      placed.push(piece.text !== undefined
        ? { text: piece.text, left: x, top: y + (line - size) / 2, width: item.width, height: size }
        : piece.sign
          ? { sign: true, left: x, top: y, width: item.width, height: line }
          : { bar: piece.bar, left: x, top: y, width: item.width, height: line });
      x += item.width;
    }
  });

  // The key: the sign, "=", the number, side by side in the middle of its row.
  let key: ChartReadLayout["key"] = null;
  if (unit > 1) {
    const top = panel.top + panel.height - keyLine;
    const glyph = keyLine * 0.62;
    const digits = String(unit).length;
    const width = keyLine + glyph + glyph * digits + gap / 2;
    const left = panel.left + (panel.width - width) / 2;
    key = {
      icon: { left, top, width: keyLine, height: keyLine },
      equals: { left: left + keyLine + gap / 4, top: top + (keyLine - glyph) / 2, width: glyph, height: glyph },
      value: { left: left + keyLine + glyph + gap / 2, top: top + (keyLine - glyph) / 2, width: glyph * digits, height: glyph },
    };
  }

  return { chart, plot, scale, bars, card, pieces: placed, options, key };
}

// --- find_in_scene: every one of a kind found on a big picture -----------------
//
// A big picture or a photo, shown whole like label_diagram's sheet — never
// cropped, nothing on it moved — and a card beside it with what to find (its
// picture) and a dot for each one there is: three towers, five bunches of
// grapes. The child taps them on the picture; one found is ringed and its dot
// fills. A tap on nothing is a miss and costs a life, so tapping everywhere
// does not win. The things are points of the picture itself or pictures the
// author stood on it, ticked in the Scene Composer; the rest only stand there.

export const FIND_IN_SCENE_TARGETS = { min: 2, max: 8 } as const;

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
  board: { width: number; height: number } | null;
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
export function normalizeFindInSceneConfig(config: Record<string, unknown>): FindInSceneConfig {
  const clampPercent = (value: number | null) => Math.max(0, Math.min(100, value ?? 0));
  let targets = 0;
  const things = (Array.isArray(config.placements) ? config.placements : [])
    .map((raw) => asRecord(raw))
    .map((record) => {
      if (!record) return null;
      const image = extractMediaUrl(record.image);
      const x = clampPercent(extractNumber(record.x));
      const y = clampPercent(extractNumber(record.y));
      const width = Math.min(100 - x, clampPercent(extractNumber(record.width)));
      const height = Math.min(100 - y, clampPercent(extractNumber(record.height)));
      const wanted = Boolean(record.target) && targets < FIND_IN_SCENE_TARGETS.max;
      if (width <= 0 || height <= 0 || (!image && !wanted)) return null;
      if (wanted) targets += 1;
      return { image, x, y, width, height, target: wanted };
    })
    .filter((thing): thing is NonNullable<typeof thing> => Boolean(thing))
    .map((thing, index): FindInSceneThing => ({ id: `thing_${index + 1}`, ...thing }));
  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);
  const bg = extractMediaUrl(config.bg_image);
  const wanted = things.filter((thing) => thing.target);
  const playable = Boolean(bg) && wanted.length >= FIND_IN_SCENE_TARGETS.min && boardWidth !== null && boardHeight !== null && boardWidth > 0 && boardHeight > 0;
  const icon = extractMediaUrl(config.icon) ?? wanted.find((thing) => thing.image)?.image ?? null;

  return {
    things: playable ? things : [],
    targets: playable ? wanted.map((thing) => thing.id) : [],
    icon: playable ? icon : null,
    board: playable ? { width: boardWidth as number, height: boardHeight as number } : null,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set([bg, icon, ...things.map((thing) => thing.image)].filter((uri): uri is string => Boolean(uri)))],
  };
}

export type FindInSceneTapResult =
  /** Every one is found already, or the tap is on one found before: nothing happens. */
  | { type: "ignored" }
  /** One more found; `complete` when it was the last. */
  | { type: "found"; id: string; complete: boolean }
  /** Nothing to find there: a mistake. */
  | { type: "miss" };

/**
 * What a tap at `point` — in percent of the picture — does, `found` the ids
 * found so far. A thing is hit inside its box grown by `slop` (percent of the
 * picture each way, so a small point takes a finger); of two, the nearer
 * middle wins.
 */
export function resolveFindInSceneTap(
  config: Pick<FindInSceneConfig, "things" | "targets">,
  found: readonly string[],
  point: { x: number; y: number },
  slop: { x: number; y: number } = { x: 0, y: 0 },
): FindInSceneTapResult {
  if (config.targets.length === 0 || found.length >= config.targets.length) {
    return { type: "ignored" };
  }
  const hits = config.things
    .filter((thing) => thing.target)
    .filter((thing) => {
      const grow = (size: number, pad: number) => Math.max(0, pad - size / 2);
      const dx = grow(thing.width, slop.x);
      const dy = grow(thing.height, slop.y);
      return point.x >= thing.x - dx && point.x <= thing.x + thing.width + dx && point.y >= thing.y - dy && point.y <= thing.y + thing.height + dy;
    })
    .sort((a, b) => {
      const distance = (thing: FindInSceneThing) => Math.hypot(thing.x + thing.width / 2 - point.x, thing.y + thing.height / 2 - point.y);
      return distance(a) - distance(b);
    });
  if (hits.length === 0) {
    return { type: "miss" };
  }
  const fresh = hits.find((thing) => !found.includes(thing.id));
  if (!fresh) {
    return { type: "ignored" };
  }
  return { type: "found", id: fresh.id, complete: found.length + 1 === config.targets.length };
}

/** Proportions of the find game. */
export const FIND_IN_SCENE_LAYOUT = {
  /** The strip at the top with what to find and a dot for each: its height, of the free height, within these in px. */
  stripShare: 0.16,
  minStrip: 56,
  maxStrip: 92,
  /** Inside the strip: the room round the picture and the dots, and a dot, of the strip's height. */
  stripPad: 0.12,
  dotShare: 0.56,
  /**
   * A slot of the strip is a square as big as the picture of what to find,
   * with a dot in its middle: a thing found lands there in place of the dot,
   * as big as the example, not shrunk into the dot (owner, 2026-11-04). From
   * the picture to a slot and from slot to slot, this much of the strip's
   * height. A strip short of width is made lower, so the slots stay the
   * example's size.
   */
  slotGap: 0.06,
  /** In px: the white rim the players draw round a picture shown whole; the layout leaves it room. */
  sheetRim: 6,
  /** A thing is hit this far round its middle at least, in px. */
  minHit: 44,
} as const;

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
  slop: { x: number; y: number };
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
export function layoutFindInScene(
  stageWidth: number,
  stageHeight: number,
  config: Pick<FindInSceneConfig, "things" | "targets" | "board">,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): FindInSceneLayout | null {
  const L = FIND_IN_SCENE_LAYOUT;
  const board = config.board;
  const count = config.targets.length;
  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    width: stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2,
    height: stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2,
  };

  if (!board || count === 0 || area.width <= 0 || area.height <= 0) {
    return null;
  }

  // The strip: the picture of what to find, then a slot of its size for each in a row, a dot in its middle.
  // Its width is its height times this; one too wide for the stage is made lower.
  const widthPerHeight = L.stripPad * 2 + (1 - L.stripPad * 2) * (count + 1) + L.slotGap * count;
  const stripHeight = Math.min(
    Math.max(L.minStrip, Math.min(L.maxStrip, area.height * L.stripShare)),
    area.width / widthPerHeight,
  );
  const pad = stripHeight * L.stripPad;
  const iconSize = stripHeight - pad * 2;
  const step = iconSize + stripHeight * L.slotGap;
  const dot = stripHeight * L.dotShare;
  const cardWidth = Math.min(area.width, stripHeight * widthPerHeight);
  const card: BoardRect = { left: area.left + (area.width - cardWidth) / 2, top: area.top, width: cardWidth, height: stripHeight };
  const icon: BoardRect = { left: card.left + pad, top: card.top + pad, width: iconSize, height: iconSize };
  const slots: BoardRect[] = Array.from({ length: count }, (_value, at) => ({
    left: icon.left + (at + 1) * step,
    top: icon.top,
    width: iconSize,
    height: iconSize,
  }));
  const dots: BoardRect[] = slots.map((box) => ({
    left: box.left + (box.width - dot) / 2,
    top: box.top + (box.height - dot) / 2,
    width: dot,
    height: dot,
  }));
  const slopFor = (sheet: BoardRect) => ({ x: (L.minHit / 2 / sheet.width) * 100, y: (L.minHit / 2 / sheet.height) * 100 });

  // Over the whole stage. A point is placed where the crop puts it.
  const boxes = config.things.map((thing) => ({ x: thing.x, y: thing.y, width: thing.width, height: thing.height }));
  const scene = layoutScene(stageWidth, stageHeight, board, boxes, null, insets, [card, ...controls]);
  const keepOuts = [card, ...controls].map((rect) => growRect(rect, edge));
  if (scene.cover.width > 0) {
    const things = config.things.map((thing, index) => (thing.image ? scene.content[index] : sceneBoxToStage(boxes[index], scene.cover)));
    // A point may lie at the window's very edge (no margin as a picture keeps): it is seen there and tapped.
    const seen = (rect: BoardRect) => rect.left >= (insets.left ?? 0) - 1e-6 && rect.top >= (insets.top ?? 0) - 1e-6
      && rect.left + rect.width <= stageWidth - (insets.right ?? 0) + 1e-6
      && rect.top + rect.height <= stageHeight - (insets.bottom ?? 0) + 1e-6;
    const pointHidden = config.things.some((thing, index) => !thing.image && (!seen(things[index]) || keepOuts.some((keepOut) => rectsOverlap(things[index], keepOut))));
    if (!pointHidden) {
      const sheet: BoardRect = { left: scene.cover.left, top: scene.cover.top, width: scene.cover.width, height: scene.cover.height };
      return { sheet, whole: false, things, rings: findInSceneRings(things), card, icon, dots, slots, slop: slopFor(sheet) };
    }
  }

  // Whole, under the strip, and beside a button the stage has: the side it stands on is left to it.
  let room: BoardRect = { left: area.left, top: card.top + card.height + gap, width: area.width, height: area.height - card.height - gap };
  for (const keepOut of keepOuts.slice(1)) {
    if (!rectsOverlap(keepOut, room)) continue;
    const fromLeft = keepOut.left + keepOut.width - room.left;
    const fromRight = room.left + room.width - keepOut.left;
    room = fromLeft <= fromRight
      ? { ...room, left: room.left + fromLeft, width: room.width - fromLeft }
      : { ...room, width: room.width - fromRight };
  }
  const fit = Math.max(0, Math.min((room.width - L.sheetRim * 2) / board.width, (room.height - L.sheetRim * 2) / board.height));
  const sheet: BoardRect = {
    left: room.left + (room.width - board.width * fit) / 2,
    top: room.top + (room.height - board.height * fit) / 2,
    width: board.width * fit,
    height: board.height * fit,
  };

  const things = config.things.map((thing) => ({
    left: sheet.left + (thing.x / 100) * sheet.width,
    top: sheet.top + (thing.y / 100) * sheet.height,
    width: (thing.width / 100) * sheet.width,
    height: (thing.height / 100) * sheet.height,
  }));

  return {
    sheet,
    whole: true,
    things,
    rings: findInSceneRings(things),
    card,
    icon,
    dots,
    slots,
    slop: slopFor(sheet),
  };
}

/**
 * How a thing found flies into its slot, for a player that moves a view by a
 * transform: the slot is where the view stands, and the flight starts from
 * the thing on the scene — `dx`, `dy` from the slot's middle to the thing's,
 * `scale` the thing's picture over the slot's. Both draw the picture whole
 * in its box (contain), and a picture's box on the scene has its shape, so
 * the longer side is the one that fills.
 */
export function findInSceneFlight(from: BoardRect, slot: BoardRect): { dx: number; dy: number; scale: number } {
  const side = Math.max(slot.width, slot.height, 1);
  return {
    dx: from.left + from.width / 2 - (slot.left + slot.width / 2),
    dy: from.top + from.height / 2 - (slot.top + slot.height / 2),
    scale: Math.max(0.05, Math.max(from.width, from.height) / side),
  };
}

/**
 * The ring round each thing once it is found: its box grown a little — to a
 * fingertip for a small one — but never into another thing's ring (owner,
 * 2026-11-04: the rings of three apples side by side ran into one another).
 * Each grows at most half the way to its nearest neighbour; two boxes that
 * lie over one another give their rings up to a fifth of their size inward.
 * A ring drawn as round as its shorter side lets it be stays inside its box,
 * so no two rings touch.
 */
export function findInSceneRings(things: ReadonlyArray<BoardRect>): BoardRect[] {
  // Room for the white outline the players draw round a ring.
  const margin = 4;
  return things.map((rect, index) => {
    let pad = Math.max(Math.max(rect.width, rect.height) * 0.08, (FIND_IN_SCENE_LAYOUT.minHit - Math.min(rect.width, rect.height)) / 2);
    things.forEach((other, at) => {
      if (at !== index) pad = Math.min(pad, sceneRectsApart(rect, other) / 2 - margin);
    });
    return growRect(rect, Math.max(pad, -Math.min(rect.width, rect.height) * 0.2));
  });
}

/** Where a point of the stage lies on the picture, in percent of it. */
export function findInScenePoint(layout: Pick<FindInSceneLayout, "sheet">, stageX: number, stageY: number): { x: number; y: number } {
  return {
    x: ((stageX - layout.sheet.left) / layout.sheet.width) * 100,
    y: ((stageY - layout.sheet.top) / layout.sheet.height) * 100,
  };
}

/**
 * What a tap at a point of the stage does: `resolveFindInSceneTap` on the
 * things where the layout put them — a picture the crop would have cut stands
 * elsewhere than its author put it, and is found where it is seen.
 */
export function resolveFindInSceneStageTap(
  config: Pick<FindInSceneConfig, "things" | "targets">,
  layout: Pick<FindInSceneLayout, "sheet" | "things" | "slop">,
  found: readonly string[],
  stageX: number,
  stageY: number,
): FindInSceneTapResult {
  const { sheet } = layout;
  const things = config.things.map((thing, index): FindInSceneThing => {
    const rect = layout.things[index];
    return rect
      ? {
        ...thing,
        x: ((rect.left - sheet.left) / sheet.width) * 100,
        y: ((rect.top - sheet.top) / sheet.height) * 100,
        width: (rect.width / sheet.width) * 100,
        height: (rect.height / sheet.height) * 100,
      }
      : thing;
  });
  return resolveFindInSceneTap({ things, targets: config.targets }, found, findInScenePoint(layout, stageX, stageY), layout.slop);
}

// --- spot_difference: the differences between two copies of one scene ---------
//
// The riddles' «იპოვე განსხვავება» (owner, 2026-12-05, on an interactive mock):
// two copies of one scene side by side — the stage's left and right halves —
// and over the seam between them a dot for each difference. The scene is
// composed from the library, as select_option's: a background and 4 to 14
// pictures, the second copy with some of them changed — gone, put in another's
// place, moved, bigger or smaller, mirrored. A tap on a difference in either
// copy lights it up in both, along its own outline with a small tick (owner,
// 2026-12-06: no ring round it, a ring took too much room), a thing gone
// showing its pale shadow where it stood, and fills its dot; a tap elsewhere
// costs a life. The youngest get a generous room round each (`generous`).
// A second source is laid down for later (owner: "drawn pairs later"): two
// whole pictures and the differences marked on them by hand (`source: "drawn"`).

export const SPOT_DIFFERENCE_KINDS = ["missing", "replaced", "moved", "resized", "mirrored"] as const;
export type SpotDifferenceKind = (typeof SPOT_DIFFERENCE_KINDS)[number];

/** How many differences a game has, and how many pictures stand on a composed scene at most. */
export const SPOT_DIFFERENCE_COUNT = { min: 1, max: 10, pictures: 16 } as const;

/** A box in percent of the picture. */
export type SpotDifferenceBox = { x: number; y: number; width: number; height: number };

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
  board: { width: number; height: number } | null;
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

function readSpotDifferenceBox(record: Record<string, unknown> | null): SpotDifferenceBox | null {
  if (!record) return null;
  const x = extractNumber(record.x);
  const y = extractNumber(record.y);
  const width = extractNumber(record.width);
  const height = extractNumber(record.height);
  if (x === null || y === null || width === null || height === null || width <= 0 || height <= 0) return null;
  return { x, y, width, height };
}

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
export function normalizeSpotDifferenceConfig(config: Record<string, unknown>): SpotDifferenceConfig {
  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);
  const board = boardWidth !== null && boardHeight !== null && boardWidth > 0 && boardHeight > 0
    ? { width: boardWidth, height: boardHeight }
    : null;
  const bg = extractMediaUrl(config.bg_image);
  const shared = {
    board,
    generous: extractBoolean(config.generous) ?? false,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
  };
  const none = (source: "composed" | "drawn", backgrounds: [string | null, string | null]): SpotDifferenceConfig => ({
    source,
    backgrounds,
    ...shared,
    copies: [[], []],
    differences: [],
    imageUris: [...new Set(backgrounds.filter((uri): uri is string => Boolean(uri)))],
  });

  if (extractText(config.source) === "drawn") {
    const other = extractMediaUrl(config.bg_image_b);
    const regions = (Array.isArray(config.regions) ? config.regions : [])
      .map((raw) => readSpotDifferenceBox(asRecord(raw)))
      .filter((box): box is SpotDifferenceBox => Boolean(box))
      .slice(0, SPOT_DIFFERENCE_COUNT.max);
    if (!bg || !other || !board || regions.length < SPOT_DIFFERENCE_COUNT.min) {
      return none("drawn", [bg, other]);
    }
    return {
      ...none("drawn", [bg, other]),
      differences: regions.map((box, index) => ({ id: `difference_${index + 1}`, kind: "drawn", key: null, boxes: [box, box] })),
    };
  }

  const first: SpotDifferencePicture[] = [];
  const second: SpotDifferencePicture[] = [];
  const differences: SpotDifference[] = [];
  (Array.isArray(config.placements) ? config.placements : []).forEach((raw) => {
    const record = asRecord(raw);
    const image = record ? extractMediaUrl(record.image) : null;
    const box = readSpotDifferenceBox(record);
    if (!record || !image || !box || first.length >= SPOT_DIFFERENCE_COUNT.pictures) return;
    const key = `picture_${first.length + 1}`;
    const picture: SpotDifferencePicture = { key, image, flip: extractBoolean(record.flip) ?? false, ...box };
    first.push(picture);

    const change = asRecord(record.change);
    const kind = change ? extractText(change.kind) : null;
    const known = kind !== null && (SPOT_DIFFERENCE_KINDS as readonly string[]).includes(kind) ? (kind as SpotDifferenceKind) : null;
    const room = differences.length < SPOT_DIFFERENCE_COUNT.max;
    if (!change || !known || !room) {
      second.push({ ...picture });
      return;
    }
    if (known !== "missing") {
      const there = readSpotDifferenceBox(change) ?? box;
      second.push({
        key,
        image: known === "replaced" ? extractMediaUrl(change.image) ?? image : image,
        flip: known === "mirrored" ? !picture.flip : extractBoolean(change.flip) ?? picture.flip,
        ...there,
      });
    }
    differences.push({ id: `difference_${differences.length + 1}`, kind: known, key, boxes: null });
  });

  if (!bg || !board || differences.length < SPOT_DIFFERENCE_COUNT.min) {
    return none("composed", [bg, bg]);
  }
  return {
    source: "composed",
    backgrounds: [bg, bg],
    ...shared,
    copies: [first, second],
    differences,
    imageUris: [...new Set([bg, ...first.map((picture) => picture.image), ...second.map((picture) => picture.image)])],
  };
}

/** Proportions of the differences game. */
export const SPOT_DIFFERENCE_LAYOUT = {
  /** The white seam between the copies: of the stage's short side, within these in px. */
  seam: 0.016,
  minSeam: 4,
  maxSeam: 10,
  /** A dot over the seam: of the stage's height, within these in px; the strip never wider than this share of the stage. */
  dot: 0.052,
  minDot: 13,
  maxDot: 24,
  stripShare: 0.6,
  /** Between two dots and round them in their strip, of a dot. */
  dotGap: 0.55,
  dotPad: 0.5,
  /** Air round the scene's content, of the picture's width, when the copy comes near to it. */
  margin: 0.04,
  /**
   * A copy is nearly square on a phone on its side and a background 4:3, so the
   * copy comes nearer to the scene's content than the background's cover —
   * bigger pictures — but no nearer than this: past it the background blurs.
   */
  zoom: 1.5,
  /** A difference is found this far round it at least, in px; the generous room adds a third of its size and is never under the second. */
  minHit: 44,
  minHitGenerous: 64,
  growGenerous: 0.33,
  /** The tick on a difference found: of a copy's short side, within these in px. */
  tick: 0.055,
  minTick: 14,
  maxTick: 22,
} as const;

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
export function layoutSpotDifference(
  stageWidth: number,
  stageHeight: number,
  config: Pick<SpotDifferenceConfig, "board" | "copies" | "differences" | "generous">,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): SpotDifferenceLayout | null {
  const L = SPOT_DIFFERENCE_LAYOUT;
  const board = config.board;
  const count = config.differences.length;
  if (!board || count === 0 || stageWidth <= 0 || stageHeight <= 0) {
    return null;
  }

  const seamWidth = clampNumber(Math.round(Math.min(stageWidth, stageHeight) * L.seam), L.minSeam, L.maxSeam);
  const copyWidth = (stageWidth - seamWidth) / 2;
  const copyHeight = stageHeight;
  if (copyWidth <= 0) {
    return null;
  }
  const copies: [BoardRect, BoardRect] = [
    { left: 0, top: 0, width: copyWidth, height: copyHeight },
    { left: copyWidth + seamWidth, top: 0, width: copyWidth, height: copyHeight },
  ];
  const seam: BoardRect = { left: copyWidth, top: 0, width: seamWidth, height: copyHeight };
  const edge = sceneEdge(copyWidth, copyHeight);

  // The dots over the seam: smaller where many would be too wide.
  const stripWidthFor = (dot: number) => dot * (count + (count - 1) * L.dotGap + L.dotPad * 2);
  let dot = clampNumber(stageHeight * L.dot, L.minDot, L.maxDot);
  dot = Math.min(dot, (stageWidth * L.stripShare) / stripWidthFor(1));
  const strip: BoardRect = {
    left: stageWidth / 2 - stripWidthFor(dot) / 2,
    top: (insets.top ?? 0) + Math.max(edge * 0.6, 4),
    width: stripWidthFor(dot),
    height: dot * (1 + L.dotPad * 2),
  };
  const dots: BoardRect[] = Array.from({ length: count }, (_value, index) => ({
    left: strip.left + dot * L.dotPad + index * dot * (1 + L.dotGap),
    top: strip.top + dot * L.dotPad,
    width: dot,
    height: dot,
  }));

  // What one copy keeps clear of, the other does too.
  const frame: BoardRect = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    width: Math.max(copyWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2, 0),
    height: Math.max(copyHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2, 0),
  };
  const keepOuts: BoardRect[] = [];
  for (const rect of [strip, ...controls]) {
    for (const copy of copies) {
      const left = Math.max(rect.left, copy.left);
      const top = Math.max(rect.top, copy.top);
      const right = Math.min(rect.left + rect.width, copy.left + copy.width);
      const bottom = Math.min(rect.top + rect.height, copy.top + copy.height);
      if (right > left && bottom > top) {
        keepOuts.push(growRect({ left: left - copy.left, top: top - copy.top, width: right - left, height: bottom - top }, edge));
      }
    }
  }

  // As near to the content as the background lets the copy come.
  const boxes = [
    ...config.copies[0],
    ...config.copies[1],
    ...config.differences.flatMap((difference) => difference.boxes ?? []),
  ];
  const toPixels = (box: SpotDifferenceBox) => ({
    left: (box.x / 100) * board.width,
    top: (box.y / 100) * board.height,
    width: (box.width / 100) * board.width,
    height: (box.height / 100) * board.height,
  });
  const content = boxes.length > 0 ? boundingRect(boxes.map(toPixels)) : { left: 0, top: 0, width: board.width, height: board.height };
  const margin = L.margin * board.width;
  const coverScale = Math.max(copyWidth / board.width, copyHeight / board.height);
  const fitScale = Math.min(
    frame.width / Math.max(content.width + margin * 2, 1),
    frame.height / Math.max(content.height + margin * 2, 1),
  );
  const scale = clampNumber(fitScale, coverScale, coverScale * L.zoom);
  const width = board.width * scale;
  const height = board.height * scale;
  const cover: SceneCover = {
    left: clampNumber(frame.left + frame.width / 2 - (content.left + content.width / 2) * scale, copyWidth - width, 0),
    top: clampNumber(frame.top + frame.height / 2 - (content.top + content.height / 2) * scale, copyHeight - height, 0),
    width,
    height,
    scale,
  };
  const onCopy = (box: SpotDifferenceBox): BoardRect => sceneBoxToStage(box, cover);

  // A thing and its twin as one drawing; a thing moved as two.
  const moved = new Set(config.differences.filter((difference) => difference.kind === "moved").map((difference) => difference.key));
  const authored: [BoardRect[], BoardRect[]] = [config.copies[0].map(onCopy), config.copies[1].map(onCopy)];
  const groups: Array<Array<[0 | 1, number]>> = [];
  config.copies[0].forEach((picture, index) => {
    const twin = config.copies[1].findIndex((other) => other.key === picture.key);
    if (twin < 0) groups.push([[0, index]]);
    else if (moved.has(picture.key)) groups.push([[0, index]], [[1, twin]]);
    else groups.push([[0, index], [1, twin]]);
  });
  config.copies[1].forEach((picture, index) => {
    if (!config.copies[0].some((other) => other.key === picture.key)) groups.push([[1, index]]);
  });
  const drawn = groups.map((members) => boundingRect(members.map(([copy, index]) => authored[copy][index])));
  const whole = drawn.map((rect) => keepOuts.reduce((current, keepOut) => keepSceneRectClear(current, frame, keepOut), fitSceneRect(rect, frame)));
  const placed = keepSceneRectsApart(whole, drawn, frame, keepOuts, edge);
  const pictures: [BoardRect[], BoardRect[]] = [authored[0].slice(), authored[1].slice()];
  groups.forEach((members, group) => {
    const from = drawn[group];
    const to = placed[group];
    const scaleX = from.width > 0 ? to.width / from.width : 1;
    const scaleY = from.height > 0 ? to.height / from.height : 1;
    members.forEach(([copy, index]) => {
      const rect = authored[copy][index];
      pictures[copy][index] = {
        left: to.left + (rect.left - from.left) * scaleX,
        top: to.top + (rect.top - from.top) * scaleY,
        width: rect.width * scaleX,
        height: rect.height * scaleY,
      };
    });
  });

  const tick = clampNumber(Math.min(copyWidth, copyHeight) * L.tick, L.minTick, L.maxTick);
  const minHit = config.generous ? L.minHitGenerous : L.minHit;
  const differences = config.differences.map((difference): SpotDifferenceFound => {
    const where = (copy: 0 | 1): BoardRect | null => {
      if (difference.boxes) return onCopy(difference.boxes[copy]);
      const index = config.copies[copy].findIndex((picture) => picture.key === difference.key);
      return index < 0 ? null : pictures[copy][index];
    };
    const boxesHere: [BoardRect | null, BoardRect | null] = [where(0), where(1)];
    const seen = boxesHere.filter((rect): rect is BoardRect => Boolean(rect));
    const areas = difference.kind === "moved" ? seen : seen.length > 0 ? [boundingRect(seen)] : [];
    const hits = areas.map((rect) => {
      const grown = config.generous ? growRect(rect, Math.max(rect.width, rect.height) * L.growGenerous) : rect;
      const hitWidth = Math.max(grown.width, minHit);
      const hitHeight = Math.max(grown.height, minHit);
      return { left: grown.left - (hitWidth - grown.width) / 2, top: grown.top - (hitHeight - grown.height) / 2, width: hitWidth, height: hitHeight };
    });
    const tickOn = (copy: 0 | 1): BoardRect => {
      const rect = boxesHere[copy] ?? boxesHere[copy === 0 ? 1 : 0] ?? { left: 0, top: 0, width: 0, height: 0 };
      return {
        left: clampNumber(rect.left + rect.width - tick * 0.7, frame.left, frame.left + frame.width - tick),
        top: clampNumber(rect.top - tick * 0.3, frame.top, frame.top + frame.height - tick),
        width: tick,
        height: tick,
      };
    };
    return { id: difference.id, boxes: boxesHere, hits, ticks: [tickOn(0), tickOn(1)] };
  });

  return { copies, seam, cover, pictures, differences, strip, dots };
}

/** Which copy a point of the stage is on, and where on it in the copy's pixels; null on the seam or past the stage. */
export function spotDifferenceCopyAt(
  layout: Pick<SpotDifferenceLayout, "copies">,
  stageX: number,
  stageY: number,
): { copy: 0 | 1; x: number; y: number } | null {
  for (const copy of [0, 1] as const) {
    const rect = layout.copies[copy];
    if (stageX >= rect.left && stageX <= rect.left + rect.width && stageY >= rect.top && stageY <= rect.top + rect.height) {
      return { copy, x: stageX - rect.left, y: stageY - rect.top };
    }
  }
  return null;
}

export type SpotDifferenceTapResult =
  /** Every one found already, a tap on one found before, on the seam or on the dots: nothing happens. */
  | { type: "ignored" }
  /** One more found; `complete` when it was the last. */
  | { type: "found"; id: string; complete: boolean }
  /** No difference there: a mistake. */
  | { type: "miss"; copy: 0 | 1; x: number; y: number };

/**
 * What a tap at a point of the stage does, `found` the ids found so far. A
 * difference is found in either copy inside one of its `hits`; of two whose
 * rooms meet, the nearer middle wins, one not found yet before one that is.
 */
export function resolveSpotDifferenceTap(
  layout: Pick<SpotDifferenceLayout, "copies" | "differences" | "strip">,
  found: readonly string[],
  stageX: number,
  stageY: number,
): SpotDifferenceTapResult {
  const total = layout.differences.length;
  if (total === 0 || found.length >= total) {
    return { type: "ignored" };
  }
  const strip = layout.strip;
  if (stageX >= strip.left && stageX <= strip.left + strip.width && stageY >= strip.top && stageY <= strip.top + strip.height) {
    return { type: "ignored" };
  }
  const at = spotDifferenceCopyAt(layout, stageX, stageY);
  if (!at) {
    return { type: "ignored" };
  }
  const near = layout.differences
    .map((difference) => {
      const distances = difference.hits
        .filter((rect) => at.x >= rect.left && at.x <= rect.left + rect.width && at.y >= rect.top && at.y <= rect.top + rect.height)
        .map((rect) => Math.hypot(rect.left + rect.width / 2 - at.x, rect.top + rect.height / 2 - at.y));
      return { id: difference.id, distance: distances.length > 0 ? Math.min(...distances) : Number.POSITIVE_INFINITY };
    })
    .filter((hit) => Number.isFinite(hit.distance))
    .sort((a, b) => a.distance - b.distance);
  if (near.length === 0) {
    return { type: "miss", copy: at.copy, x: at.x, y: at.y };
  }
  const fresh = near.find((hit) => !found.includes(hit.id));
  if (!fresh) {
    return { type: "ignored" };
  }
  return { type: "found", id: fresh.id, complete: found.length + 1 === total };
}

// --- peek_reveal: a picture under tiles that open one by one --------------------
//
// The riddles mini-course's «ვინ იმალება?» (owner, 2026-12-07, on an interactive
// mock). A library picture lies whole on a light card under tiles — 2×2, 3×3 or
// 4×4 by age — that open by themselves one after another once the instruction
// has been said, in a random order or in the author's (the telling part last).
// At the right stand two to four cards; a tap on the right one at any moment
// clears every tile and the picture says its name; a wrong one is crossed out,
// costs a life and opens a tile at once as help (owner, same day).

export const PEEK_REVEAL = {
  grids: [2, 3, 4] as const,
  /**
   * Milliseconds between two tiles, by the grid: the whole picture is open in
   * about 5, 14 and 29 seconds (owner, 2026-12-07: "by age", on the mock).
   */
  tileMs: { 2: 1200, 3: 1500, 4: 1800 } as const,
  /** The next tile glows this long before it opens. */
  soonMs: 500,
  /** A wrong card opens the next tile at once (owner, 2026-12-07). */
  helpAfterMistake: true,
  minAnswers: 2,
  maxAnswers: 4,
} as const;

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

function normalizePeekRevealGrid(value: unknown): PeekRevealGrid {
  const number = Math.round(extractNumber(value) ?? 3);
  return (PEEK_REVEAL.grids as readonly number[]).includes(number) ? (number as PeekRevealGrid) : 3;
}

/**
 * The order the tiles open in. The author writes the tiles' numbers from 1,
 * row by row ("13 14 9 10 …" or a list); an order that is not every tile once
 * is no order, and the tiles are shuffled instead.
 */
export function peekRevealOrder(grid: PeekRevealGrid, authored: unknown): { order: number[]; authored: boolean } {
  const count = grid * grid;
  const raw: unknown[] = Array.isArray(authored)
    ? authored
    : typeof authored === "string"
      ? authored.split(/[^0-9]+/).filter((part) => part !== "")
      : [];
  const order = raw.map((value) => Math.round(extractNumber(value) ?? 0) - 1);
  const valid = order.length === count && order.every((tile) => tile >= 0 && tile < count) && new Set(order).size === count;
  if (valid) {
    return { order, authored: true };
  }
  return { order: shuffle(Array.from({ length: count }, (_value, index) => index)), authored: false };
}

export function normalizePeekRevealConfig(game: AuthoredGame, config: Record<string, unknown>): PeekRevealConfig {
  const rawAnswers = Array.isArray(config.answers) ? config.answers : extractOptionsSource(config);
  const answers = shuffle(rawAnswers
    .map((answer, index): AnswerChoiceOption | null => {
      const record = asRecord(answer);
      const image = record
        ? extractMediaUrl(record.image) ?? extractMediaUrl(record.image_url) ?? extractMediaUrl(record.picture)
        : extractMediaUrl(answer);
      if (!image) {
        return null;
      }
      return {
        id: record ? extractText(record.id) ?? `${game.id}-answer-${index}` : `${game.id}-answer-${index}`,
        image,
        label: record ? extractText(record.label) ?? extractText(record.title) ?? null : null,
        isCorrect: record ? extractBoolean(record.is_correct) ?? extractBoolean(record.correct) ?? false : false,
      };
    })
    .filter((answer): answer is AnswerChoiceOption => Boolean(answer))
    .slice(0, PEEK_REVEAL.maxAnswers));
  // One right card: the first one marked, the others plain.
  const right = answers.find((answer) => answer.isCorrect) ?? null;
  for (const answer of answers) {
    answer.isCorrect = answer === right;
  }
  const grid = normalizePeekRevealGrid(config.pk_grid ?? config.grid);
  const { order, authored } = peekRevealOrder(grid, config.pk_order ?? config.order);
  const picture = extractMediaUrl(config.pk_image) ?? extractMediaUrl(config.picture) ?? right?.image ?? null;
  const width = extractNumber(config.pk_image_width ?? config.picture_width);
  const height = extractNumber(config.pk_image_height ?? config.picture_height);
  const bg = normalizeBackground(config);

  return {
    picture,
    pictureAspect: width && height && width > 0 && height > 0 ? width / height : 1,
    grid,
    order,
    authoredOrder: authored,
    answers,
    correctOptionId: right?.id ?? null,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit) ?? DEFAULT_ANSWER_CHOICE_TIME_LIMIT,
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, picture, ...answers.map((answer) => answer.image)].filter(
      (uri, index, all): uri is string => typeof uri === "string" && uri !== "" && all.indexOf(uri) === index,
    ),
  };
}

/** Milliseconds between two tiles of a grid. */
export function peekRevealTileMs(grid: PeekRevealGrid): number {
  return PEEK_REVEAL.tileMs[grid];
}

/**
 * What a tap on a card does. The right card wins; a wrong one costs a life and,
 * as help, opens the next tile at once; a card crossed out already, or any tap
 * once the game is decided, is nothing.
 */
export type PeekRevealTapResult =
  | { type: "right" }
  | { type: "wrong"; openTile: boolean }
  | { type: "ignored" };

export function resolvePeekRevealTap(
  config: Pick<PeekRevealConfig, "answers" | "correctOptionId">,
  crossedOut: readonly string[],
  answerId: string,
  done = false,
): PeekRevealTapResult {
  if (done || crossedOut.includes(answerId) || !config.answers.some((answer) => answer.id === answerId)) {
    return { type: "ignored" };
  }
  if (answerId === config.correctOptionId) {
    return { type: "right" };
  }
  return { type: "wrong", openTile: PEEK_REVEAL.helpAfterMistake };
}

export const PEEK_REVEAL_LAYOUT = {
  /** Room round everything, and between the cards, of the stage's short side within these in px. */
  margin: 0.04,
  minMargin: 8,
  maxMargin: 22,
  gap: 0.035,
  minGap: 8,
  maxGap: 18,
  /** The cards: a column for two or three, a square of two by two for four (owner, 2026-12-07). */
  columnShare: 0.24,
  squareShare: 0.2,
  maxCard: 190,
  /** The room between the cards and the board, of a gap. */
  boardGap: 1.4,
  /** The light card's padding round the picture, of its room's short side. */
  pad: 0.07,
} as const;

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
export function layoutPeekReveal(
  stageWidth: number,
  stageHeight: number,
  config: Pick<PeekRevealConfig, "answers" | "grid" | "pictureAspect">,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): PeekRevealLayout | null {
  const L = PEEK_REVEAL_LAYOUT;
  const count = config.answers.length;
  if (count === 0 || stageWidth <= 0 || stageHeight <= 0) {
    return null;
  }
  const short = Math.min(stageWidth, stageHeight);
  const margin = clampNumber(short * L.margin, L.minMargin, L.maxMargin);
  const gap = clampNumber(short * L.gap, L.minGap, L.maxGap);
  const frame: BoardRect = {
    left: (insets.left ?? 0) + margin,
    top: (insets.top ?? 0) + margin,
    width: Math.max(stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - margin * 2, 1),
    height: Math.max(stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - margin * 2, 1),
  };

  const columns: 1 | 2 = count >= 4 ? 2 : 1;
  const rows = Math.ceil(count / columns);
  const cardSize = Math.max(
    Math.min(
      (frame.height - (rows - 1) * gap) / rows,
      stageWidth * (columns === 2 ? L.squareShare : L.columnShare),
      L.maxCard,
    ),
    1,
  );
  const cardsWidth = columns * cardSize + (columns - 1) * gap;
  const cardsHeight = rows * cardSize + (rows - 1) * gap;
  const cardsLeft = frame.left + frame.width - cardsWidth;
  const cardsTop = frame.top + (frame.height - cardsHeight) / 2;
  const cards: BoardRect[] = config.answers.map((_answer, index) => ({
    left: cardsLeft + (index % columns) * (cardSize + gap),
    top: cardsTop + Math.floor(index / columns) * (cardSize + gap),
    width: cardSize,
    height: cardSize,
  }));

  // The board's room, then round each control: beside it or above it.
  let rooms: BoardRect[] = [{
    left: frame.left,
    top: frame.top,
    width: Math.max(cardsLeft - gap * L.boardGap - frame.left, 1),
    height: frame.height,
  }];
  for (const control of controls) {
    rooms = rooms.flatMap((room) => {
      const right = room.left + room.width;
      const bottom = room.top + room.height;
      const overlaps = control.left < right && control.left + control.width > room.left
        && control.top < bottom && control.top + control.height > room.top;
      if (!overlaps) {
        return [room];
      }
      const beside = control.left + control.width + gap / 2;
      const above = control.top - gap / 2;
      return [
        { left: beside, top: room.top, width: right - beside, height: room.height },
        { left: room.left, top: room.top, width: room.width, height: above - room.top },
      ].filter((rect) => rect.width > 0 && rect.height > 0);
    });
  }
  if (rooms.length === 0) {
    rooms = [{ left: frame.left, top: frame.top, width: Math.max(cardsLeft - gap - frame.left, 1), height: frame.height }];
  }

  const aspect = config.pictureAspect > 0 && Number.isFinite(config.pictureAspect) ? config.pictureAspect : 1;
  let best: { board: BoardRect; picture: BoardRect } | null = null;
  for (const room of rooms) {
    const pad = L.pad * Math.min(room.width, room.height);
    const spaceWidth = Math.max(room.width - pad * 2, 1);
    const spaceHeight = Math.max(room.height - pad * 2, 1);
    let width = spaceWidth;
    let height = width / aspect;
    if (height > spaceHeight) {
      height = spaceHeight;
      width = height * aspect;
    }
    const board: BoardRect = {
      left: room.left + (room.width - width - pad * 2) / 2,
      top: room.top + (room.height - height - pad * 2) / 2,
      width: width + pad * 2,
      height: height + pad * 2,
    };
    const picture: BoardRect = { left: board.left + pad, top: board.top + pad, width, height };
    if (!best || width * height > best.picture.width * best.picture.height) {
      best = { board, picture };
    }
  }
  if (!best) {
    return null;
  }

  const grid = config.grid;
  const tiles: BoardRect[] = [];
  for (let row = 0; row < grid; row += 1) {
    for (let column = 0; column < grid; column += 1) {
      tiles.push({
        left: best.picture.left + (column * best.picture.width) / grid,
        top: best.picture.top + (row * best.picture.height) / grid,
        width: best.picture.width / grid,
        height: best.picture.height / grid,
      });
    }
  }

  return { board: best.board, picture: best.picture, tiles, cards, cardSize, columns };
}

// --- clue_guess: cards taken away clue by clue -----------------------------------
//
// The riddles mini-course's «ვინ ჩავიფიქრე?» (owner, 2026-12-07, on an interactive
// mock). Three to nine cards — library pictures, or numbers — stand over the
// background. Tsitsina gives a clue, and the child taps every card that no longer
// fits it: the card flies off and a dashed place is left where it stood, nothing
// else moving. A card that still fits shakes, costs a life, and the clue is said
// again. Once every card the clue rules out is gone, its ring fills and the next
// clue is said; the last card left is the answer, which comes to the middle and
// says its name. The cards wait while a clue is said, and the clock stands; ten
// seconds with no tap, and the clue is said again — never the answer. From the
// second grade the clue is written over the cards as well (owner, same day: the
// green of the mock).

export const CLUE_GUESS = {
  minCards: 3,
  maxCards: 9,
  minClues: 1,
  maxClues: 5,
  /** Silent this long, the child hears the clue again — never the answer (owner, 2026-12-07). */
  stuckRepeatMs: 10000,
  /** A card that still fits costs a life and has the clue said again (owner, 2026-12-07). */
  repeatAfterMistake: true,
  /** A written clue keeps to two lines. */
  clueLines: 2,
} as const;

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

/** A number's card: its digits as the players write them, or the author's text when it is no plain number. */
function normalizeClueGuessNumber(value: unknown): string | null {
  const text = extractText(value);
  if (!text) {
    return null;
  }
  // `\s` holds the no-break spaces a number is grouped with.
  const digits = text.replace(/\s/g, "");
  return /^\d{1,9}$/.test(digits) ? formatMathNumber(Number(digits)) : text;
}

export function normalizeClueGuessConfig(game: AuthoredGame, config: Record<string, unknown>): ClueGuessConfig {
  const authoredClues = (Array.isArray(config.clues) ? config.clues : [])
    .slice(0, CLUE_GUESS.maxClues)
    .map((clue, index): ClueGuessClue => {
      const record = asRecord(clue);
      return {
        id: (record ? extractText(record.id) : null) ?? `${game.id}-clue-${index}`,
        text: groupMathNumbersInText((record ? extractText(record.text) ?? extractText(record.clue) : extractText(clue)) ?? ""),
        voice: record ? extractMediaUrl(record.voice) : null,
      };
    });

  const authoredCards = (Array.isArray(config.cards) ? config.cards : [])
    .map((card, index): ClueGuessCard | null => {
      const record = asRecord(card);
      if (!record) {
        return null;
      }
      const image = extractMediaUrl(record.image) ?? extractMediaUrl(record.picture);
      const number = image ? null : normalizeClueGuessNumber(record.number);
      if (!image && !number) {
        return null;
      }
      // The author counts the clues from 1; none, or one past the last, is the answer.
      const clue = Math.round(extractNumber(record.clue) ?? 0) - 1;
      return {
        id: extractText(record.id) ?? `${game.id}-card-${index}`,
        image,
        number,
        clue: clue >= 0 && clue < authoredClues.length ? clue : -1,
      };
    })
    .filter((card): card is ClueGuessCard => Boolean(card))
    .slice(0, CLUE_GUESS.maxCards);

  // One answer: the first card no clue takes away. Another such card could never go, so it is left out.
  const answer = authoredCards.find((card) => card.clue < 0) ?? null;
  const kept = authoredCards.filter((card) => card === answer || card.clue >= 0);
  // A clue that takes no card away is left out, and the cards' clues counted again.
  const renumber = new Map<number, number>();
  const clues = authoredClues.filter((_clue, index) => {
    if (!kept.some((card) => card.clue === index)) {
      return false;
    }
    renumber.set(index, renumber.size);
    return true;
  });
  const cards = kept.map((card) => ({ ...card, clue: card.clue < 0 ? -1 : renumber.get(card.clue) ?? -1 }));
  const playable = Boolean(answer) && clues.length >= CLUE_GUESS.minClues && cards.length >= 2;
  const bg = normalizeBackground(config);
  const shuffled = playable ? shuffle(cards) : [];

  return {
    cards: shuffled,
    clues: playable ? clues : [],
    answerId: playable && answer ? answer.id : null,
    written: extractBoolean(config.cg_written ?? config.written) ?? false,
    numbers: shuffled.length > 0 && shuffled.every((card) => card.image === null),
    bg_image: bg,
    time_limit: extractNumber(config.time_limit) ?? DEFAULT_ANSWER_CHOICE_TIME_LIMIT,
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, ...shuffled.map((card) => card.image)].filter(
      (uri, index, all): uri is string => typeof uri === "string" && uri !== "" && all.indexOf(uri) === index,
    ),
  };
}

/**
 * What a tap on a card does while clue `step` holds. A card the clue rules out
 * goes (`clueDone` when it was the clue's last, `won` when that was the last
 * clue's); a card that still fits it is a mistake; a card gone already, a tap
 * past the clues, or any once the game is decided, is nothing.
 */
export type ClueGuessTapResult =
  | { type: "gone"; clueDone: boolean; won: boolean }
  | { type: "wrong" }
  | { type: "ignored" };

export function resolveClueGuessTap(
  config: Pick<ClueGuessConfig, "cards" | "clues">,
  step: number,
  gone: readonly string[],
  cardId: string,
  done = false,
): ClueGuessTapResult {
  const card = config.cards.find((item) => item.id === cardId);
  if (done || !card || gone.includes(cardId) || step < 0 || step >= config.clues.length) {
    return { type: "ignored" };
  }
  if (card.clue !== step) {
    return { type: "wrong" };
  }
  const clueDone = !config.cards.some((item) => item.clue === step && item.id !== cardId && !gone.includes(item.id));
  return { type: "gone", clueDone, won: clueDone && step === config.clues.length - 1 };
}

export const CLUE_GUESS_LAYOUT = {
  /** Room round everything, and between the cards, of the stage's short side within these in px. */
  margin: 0.035,
  minMargin: 8,
  maxMargin: 20,
  gap: 0.03,
  minGap: 7,
  maxGap: 16,
  /** The band of the rings at the top, of the stage's height; taller with the clue written in it. */
  band: 0.11,
  minBand: 30,
  maxBand: 44,
  writtenBand: 0.17,
  minWrittenBand: 44,
  maxWrittenBand: 76,
  maxBandWidth: 820,
  /** A ring, of the band's height within these in px; the rings stand this far apart. */
  ring: 0.56,
  writtenRing: 0.36,
  minRing: 15,
  maxRing: 26,
  ringGap: 6,
  /** The band's padding at its ends, and between the rings and the clue. */
  bandPad: 16,
  bandTextGap: 12,
  /** The written clue's letters at most, of the band's height. */
  clueFont: 0.44,
  /** A card's height at most: of the stage's height, and in px for a picture and for a number. */
  cardShare: 0.6,
  maxCard: 200,
  maxNumberCard: 120,
  /** The answer at the end, in the middle: this much bigger than a card may be, and of the room's height at most. */
  winGrow: 1.45,
  winShare: 0.72,
} as const;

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
export function clueGuessCardAspect(config: Pick<ClueGuessConfig, "cards" | "numbers">): number {
  if (!config.numbers) {
    return 1;
  }
  const longest = Math.max(1, ...config.cards.map((card) => (card.number ?? "").length));
  return clampNumber(0.3 * longest + 0.25, 1, 2.4);
}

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
export function layoutClueGuess(
  stageWidth: number,
  stageHeight: number,
  config: Pick<ClueGuessConfig, "cards" | "clues" | "written" | "numbers">,
  step = 0,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): ClueGuessLayout | null {
  const L = CLUE_GUESS_LAYOUT;
  const count = config.cards.length;
  if (count === 0 || stageWidth <= 0 || stageHeight <= 0) {
    return null;
  }
  const short = Math.min(stageWidth, stageHeight);
  const margin = clampNumber(short * L.margin, L.minMargin, L.maxMargin);
  const gap = clampNumber(short * L.gap, L.minGap, L.maxGap);
  const frame: BoardRect = {
    left: (insets.left ?? 0) + margin,
    top: (insets.top ?? 0) + margin * 0.6,
    width: Math.max(stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - margin * 2, 1),
    height: Math.max(stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - margin * 1.6, 1),
  };

  // The band: the rings, and the written clue beside them.
  const written = config.written;
  const bandHeight = written
    ? clampNumber(stageHeight * L.writtenBand, L.minWrittenBand, L.maxWrittenBand)
    : clampNumber(stageHeight * L.band, L.minBand, L.maxBand);
  const ringSize = clampNumber(bandHeight * (written ? L.writtenRing : L.ring), L.minRing, L.maxRing);
  const ringsWidth = config.clues.length * ringSize + Math.max(0, config.clues.length - 1) * L.ringGap;
  const bandWidth = written ? Math.min(frame.width, L.maxBandWidth) : Math.min(frame.width, ringsWidth + L.bandPad * 2);
  const band: BoardRect = { left: frame.left + (frame.width - bandWidth) / 2, top: frame.top, width: bandWidth, height: bandHeight };
  let clueBox: BoardRect | null = null;
  let clueFit: TextFit | null = null;
  if (written) {
    const textLeft = band.left + L.bandPad + ringsWidth + L.bandTextGap;
    clueBox = {
      left: textLeft,
      top: band.top + bandHeight * 0.1,
      width: Math.max(band.left + band.width - L.bandPad - textLeft, 1),
      height: bandHeight * 0.8,
    };
    const text = config.clues[clampNumber(step, 0, Math.max(0, config.clues.length - 1))]?.text ?? "";
    clueFit = fitTextInBox(text, clueBox.width, clueBox.height, bandHeight * L.clueFont, { maxLines: CLUE_GUESS.clueLines, lineHeight: 1.15 });
  }

  // The cards' room under the band, and the grid that makes them biggest in it.
  const room: BoardRect = {
    left: frame.left,
    top: band.top + bandHeight + gap,
    width: frame.width,
    height: Math.max(frame.top + frame.height - (band.top + bandHeight + gap), 1),
  };
  const aspect = clueGuessCardAspect(config);
  const cap = Math.min(stageHeight * L.cardShare, config.numbers ? L.maxNumberCard : L.maxCard);
  let best: { height: number; columns: number; rows: number; left: number; top: number } | null = null;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    let height = Math.min((room.height - (rows - 1) * gap) / rows, (room.width - (columns - 1) * gap) / columns / aspect, cap);
    for (let tries = 0; tries < 60 && height > 8; tries += 1) {
      const gridWidth = columns * height * aspect + (columns - 1) * gap;
      const gridHeight = rows * height + (rows - 1) * gap;
      let left = room.left + (room.width - gridWidth) / 2;
      const top = room.top + (room.height - gridHeight) / 2;
      // Beside each control the grid touches, if it still fits; else smaller.
      for (const control of controls) {
        if (rectsOverlap({ left, top, width: gridWidth, height: gridHeight }, control)) {
          left = control.left + control.width + gap / 2;
        }
      }
      const grid = { left, top, width: gridWidth, height: gridHeight };
      const fits = left + gridWidth <= room.left + room.width + 0.01 && !controls.some((control) => rectsOverlap(grid, control));
      if (fits) {
        if (!best || height > best.height) {
          best = { height, columns, rows, left, top };
        }
        break;
      }
      height *= 0.96;
    }
  }
  if (!best) {
    return null;
  }

  const cardHeight = best.height;
  const cardWidth = cardHeight * aspect;
  const fullWidth = best.columns * cardWidth + (best.columns - 1) * gap;
  const cards: BoardRect[] = config.cards.map((_card, index) => {
    const row = Math.floor(index / best.columns);
    const inRow = Math.min(best.columns, count - row * best.columns);
    const rowWidth = inRow * cardWidth + (inRow - 1) * gap;
    return {
      left: best.left + (fullWidth - rowWidth) / 2 + (index % best.columns) * (cardWidth + gap),
      top: best.top + row * (cardHeight + gap),
      width: cardWidth,
      height: cardHeight,
    };
  });

  let winHeight = Math.min(room.height * L.winShare, cap * L.winGrow);
  if (winHeight * aspect > room.width) {
    winHeight = room.width / aspect;
  }
  const win: BoardRect = {
    left: room.left + (room.width - winHeight * aspect) / 2,
    top: room.top + (room.height - winHeight) / 2,
    width: winHeight * aspect,
    height: winHeight,
  };

  return { band, ringSize, clueBox, clueFit, cards, win, cardWidth, cardHeight, columns: best.columns, rows: best.rows };
}

// --- sound_guess: what is that sound -----------------------------------------
//
// The riddles mini-course's «რა ხმა ისმის?» (owner, 2026-12-07, the green of an
// interactive mock). After the instruction a real sound plays — a cow, a train, a
// kettle; from 5–6 a scene of two sounds at once, «where are we?» — and the child
// taps what sounds among two to four picture cards at the right (places, wider,
// for a scene). The sound comes from a card with "?" at the left, whose rings
// spread while it plays; tapped, it plays the sound again. The cards may be tapped
// while it plays. A wrong card is crossed out, costs a life and the sound plays
// again; eight seconds with no tap, it plays again too. The right card gets a tick,
// the "?" card turns over to the answer, which says its name. The clock stands
// until the sound has been heard once.

export const SOUND_GUESS = {
  minAnswers: 2,
  maxAnswers: 4,
  /** A sound, or a scene of two played at once. */
  maxLayers: 2,
  /** Silent this long, the child hears the sound again (owner, 2026-12-07). */
  stuckRepeatMs: 8000,
  /** A wrong card has the sound played again (owner, 2026-12-07). */
  repeatAfterMistake: true,
} as const;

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

export function normalizeSoundGuessConfig(game: AuthoredGame, config: Record<string, unknown>): SoundGuessConfig {
  const rawSounds = Array.isArray(config.sounds) ? config.sounds : Array.isArray(config.sg_sounds) ? config.sg_sounds : [];
  const sounds = rawSounds
    .map((layer): SoundGuessLayer | null => {
      const record = asRecord(layer);
      const src = record
        ? extractMediaUrl(record.src) ?? extractMediaUrl(record.sound) ?? extractMediaUrl(record.sg_sound) ?? extractMediaUrl(record.url)
        : extractMediaUrl(layer);
      if (!src) {
        return null;
      }
      // The author writes 10 to 100; a share is taken as it is.
      const raw = record ? extractNumber(record.volume ?? record.sg_volume) : null;
      const volume = raw === null ? 1 : raw > 1 ? raw / 100 : raw;
      return { src, volume: clampNumber(volume, 0.05, 1) };
    })
    .filter((layer): layer is SoundGuessLayer => Boolean(layer))
    .slice(0, SOUND_GUESS.maxLayers);

  const rawAnswers = Array.isArray(config.answers) ? config.answers : extractOptionsSource(config);
  const answers = shuffle(rawAnswers
    .map((answer, index): AnswerChoiceOption | null => {
      const record = asRecord(answer);
      const image = record
        ? extractMediaUrl(record.image) ?? extractMediaUrl(record.image_url) ?? extractMediaUrl(record.picture)
        : extractMediaUrl(answer);
      if (!image) {
        return null;
      }
      return {
        id: record ? extractText(record.id) ?? `${game.id}-answer-${index}` : `${game.id}-answer-${index}`,
        image,
        label: record ? extractText(record.label) ?? extractText(record.title) ?? null : null,
        isCorrect: record ? extractBoolean(record.is_correct) ?? extractBoolean(record.correct) ?? false : false,
      };
    })
    .filter((answer): answer is AnswerChoiceOption => Boolean(answer))
    .slice(0, SOUND_GUESS.maxAnswers));
  // One right card: the first one marked, the others plain.
  const right = answers.find((answer) => answer.isCorrect) ?? null;
  for (const answer of answers) {
    answer.isCorrect = answer === right;
  }
  const playable = sounds.length > 0 && Boolean(right) && answers.length >= SOUND_GUESS.minAnswers;
  const bg = normalizeBackground(config);

  return {
    sounds: playable ? sounds : [],
    answers: playable ? answers : [],
    correctOptionId: playable ? right?.id ?? null : null,
    places: extractBoolean(config.sg_places ?? config.places) ?? false,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit) ?? DEFAULT_ANSWER_CHOICE_TIME_LIMIT,
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, ...(playable ? answers.map((answer) => answer.image) : [])].filter(
      (uri, index, all): uri is string => typeof uri === "string" && uri !== "" && all.indexOf(uri) === index,
    ),
    soundUris: (playable ? sounds : []).map((layer) => layer.src).filter((uri, index, all) => all.indexOf(uri) === index),
  };
}

/**
 * What a tap on a card does. The right card wins; a wrong one is crossed out,
 * costs a life and has the sound played again; a card crossed out already, or
 * any tap once the game is decided, is nothing.
 */
export type SoundGuessTapResult =
  | { type: "right" }
  | { type: "wrong"; playAgain: boolean }
  | { type: "ignored" };

export function resolveSoundGuessTap(
  config: Pick<SoundGuessConfig, "answers" | "correctOptionId">,
  crossedOut: readonly string[],
  answerId: string,
  done = false,
): SoundGuessTapResult {
  if (done || crossedOut.includes(answerId) || !config.answers.some((answer) => answer.id === answerId)) {
    return { type: "ignored" };
  }
  if (answerId === config.correctOptionId) {
    return { type: "right" };
  }
  return { type: "wrong", playAgain: SOUND_GUESS.repeatAfterMistake };
}

export const SOUND_GUESS_LAYOUT = {
  /** Room round everything, and between the cards, of the stage's short side within these in px. */
  margin: 0.04,
  minMargin: 8,
  maxMargin: 22,
  gap: 0.035,
  minGap: 8,
  maxGap: 18,
  /** The cards: a column for two or three, a square of two by two for four (owner, 2026-12-07). */
  columnShare: 0.24,
  squareShare: 0.2,
  maxCard: 190,
  /** A place's card is wider than tall, as a background is: 4 by 3, and takes more of the width. */
  placeAspect: 4 / 3,
  placeShare: 1.25,
  /** The room between the cards and the sound, of a gap. */
  sourceGap: 1.6,
  /** The sound's card, of its room's short side. */
  source: 0.84,
} as const;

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
export function layoutSoundGuess(
  stageWidth: number,
  stageHeight: number,
  config: Pick<SoundGuessConfig, "answers" | "places">,
  insets: SceneInsets = {},
  controls: ReadonlyArray<BoardRect> = [],
): SoundGuessLayout | null {
  const L = SOUND_GUESS_LAYOUT;
  const count = config.answers.length;
  if (count === 0 || stageWidth <= 0 || stageHeight <= 0) {
    return null;
  }
  const short = Math.min(stageWidth, stageHeight);
  const margin = clampNumber(short * L.margin, L.minMargin, L.maxMargin);
  const gap = clampNumber(short * L.gap, L.minGap, L.maxGap);
  const frame: BoardRect = {
    left: (insets.left ?? 0) + margin,
    top: (insets.top ?? 0) + margin,
    width: Math.max(stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - margin * 2, 1),
    height: Math.max(stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - margin * 2, 1),
  };

  const columns: 1 | 2 = count >= 4 ? 2 : 1;
  const rows = Math.ceil(count / columns);
  const aspect = config.places ? L.placeAspect : 1;
  const share = (columns === 2 ? L.squareShare : L.columnShare) * (config.places ? L.placeShare : 1);
  const cardHeight = Math.max(
    Math.min((frame.height - (rows - 1) * gap) / rows, (stageWidth * share) / aspect, L.maxCard),
    1,
  );
  const cardWidth = cardHeight * aspect;
  const cardsWidth = columns * cardWidth + (columns - 1) * gap;
  const cardsHeight = rows * cardHeight + (rows - 1) * gap;
  const cardsLeft = frame.left + frame.width - cardsWidth;
  const cardsTop = frame.top + (frame.height - cardsHeight) / 2;
  const cards: BoardRect[] = config.answers.map((_answer, index) => ({
    left: cardsLeft + (index % columns) * (cardWidth + gap),
    top: cardsTop + Math.floor(index / columns) * (cardHeight + gap),
    width: cardWidth,
    height: cardHeight,
  }));

  // The sound's room, then round each control: beside it or above it.
  let rooms: BoardRect[] = [{
    left: frame.left,
    top: frame.top,
    width: Math.max(cardsLeft - gap * L.sourceGap - frame.left, 1),
    height: frame.height,
  }];
  for (const control of controls) {
    rooms = rooms.flatMap((room) => {
      const right = room.left + room.width;
      const bottom = room.top + room.height;
      if (!rectsOverlap(room, control)) {
        return [room];
      }
      const beside = control.left + control.width + gap / 2;
      const above = control.top - gap / 2;
      return [
        { left: beside, top: room.top, width: right - beside, height: room.height },
        { left: room.left, top: room.top, width: room.width, height: above - room.top },
      ].filter((rect) => rect.width > 0 && rect.height > 0);
    });
  }
  if (rooms.length === 0) {
    rooms = [{ left: frame.left, top: frame.top, width: Math.max(cardsLeft - gap - frame.left, 1), height: frame.height }];
  }
  let source: BoardRect | null = null;
  for (const room of rooms) {
    const side = Math.min(room.width, room.height) * L.source;
    if (!source || side > source.width) {
      source = { left: room.left + (room.width - side) / 2, top: room.top + (room.height - side) / 2, width: side, height: side };
    }
  }
  if (!source) {
    return null;
  }

  return { source, cards, cardWidth, cardHeight, columns };
}

// --- map_place: pictures put on their places on a map ---------------------------
//
// A map or a plan shown whole, like label_diagram's sheet — never cropped,
// nothing on it moved — with a round pin on every place, and beside it the
// pictures on cards: the lights Tsitsina found, the sights of Georgia, the
// animals of the continents. The child carries each card onto its pin (or
// taps the card, then the pin). The right pin takes the picture where the
// author put it; a wrong pin sends it back and costs a life; let go over
// nothing, it only goes back. Authored as a picture placed on its spot; a
// point of the background with no picture is a place nobody's, so the last
// card is not put by elimination.

export const MAP_PLACE_ITEMS = { min: 2, max: 6, decoys: 3 } as const;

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
  board: { width: number; height: number } | null;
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
export function normalizeMapPlaceConfig(config: Record<string, unknown>): MapPlaceConfig {
  const clampPercent = (value: number | null) => Math.max(0, Math.min(100, value ?? 0));
  let pictures = 0;
  let decoys = 0;
  const placed = (Array.isArray(config.placements) ? config.placements : [])
    .map((raw) => asRecord(raw))
    .map((record) => {
      if (!record) return null;
      const image = extractMediaUrl(record.image);
      const x = clampPercent(extractNumber(record.x));
      const y = clampPercent(extractNumber(record.y));
      const width = Math.min(100 - x, clampPercent(extractNumber(record.width)));
      const height = Math.min(100 - y, clampPercent(extractNumber(record.height)));
      if (width <= 0 || height <= 0) return null;
      if (image ? pictures >= MAP_PLACE_ITEMS.max : decoys >= MAP_PLACE_ITEMS.decoys) return null;
      if (image) pictures += 1;
      else decoys += 1;
      return { image, x, y, width, height };
    })
    .filter((spot): spot is NonNullable<typeof spot> => Boolean(spot));
  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);
  const bg = extractMediaUrl(config.bg_image);
  const playable = Boolean(bg) && pictures >= MAP_PLACE_ITEMS.min && boardWidth !== null && boardHeight !== null && boardWidth > 0 && boardHeight > 0;

  const spots: MapPlaceSpot[] = placed.map((spot, index) => ({
    id: `spot_${index + 1}`,
    x: spot.x,
    y: spot.y,
    width: spot.width,
    height: spot.height,
    item: spot.image ? `item_${index + 1}` : null,
  }));
  const items: MapPlaceItem[] = placed
    .map((spot, index) => (spot.image ? { id: `item_${index + 1}`, image: spot.image, spot: `spot_${index + 1}` } : null))
    .filter((item): item is MapPlaceItem => Boolean(item));

  return {
    spots: playable ? spots : [],
    items: playable ? shuffle(items) : [],
    board: playable ? { width: boardWidth as number, height: boardHeight as number } : null,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [...new Set([bg, ...items.map((item) => item.image)].filter((uri): uri is string => Boolean(uri)))],
  };
}

export type MapPlaceDropResult =
  /** The card is put already, the spot is taken, or there is no spot: the card only goes back. */
  | { type: "ignored" }
  /** Its own place; `complete` when it was the last card. */
  | { type: "right"; complete: boolean }
  /** Another place: a mistake, and the card goes back. */
  | { type: "wrong" };

/**
 * What putting the card `itemId` on the spot `spotId` does, `placed` the ids
 * of the cards put so far. A spot taken already takes nothing.
 */
export function resolveMapPlaceDrop(
  config: Pick<MapPlaceConfig, "spots" | "items">,
  placed: readonly string[],
  itemId: string,
  spotId: string | null,
): MapPlaceDropResult {
  const item = config.items.find((entry) => entry.id === itemId);
  const spot = config.spots.find((entry) => entry.id === spotId);
  if (!item || !spot || placed.includes(itemId) || (spot.item !== null && placed.includes(spot.item))) {
    return { type: "ignored" };
  }
  return item.spot === spot.id ? { type: "right", complete: placed.length + 1 === config.items.length } : { type: "wrong" };
}

/** Proportions of the map game. */
export const MAP_PLACE_LAYOUT = {
  /** The tray of cards: of the free width (a column) or height (a row), within these in px. */
  trayShare: 0.24,
  minCard: 56,
  maxCard: 112,
  /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
  sheetRim: 6,
  /** A pin: this share of its place's shorter side, within these in px. */
  pinShare: 0.5,
  minPin: 30,
  maxPin: 46,
  /** A drop counts this far round a pin's middle at least, in px. */
  minHit: 48,
} as const;

export type MapPlaceLayout = {
  /** The map, whole and never cropped. */
  sheet: BoardRect;
  /** Each spot's box on the stage — where its picture stands once put — and its pin, in `spots` order. */
  spots: Array<BoardRect & { id: string; pin: BoardRect }>;
  /** The tray, and a card a picture in `items` order. */
  tray: BoardRect;
  cards: Array<BoardRect & { id: string }>;
};

/**
 * Where everything of the map game goes: the tray of cards at the right of the
 * map on a wide stage, over it on a tall one — one line of cards or two — and
 * the map as big as the rest lets it be. Inside the stage less `insets`.
 */
export function layoutMapPlace(
  stageWidth: number,
  stageHeight: number,
  config: Pick<MapPlaceConfig, "spots" | "items" | "board">,
  insets: SceneInsets = {},
): MapPlaceLayout | null {
  const L = MAP_PLACE_LAYOUT;
  const board = config.board;
  const count = config.items.length;
  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    width: stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2,
    height: stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2,
  };

  if (!board || count === 0 || area.width <= 0 || area.height <= 0) {
    return null;
  }

  const tall = area.height > area.width;
  const cardGap = gap / 2;
  let best: { score: number; layout: MapPlaceLayout } | null = null;

  for (const lines of [1, 2]) {
    const perLine = Math.ceil(count / lines);
    // The tray's depth across the stage, and the cards' size along it.
    const along = tall ? area.width : area.height;
    const cardAlong = (along - cardGap * (perLine - 1)) / perLine;
    const depthCap = (tall ? area.height : area.width) * L.trayShare;
    const card = Math.max(0, Math.min(L.maxCard, cardAlong, (depthCap - cardGap * (lines - 1)) / lines));
    const depth = card * lines + cardGap * (lines - 1);
    const room: BoardRect = tall
      ? { left: area.left, top: area.top + depth + gap, width: area.width, height: area.height - depth - gap }
      : { left: area.left, top: area.top, width: area.width - depth - gap, height: area.height };
    const fit = Math.min((room.width - L.sheetRim * 2) / board.width, (room.height - L.sheetRim * 2) / board.height);
    if (fit <= 0) continue;
    const sheet: BoardRect = {
      left: room.left + (room.width - board.width * fit) / 2,
      top: room.top + (room.height - board.height * fit) / 2,
      width: board.width * fit,
      height: board.height * fit,
    };
    const trayLength = card * perLine + cardGap * (perLine - 1);
    const tray: BoardRect = tall
      ? { left: area.left + (area.width - trayLength) / 2, top: area.top, width: trayLength, height: depth }
      : { left: room.left + room.width + gap, top: area.top + (area.height - trayLength) / 2, width: depth, height: trayLength };
    const cards = config.items.map((item, index) => {
      const line = Math.floor(index / perLine);
      const at = index % perLine;
      return tall
        ? { id: item.id, left: tray.left + at * (card + cardGap), top: tray.top + line * (card + cardGap), width: card, height: card }
        : { id: item.id, left: tray.left + line * (card + cardGap), top: tray.top + at * (card + cardGap), width: card, height: card };
    });
    const spots = config.spots.map((spot) => {
      const box = {
        left: sheet.left + (spot.x / 100) * sheet.width,
        top: sheet.top + (spot.y / 100) * sheet.height,
        width: (spot.width / 100) * sheet.width,
        height: (spot.height / 100) * sheet.height,
      };
      const pin = Math.max(L.minPin, Math.min(L.maxPin, Math.min(box.width, box.height) * L.pinShare));
      return { id: spot.id, ...box, pin: { left: box.left + box.width / 2 - pin / 2, top: box.top + box.height / 2 - pin / 2, width: pin, height: pin } };
    });
    // The cards big enough to carry first, then the map as big as it goes.
    const score = Math.min(card, L.minCard) * 1000 + Math.min(sheet.width, sheet.height) + card * 0.5;
    if (!best || score > best.score + 1e-9) {
      best = { score, layout: { sheet, spots, tray, cards } };
    }
  }

  return best ? best.layout : null;
}

/**
 * The spot a card let go at (`x`, `y`, on the stage) lands on: the one whose
 * pin's middle is nearest, within its place's box grown to `minHit`; null over
 * nothing.
 */
export function mapPlaceSpotAt(layout: Pick<MapPlaceLayout, "spots">, x: number, y: number): string | null {
  const reach = MAP_PLACE_LAYOUT.minHit / 2;
  let best: { id: string; distance: number } | null = null;
  for (const spot of layout.spots) {
    const middleX = spot.left + spot.width / 2;
    const middleY = spot.top + spot.height / 2;
    const inside = Math.abs(x - middleX) <= Math.max(spot.width / 2, reach) && Math.abs(y - middleY) <= Math.max(spot.height / 2, reach);
    const distance = Math.hypot(x - middleX, y - middleY);
    if (inside && (!best || distance < best.distance)) {
      best = { id: spot.id, distance };
    }
  }
  return best ? best.id : null;
}

// --- story_scene: a story told on a scene, the child helping along ---------------
//
// A scene shown whole, like label_diagram's sheet, with the story's heroes and
// things standing on it. Tsitsina tells the story a piece at a time — its own
// clip, its words on a caption under the scene where they are short enough —
// and after each piece the child does one thing: taps a thing, carries a thing
// to a place, only listens and goes on — or chooses: what to take on the way,
// where to go, among two or three things, and the reply told after it is that
// choice's own (the plan's "story_choice"). Nothing is scored: there are no
// lives and no clock, no choice is wrong, a tap elsewhere only shows the way
// again. The journeys are made of these.

export const STORY_SCENE_PIECES = { min: 1, max: 6 } as const;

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
  board: { width: number; height: number } | null;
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
export function normalizeStorySceneConfig(config: Record<string, unknown>): StorySceneConfig {
  const clampPercent = (value: number | null) => Math.max(0, Math.min(100, value ?? 0));
  const things: StorySceneThing[] = (Array.isArray(config.placements) ? config.placements : [])
    .map((raw) => asRecord(raw))
    .map((record) => {
      if (!record) return null;
      const x = clampPercent(extractNumber(record.x));
      const y = clampPercent(extractNumber(record.y));
      return {
        image: extractMediaUrl(record.image),
        x,
        y,
        width: Math.min(100 - x, clampPercent(extractNumber(record.width))),
        height: Math.min(100 - y, clampPercent(extractNumber(record.height))),
      };
    })
    // Kept in place even when empty, so a piece's count still names the right one.
    .map((thing, index) => ({ id: `thing_${index + 1}`, ...(thing ?? { image: null, x: 0, y: 0, width: 0, height: 0 }) }));
  const real = (index: unknown): StorySceneThing | null => {
    const at = extractNumber(index);
    const thing = at !== null && Number.isInteger(at) ? things[at] : undefined;
    return thing && thing.width > 0 && thing.height > 0 ? thing : null;
  };

  const pieces: StoryScenePiece[] = (Array.isArray(config.pieces) ? config.pieces : [])
    .map((raw) => asRecord(raw))
    .filter((record): record is Record<string, unknown> => record !== null)
    .map((record) => {
      const text = (extractText(record.text) ?? "").replace(/\s+/g, " ").trim();
      const asked = extractText(record.action);
      const thing = real(record.thing);
      const place = real(record.place);
      const choices: StoryChoice[] = (Array.isArray(record.choices) ? record.choices : [])
        .map((raw) => asRecord(raw))
        .map((choice) => ({ thing: real(choice?.thing), text: (extractText(choice?.text) ?? "").replace(/\s+/g, " ").trim(), voice: extractMediaUrl(choice?.voice) }))
        .filter((choice, at, all): choice is { thing: StorySceneThing; text: string; voice: string | null } =>
          choice.thing !== null && all.findIndex((other) => other.thing?.id === choice.thing?.id) === at)
        .slice(0, 3)
        .map((choice) => ({ thing: choice.thing.id, text: choice.text, voice: choice.voice }));
      let action: StoryAction = "listen";
      if (asked === "tap" && thing) action = "tap";
      if (asked === "drag" && thing?.image && place && place.id !== thing.id) action = "drag";
      if (asked === "choose" && choices.length >= 2) action = "choose";
      return {
        text,
        voice: extractMediaUrl(record.voice),
        action,
        thing: action === "tap" || action === "drag" ? thing?.id ?? null : null,
        place: action === "drag" ? place?.id ?? null : null,
        choices: action === "choose" ? choices : [],
      };
    })
    .filter((piece) => piece.text !== "" || piece.voice !== null)
    .slice(0, STORY_SCENE_PIECES.max)
    .map((piece, index) => ({ id: `piece_${index + 1}`, ...piece }));

  const boardWidth = extractNumber(config.board_width);
  const boardHeight = extractNumber(config.board_height);
  const bg = extractMediaUrl(config.bg_image);
  const playable = Boolean(bg) && pieces.length >= STORY_SCENE_PIECES.min && boardWidth !== null && boardHeight !== null && boardWidth > 0 && boardHeight > 0;

  return {
    things: playable ? things : [],
    pieces: playable ? pieces : [],
    board: playable ? { width: boardWidth as number, height: boardHeight as number } : null,
    bg_image: bg,
    time_limit: null,
    lives: 1,
    imageUris: [...new Set([bg, ...things.map((thing) => thing.image)].filter((uri): uri is string => Boolean(uri)))],
    voiceUris: playable
      ? [...new Set(pieces.flatMap((piece) => [piece.voice, ...piece.choices.map((choice) => choice.voice)]).filter((uri): uri is string => Boolean(uri)))]
      : [],
  };
}

export type StorySceneStepResult =
  /** Not this piece's thing, or not its way: nothing happens but the way being shown again. */
  | { type: "ignored" }
  /** Done: the story goes on; `complete` when it was the last piece. */
  | { type: "done"; complete: boolean }
  /** choose: this one is chosen — its reply is told, then the go-on button goes on. */
  | { type: "chosen"; choice: StoryChoice };

/**
 * What the child's step does at the piece `index`: a tap on `thingId`, a
 * carry of `thingId` let go on `placeId`, or the go-on button (`thingId`
 * null) of a piece only listened to. A piece to choose in takes a tap on one
 * of its things (`chosen`), and then — `chosen` passed back — the go-on button.
 */
export function resolveStorySceneStep(
  config: Pick<StorySceneConfig, "pieces">,
  index: number,
  step: { kind: "tap" | "next"; thingId?: string | null } | { kind: "drop"; thingId: string; placeId: string | null },
  chosen: string | null = null,
): StorySceneStepResult {
  const piece = config.pieces[index];
  if (!piece) {
    return { type: "ignored" };
  }
  const done = { type: "done" as const, complete: index + 1 === config.pieces.length };
  if (piece.action === "listen") return step.kind === "next" ? done : { type: "ignored" };
  if (piece.action === "choose") {
    if (chosen !== null) return step.kind === "next" ? done : { type: "ignored" };
    const choice = step.kind === "tap" ? piece.choices.find((entry) => entry.thing === step.thingId) : undefined;
    return choice ? { type: "chosen", choice } : { type: "ignored" };
  }
  if (piece.action === "tap") return step.kind === "tap" && step.thingId === piece.thing ? done : { type: "ignored" };
  return step.kind === "drop" && step.thingId === piece.thing && step.placeId === piece.place ? done : { type: "ignored" };
}

/** Proportions of the story scene. */
export const STORY_SCENE_LAYOUT = {
  /** The caption under the scene: of the free height, within these in px. */
  captionShare: 0.2,
  minCaption: 56,
  maxCaption: 110,
  /** Its writing: no bigger than this, and under `minLine` it is not shown — the voice tells it. */
  maxLine: 34,
  minLine: 17,
  /** The go-on button at the caption's right, as tall as the caption. */
  nextShare: 1,
  /** In px: the white rim the players draw round the sheet; the layout leaves it room. */
  sheetRim: 6,
  /** A carry lands on a place this far round its middle at least, in px; a tap too. */
  minHit: 52,
  /**
   * Beside the scene, on a wide stage: the column of the caption and its button, a share of the
   * width within these px. Chosen when it leaves the scene bigger than a band under it does
   * (owner, 2026-10-25: the scene was small, blurred room all round it).
   */
  sideShare: 0.23,
  minSide: 170,
  maxSide: 330,
  /** The column takes the width the scene leaves, up to this share: no empty sides beside the two. */
  maxSideShare: 0.4,
  /** The button under a side caption, a share of the height within these px. */
  sideNextShare: 0.24,
  minNext: 56,
  maxNext: 96,
  /**
   * Every thing drawn up to this much bigger round its own middle, inside the scene and never
   * nearer another than `thingGap` px (owner, 2026-10-25: bigger, and things must not touch).
   */
  thingGrow: 1.3,
  thingGap: 8,
} as const;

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
export function isTsitsinaPicture(uri: string | null): boolean {
  return uri !== null && /(^|\/)tsitsina[-_][^/]*$/i.test(uri.split(/[?#]/)[0]);
}

/**
 * Where everything of the piece `index` goes: the scene as big as it can be
 * over a caption band, the go-on button at the band's right. The band is the
 * same for every piece, so the scene never moves as the story goes on.
 */
export function layoutStoryScene(
  stageWidth: number,
  stageHeight: number,
  config: Pick<StorySceneConfig, "things" | "pieces" | "board">,
  index: number,
  insets: SceneInsets = {},
  /** What the caption says, when not the piece's own words: a choice's reply. */
  told?: string,
): StorySceneLayout | null {
  const L = STORY_SCENE_LAYOUT;
  const board = config.board;
  const piece = config.pieces[Math.min(index, config.pieces.length - 1)];
  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const area: BoardRect = {
    left: (insets.left ?? 0) + edge,
    top: (insets.top ?? 0) + edge,
    width: stageWidth - (insets.left ?? 0) - (insets.right ?? 0) - edge * 2,
    height: stageHeight - (insets.top ?? 0) - (insets.bottom ?? 0) - edge * 2,
  };

  if (!board || !piece || area.width <= 0 || area.height <= 0) {
    return null;
  }

  const fitIn = (width: number, height: number) =>
    Math.max(0, Math.min((width - L.sheetRim * 2) / board.width, (height - L.sheetRim * 2) / board.height));

  // Under the scene: a band of the caption with its button at the right.
  const band = Math.max(L.minCaption, Math.min(L.maxCaption, area.height * L.captionShare));
  const under = fitIn(area.width, Math.max(area.height - band - gap, 1));
  // Beside it: a column of the caption over its button, the scene as tall as the stage.
  const narrowest = Math.max(L.minSide, Math.min(L.maxSide, area.width * L.sideShare));
  const beside = area.width - narrowest - gap > 0 ? fitIn(area.width - narrowest - gap, area.height) : 0;

  let sheet: BoardRect;
  let caption: BoardRect;
  let next: BoardRect;

  if (beside > under) {
    const sheetWidth = board.width * beside;
    // The column takes what the scene leaves of the width, so neither stands in empty room.
    const column = Math.max(L.minSide, Math.min(area.width * L.maxSideShare, area.width - sheetWidth - gap));
    const left = area.left + (area.width - sheetWidth - gap - column) / 2;
    const button = Math.max(L.minNext, Math.min(L.maxNext, area.height * L.sideNextShare));
    sheet = { left, top: area.top + (area.height - board.height * beside) / 2, width: sheetWidth, height: board.height * beside };
    const columnLeft = left + sheetWidth + gap;
    next = { left: columnLeft + (column - button) / 2, top: area.top + area.height - button, width: button, height: button };
    caption = { left: columnLeft, top: area.top, width: column, height: Math.max(area.height - button - gap, 1) };
  } else {
    sheet = {
      left: area.left + (area.width - board.width * under) / 2,
      top: area.top + (area.height - band - gap - board.height * under) / 2,
      width: board.width * under,
      height: board.height * under,
    };
    const bandTop = area.top + area.height - band;
    next = { left: area.left + area.width - band * L.nextShare, top: bandTop, width: band * L.nextShare, height: band };
    const captionWidth = Math.min(area.width - next.width - gap, Math.max(sheet.width, area.width * 0.6));
    caption = { left: area.left + (area.width - next.width - gap - captionWidth) / 2, top: bandTop, width: captionWidth, height: band };
  }

  // Each thing as it was placed; Tsitsina's own picture (a `tsitsina-…` file) has no room:
  // she tells the story from the player's corner and is not shown twice (owner, 2026-10-25).
  const placed = config.things.map((thing): BoardRect | null =>
    isTsitsinaPicture(thing.image)
      ? null
      : {
          left: sheet.left + (thing.x / 100) * sheet.width,
          top: sheet.top + (thing.y / 100) * sheet.height,
          width: (thing.width / 100) * sheet.width,
          height: (thing.height / 100) * sheet.height,
        },
  );
  const grownBy = (box: BoardRect, by: number): BoardRect => {
    const width = Math.min(sheet.width, box.width * by);
    const height = Math.min(sheet.height, box.height * by);
    return {
      left: Math.min(Math.max(box.left + box.width / 2 - width / 2, sheet.left), sheet.left + sheet.width - width),
      top: Math.min(Math.max(box.top + box.height / 2 - height / 2, sheet.top), sheet.top + sheet.height - height),
      width,
      height,
    };
  };
  const clear = (box: BoardRect, others: Array<BoardRect | null>) =>
    others.every((other) => !other || other === box
      || box.left + box.width + L.thingGap <= other.left || other.left + other.width + L.thingGap <= box.left
      || box.top + box.height + L.thingGap <= other.top || other.top + other.height + L.thingGap <= box.top);
  // In turn, each as big as it goes, up to thingGrow, while it keeps its gap from the rest.
  const boxes = placed.slice();
  boxes.forEach((box, index) => {
    if (!box) return;
    const others = boxes.filter((_other, other) => other !== index);
    if (!clear(box, others)) return;
    let low = 1;
    let high: number = L.thingGrow;
    if (clear(grownBy(box, high), others)) {
      low = high;
    } else {
      for (let step = 0; step < 12; step += 1) {
        const middle = (low + high) / 2;
        if (clear(grownBy(box, middle), others)) low = middle;
        else high = middle;
      }
    }
    boxes[index] = grownBy(box, low);
  });
  const things = boxes.map((box): BoardRect => box ?? { left: sheet.left, top: sheet.top, width: 0, height: 0 });

  let lines: TextLineBox[] = [];
  const words = told ?? piece.text;
  if (words !== "") {
    const passage = fitPassage(words, caption.width * 0.92, caption.height * 0.86);
    const size = Math.min(passage.size, L.maxLine);
    if (size >= L.minLine) {
      lines = passage.lines.map((text, line): TextLineBox => {
        const width = textLineUnits(text) * size;
        return {
          text,
          left: caption.left + (caption.width - width) / 2,
          top: caption.top + (caption.height - passage.lines.length * size) / 2 + line * size,
          width,
          height: size,
        };
      });
    }
  }

  return {
    sheet,
    things,
    caption,
    lines,
    next,
  };
}

/** The thing whose box, grown to a fingertip, holds (`x`, `y`) on the stage — the nearest middle of several; null over none. */
export function storySceneThingAt(layout: Pick<StorySceneLayout, "things">, things: readonly StorySceneThing[], x: number, y: number): string | null {
  const reach = STORY_SCENE_LAYOUT.minHit / 2;
  let best: { id: string; distance: number } | null = null;
  layout.things.forEach((box, index) => {
    const thing = things[index];
    if (!thing || box.width <= 0 || box.height <= 0) return;
    const middleX = box.left + box.width / 2;
    const middleY = box.top + box.height / 2;
    const inside = Math.abs(x - middleX) <= Math.max(box.width / 2, reach) && Math.abs(y - middleY) <= Math.max(box.height / 2, reach);
    const distance = Math.hypot(x - middleX, y - middleY);
    if (inside && (!best || distance < best.distance)) {
      best = { id: thing.id, distance };
    }
  });
  return (best as { id: string; distance: number } | null)?.id ?? null;
}

// --- hidden_light: a light found under the right answer ----------------------
//
// The journeys' catch (owner, 2026-10-25: "a light should be caught by
// answering — the child finds it under the right answer"). Tsitsina's lights
// are scattered, and one hides under the right answer to each question about
// the story: a question the child reads and hears, two or three answers in
// words on cards. The right card is lifted and the light under it flies up to
// the row of lights found; a wrong card is empty, crossed out, and costs a
// life. Everything written arrives in the language the game is played in.

export const HIDDEN_LIGHT_QUESTIONS = { min: 1, max: 5 } as const;
export const HIDDEN_LIGHT_ANSWERS = { min: 2, max: 3 } as const;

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
export function normalizeHiddenLightConfig(game: AuthoredGame, config: Record<string, unknown>): HiddenLightConfig {
  const rawQuestions = Array.isArray(config.questions) ? config.questions : [];
  const questions = rawQuestions
    .map((raw, questionIndex): HiddenLightQuestion | null => {
      const record = asRecord(raw);
      if (!record) return null;

      const question = (extractText(record.question) ?? extractText(record.text) ?? "").replace(/\s+/g, " ").trim();
      const id = extractText(record.id) ?? `${game.id}-light-${questionIndex}`;
      const answers = (Array.isArray(record.answers) ? record.answers : [])
        .map((answer, index): TextChoiceOption | null => {
          const item = asRecord(answer);
          const text = (item ? extractText(item.text) ?? extractText(item.label) : extractText(answer))?.trim();
          if (!text) return null;
          return {
            id: item ? extractText(item.id) ?? `${id}-answer-${index}` : `${id}-answer-${index}`,
            text,
            isCorrect: item ? extractBoolean(item.is_correct) ?? extractBoolean(item.correct) ?? false : false,
          };
        })
        .filter((answer): answer is TextChoiceOption => Boolean(answer));
      const right = answers.find((answer) => answer.isCorrect);

      if (question === "" || !right) return null;

      const kept = [right, ...answers.filter((answer) => !answer.isCorrect)].slice(0, HIDDEN_LIGHT_ANSWERS.max);
      if (kept.length < HIDDEN_LIGHT_ANSWERS.min) return null;

      const voice = extractText(record.voice)?.trim();
      return { id, question, voice: voice ? voice : null, answers: shuffle(kept), correctId: right.id };
    })
    .filter((question): question is HiddenLightQuestion => Boolean(question))
    .slice(0, HIDDEN_LIGHT_QUESTIONS.max);
  const bg = normalizeBackground(config);
  const light = extractText(config.light)?.trim() || null;

  return {
    questions,
    light,
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, light].filter((uri): uri is string => Boolean(uri)),
  };
}

export type HiddenLightTapResult =
  /** A card already crossed out, one of another question, or a question already answered. */
  | { type: "ignored" }
  /** The light was under it; `complete` when it was the last question. */
  | { type: "found"; complete: boolean }
  /** Nothing under it: crossed out, and a life is lost. */
  | { type: "empty" };

/**
 * What a tap on a card does: the whole play rule, so both players follow it tap
 * for tap. `step` is the question asked now, `crossed` its empty cards so far.
 */
export function resolveHiddenLightTap(
  config: Pick<HiddenLightConfig, "questions">,
  step: number,
  crossed: readonly string[],
  answerId: string,
): HiddenLightTapResult {
  const question = config.questions[step];
  const answer = question?.answers.find((item) => item.id === answerId);

  if (!question || !answer || crossed.includes(answerId)) {
    return { type: "ignored" };
  }

  if (answer.id !== question.correctId) {
    return { type: "empty" };
  }

  return { type: "found", complete: step >= config.questions.length - 1 };
}

export const HIDDEN_LIGHT_LAYOUT = {
  /** The row of lights found, along the top: its height as a share of the stage's, within these px. */
  rowShare: 0.13,
  rowMin: 30,
  rowMax: 56,
  /** Room between the row and the question. */
  gap: 8,
  /** A light found in the row, as a share of the row's height. */
  slot: 0.84,
  /** The light lifted from under a card, as a share of the card's shorter side. */
  revealed: 0.72,
} as const;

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
export function layoutHiddenLight(
  stageWidth: number,
  stageHeight: number,
  config: Pick<HiddenLightConfig, "questions">,
  step: number,
  insets: SceneInsets = {},
): HiddenLightLayout | null {
  const question = config.questions[step];
  if (!question || stageWidth <= 0 || stageHeight <= 0) return null;

  const L = HIDDEN_LIGHT_LAYOUT;
  const left = insets.left ?? 0;
  const right = insets.right ?? 0;
  const top = insets.top ?? 0;
  const rowHeight = Math.round(Math.min(L.rowMax, Math.max(L.rowMin, stageHeight * L.rowShare)));
  const usable = stageWidth - left - right;
  const slot = rowHeight * L.slot;
  const count = config.questions.length;
  const spacing = Math.min(slot * 1.25, usable / Math.max(1, count));
  const rowWidth = spacing * count;
  const row: BoardRect = { left: left + (usable - rowWidth) / 2, top: top + 4, width: rowWidth, height: rowHeight };
  const slots = config.questions.map((_question, index) => ({
    left: row.left + index * spacing + (spacing - slot) / 2,
    top: row.top + (rowHeight - slot) / 2,
    width: slot,
    height: slot,
  }));

  const stepLayout = layoutTextChoice(
    stageWidth,
    stageHeight,
    { question: question.question, questionImage: null, answers: question.answers },
    { ...insets, top: top + 4 + rowHeight + L.gap },
  );

  return stepLayout ? { row, slots, step: stepLayout } : null;
}

// --- sound_match: what starts like a word, or rhymes with it ------------------
//
// The ear before reading (owner, 2026-10-27: "a game on rhyme and the first
// sound"): the voice says a word — "find what starts like мама", "find what
// rhymes with кот" — and the child taps every picture whose name does. Nothing
// is written: the word is heard, the answers are pictures, and the child names
// them to itself. A picture's name is a word of one language, so each language
// has its own word and its own pictures; the server sends the set of the
// language the game is played in, and these are its rules.

export type SoundMatchMode = "first_sound" | "rhyme";

/** Cards on the stage: at least one right and two that are not. */
export const SOUND_MATCH_ANSWERS = { min: 3, max: 6 } as const;
export const SOUND_MATCH_RIGHT = { min: 1, max: 3 } as const;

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
export function normalizeSoundMatchConfig(game: AuthoredGame, config: Record<string, unknown>): SoundMatchConfig {
  const rawAnswers = Array.isArray(config.answers) ? config.answers : [];
  const all = rawAnswers
    .map((answer, index): SoundMatchOption | null => {
      const record = asRecord(answer);
      const image = record ? extractMediaUrl(record.image) : extractMediaUrl(answer);
      if (!image) return null;

      return {
        id: record ? extractText(record.id) ?? `${game.id}-sound-${index}` : `${game.id}-sound-${index}`,
        image,
        name: (record ? extractText(record.name) ?? "" : "").toLowerCase(),
        voice: record ? extractMediaUrl(record.voice) : null,
        isCorrect: record
          ? extractBoolean(record.right) ?? extractBoolean(record.is_correct) ?? extractBoolean(record.correct) ?? false
          : false,
      };
    })
    .filter((answer): answer is SoundMatchOption => Boolean(answer));
  const right = all.filter((answer) => answer.isCorrect).slice(0, SOUND_MATCH_RIGHT.max);
  const answers = shuffle([...right, ...all.filter((answer) => !answer.isCorrect)].slice(0, SOUND_MATCH_ANSWERS.max));
  const bg = normalizeBackground(config);
  const wordImage = extractMediaUrl(config.word_image) ?? extractMediaUrl(config.wordImage);

  return {
    mode: extractText(config.mode) === "rhyme" ? "rhyme" : "first_sound",
    word: (extractText(config.word) ?? "").toLowerCase(),
    wordImage,
    answers,
    correctOptionIds: answers.filter((answer) => answer.isCorrect).map((answer) => answer.id),
    bg_image: bg,
    time_limit: extractNumber(config.time_limit),
    lives: Math.max(1, Math.floor(extractNumber(config.lives) ?? 3)),
    imageUris: [bg, wordImage, ...answers.map((answer) => answer.image)].filter((uri): uri is string => Boolean(uri)),
    voiceUris: [...new Set(answers.map((answer) => answer.voice).filter((uri): uri is string => Boolean(uri)))],
  };
}

export type SoundMatchTapResult =
  /** A card already found or already crossed out, or one the game does not have. */
  | { type: "ignored" }
  /** A right card; `complete` when it was the last one to find. */
  | { type: "right"; complete: boolean }
  /** A card whose name does not sound so: it is crossed out, and a life is lost. */
  | { type: "wrong" };

/**
 * What a tap on a card does: the whole play rule, so both players follow it
 * tap for tap. `found` are the right cards tapped so far, `crossed` the wrong
 * ones. The game is passed once every right card is found.
 */
export function resolveSoundMatchTap(
  config: Pick<SoundMatchConfig, "answers" | "correctOptionIds">,
  found: readonly string[],
  crossed: readonly string[],
  optionId: string,
): SoundMatchTapResult {
  const option = config.answers.find((answer) => answer.id === optionId);

  if (!option || found.includes(optionId) || crossed.includes(optionId)) {
    return { type: "ignored" };
  }

  if (!option.isCorrect) {
    return { type: "wrong" };
  }

  const left = config.correctOptionIds.filter((id) => id !== optionId && !found.includes(id));
  return { type: "right", complete: left.length === 0 };
}

export const SOUND_MATCH_LAYOUT = {
  /** The word's picture is this much bigger than a card: it is what the cards are held against. */
  wordScale: 1.25,
  /** A card never grows past this, in px, however big the stage. */
  maxCard: 230,
  /** Between cards, as a share of a card's side, within these px. */
  cardGapShare: 0.1,
  minCardGap: 10,
  maxCardGap: 20,
} as const;

export type SoundMatchLayout = {
  /** The word's picture, apart from the cards; null when the game has none. */
  word: BoardRect | null;
  /** In `answers` order. Every card is a square of one size. */
  cards: Array<BoardRect & { id: string }>;
};

/**
 * Where the word's picture and the cards go on the stage. The background covers
 * the whole stage; the word's picture and the cards are two safe areas a gap
 * apart, inside the stage less `insets` and an edge margin. The picture stands
 * at the left of the cards or above them, and the cards in however many
 * columns — whichever makes them biggest; of two as big, fewer rows. Everything
 * is centred in the room left over.
 */
export function layoutSoundMatch(
  stageWidth: number,
  stageHeight: number,
  config: Pick<SoundMatchConfig, "answers" | "wordImage">,
  insets: SceneInsets = {},
): SoundMatchLayout | null {
  const L = SOUND_MATCH_LAYOUT;
  const originX = insets.left ?? 0;
  const originY = insets.top ?? 0;
  const usableWidth = stageWidth - originX - (insets.right ?? 0);
  const usableHeight = stageHeight - originY - (insets.bottom ?? 0);
  const count = config.answers.length;

  if (usableWidth <= 0 || usableHeight <= 0 || count === 0) {
    return null;
  }

  const edge = sceneEdge(stageWidth, stageHeight);
  const gap = sceneGap(stageWidth, stageHeight);
  const areaWidth = Math.max(usableWidth - edge * 2, 1);
  const areaHeight = Math.max(usableHeight - edge * 2, 1);
  const hasWord = Boolean(config.wordImage);
  // The gap between cards follows their size; one guess of it is close enough to size them by.
  const cardGapFor = (side: number) => Math.min(L.maxCardGap, Math.max(L.minCardGap, side * L.cardGapShare));
  const places: Array<"left" | "top" | "none"> = hasWord ? ["left", "top"] : ["none"];
  let best: { side: number; columns: number; rows: number; place: "left" | "top" | "none" } | null = null;

  for (const place of places) {
    for (let columns = 1; columns <= count; columns += 1) {
      const rows = Math.ceil(count / columns);
      let side: number = L.maxCard;

      // Twice: the gap depends on the side, the side on the gap.
      for (let pass = 0; pass < 2; pass += 1) {
        const cardGap = cardGapFor(side);
        const gridWidthRoom = place === "left" ? areaWidth - gap : areaWidth;
        const gridHeightRoom = place === "top" ? areaHeight - gap : areaHeight;
        // The word's picture takes `wordScale` sides of the room beside or above the grid.
        const widthUnits = columns + (place === "left" ? L.wordScale : 0);
        const heightUnits = rows + (place === "top" ? L.wordScale : 0);

        side = Math.min(
          (gridWidthRoom - cardGap * (columns - 1)) / widthUnits,
          (gridHeightRoom - cardGap * (rows - 1)) / heightUnits,
          // The picture alone fits across, or down.
          place === "top" ? areaWidth / L.wordScale : Infinity,
          place === "left" ? areaHeight / L.wordScale : Infinity,
          L.maxCard,
        );
      }

      if (
        !best || side > best.side + 0.5
        || (Math.abs(side - best.side) <= 0.5 && rows < best.rows)
      ) {
        best = { side, columns, rows, place };
      }
    }
  }

  if (!best || best.side <= 0) {
    return null;
  }

  const side = Math.floor(best.side);
  const cardGap = cardGapFor(side);
  const wordSide = hasWord ? Math.floor(side * L.wordScale) : 0;
  const gridWidth = best.columns * side + cardGap * (best.columns - 1);
  const gridHeight = best.rows * side + cardGap * (best.rows - 1);
  const groupWidth = best.place === "left" ? wordSide + gap + gridWidth : Math.max(gridWidth, wordSide);
  const groupHeight = best.place === "top" ? wordSide + gap + gridHeight : Math.max(gridHeight, wordSide);
  const groupLeft = originX + edge + (areaWidth - groupWidth) / 2;
  const groupTop = originY + edge + (areaHeight - groupHeight) / 2;

  const word: BoardRect | null = !hasWord
    ? null
    : best.place === "left"
      ? { left: groupLeft, top: groupTop + (groupHeight - wordSide) / 2, width: wordSide, height: wordSide }
      : { left: groupLeft + (groupWidth - wordSide) / 2, top: groupTop, width: wordSide, height: wordSide };
  const gridLeft = best.place === "left" ? groupLeft + wordSide + gap : groupLeft + (groupWidth - gridWidth) / 2;
  const gridTop = best.place === "top" ? groupTop + wordSide + gap : groupTop + (groupHeight - gridHeight) / 2;

  const cards = config.answers.map((answer, index) => {
    const row = Math.floor(index / best.columns);
    // The last row may hold fewer cards: it is centred like the others.
    const inRow = Math.min(best.columns, count - row * best.columns);
    const rowWidth = inRow * side + cardGap * (inRow - 1);

    return {
      id: answer.id,
      left: gridLeft + (gridWidth - rowWidth) / 2 + (index - row * best.columns) * (side + cardGap),
      top: gridTop + row * (side + cardGap),
      width: side,
      height: side,
    };
  });

  return { word, cards };
}

// --- Attempt metrics --------------------------------------------------------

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

// --- The registry of playable kinds ----------------------------------------

/** Every kind a renderer must implement. `generic` is the fallback, not a game. */
export type PlayableGameKind = Exclude<RuntimeGameKind, "generic">;

/**
 * Kind → the camelCase key used in `GAME_TIMINGS`. Adding a kind to
 * `RuntimeGameKind` without adding it here is a compile error, and so is a
 * `GAME_TIMINGS` or `GameMetricsByKind` entry that goes missing — that is the
 * point: a new game cannot ship without its timings and its metrics shape.
 */
export const GAME_KIND_KEYS = {
  "answer-choice": "answerChoice",
  "catch-correct": "catchCorrect",
  "connect-pairs": "connectPairs",
  "count-pick": "countPick",
  "drag-drop-match": "dragDropMatch",
  images_order: "imagesOrder",
  jigsaw: "jigsaw",
  "math-equation": "mathEquation",
  "text-choice": "textChoice",
  "math-input": "mathInput",
  "word-build": "wordBuild",
  "label-diagram": "labelDiagram",
  "reading-text": "readingText",
  "word-problem": "wordProblem",
  "money-pay": "moneyPay",
  "clock-set": "clockSet",
  "fraction-pick": "fractionPick",
  "sentence-build": "sentenceBuild",
  "syllable-build": "syllableBuild",
  "word-dictation": "wordDictation",
  "letter-trace": "letterTrace",
  "text-order": "textOrder",
  "text-gaps": "textGaps",
  "text-find": "textFind",
  punctuation: "punctuation",
  "table-fill": "tableFill",
  crossword: "crossword",
  "word-form": "wordForm",
  "word-sort": "wordSort",
  "number-line": "numberLine",
  "true-false": "trueFalse",
  "grid-route": "gridRoute",
  "chart-read": "chartRead",
  "find-in-scene": "findInScene",
  "spot-difference": "spotDifference",
  "peek-reveal": "peekReveal",
  "clue-guess": "clueGuess",
  "sound-guess": "soundGuess",
  "map-place": "mapPlace",
  "story-scene": "storyScene",
  "hidden-light": "hiddenLight",
  "sound-match": "soundMatch",
  "memory-cards": "memoryCards",
  "pattern-next": "patternNext",
  "select-option": "selectOption",
  "shadow-match": "shadowMatch",
  "size-order": "sizeOrder",
  "sort-bins": "sortBins",
  "svg-assemble": "svgAssemble",
} as const satisfies Record<PlayableGameKind, keyof typeof GAME_TIMINGS>;

export type GameTimingKey = (typeof GAME_KIND_KEYS)[PlayableGameKind];

/** The same timings, addressable by kind. Exhaustive by construction. */
export const GAME_TIMINGS_BY_KIND: {
  [K in PlayableGameKind]: (typeof GAME_TIMINGS)[(typeof GAME_KIND_KEYS)[K]];
} = {
  "answer-choice": GAME_TIMINGS.answerChoice,
  "catch-correct": GAME_TIMINGS.catchCorrect,
  "connect-pairs": GAME_TIMINGS.connectPairs,
  "count-pick": GAME_TIMINGS.countPick,
  "drag-drop-match": GAME_TIMINGS.dragDropMatch,
  images_order: GAME_TIMINGS.imagesOrder,
  jigsaw: GAME_TIMINGS.jigsaw,
  "math-equation": GAME_TIMINGS.mathEquation,
  "text-choice": GAME_TIMINGS.textChoice,
  "math-input": GAME_TIMINGS.mathInput,
  "word-build": GAME_TIMINGS.wordBuild,
  "label-diagram": GAME_TIMINGS.labelDiagram,
  "reading-text": GAME_TIMINGS.readingText,
  "word-problem": GAME_TIMINGS.wordProblem,
  "money-pay": GAME_TIMINGS.moneyPay,
  "clock-set": GAME_TIMINGS.clockSet,
  "fraction-pick": GAME_TIMINGS.fractionPick,
  "sentence-build": GAME_TIMINGS.sentenceBuild,
  "syllable-build": GAME_TIMINGS.syllableBuild,
  "word-dictation": GAME_TIMINGS.wordDictation,
  "letter-trace": GAME_TIMINGS.letterTrace,
  "text-order": GAME_TIMINGS.textOrder,
  "text-gaps": GAME_TIMINGS.textGaps,
  "text-find": GAME_TIMINGS.textFind,
  punctuation: GAME_TIMINGS.punctuation,
  "table-fill": GAME_TIMINGS.tableFill,
  crossword: GAME_TIMINGS.crossword,
  "word-form": GAME_TIMINGS.wordForm,
  "word-sort": GAME_TIMINGS.wordSort,
  "number-line": GAME_TIMINGS.numberLine,
  "true-false": GAME_TIMINGS.trueFalse,
  "grid-route": GAME_TIMINGS.gridRoute,
  "chart-read": GAME_TIMINGS.chartRead,
  "find-in-scene": GAME_TIMINGS.findInScene,
  "spot-difference": GAME_TIMINGS.spotDifference,
  "peek-reveal": GAME_TIMINGS.peekReveal,
  "clue-guess": GAME_TIMINGS.clueGuess,
  "sound-guess": GAME_TIMINGS.soundGuess,
  "map-place": GAME_TIMINGS.mapPlace,
  "story-scene": GAME_TIMINGS.storyScene,
  "hidden-light": GAME_TIMINGS.hiddenLight,
  "sound-match": GAME_TIMINGS.soundMatch,
  "memory-cards": GAME_TIMINGS.memoryCards,
  "pattern-next": GAME_TIMINGS.patternNext,
  "select-option": GAME_TIMINGS.selectOption,
  "shadow-match": GAME_TIMINGS.shadowMatch,
  "size-order": GAME_TIMINGS.sizeOrder,
  "sort-bins": GAME_TIMINGS.sortBins,
  "svg-assemble": GAME_TIMINGS.svgAssemble,
};

// --- The hint of how a game is played ---------------------------------------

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
export const GAME_GESTURES = {
  "answer-choice": "pick",
  "catch-correct": "pick",
  "connect-pairs": "tap",
  "count-pick": "pick",
  "drag-drop-match": "drag",
  // Played by tapping alone: a picture tapped goes to the first free place.
  images_order: "tap",
  jigsaw: "drag",
  "math-equation": "tap",
  "text-choice": "pick",
  "math-input": "pick",
  "word-build": "tap",
  // The name is tapped and stays, but names beside pins look like things to carry.
  "label-diagram": "tap",
  "reading-text": "pick",
  "word-problem": "pick",
  "money-pay": "tap",
  "clock-set": "tap",
  "fraction-pick": "pick",
  "sentence-build": "tap",
  "syllable-build": "tap",
  "word-dictation": "pick",
  "letter-trace": "drag",
  "text-order": "tap",
  // A word tapped flies into the gap that glows.
  "text-gaps": "tap",
  // A word or a sentence of the text is tapped where it stands: nothing goes anywhere.
  "text-find": "pick",
  // A mark tapped in the tray goes to the place tapped in the text. Once a mark is chosen — a tray of one kind has it
  // chosen from the start — the hand taps the places (their underscores), never the mark (owner, 2026-12-07).
  punctuation: "tap",
  // A word tapped in the bank goes to the cell tapped in the table.
  "table-fill": "tap",
  // A key types its letter into the row chosen: nothing goes anywhere.
  crossword: "pick",
  // A key types its letter into the gap: nothing goes anywhere.
  "word-form": "pick",
  "word-sort": "tap",
  "number-line": "tap",
  "true-false": "pick",
  "grid-route": "tap",
  "chart-read": "pick",
  "find-in-scene": "pick",
  "spot-difference": "pick",
  "peek-reveal": "pick",
  "clue-guess": "pick",
  "sound-guess": "pick",
  "map-place": "drag",
  "story-scene": "tap",
  "hidden-light": "pick",
  "sound-match": "pick",
  "memory-cards": "pick",
  "pattern-next": "pick",
  "select-option": "pick",
  "shadow-match": "drag",
  "size-order": "drag",
  "sort-bins": "drag",
  "svg-assemble": "tap",
} as const satisfies Record<PlayableGameKind, GameGesture>;

/**
 * What the hand of the hint shows in a game, or nothing: where the child only
 * picks one of the answers shown there is nothing else to do but tap, and a
 * hand over the cards says nothing a child does not know (owner, 2026-11-03).
 */
export function gestureHintOf(kind: PlayableGameKind): HintGesture | null {
  const gesture: GameGesture = GAME_GESTURES[kind];

  return gesture === "pick" ? null : gesture;
}

/**
 * The hint itself: a hand that shows the gesture and never the answer. It
 * waits `delayMs` after the game is ready — a child who is already playing
 * never sees it — leaves at the first touch, and comes back when the child
 * has done nothing for `idleMs`. Tapping, it visits the things that can be
 * tapped in turn, a beat on each, with no favourite among them. Carrying, it
 * lifts one thing and takes it only `dragReach` of the way towards the
 * middle of where things go, so it never arrives at a place.
 */
export const GESTURE_HINT = {
  delayMs: 2500,
  idleMs: 8000,
  tapBeatMs: 1100,
  dragBeatMs: 2200,
  dragReach: 0.55,
  tapStops: 4,
} as const;

/**
 * Which of `count` things the tapping hand visits on its `round`-th time
 * round. All of them where they are few; where they are many, `tapStops` of
 * them spread from the first to the last, a different set each round — so in
 * the end every one is visited and none is ever left out for good.
 */
export function gestureHintTapStops(count: number, round = 0): number[] {
  if (count <= 0) {
    return [];
  }

  if (count <= GESTURE_HINT.tapStops) {
    return Array.from({ length: count }, (_unused, index) => index);
  }

  const shift = ((round % count) + count) % count;

  return Array.from(
    { length: GESTURE_HINT.tapStops },
    (_unused, index) => (Math.floor((index * count) / GESTURE_HINT.tapStops) + shift) % count,
  );
}

/**
 * Where the carrying hand lets go: `dragReach` of the way from the thing it
 * lifted towards the middle of where things go.
 */
export function gestureHintDragEnd(
  from: { x: number; y: number },
  towards: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: from.x + (towards.x - from.x) * GESTURE_HINT.dragReach,
    y: from.y + (towards.y - from.y) * GESTURE_HINT.dragReach,
  };
}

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

// Compile-time completeness: every playable kind has a metrics shape, and every
// shape carries the base keys. A missing entry shows up here, not in production.
type AssertMetricsComplete<T extends Record<PlayableGameKind, BaseGameMetrics>> = T;
export type GameMetricsRegistryCheck = AssertMetricsComplete<GameMetricsByKind>;

/** The result a game hands the player. Same shape on both platforms. */
export type GameOutcome<K extends PlayableGameKind = PlayableGameKind> =
  | { status: "passed"; reason: "success"; metrics: GameMetricsByKind[K] }
  | { status: "failed"; reason: GameFailureReason; metrics: GameMetricsByKind[K] };

// The colour themes of both clients (see theme.ts for why they are here).
export * from "./theme.js";

// The letters drawn in code: their outlines and how a letter and a line are laid out.
export * from "./letters.js";
export * from "./letterStrokes.js";

// The coloring pages: the crayons, what a drawing is and how the screen is divided.
export * from "./coloring.js";

// The worlds of the coloring collections: who lives where, how each moves, what comes off a sheet.
export * from "./coloringWorld.js";

// A page drawn by steps: the next line, how much of it is gone over, the child's own line.
export * from "./coloringSteps.js";

// The magic pencil: letters, digits and shapes gone over with a finger, a rainbow behind it.
export * from "./coloringTrace.js";


// A journey street's panorama: its camera and where a point of the picture is on the screen.
export * as panorama from "./panorama.js";
