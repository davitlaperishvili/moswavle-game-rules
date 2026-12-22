'use strict';

/**
 * These pin the decisions both players must agree on. A rule that only one
 * platform gets right is worse than a rule neither gets right: the same game
 * then behaves differently depending on the device a child happens to use.
 *
 * Run: npm test
 */

const rules = require('../dist/cjs/index.js');

let passed = 0;
let failed = 0;

function section(title) {
  console.log(`\n--- ${title} ---`);
}

function check(label, ok, detail) {
  if (ok) {
    passed++;
    console.log(`  ok   ${label}`);
    return;
  }

  failed++;
  console.log(`  FAIL ${label}${detail ? ` -- ${detail}` : ''}`);
}

function game(type, data) {
  return { id: 'g1', game_type: type, data };
}

section('game kinds are resolved from the authored type');

// Kebab-case throughout, except images_order. Odd, but both renderers switch on
// these exact strings, so the inconsistency is load-bearing and pinned here.
const kinds = {
  answer_choice: 'answer-choice',
  catch_correct: 'catch-correct',
  memory_cards: 'memory-cards',
  shadow_match: 'shadow-match',
  images_order: 'images_order',
  drag_drop_match: 'drag-drop-match',
  select_option: 'select-option',
  svg_assemble: 'svg-assemble',
};

Object.entries(kinds).forEach(([authored, expected]) => {
  check(`${authored} resolves to ${expected}`, rules.resolveGameKind(authored, {}) === expected);
});

check(
  'an unknown type falls back to the generic renderer',
  rules.resolveGameKind('something_new', {}) === 'generic',
);

section('answer choice: correctness decides the selection mode');

const single = rules.normalizeAnswerChoiceConfig(
  game('answer_choice'),
  rules.getRuntimeConfig({
    answers: [
      { id: 'a', image: 'a.png', is_correct: true },
      { id: 'b', image: 'b.png', is_correct: false },
    ],
  }),
);

check('one correct answer means single select', single.selectionMode === 'single');
check('the correct answer is listed', single.correctOptionIds.join() === 'a');
check('answers without an image are dropped', single.answers.length === 2);

const multiple = rules.normalizeAnswerChoiceConfig(
  game('answer_choice'),
  rules.getRuntimeConfig({
    answers: [
      { id: 'a', image: 'a.png', is_correct: true },
      { id: 'b', image: 'b.png', is_correct: true },
      { id: 'c', image: 'c.png' },
    ],
  }),
);

check('two correct answers mean multi select', multiple.selectionMode === 'multiple');
check('both correct answers are listed', [...multiple.correctOptionIds].sort().join() === 'a,b');

const imageless = rules.normalizeAnswerChoiceConfig(
  game('answer_choice'),
  rules.getRuntimeConfig({ answers: [{ id: 'a', is_correct: true }] }),
);

check('an answer with no image is not playable', imageless.answers.length === 0);

{
  const chained = (row) => rules.normalizeAnswerChoiceConfig(
    game('answer_choice'),
    rules.getRuntimeConfig({ question_row: row, answers: [{ id: 'a', image: 'c.png', is_correct: true }, { id: 'b', image: 'x.png' }] }),
  ).questionRow;
  check('a chain with one step missing is read in order, null for the "?"',
    JSON.stringify(chained(['a.png', 'b.png', null, 'd.png', 'e.png'])) === JSON.stringify(['a.png', 'b.png', null, 'd.png', 'e.png']));
  check('a chain written as rows of pictures is read too', JSON.stringify(chained([{ image: 'a.png' }, { image: '' }, { image: 'c.png' }])) === JSON.stringify(['a.png', null, 'c.png']));
  check('a row with no step missing, or two, is no chain', chained(['a.png', 'b.png', 'c.png']) === null && chained(['a.png', null, null, 'd.png']) === null);
  check('a game with no row has no chain', single.questionRow === null);
}

section('answer choice: the cards are shuffled, the right one is not always first');

{
  const authored = rules.getRuntimeConfig({
    answers: [
      { image: 'right.png', is_correct: true },
      { image: 'b.png' },
      { image: 'c.png' },
    ],
  });
  const places = new Set();
  let keepsItself = true;

  for (let run = 0; run < 200; run += 1) {
    const config = rules.normalizeAnswerChoiceConfig(game('answer_choice'), authored);
    const right = config.answers.findIndex((answer) => answer.isCorrect);
    places.add(right);
    keepsItself =
      keepsItself &&
      config.answers.length === 3 &&
      config.correctOptionIds.join() === config.answers[right].id &&
      config.answers[right].image === 'right.png' &&
      config.answers.find((answer) => answer.id === 'g1-answer-0') === config.answers[right] &&
      config.answers.map((answer) => answer.id).sort().join() === 'g1-answer-0,g1-answer-1,g1-answer-2';
  }

  check('over 200 games the right card stands in every place', places.size === 3);
  check('an answer keeps its id, picture and rightness when it moves', keepsItself);
}

section('lives and timers fall back the same way everywhere');

check(
  'answer choice defaults to three lives',
  rules.normalizeAnswerChoiceConfig(game('answer_choice'), rules.getRuntimeConfig({})).lives === 3,
);
check(
  'an authored life count wins',
  rules.normalizeAnswerChoiceConfig(game('answer_choice'), rules.getRuntimeConfig({ lives: 2 })).lives === 2,
);
check(
  'zero lives is raised to one, so a game is always playable',
  rules.normalizeAnswerChoiceConfig(game('answer_choice'), rules.getRuntimeConfig({ lives: 0 })).lives === 1,
);

const ordered = rules.normalizeImageOrderConfig(
  rules.getRuntimeConfig({
    items: [
      { id: '1', image: '1.png' },
      { id: '2', image: '2.png' },
      { id: '3', image: '3.png' },
    ],
    show_example: 2,
    lives: 4,
  }),
);

check('images order keeps every authored item', ordered.items.length === 3);
check('the authored example count is kept', ordered.show_example === 2);
check('the authored life count is kept', ordered.lives === 4);

section('config is read through the same door');

check(
  'a JSON string payload is parsed',
  JSON.stringify(rules.getRuntimeConfig({ data: '{"lives":5}' })) !== '{}',
);
check('a missing payload yields an empty config', JSON.stringify(rules.getRuntimeConfig({})) === '{}');

section('svg viewBox parsing');

const viewBox = rules.parseSvgViewBox('<svg viewBox="0 0 500 140"></svg>');
check('width is read', viewBox.width === 500, JSON.stringify(viewBox));
check('height is read', viewBox.height === 140, JSON.stringify(viewBox));

const noViewBox = rules.parseSvgViewBox('<svg width="80" height="40"></svg>');
check('width and height attributes are the fallback', noViewBox.width === 80 && noViewBox.height === 40);

section('shuffling keeps the deck honest');

const deck = ['a', 'b', 'c', 'd', 'e'];
const shuffled = rules.shuffle(deck);

check('length is preserved', shuffled.length === deck.length);
check('every card survives', [...shuffled].sort().join() === [...deck].sort().join());
check('the input is not mutated', deck.join() === 'a,b,c,d,e');

section('a jigsaw is a grid, and the grid is the whole config');

// The pieces are not authored — any picture in the library becomes a game
// without anybody preparing anything. Both players must cut it the same way.
const jig = rules.normalizeJigsawConfig({ question_image: "cow.webp", columns: 3, rows: 2 });

check('a piece per cell', jig.pieces.length === 6);
check('pieces run left to right, top to bottom', jig.pieces[0].row === 0 && jig.pieces[0].column === 0 && jig.pieces[3].row === 1 && jig.pieces[3].column === 0, JSON.stringify(jig.pieces.map((p) => p.id)));
check('ids are stable so a shuffle can be keyed by them', jig.pieces[4].id === 'piece-2-2');

// An ambitious spec should still produce a playable game rather than be
// refused: 5x5 is 25 pieces, which no four-year-old finishes.
const huge = rules.normalizeJigsawConfig({ image: "x.webp", columns: 9, rows: 9 });
check('the board is clamped to something a child can finish', huge.columns === 4 && huge.rows === 4);

// 1x1 is a picture, not a puzzle.
const tiny = rules.normalizeJigsawConfig({ image: "x.webp", columns: 1, rows: 1 });
check('a single-piece board is grown, not shipped', tiny.pieces.length >= 2, JSON.stringify(tiny));

check('the guide is on unless it is turned off', rules.normalizeJigsawConfig({ image: 'x' }).showGuide === true);
check('and can be turned off', rules.normalizeJigsawConfig({ image: 'x', show_guide: false }).showGuide === false);

// bg_image is the last resort so a game authored on the wrong field still
// plays rather than showing an empty board.
check('the picture is found on any of the three fields', rules.normalizeJigsawConfig({ bg_image: 'scene.webp' }).image === 'scene.webp');

check('the type resolves to its own kind', rules.resolveGameKind('jigsaw', {}) === 'jigsaw' && rules.resolveGameKind('Picture Puzzle', {}) === 'jigsaw');

section('a jigsaw piece that looks like another goes into its cell too');

// Every background leaves its bottom third empty for a game's answers, so a
// 4x3 playground has four pieces of the same sand along the bottom (G70245,
// 2026-11-07). The server measures which pieces look alike; a child who drops
// one sand piece into another's cell is right.
const sand = rules.normalizeJigsawConfig({ image: 'bg-playground.webp', columns: 4, rows: 3, alike: [[8, 9, 10, 11]] });
check('the groups are read from the config', JSON.stringify(sand.alike) === '[[8,9,10,11]]', JSON.stringify(sand.alike));
check('and from the authored field name', JSON.stringify(rules.normalizeJigsawConfig({ image: 'x', columns: 2, rows: 2, jig_alike: [[2, 3]] }).alike) === '[[2,3]]');
check('no groups when nothing is sent', JSON.stringify(rules.normalizeJigsawConfig({ image: 'x' }).alike) === '[]');
check('a group not a list is no group', JSON.stringify(rules.normalizeJigsawConfig({ image: 'x', columns: 2, rows: 2, alike: 'all' }).alike) === '[]');

const messy = rules.normalizeJigsawConfig({ image: 'x', columns: 3, rows: 2, alike: [[5, 4, 4], [3, 4], [9, -1, 1.5, '2'], [0], [2, '1']] });
check('pieces the board has not, halves and repeats are dropped, groups sharing a piece are one, a lone piece is no group',
  JSON.stringify(messy.alike) === '[[1,2],[3,4,5]]', JSON.stringify(messy.alike));
check('a board clamped smaller keeps only its own pieces',
  JSON.stringify(rules.normalizeJigsawConfig({ image: 'x', columns: 9, rows: 9, alike: [[14, 15, 16, 80]] }).alike) === '[[14,15]]');

const accepts = rules.jigsawCellAccepts;
check('a piece goes into its own cell', accepts(sand, 9, 9) && accepts(sand, 0, 0));
check('a sand piece goes into any cell of the sand', accepts(sand, 8, 11) && accepts(sand, 11, 8) && accepts(sand, 10, 9));
check('but not into a cell that does not look like it', !accepts(sand, 8, 4) && !accepts(sand, 4, 8) && !accepts(sand, 0, 1));
check('a filled cell takes nothing, not even its own piece', !accepts(sand, 9, 9, [9]) && !accepts(sand, 8, 9, [9]) && accepts(sand, 8, 10, [9]));
check('a board without groups takes a piece in its own cell only', accepts(jig, 2, 2) && !accepts(jig, 2, 3));

// Whatever cell of its group each piece is dropped into, the last piece of a
// group always finds the group's last free cell: the puzzle cannot be stuck.
let stuck = 0;
for (let trial = 0; trial < 200; trial++) {
  const filled = [];
  const heap = rules.shuffle([...sand.pieces.keys()]);
  for (const piece of heap) {
    const free = [...sand.pieces.keys()].filter((cell) => accepts(sand, piece, cell, filled));
    if (free.length === 0) {
      stuck++;
      break;
    }
    filled.push(free[Math.floor(Math.random() * free.length)]);
  }
}
check('dropped anywhere they are taken, the pieces always fill the board', stuck === 0, `${stuck} of 200 stuck`);

section('a jigsaw\'s heap and board share the room');

// A desktop window keeps what it had: the board 42% of the width, the heap in
// the board's own shape, its pieces as big as a cell.
const desk = rules.layoutJigsaw(1050, 560, 4 / 3, 4, 3);
check('on a desktop the board keeps its share of the width', desk.boardWidth === 441, JSON.stringify(desk));
check('and the heap is the board\'s shape, each piece as big as its cell',
  desk.heapColumns === 4 && desk.heapRows === 3 && desk.pieceWidth === Math.floor(441 / 4), JSON.stringify(desk));

// An iPhone on its side, less its edges and the speaker's strip: the share made
// the board 267 wide with a third of the height empty (owner, 2026-11-07).
const phone = rules.layoutJigsaw(635, 322, 4 / 3, 4, 3);
check('on a phone on its side the board grows past its share', phone.boardWidth >= 355, JSON.stringify(phone));
check('and so do the loose pieces, past the 64 px of 1.72.0 (owner, 2026-11-10: as big as the room allows)', phone.pieceWidth >= 70, JSON.stringify(phone));
const sixteen = rules.layoutJigsaw(635, 322, 4 / 3, 4, 4);
check('sixteen pieces on a phone are no longer the 57 px of 1.72.0', sixteen.pieceWidth >= 70, JSON.stringify(sixteen));
check('the heap stands in three columns of four beside it', phone.heapColumns === 3 && phone.heapRows === 4, JSON.stringify(phone));

const roomy = (w, h, aspect, c, r) => {
  const box = rules.layoutJigsaw(w, h, aspect, c, r);
  return (
    box.boardWidth > 0 &&
    box.heapWidth + box.gap + box.boardWidth <= w + 0.001 &&
    box.heapHeight <= h + 0.001 &&
    box.boardHeight <= h + 0.001 &&
    box.heapColumns * box.heapRows >= c * r &&
    box.pieceWidth <= box.boardWidth / c &&
    box.pieceWidth >= Math.floor((box.boardWidth / c) * 0.8) - 1
  );
};
const rooms = [[520, 280], [635, 322], [730, 360], [700, 480], [1050, 560], [1600, 800]];
const shapes = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4]];
const aspects = [1, 4 / 3, 16 / 9, 3 / 4];
let cramped = [];
for (const [w, h] of rooms) {
  for (const [c, r] of shapes) {
    for (const aspect of aspects) {
      if (!roomy(w, h, aspect, c, r)) cramped.push(`${w}x${h} ${c}x${r} @${aspect.toFixed(2)}`);
    }
  }
}
check('the heap and the board always fit the room, whatever the puzzle and the screen', cramped.length === 0, cramped.slice(0, 5).join('; '));
check('a room not measured yet breaks nothing', rules.layoutJigsaw(0, 0, 4 / 3, 4, 3).boardWidth === 0);

section('counting is authored as one picture and one number');

// A single drawing of an apple has to cover counting from one to ten, or the
// library needs "three apples" and "four apples" pictures it will never have.
const count = rules.normalizeCountPickConfig({ image: 'apple.webp', count: 4 });

check('the correct number is offered', count.choices.some((c) => c.value === 4 && c.isCorrect));
check('three choices by default', count.choices.length === 3, JSON.stringify(count.choices));
check('exactly one is correct', count.choices.filter((c) => c.isCorrect).length === 1);

// Neighbours, not random numbers: a child who counts gets it right, a child
// who eyeballs "a few" does not.
const values = count.choices.map((c) => c.value).sort((a, b) => a - b);
check('the wrong answers are the neighbouring numbers', values.join() === '3,4,5', values.join());

const one = rules.normalizeCountPickConfig({ image: 'x', count: 1 });
check('counting one never offers zero', one.choices.every((c) => c.value >= 1), JSON.stringify(one.choices.map((c) => c.value)));

section('counting comes before the digits');

{
  // A game that says nothing is the one it always was: count by eye, tap the digit.
  check('the digit is the answer unless the game says otherwise', count.mode === 'digits');
  check('a mode the players do not know is the digit game too', rules.normalizeCountPickConfig({ image: 'x', count: 2, mode: 'auto' }).mode === 'digits');
  check('tap and tap_dots are kept', rules.normalizeCountPickConfig({ image: 'x', count: 2, mode: 'tap' }).mode === 'tap'
    && rules.normalizeCountPickConfig({ image: 'x', count: 2, mode: 'tap_dots' }).mode === 'tap_dots');

  // One thing, one word: every thing to count is counted once, in any order.
  const first = rules.resolveCountPickTap({ counted: true, countedAs: 0, countedSoFar: 0, total: 3 });
  check('the first one tapped is "one"', first.kind === 'counted' && first.number === 1 && first.complete === false, JSON.stringify(first));
  const last = rules.resolveCountPickTap({ counted: true, countedAs: 0, countedSoFar: 2, total: 3 });
  check('the last one tapped completes the count', last.kind === 'counted' && last.number === 3 && last.complete === true, JSON.stringify(last));
  const again = rules.resolveCountPickTap({ counted: true, countedAs: 2, countedSoFar: 2, total: 3 });
  check('one counted already is not counted twice: it says its own number again',
    again.kind === 'repeat' && again.number === 2, JSON.stringify(again));
  check('a picture that is not to be counted is a mistake',
    rules.resolveCountPickTap({ counted: false, countedAs: 0, countedSoFar: 0, total: 3 }).kind === 'decoy');
  // The hand that shows what to do points at one thing to count, never at one to ignore.
  const scene = [{ id: 'frog', counted: false }, { id: 'duck-1', counted: true }, { id: 'duck-2', counted: true }];
  check('the hint points at the first thing to count', rules.countPickHintTarget(scene, []) === 'duck-1');
  check('then at the next one still to count', rules.countPickHintTarget(scene, ['duck-1']) === 'duck-2');
  check('and at nothing once everything is counted', rules.countPickHintTarget(scene, ['duck-2', 'duck-1']) === null);
  check('the hint waits a moment, and comes back when the child stalls',
    rules.GAME_TIMINGS.countPick.hintDelayMs > 0 && rules.GAME_TIMINGS.countPick.hintIdleMs > rules.GAME_TIMINGS.countPick.hintDelayMs);

  // The cards ask to be tapped: at once after the counting, after a stall when counted by eye, never with no card.
  const invite = rules.GAME_TIMINGS.countPick;
  check('the cards ask for a tap soon after the last picture is counted',
    rules.countPickInviteDelayMs('tap_dots') === invite.inviteDelayMs && invite.inviteDelayMs < invite.hintIdleMs);
  check('counted by eye, the cards ask only once the child stalls',
    rules.countPickInviteDelayMs('digits') === invite.hintIdleMs);
  check('counted by tapping alone, no card asks for anything', rules.countPickInviteDelayMs('tap') === null);
  check('a wave of four cards ends before the next one starts',
    3 * invite.inviteStaggerMs + invite.inviteMoveMs < invite.inviteEveryMs);

  check('counted by tapping alone, the game has no lives; where a card is chosen it has',
    rules.countPickUsesLives('tap') === false && rules.countPickUsesLives('tap_dots') === true && rules.countPickUsesLives('digits') === true);

  // The number words: one recording per number, as far as the game counts.
  const voiced = rules.normalizeCountPickConfig({ image: 'x', count: 3, count_voice: ['/c/1.mp3', null, '/c/3.mp3', '/c/4.mp3'] });
  check('a number word per number, null where there is no recording',
    JSON.stringify(voiced.countVoice) === JSON.stringify(['/c/1.mp3', null, '/c/3.mp3']), JSON.stringify(voiced.countVoice));
  check('only the recordings there are get preloaded', JSON.stringify(voiced.audioUris) === JSON.stringify(['/c/1.mp3', '/c/3.mp3']));
  check('no recordings is no voice, not a crash', count.countVoice.length === 4 && count.countVoice.every((uri) => uri === null) && count.audioUris.length === 0);

  // The digits are the library's pictures, the ones a math example is written with.
  const glyphs = { 2: '/g/2.webp', 3: '/g/3.webp', 4: '/g/4.webp', 1: '/g/1.webp', '+': '/g/plus.webp' };
  const drawn = rules.normalizeCountPickConfig({ image: '/duck.webp', count: 3, glyphs });
  check('a counting game keeps the digit pictures, and only the digits',
    drawn.glyphs['3'] === '/g/3.webp' && drawn.glyphs['+'] === undefined, JSON.stringify(drawn.glyphs));
  check('the digits it offers are preloaded with its pictures',
    JSON.stringify(drawn.imageUris) === JSON.stringify(['/duck.webp', '/g/2.webp', '/g/3.webp', '/g/4.webp']), JSON.stringify(drawn.imageUris));
  const tapped = rules.normalizeCountPickConfig({ image: '/duck.webp', count: 2, mode: 'tap', glyphs });
  check('counted by tapping, the digits are the numbers the pictures get',
    JSON.stringify(tapped.imageUris) === JSON.stringify(['/duck.webp', '/g/1.webp', '/g/2.webp']), JSON.stringify(tapped.imageUris));
  check('no digit pictures is no glyphs, and nothing more to load', Object.keys(count.glyphs).length === 0 && count.imageUris.length === 1);

  // Dot cards: as many dots as the number, all inside the card, none on another.
  let dotsOk = true;
  for (let value = 1; value <= 12; value += 1) {
    const { dots, radius } = rules.countPickDots(value);
    const inside = dots.every((dot) => dot.x - radius >= 0 && dot.x + radius <= 1 && dot.y - radius >= 0 && dot.y + radius <= 1);
    const apart = dots.every((a, i) => dots.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) >= radius * 2));
    if (dots.length !== value || !inside || !apart) {
      dotsOk = false;
      console.log(`    dots for ${value}: ${dots.length} dots, inside ${inside}, apart ${apart}`);
    }
  }
  check('a dot card shows exactly its number, every dot whole and clear of the others', dotsOk);
  check('five is the face of a die', JSON.stringify(rules.countPickDots(5).dots[2]) === JSON.stringify({ x: 0.5, y: 0.5 }));
}

section('a pattern is authored as its repeating unit');

const pattern = rules.normalizePatternNextConfig({
  pattern: [{ image: 'a.webp' }, { image: 'b.webp' }],
  repeats: 3,
});

check('the run is expanded from the unit', pattern.sequence.length === 6);
check('it alternates', pattern.sequence[0].image === 'a.webp' && pattern.sequence[1].image === 'b.webp' && pattern.sequence[4].image === 'a.webp');

check('the answer continues the unit', pattern.answer.image === 'a.webp', JSON.stringify(pattern.answer));
check('the choices are the unit itself, so nothing extra is drawn', pattern.choices.length === 2);

const short = rules.normalizePatternNextConfig({ pattern: [{ image: 'a.webp' }] });
check('one picture is not a pattern', short.sequence.length === 0 && short.answer === null);

{
  const unit = [{ id: 'a', image: 'a.webp' }, { id: 'b', image: 'b.webp' }, { id: 'c', image: 'c.webp' }];
  const rowOf = (config) => rules.normalizePatternNextConfig(config).sequence.map((item) => item.image[0]).join('');

  const inside = rules.normalizePatternNextConfig({ pattern: unit, repeats: 2, tail: 1 });
  check('a tail stops the row inside the next repeat', rowOf({ pattern: unit, repeats: 2, tail: 1 }) === 'abcabca');
  check('and the answer is the picture after it, not the unit\'s first', inside.answer.id === 'b', JSON.stringify(inside.answer));
  check('two pictures of the tail ask for the unit\'s last',
    rules.normalizePatternNextConfig({ pattern: unit, repeats: 2, tail: 2 }).answer.id === 'c');
  check('a row with no tail ends on a whole unit, as before',
    rowOf({ pattern: unit, repeats: 2 }) === 'abcabc' && rules.normalizePatternNextConfig({ pattern: unit, repeats: 2 }).answer.id === 'a');
  check('a tail is never a whole unit: the row keeps to the repeats it was given',
    rowOf({ pattern: unit, repeats: 2, tail: 9 }) === 'abcabcab' && rowOf({ pattern: unit, repeats: 2, tail: -1 }) === 'abcabc');
  check('the server sends a number or its text alike',
    rules.normalizePatternNextConfig({ pattern: unit, repeats: '2', tail: '1' }).answer.id === 'b');
  check('the longest row keeps its tail', rowOf({ pattern: unit, repeats: 4, tail: 2 }).length === 14
    && rules.normalizePatternNextConfig({ pattern: unit, repeats: 4, tail: 2 }).answer.id === 'c');

  const twice = [{ id: 'a1', image: 'a.webp' }, { id: 'a2', image: 'a.webp' }, { id: 'b', image: 'b.webp' }];
  for (const tail of [0, 1, 2]) {
    const game = rules.normalizePatternNextConfig({ pattern: twice, repeats: 2, tail });
    check(`A A B, tail ${tail}: one card for a picture`, game.choices.length === 2
      && new Set(game.choices.map((card) => card.image)).size === 2, JSON.stringify(game.choices));
    check(`A A B, tail ${tail}: the answer is a card there is`, game.choices.some((card) => card.id === game.answer.id));
    check(`A A B, tail ${tail}: and the picture that comes next`, game.answer.image === (tail === 2 ? 'b.webp' : 'a.webp'));
  }

  const counted = rules.normalizePatternNextConfig({
    pattern: [{ id: 'x2', image: 'a.webp', copies: 2 }, { id: 'x2b', image: 'a.webp', copies: 2 }, { id: 'x1', image: 'a.webp', copies: 1 }],
    repeats: 2,
    tail: 2,
  });
  check('the same picture at another count is another card', counted.choices.length === 2 && counted.answer.id === 'x1', JSON.stringify(counted.choices));
}

section('sorting puts many things into few bins');

const sort = rules.normalizeSortBinsConfig({
  bins: [{ id: 'fruit', label: 'Fruit' }, { id: 'veg', label: 'Vegetables' }],
  items: [
    { image: 'apple.webp', binId: 'fruit' },
    { image: 'pear.webp', binId: 'fruit' },
    { image: 'carrot.webp', binId: 'veg' },
    { image: 'ghost.webp', binId: 'nowhere' },
  ],
});

check('both bins survive', sort.bins.length === 2);

// An item pointing at a bin that does not exist can never be placed, so it is
// dropped rather than left to make the game unwinnable.
check('an item with no bin is dropped', sort.items.length === 3, JSON.stringify(sort.items.map((i) => i.id)));
check('a bin may hold several items', sort.items.filter((i) => i.binId === 'fruit').length === 2);

const unnamed = rules.normalizeSortBinsConfig({
  bins: [{ id: 'a' }, { id: 'b', label: 'B' }],
  items: [{ image: 'x.webp', binId: 'b' }],
});
check('a bin with neither name nor picture is dropped', unnamed.bins.length === 1);

check(
  'each type resolves to its own kind',
  rules.resolveGameKind('count_pick', {}) === 'count-pick'
    && rules.resolveGameKind('What Comes Next', {}) === 'pattern-next'
    && rules.resolveGameKind('sort_into_groups', {}) === 'sort-bins',
);

section('sizes are computed, not authored');

// One picture and a step count is the whole input. Nothing else in the
// catalog teaches bigger and smaller.
const size = rules.normalizeSizeOrderConfig({ image: 'bear.webp', steps: 4 });

check('a step per size', size.steps.length === 4);
check('ranks run 0 upward', size.steps.map((s) => s.rank).join() === '0,1,2,3');
check('the largest is full size', Math.abs(size.steps[3].scale - 1) < 0.001, String(size.steps[3].scale));

// A step small enough to be ambiguous next to its neighbour turns a
// comparison into a guess.
const gaps = size.steps.slice(1).map((step, index) => step.scale - size.steps[index].scale);
check('the gaps are even and never tiny', gaps.every((gap) => gap > 0.15 && Math.abs(gap - gaps[0]) < 0.001), gaps.map((g) => g.toFixed(2)).join());
check('the smallest is still clearly visible', size.steps[0].scale >= 0.4);

const descending = rules.normalizeSizeOrderConfig({ image: 'x', steps: 3, direction: 'descending' });

// Descending only changes which end the finished row starts at; the players
// place by rank either way and never have to know the difference.
check('descending starts large', descending.steps[0].scale > descending.steps[2].scale);
check('and its ranks still run 0 upward', descending.steps.map((s) => s.rank).join() === '0,1,2');

// Two sizes is a pair, not an ordering; six is beyond what fits a phone row.
check('below three steps is corrected', rules.normalizeSizeOrderConfig({ image: 'x', steps: 1 }).steps.length === 3);
check('above five steps is corrected', rules.normalizeSizeOrderConfig({ image: 'x', steps: 9 }).steps.length === 5);

check('the type resolves to its own kind', rules.resolveGameKind('size_order', {}) === 'size-order' && rules.resolveGameKind('Big To Small', {}) === 'size-order');

section('client event ids are unique');

const ids = new Set(Array.from({ length: 200 }, () => rules.createClientEventId()));
check('200 ids, no collisions', ids.size === 200);

section('play rules both renderers must agree on');

// A cheer at the midpoint of a two-step game is noise; the win sound follows a
// moment later anyway.
check('halfway fires at the midpoint of a longer game', rules.shouldPlayHalfway(2, 4) && rules.shouldPlayHalfway(3, 5));
check('never on the last step', !rules.shouldPlayHalfway(4, 4));
check('never in a two-step game', !rules.shouldPlayHalfway(1, 2));

check('urls, paths and image files are pictures', ['https://x/a.png', '/media/a.jpg', 'apple.svg', 'a.webp?v=2'].every((v) => rules.isImageReference(v)));
check('plain words are text', !rules.isImageReference('apple') && !rules.isImageReference('') && !rules.isImageReference(null));

const cc = rules.normalizeCatchCorrectConfig({ frequency: 100, speed: 999 });
check('spawn interval has a floor', cc.frequency === rules.CATCH_CORRECT_MIN_FREQUENCY_MS);
check('a sane frequency is kept', rules.normalizeCatchCorrectConfig({ frequency: 1500 }).frequency === 1500);
check('fall duration is clamped both ways', rules.catchCorrectFallDurationMs(999) === rules.CATCH_CORRECT_MIN_FALL_MS && rules.catchCorrectFallDurationMs(1) === rules.CATCH_CORRECT_MAX_FALL_MS);
check('the default speed is inside the clamp', rules.catchCorrectFallDurationMs(120) === Math.round((100000 / 120) * 4.5));
check('a fall is a tenth quicker than it was', rules.catchCorrectFallDurationMs(70) === 6429);
check('a slower speed falls slower, up to nine seconds', rules.catchCorrectFallDurationMs(60) === 7500 && rules.catchCorrectFallDurationMs(50) === 9000 && rules.catchCorrectFallDurationMs(40) === 9000);
check('a game without items gets the demo set', cc.items.length === 4 && cc.items.filter((i) => i.correct).length === 2);
check('authored items are kept as they are', rules.normalizeCatchCorrectConfig({ items: [{ label: 'x', correct: true }] }).items.length === 1);

check('a drop inside the tolerance is a hit', rules.isShadowMatchHit(40, 100, 80) && !rules.isShadowMatchHit(43, 100, 80));
check('a near miss is wider than a hit', rules.isShadowMatchNearMiss(48, 100, 80) && !rules.isShadowMatchNearMiss(51, 100, 80));
check('a picture on its own shadow is placed, whatever else is near', rules.judgeShadowMatchDrop(true, false) === 'hit' && rules.judgeShadowMatchDrop(true, true) === 'hit');
check('a picture on another shadow is a mistake', rules.judgeShadowMatchDrop(false, true) === 'wrong');
check('a picture let slip on the way is not a mistake', rules.judgeShadowMatchDrop(false, false) === 'stray');

section('Sort Bins: the tray is filled, and its tiles stand in the middle');
{
  // A phone on its side: the tray under the two groups.
  const tray = rules.layoutSortBinsTray(694, 113, 6);
  check('six tiles are far bigger than the old fixed 82', tray.tile >= 98, JSON.stringify(tray));
  check('they stand in one line and fit', tray.columns === 6 && tray.width <= 694 && tray.tile <= 113);
  check('in the middle of the tray', Math.abs(tray.left + tray.width / 2 - 694 / 2) <= 1);

  const beside = rules.layoutSortBinsTray(694, 113, 6, 40);
  check('a speaker in the corner moves them no further than it must', beside.left === 40 && beside.left + beside.width <= 694, JSON.stringify(beside));
  const few = rules.layoutSortBinsTray(694, 113, 3, 40);
  check('a few tiles stay in the middle whatever the corner holds', Math.abs(few.left + few.width / 2 - 694 / 2) <= 1 && few.tile <= 113);

  const many = rules.layoutSortBinsTray(500, 150, 12);
  check('a full tray breaks into lines', many.columns < 12 && many.tile > 0 && many.width <= 500, JSON.stringify(many));
  check('a big screen makes no giants', rules.layoutSortBinsTray(1600, 400, 4).tile === rules.SORT_BINS_TILE_MAX);
  check('no tray, no sizes', rules.layoutSortBinsTray(0, 0, 6).tile === 0);

  // A group on a phone on its side: 340 x 140 of room, three things in it by the end.
  check('a sorted thing fills its group, bigger than a tray tile', rules.sortBinsSortedSide(340, 140, 3, 100, 4) === 110, String(rules.sortBinsSortedSide(340, 140, 3, 100, 4)));
  check('and all of a group still fit', rules.sortBinsSortedSide(340, 140, 6, 100, 4) === 68, String(rules.sortBinsSortedSide(340, 140, 6, 100, 4)));
  check('a big group makes no giants', rules.sortBinsSortedSide(900, 600, 2, 100) === rules.SORT_BINS_TILE_MAX);
  check('an unmeasured group has things the size of a tile', rules.sortBinsSortedSide(0, 0, 3, 100) === 100);
  const squares = rules.fitSquares(300, 100, 6, 10);
  check('squares take the grid that makes them biggest', squares.columns === 3 && squares.rows === 2 && squares.side === 45, JSON.stringify(squares));
}

section('Image Order: slots and pictures are big squares, one line each where they fit');
{
  // A phone on its side, as in the owner's screenshot: four steps.
  const phone = rules.layoutImageOrder(734, 320, 4, 4);
  check('four steps stand in one line of slots and one of pictures', phone.columns === 4 && phone.slotRows === 1 && phone.bankRows === 1, JSON.stringify(phone));
  check('and are far bigger than the old cards', phone.tile >= 130, JSON.stringify(phone));
  check('the board fits the room', phone.left + phone.panelWidth <= 734 && phone.top + phone.slotPanelHeight + phone.sectionGap + phone.bankPanelHeight <= 320);
  check('in its middle', Math.abs(phone.left + phone.panelWidth / 2 - 734 / 2) <= 1);

  const small = rules.layoutImageOrder(560, 250, 4, 4);
  check('a small phone keeps them in one line too', small.columns === 4 && small.tile >= 95, JSON.stringify(small));

  const six = rules.layoutImageOrder(734, 320, 6, 6);
  check('six steps stand in one line where that is bigger', six.columns === 6 && six.tile > 0, JSON.stringify(six));

  const shown = rules.layoutImageOrder(734, 320, 4, 3);
  check('a step shown as an example leaves the pictures one fewer, in the same lines', shown.columns === 4 && shown.bankRows === 1);
  const allShown = rules.layoutImageOrder(734, 320, 4, 0);
  check('nothing to place, no pictures panel', allShown.bankRows === 0 && allShown.bankPanelHeight === 0 && allShown.sectionGap === 0);

  const tablet = rules.layoutImageOrder(1000, 700, 4, 4);
  check('a big screen makes no giants, and keeps one line', tablet.tile === rules.IMAGE_ORDER_TILE_MAX && tablet.columns === 4, JSON.stringify(tablet));

  const upright = rules.layoutImageOrder(360, 600, 4, 4);
  check('a tall room breaks the line where that is bigger', upright.columns === 2 && upright.slotRows === 2, JSON.stringify(upright));

  const beside = rules.layoutImageOrder(600, 300, 4, 4, 80);
  check('the speaker\'s corner moves the board no further than it must', beside.left >= 80 && beside.left + beside.panelWidth <= 600, JSON.stringify(beside));
  const clear = rules.layoutImageOrder(1000, 300, 4, 4, 40);
  check('a board clear of the corner stays in the middle', Math.abs(clear.left + clear.panelWidth / 2 - 500) <= 1, JSON.stringify(clear));

  check('no room, no sizes', rules.layoutImageOrder(0, 0, 4, 4).tile === 0);
}

section('Memory Cards: the board fills the stage');
{
  // A phone on its side: the band on top, the camera's cut-out at both ends, the home bar below.
  const insets = { top: 68, left: 59, right: 59, bottom: 21 };
  const speaker = [{ left: 0, top: 393 - 100, width: 104, height: 100 }];
  const inside = (l) => l.left >= insets.left && l.left + l.width <= 852 - insets.right && l.top >= insets.top && l.top + l.height <= 393 - insets.bottom;
  const clearOf = (l) => !(l.left < 104 && l.top + l.height > 393 - 100);

  const six = rules.layoutMemoryCards(852, 393, 6, insets, speaker);
  check('six cards stand three by two', six.columns === 3 && six.rows === 2, JSON.stringify(six));
  check('a card fills its cell: wider than tall on a phone on its side', six.cardWidth > six.cardHeight && six.cardWidth <= six.cardHeight * 1.3 + 1);
  check('and is far bigger than the old 106 by 140', six.cardWidth >= 160 && six.cardHeight >= 130);
  check('the board stays inside the edges', inside(six));
  check('a board that fits beside the speaker stays in the middle of the stage', Math.abs(six.left + six.width / 2 - 852 / 2) <= 1);

  const twelve = rules.layoutMemoryCards(852, 393, 12, insets, speaker);
  check('twelve cards stand six by two', twelve.columns === 6 && twelve.rows === 2, JSON.stringify(twelve));
  check('a board as wide as the stage keeps out of the speaker corner', clearOf(twelve) && inside(twelve));

  const free = rules.layoutMemoryCards(852, 393, 12, insets);
  check('without a speaker the same board takes the whole width', free.cardWidth >= twelve.cardWidth && Math.abs(free.left + free.width / 2 - 852 / 2) <= 1);

  const desk = rules.layoutMemoryCards(1600, 900, 4);
  check('a big screen makes no giants', desk.cardWidth <= rules.MEMORY_CARD_MAX_SIDE && desk.cardHeight <= rules.MEMORY_CARD_MAX_SIDE, JSON.stringify(desk));
  check('no stage, no sizes', rules.layoutMemoryCards(0, 0, 6).cardWidth === 0);

  const colours = Array.from({ length: 12 }, (_, i) => rules.memoryCardColor(i, 6));
  const alike = colours.some((c, i) => (i % 6 > 0 && c === colours[i - 1]) || (i >= 6 && c === colours[i - 6]));
  check('no two neighbouring cards have the same back', !alike);
  check('a card has its colour by its place alone', rules.memoryCardColor(4, 6) === rules.memoryCardColor(4, 6));
}

section('Pattern Next: the row and the cards fill the room');
{
  // A phone on its side, less the chrome, its edges and the speaker's strip.
  const phone = rules.layoutPatternNext(614, 292, 5, 2);
  const tall = (l, lines) => lines * l.item + (lines - 1) * l.itemGap + l.rowGap + l.choice;
  check('on a phone the row is far bigger than the old fixed 76', phone.item >= 100, JSON.stringify(phone));
  check('and its cards bigger than the old fixed 96', phone.choice >= 110 && phone.choice >= phone.item);
  check('a short row stands in one line', phone.perLine === 5);
  check('the group fits the height', tall(phone, 1) <= 292);
  check('the row fits the width', 5 * phone.item + 4 * phone.itemGap <= 614);
  check('the group takes most of the height, not a strip of it', tall(phone, 1) >= 292 * 0.8);

  const long = rules.layoutPatternNext(614, 292, 13, 3);
  check('a long row is broken in two lines', long.perLine === 7, JSON.stringify(long));
  check('and still fits', tall(long, 2) <= 292 && 7 * long.item + 6 * long.itemGap <= 614);
  check('its cards stay in scale with it', long.choice <= long.item * 1.35 + 1);

  // 751 wide, nine boxes: 74 each and a gap of 10.5 rounded up left the "?" alone on a line.
  let wider = 0;
  for (let w = 320; w <= 1400; w += 7) {
    for (let count = 3; count <= 15; count += 1) {
      const l = rules.layoutPatternNext(w + 0.36, 292, count, 3);
      if (l.perLine * l.item + (l.perLine - 1) * l.itemGap > w + 0.36) wider += 1;
    }
  }
  check('a row is never wider than its room', wider === 0, String(wider));

  const counts = rules.layoutPatternNext(614, 292, 5, 2, true);
  check('a pattern of counts is drawn bigger', counts.item > phone.item && counts.choice > phone.choice, JSON.stringify(counts));
  check('and fits too', tall(counts, 1) <= 292);

  const desk = rules.layoutPatternNext(1500, 900, 5, 2);
  check('a big screen does not make giants', desk.item <= 190 && desk.choice <= 220, JSON.stringify(desk));
  check('no room, no sizes', rules.layoutPatternNext(0, 0, 5, 2).item === 0);
}

const ddmSource = {
  zones: Array.from({ length: 8 }, (_, i) => ({ match_key: 'k' + i, x: 10, y: 10, width: 10, height: 10 })),
  items: Array.from({ length: 8 }, (_, i) => ({ image: 'https://x/' + i + '.png', match_key: 'k' + i })),
};
const trays = Array.from({ length: 12 }, () => rules.normalizeDragDropMatchConfig(ddmSource).items.map((i) => i.matchKey).join());
check('drag & drop keeps every item', rules.normalizeDragDropMatchConfig(ddmSource).items.length === 8);
check('and shuffles the tray', new Set(trays).size > 1);

section('board geometry is the same on every stage');

const same = rules.getDragDropMatchSceneMetrics(1600, 900, 1600, 900);
check('a board that fits is drawn 1:1', same.coverScale === 1 && same.offsetX === 0 && same.offsetY === 0);
check('landscape keeps a left inset', Math.abs(same.leftSafeInset - 171) < 0.001);
const centredZone = rules.getDragDropMatchZoneRect({ x: 50, y: 50, width: 10, height: 10 }, same);
check('a zone lands where it was authored', centredZone.left === 800 && centredZone.top === 450 && centredZone.width === 160 && centredZone.height === 90);

// A square stage showing a 16:9 board: the picture covers the stage, so it
// overflows horizontally and a zone authored at 50% still starts mid-stage.
const square = rules.getDragDropMatchSceneMetrics(800, 800, 1600, 900);
const squareZone = rules.getDragDropMatchZoneRect({ x: 50, y: 50, width: 10, height: 10 }, square);
check('a covered board keeps the authored edge where it was authored', Math.abs(squareZone.left - 400) < 0.01);
check('unmeasured stages fall back to raw percentages', rules.layoutDragDropMatchZones({ width: 0, height: 0 }, { zones: [{ x: 50, y: 50, width: 10, height: 10 }], board_width: 1600, board_height: 900 })[0].width === 0);

const hotspot = rules.layoutSelectOptionItems({ width: 1600, height: 900 }, { items: [{ id: 'a', x: 50, y: 50, width: 10, height: 10 }], board_width: 1600, board_height: 900 })[0];
check('a hotspot lands where it was authored', hotspot.id === 'a' && hotspot.left === 800 && hotspot.top === 450 && hotspot.width === 160 && hotspot.height === 90);
const tinyHotspot = rules.layoutSelectOptionItems({ width: 1600, height: 900 }, { items: [{ id: 'b', x: 50, y: 50, width: 1, height: 1 }], board_width: 1600, board_height: 900 })[0];
check('a tiny hotspot is grown to a tappable size', tinyHotspot.width >= 900 * 0.08 - 0.001);
check('no hotspots before the stage is measured', rules.layoutSelectOptionItems({ width: 0, height: 0 }, { items: [{ id: 'a', x: 1, y: 1, width: 1, height: 1 }], board_width: 1, board_height: 1 }).length === 0);

check('timings are published for every game', Object.keys(rules.GAME_TIMINGS).length === Object.keys(rules.GAME_KIND_KEYS).length && Object.values(rules.GAME_KIND_KEYS).every((key) => rules.GAME_TIMINGS[key]));
check('failure reasons are named', rules.FAILURE_REASON.wrongCatch === 'wrong_catch' && rules.FAILURE_REASON.livesOut === 'lives_out');


section('every playable kind is registered');

const playableKinds = Object.keys(rules.GAME_KIND_KEYS);
check('every kind but generic, each once', playableKinds.length === new Set(playableKinds).size && playableKinds.length >= 21 && !playableKinds.includes('generic'));
check('each kind resolves to itself', playableKinds.every((kind) => rules.resolveGameKind(kind.replace(/-/g, '_'), {}) === kind), playableKinds.filter((kind) => rules.resolveGameKind(kind.replace(/-/g, '_'), {}) !== kind).join());
check('each kind has timings', playableKinds.every((kind) => rules.GAME_TIMINGS_BY_KIND[kind] === rules.GAME_TIMINGS[rules.GAME_KIND_KEYS[kind]]));
check('no timing key is orphaned', Object.keys(rules.GAME_TIMINGS).every((key) => Object.values(rules.GAME_KIND_KEYS).includes(key)));


section('svg_assemble lists the pictures a composed scene loads');

{
  const url = (name) => `https://example.test/uploads/${name}.png`;
  const piece = (name) => `<svg viewBox="0 0 10 10"><image href="${url(name)}" width="10" height="10"/></svg>`;
  const config = rules.normalizeSvgAssembleConfig(game('svg_assemble', {}), {
    question_svg: `<svg viewBox="0 0 400 300"><image href="${url('farm')}" width="400" height="300"/><image href="${url('cow')}"/><image id="slot_1" xlink:href="${url('dog-shadow')}?v=1&amp;x=2" x="1" y="1" width="80" height="120"/></svg>`,
    slots: [{ id: 'slot_1', x: 1, y: 1, width: 80, height: 120 }],
    answers: [
      { id: 'dog', svg: piece('dog'), is_correct: true, slot: 'slot_1' },
      { id: 'cat', svg: piece('cat'), is_correct: false },
      { id: 'cow', svg: piece('cow'), is_correct: false },
    ],
  });

  check('scene pictures first, then the pieces, each once', JSON.stringify(config.imageUris) === JSON.stringify([
    url('farm'), url('cow'), `${url('dog-shadow')}?v=1&x=2`, url('dog'), url('cat'),
  ]), JSON.stringify(config.imageUris));

  const inline = rules.normalizeSvgAssembleConfig(game('svg_assemble', {}), {
    question_svg: '<svg viewBox="0 0 10 10"><rect id="slot_1" width="5" height="5"/><image href="data:image/png;base64,AAAA"/><use href="#a"/></svg>',
    answers: [{ svg: '<svg viewBox="0 0 5 5"><rect width="5" height="5"/></svg>', is_correct: true, slot: 'slot_1' }],
  });
  check('a hand-made scene has nothing to load', Array.isArray(inline.imageUris) && inline.imageUris.length === 0, JSON.stringify(inline.imageUris));
}

section('count_pick: a scene composed by the author');

{
  const url = (name) => `https://example.test/uploads/${name}.webp`;
  const composed = rules.normalizeCountPickConfig({
    image: url('duck'),
    count: 2,
    bg_image: url('bg-pond'),
    board_width: 1600,
    board_height: 1200,
    placements: [
      { image: url('duck'), x: 10, y: 50, width: 20, height: 25 },
      { image: url('duck'), x: 40, y: 55, width: 20, height: 25 },
      { image: url('frog'), x: 90, y: 90, width: 20, height: 20 },
      { image: '', x: 1, y: 1, width: 5, height: 5 },
    ],
  });

  check('every valid placement is kept, counted and decoy', composed.placements.length === 3, JSON.stringify(composed.placements));
  check('a scene that does not say counts every copy of the counted picture',
    composed.placements.map((placement) => placement.counted).join() === 'true,true,false');

  const ruled = rules.normalizeCountPickConfig({
    image: url('duck'),
    count: 2,
    board_width: 1600,
    board_height: 1200,
    placements: [
      { image: url('duck'), x: 10, y: 50, width: 20, height: 25, counted: true },
      { image: url('fish'), x: 40, y: 55, width: 20, height: 25, counted: true },
      { image: url('hen'), x: 70, y: 55, width: 20, height: 25, counted: false },
    ],
  });
  check('a scene that says is believed: different pictures may count together',
    ruled.placements.map((placement) => placement.counted).join() === 'true,true,false');
  check('a placement over the edge is clipped to the board', composed.placements[2].width === 10 && composed.placements[2].height === 10);
  check('the count is the authored one', composed.count === 2 && composed.choices.some((choice) => choice.isCorrect && choice.value === 2));
  check('the board is the background size', composed.board && composed.board.width === 1600 && composed.board.height === 1200);
  check('the pictures are listed for preloading, each once', JSON.stringify(composed.imageUris) === JSON.stringify([url('bg-pond'), url('duck'), url('frog')]), JSON.stringify(composed.imageUris));

  const classic = rules.normalizeCountPickConfig({ image: url('duck'), count: 4 });
  check('the classic game has no placements and no board', classic.placements.length === 0 && classic.board === null);
  check('and still preloads its picture', JSON.stringify(classic.imageUris) === JSON.stringify([url('duck')]));

  const fitted = rules.fitCountPickBoard(1000, 500, { width: 1600, height: 1200 });
  check('the board keeps its aspect ratio inside the space', Math.round(fitted.width) === 667 && fitted.height === 500, JSON.stringify(fitted));
  const wide = rules.fitCountPickBoard(400, 900, { width: 1600, height: 1200 });
  check('and is limited by the narrower side', wide.width === 400 && wide.height === 300, JSON.stringify(wide));
}

section('drag_drop_match: the scene zone style');

{
  const base = {
    zones: [{ match_key: 'a', x: 10, y: 20, width: 30, height: 40, prompt_type: 'image', prompt_image: 'https://example.test/a-shadow.png' }],
    items: [{ match_key: 'a', image: 'https://example.test/a.png' }],
  };
  check('scene is kept', rules.normalizeDragDropMatchConfig({ ...base, zone_style: 'scene' }).zone_style === 'scene');
  check('outline and card still are what they were', rules.normalizeDragDropMatchConfig({ ...base, zone_style: 'outline' }).zone_style === 'outline'
    && rules.normalizeDragDropMatchConfig({ ...base, zone_style: 'whatever' }).zone_style === 'card');
  check('fitSceneBoard is what fitCountPickBoard was', rules.fitCountPickBoard === rules.fitSceneBoard
    && JSON.stringify(rules.fitSceneBoard(1000, 500, { width: 1600, height: 1200 })) === JSON.stringify(rules.fitCountPickBoard(1000, 500, { width: 1600, height: 1200 })));
}

section('select_option: the scene layout');

{
  const items = [{ image: 'https://example.test/a.png', x: 10, y: 20, width: 30, height: 40, is_correct: true }];
  check('scene is kept', rules.normalizeSelectOptionConfig({ items, layout: 'scene' }).layout === 'scene');
  check('anything else is the free layout', rules.normalizeSelectOptionConfig({ items }).layout === 'free'
    && rules.normalizeSelectOptionConfig({ items, layout: 'grid' }).layout === 'free');
  const scene = rules.normalizeSelectOptionConfig({ items, layout: 'scene' });
  check('the authored box is kept as it is', scene.items[0].x === 10 && scene.items[0].y === 20 && scene.items[0].width === 30 && scene.items[0].height === 40, JSON.stringify(scene.items[0]));
}

section('scenes cover the whole stage');

{
  const board = { width: 1600, height: 1200 }; // 4:3
  const plain = rules.coverSceneBoard(1000, 500, board);
  check('the background covers the stage', plain.width >= 1000 && plain.height >= 500 && plain.width === 1000, JSON.stringify(plain));
  check('with no content the crop is even', plain.left === 0 && Math.abs(plain.top - -(750 - 500) / 2) < 1e-9, JSON.stringify(plain));

  const low = rules.coverSceneBoard(1000, 500, board, [{ x: 10, y: 70, width: 20, height: 25 }]);
  const lowRect = rules.sceneBoxToStage({ x: 10, y: 70, width: 20, height: 25 }, low);
  check('content low in the picture pulls the crop down so it stays in view', lowRect.top >= 0 && lowRect.top + lowRect.height <= 500 + 1e-9, JSON.stringify(lowRect));
  check('but never past the picture\'s edge', low.top >= 500 - low.height - 1e-9 && low.top <= 0);

  const wide = rules.coverSceneBoard(400, 900, board, [{ x: 0, y: 0, width: 100, height: 100 }]);
  check('a tall stage covers by height and crops the sides', wide.height === 900 && wide.width === 1200 && wide.left < 0);

  const empty = rules.coverSceneBoard(0, 500, board);
  check('no stage yet, no board', empty.width === 0 && empty.scale === 0);
}

section('answer overlays keep off the content');

{
  const free = rules.placeSceneOverlay(1000, 600, 300, 100, []);
  check('the bottom centre when nothing is in the way', free.spot === 'bottom' && Math.round(free.left) === 350);

  const bottomBusy = rules.placeSceneOverlay(1000, 600, 300, 100, [{ left: 300, top: 420, width: 400, height: 170 }]);
  check('another spot when the bottom centre covers content', bottomBusy.spot !== 'bottom', bottomBusy.spot);

  const inset = rules.placeSceneOverlay(1000, 600, 300, 100, [], { bottom: 50 });
  check('insets keep it clear of the stage controls', inset.top + 100 <= 600 - 50);
}

section('svg_assemble scene layout');

{
  const viewBox = { minX: 0, minY: 0, width: 1600, height: 900 };
  const slots = [{ id: 'fox', x: 200, y: 100, width: 300, height: 300 }];
  const layout = rules.layoutSvgAssembleScene(1000, 700, viewBox, slots, 3, false);
  check('the scene covers the whole stage', layout.board.height === 700 && layout.board.width >= 1000 && layout.board.left <= 0 && layout.board.left + layout.board.width >= 1000, JSON.stringify(layout.board));
  const slot = layout.slots[0];
  check('the slot follows the scene', Math.abs(slot.left - (layout.board.left + 200 * layout.board.width / 1600)) < 1e-6 && Math.abs(slot.top - 100 * layout.board.height / 900) < 1e-6, JSON.stringify(slot));
  check('the slot stays in view', slot.left >= 0 && slot.left + slot.width <= 1000);
  const overlaps = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left)
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top);
  check('the tray keeps off the slot', !overlaps(layout.tray, slot), JSON.stringify({ tray: layout.tray, slot }));
  check('three cards inside the tray', layout.cards.length === 3 && layout.cards.every((card) => card.left >= layout.tray.left && card.left + card.width <= layout.tray.left + layout.tray.width + 1e-6 && card.top >= layout.tray.top && card.top + card.height <= layout.tray.top + layout.tray.height + 1e-6));
  check('a piece starts from its tile in the card', layout.options[1].left === layout.cards[1].left + 12 && layout.options[1].width === layout.imageSize);

  const lowSlots = [{ id: 'hen', x: 600, y: 600, width: 400, height: 280 }];
  const low = rules.layoutSvgAssembleScene(1000, 700, viewBox, lowSlots, 2, true, { top: 80 });
  check('a slot at the bottom sends the tray elsewhere', low.traySpot !== 'bottom' && !overlaps(low.tray, low.slots[0]), low.traySpot);
  check('the inset keeps the tray under the stage controls', low.tray.top >= 80);
  check('labels make the cards taller than wide', low.labelHeight === 22 && low.cards[0].height === low.cards[0].width + 22);

  check('no stage yet, no layout', rules.layoutSvgAssembleScene(0, 700, viewBox, slots, 3, false) === null);
  check('no answers, no layout', rules.layoutSvgAssembleScene(1000, 700, viewBox, slots, 0, false) === null);
}

section('answer_choice stacked: the question on top, nearly square answers under it');

{
  const fits = (layout, width, height) =>
    layout.questionHeight + layout.rows * (layout.cardHeight + layout.gap) <= height + 1e-6
    && layout.gridWidth <= width + 1e-6 && layout.questionWidth <= width + 1e-6;
  const wide = rules.layoutAnswerChoiceStack(1100, 690, 4);
  check('a landscape stage puts four answers in one row', wide.columns === 4 && wide.rows === 1, JSON.stringify(wide));
  check('the cards are nearly square', Math.abs(wide.cardWidth / wide.cardHeight - rules.ANSWER_CHOICE_STACK.cardAspect) < 0.02);
  check('the question is the biggest thing on the stage', wide.questionHeight >= wide.cardHeight * rules.ANSWER_CHOICE_STACK.minQuestionScale
    && wide.questionHeight <= wide.cardHeight * rules.ANSWER_CHOICE_STACK.maxQuestionScale + 1);
  const portrait = rules.layoutAnswerChoiceStack(360, 640, 4);
  check('a portrait stage takes two columns', portrait.columns === 2 && portrait.rows === 2, JSON.stringify(portrait));
  const five = rules.layoutAnswerChoiceStack(1100, 690, 5);
  check('five answers: three and two, the cards bigger than five in a row', five.columns === 3 && five.rows === 2, JSON.stringify(five));
  const cases = [[1100, 690, 2], [1100, 690, 3], [1100, 690, 6], [760, 280, 4], [760, 280, 6], [360, 640, 4], [1800, 950, 4], [500, 300, 3]];
  check('everything fits the area', cases.every(([w, h, n]) => fits(rules.layoutAnswerChoiceStack(w, h, n), w, h)),
    JSON.stringify(cases.filter(([w, h, n]) => !fits(rules.layoutAnswerChoiceStack(w, h, n), w, h))));
  check('a card stops growing on a big stage', rules.layoutAnswerChoiceStack(3000, 2000, 2).cardHeight === rules.ANSWER_CHOICE_STACK.maxCardHeight);
}

section('answer_choice chain: the steps in a row with one missing, the answers under them');

{
  check('the one missing step is found', rules.answerChainGap(['a', 'b', null, 'd', 'e']) === 2 && rules.answerChainGap(['', 'b', 'c']) === 0);
  check('no step missing is no chain', rules.answerChainGap(['a', 'b', 'c', 'd']) === -1);
  check('two steps missing is no chain', rules.answerChainGap(['a', null, null, 'd']) === -1);
  check('two steps are too few, seven too many', rules.answerChainGap(['a', null]) === -1 && rules.answerChainGap(['a', 'b', 'c', null, 'e', 'f', 'g']) === -1);
  check('no row is no chain', rules.answerChainGap(null) === -1 && rules.answerChainGap(undefined) === -1);
  const fits = (layout, width, height) =>
    layout.stepSize + layout.rows * (layout.gap + layout.cardHeight) <= height + 1e-6
    && layout.stripWidth <= width + 1e-6 && layout.gridWidth <= width + 1e-6;
  const phone = rules.layoutAnswerChain(760, 280, 5, 4);
  check('a phone on its side: four answers in one row under the chain', phone.columns === 4 && phone.rows === 1, JSON.stringify(phone));
  check('an answer card is at least as tall as a step', phone.cardHeight >= phone.stepSize, JSON.stringify(phone));
  const desktop = rules.layoutAnswerChain(1100, 690, 5, 4);
  check('a big stage keeps the answers in one row too, the steps no smaller', desktop.rows === 1, JSON.stringify(desktop));
  check('the arrow has room between two steps', phone.arrowWidth >= Math.floor(phone.stepSize * 0.3) - 1);
  const cases = [[760, 280, 5, 4], [1100, 690, 5, 4], [1100, 690, 6, 3], [360, 640, 5, 4], [500, 300, 3, 3], [1800, 950, 5, 4], [600, 450, 6, 4]];
  check('everything fits the area', cases.every(([w, h, s, n]) => fits(rules.layoutAnswerChain(w, h, s, n), w, h)),
    JSON.stringify(cases.filter(([w, h, s, n]) => !fits(rules.layoutAnswerChain(w, h, s, n), w, h)).map(([w, h, s, n]) => rules.layoutAnswerChain(w, h, s, n))));
  check('a step stops growing on a big stage', rules.layoutAnswerChain(3000, 2000, 3, 2).stepSize === rules.ANSWER_CHAIN.maxStepSize);
}

section('scene safe areas: the content and the answers never touch, nothing leaves the stage');

{
  const inside = (rect, frame) => rect.left >= frame.left - 1e-6 && rect.top >= frame.top - 1e-6
    && rect.left + rect.width <= frame.left + frame.width + 1e-6 && rect.top + rect.height <= frame.top + frame.height + 1e-6;
  const overlaps = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left)
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top);
  const distance = (a, b) => Math.max(
    b.left - (a.left + a.width), a.left - (b.left + b.width),
    b.top - (a.top + a.height), a.top - (b.top + b.height),
  );

  const frame = { left: 0, top: 0, width: 1000, height: 600 };
  const tall = rules.fitSceneRect({ left: 400, top: -100, width: 200, height: 400 }, frame);
  check('cut at the top: shrunk, feet where they were', inside(tall, frame) && tall.top === 0 && tall.top + tall.height === 300 && tall.width < 200, JSON.stringify(tall));
  check('and it keeps its proportions', Math.abs(tall.width / tall.height - 0.5) < 1e-9);
  const sunk = rules.fitSceneRect({ left: 400, top: 450, width: 200, height: 300 }, frame);
  check('cut at the bottom: moved up whole', sunk.width === 200 && sunk.height === 300 && sunk.top === 300, JSON.stringify(sunk));
  const side = rules.fitSceneRect({ left: -50, top: 100, width: 200, height: 200 }, frame);
  check('cut on the left: shrunk towards its right side, standing where it stood', inside(side, frame) && side.left === 0 && side.left + side.width === 150 && side.top + side.height === 300, JSON.stringify(side));
  const far = rules.fitSceneRect({ left: -190, top: 100, width: 200, height: 200 }, frame);
  check('mostly out: shrunk no further than the minimum, then moved in', inside(far, frame) && Math.abs(far.width - 200 * rules.SCENE_SAFE_AREA.minScale) < 1e-9, JSON.stringify(far));
  const kept = { left: 100, top: 100, width: 50, height: 50 };
  check('a picture that fits is left alone', rules.fitSceneRect(kept, frame) === kept);

  // The savanna scene: a tall giraffe at the top, a camel low on the right.
  const board = { width: 1600, height: 1200 };
  const content = [
    { x: 73.5, y: 58.2, width: 20, height: 28.6 }, // camel
    { x: 13.3, y: 21, width: 8.6, height: 14.7 }, // monkey
    { x: 43.8, y: 4.7, width: 18.8, height: 45.6 }, // giraffe
    { x: 11.5, y: 50.3, width: 19.6, height: 26 }, // cheetah
  ];
  for (const [width, height, insets] of [[1250, 747, {}], [844, 390, { top: 68 }], [1024, 768, {}], [700, 900, {}]]) {
    const scene = rules.layoutScene(width, height, board, content, { width: 460, height: 150 }, insets);
    const label = `${width}x${height}`;
    check(`${label}: the background still covers the stage`, scene.cover.left <= 0 && scene.cover.top <= 0
      && scene.cover.left + scene.cover.width >= width - 1e-6 && scene.cover.top + scene.cover.height >= height - 1e-6);
    check(`${label}: every picture is whole, inside the frame`, scene.content.every((rect) => inside(rect, scene.frame)), JSON.stringify(scene.content));
    check(`${label}: the frame keeps clear of the controls`, scene.frame.top >= (insets.top ?? 0));
    check(`${label}: the answers keep a gap from every picture`,
      scene.content.every((rect) => distance(rect, scene.overlay) >= Math.min(width, height) * rules.SCENE_SAFE_AREA.gap - 1e-6),
      JSON.stringify({ overlay: scene.overlay, content: scene.content }));
    check(`${label}: the answers stay on the stage`, inside(scene.overlay, { left: 0, top: insets.top ?? 0, width, height: height - (insets.top ?? 0) }));
  }

  const wide = rules.layoutScene(1250, 747, board, content, { width: 460, height: 150 });
  const giraffe = rules.sceneBoxToStage(content[2], wide.cover);
  check('the giraffe the crop cut is shrunk, its feet where they were', wide.content[2].height < giraffe.height
    && Math.abs(wide.content[2].top + wide.content[2].height - (giraffe.top + giraffe.height)) < 1e-6, JSON.stringify({ giraffe, fitted: wide.content[2] }));
  check('the answers stay at the bottom when a nudge clears them', wide.overlay.spot === 'bottom');

  // A voice button in the bottom-left corner, and the bottom centre taken.
  const corner = { left: 0, top: 480, width: 120, height: 120 };
  const busy = [{ x: 30, y: 60, width: 40, height: 40 }, { x: 5, y: 70, width: 20, height: 25 }];
  const guarded = rules.layoutScene(1000, 600, { width: 1000, height: 600 }, busy, { width: 300, height: 110 }, {}, [corner]);
  check('the answers never go over a player button', !overlaps(guarded.overlay, corner), JSON.stringify(guarded.overlay));
  check('the pictures keep clear of it too', guarded.content.every((rect) => !overlaps(rect, corner)), JSON.stringify(guarded.content));
  const blocked = rules.placeSceneOverlay(1000, 600, 300, 110, [{ left: 350, top: 400, width: 300, height: 200 }], {}, [corner]);
  check('a spot over a button is skipped even when it covers nothing', blocked.spot !== 'bottom-left' && blocked.spot !== 'bottom', blocked.spot);

  const bare = rules.layoutScene(1000, 600, board, content);
  check('no answers: no overlay, and the pictures still fit', bare.overlay === null && bare.content.every((rect) => inside(rect, bare.frame)));

  // A phone lying on its side: the band of the player on top, the camera and
  // the system's buttons at the sides, the speaker in its corner. The frame
  // is so low that pictures lifted into it and moved from under the answers
  // came to stand over one another.
  const phone = { width: 800, height: 360, insets: { top: 92, left: 37, right: 39 }, speaker: { left: 0, top: 281, width: 111, height: 79 } };
  const apart = (list) => list.every((rect, index) => list.every((other, at) => at <= index || !overlaps(rect, other)));
  // Things to count as the importer scatters them: one row on the ground, nearer and farther.
  const scattered = (count, seed) => {
    let state = seed;
    const next = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
    const rows = count <= 5 ? 1 : 2;
    const perRow = Math.ceil(count / rows);
    return Array.from({ length: count }, (_, index) => {
      const row = Math.floor(index / perRow);
      const inRow = Math.min(perRow, count - row * perRow);
      const slot = 88 / inRow;
      const depth = next();
      const height = (rows === 1 ? 34 : 23) * (1 - 0.24 * depth);
      const width = Math.min(height * 0.5, slot * 0.84);
      const centre = 6 + slot * (index - row * perRow + 0.5) + (next() - 0.5) * 0.86 * (slot - width);
      const bottom = 90 - row * 26 - depth * (rows === 1 ? 20 : 3);
      return { x: centre - width / 2, y: bottom - height, width, height };
    });
  };
  let scenes = 0;
  let clean = 0;
  let whole = 0;
  for (let count = 2; count <= 9; count += 1) {
    for (let seed = 1; seed <= 25; seed += 1) {
      const boxes = scattered(count, seed * 977 + count);
      const scene = rules.layoutScene(phone.width, phone.height, { width: 1600, height: 900 }, boxes, { width: 304, height: 96 }, phone.insets, [phone.speaker]);
      scenes += 1;
      if (apart(scene.content)) clean += 1;
      if (scene.content.every((rect) => inside(rect, scene.frame) && !overlaps(rect, phone.speaker)
        && distance(rect, scene.overlay) >= phone.height * rules.SCENE_SAFE_AREA.gap - 1e-6)) whole += 1;
    }
  }
  check('on a phone on its side no picture stands over another', clean === scenes, clean + ' of ' + scenes);
  check('and each is still whole, clear of the answers and of the speaker', whole === scenes, whole + ' of ' + scenes);

  const calm = scattered(4, 4885);
  const roomy = rules.layoutScene(1250, 747, { width: 1600, height: 900 }, calm, { width: 460, height: 150 });
  check('with room for all of them nothing is moved', roomy.content.every((rect, index) => {
    const was = rules.sceneBoxToStage(calm[index], roomy.cover);
    return Math.abs(rect.left - was.left) < 1e-6 && Math.abs(rect.top - was.top) < 1e-6 && Math.abs(rect.width - was.width) < 1e-6;
  }), JSON.stringify(roomy.content));

  // Answers as big as the stage leave no free place: nothing is made smaller for nothing.
  const smothered = rules.layoutScene(800, 400, { width: 1600, height: 1200 }, calm, { width: 800, height: 400 });
  check('with no free place at all the pictures keep their size', smothered.content.every((rect, index) =>
    Math.abs(rect.width - rules.sceneBoxToStage(calm[index], smothered.cover).width) < 1e-6), JSON.stringify(smothered.content));

  // A bird on a tree: put over one another on purpose, and left so.
  const perched = [{ x: 30, y: 20, width: 30, height: 60 }, { x: 40, y: 25, width: 8, height: 10 }];
  const tree = rules.layoutScene(1000, 600, { width: 1000, height: 600 }, perched);
  check('pictures put over one another on purpose stay so', overlaps(tree.content[0], tree.content[1])
    && Math.abs(tree.content[1].left - 400) < 1e-6 && Math.abs(tree.content[1].top - 150) < 1e-6, JSON.stringify(tree.content));

  const insetCover = rules.coverSceneBoard(1000, 500, { width: 1600, height: 1200 }, [{ x: 40, y: 0, width: 20, height: 20 }], { top: 100 });
  const plainCover = rules.coverSceneBoard(1000, 500, { width: 1600, height: 1200 }, [{ x: 40, y: 0, width: 20, height: 20 }]);
  check('the crop centres content in the part the controls leave free', insetCover.top === 0 && plainCover.top === 0
    && rules.coverSceneBoard(1000, 500, { width: 1600, height: 1200 }, [{ x: 40, y: 40, width: 20, height: 20 }], { top: 100 }).top
      > rules.coverSceneBoard(1000, 500, { width: 1600, height: 1200 }, [{ x: 40, y: 40, width: 20, height: 20 }]).top);
}

section('svg_assemble: a composed scene is rearranged to its safe layout');

{
  const viewBox = { minX: 0, minY: 0, width: 1600, height: 1200 };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200">'
    + '<image href="https://example.test/bg.png" x="0" y="0" width="1600" height="1200" preserveAspectRatio="none"/>'
    + '<image id="layer_1" href="https://example.test/giraffe.png" x="700" y="56" width="300" height="547" preserveAspectRatio="none"/>'
    + '<image id="slot_1" href="https://example.test/camel-shadow.png" x="1176" y="698" width="320" height="343" preserveAspectRatio="none"/>'
    + '</svg>';
  const config = rules.normalizeSvgAssembleConfig(game('svg_assemble', {}), {
    question_svg: svg,
    slots: [{ id: 'slot_1', x: 1176, y: 698, width: 320, height: 343 }],
    layers: [{ id: 'layer_1', x: 700, y: 56, width: 300, height: 547 }],
    answers: [
      { id: 'a', svg: '<svg/>', is_correct: true, slot: 'slot_1' },
      { id: 'b', svg: '<svg/>', is_correct: false },
      { id: 'c', svg: '<svg/>', is_correct: false },
    ],
  });
  check('the layers of a composed scene are read', Array.isArray(config.layers) && config.layers[0].id === 'layer_1' && config.layers[0].height === 547);
  check('a hand-made scene has none', rules.normalizeSvgAssembleConfig(game('svg_assemble', {}), { question_svg: svg }).layers === null);

  const layout = rules.layoutSvgAssembleScene(1250, 747, viewBox, config.slots, 3, false, {}, config.layers);
  const frame = { left: 0, top: 0, width: 1250, height: 747 };
  const within = (rect) => rect.left >= 0 && rect.top >= 0 && rect.left + rect.width <= frame.width && rect.top + rect.height <= frame.height;
  check('the giraffe is whole on the stage', within(layout.layers[0]), JSON.stringify(layout.layers[0]));
  const gap = (a, b) => Math.max(b.left - (a.left + a.width), a.left - (b.left + b.width), b.top - (a.top + a.height), a.top - (b.top + b.height));
  check('the slot keeps a gap from the tray', gap(layout.slots[0], layout.tray) >= 747 * rules.SCENE_SAFE_AREA.gap - 1e-6, JSON.stringify({ slot: layout.slots[0], tray: layout.tray }));

  const arranged = rules.arrangeSvgAssembleScene(svg, viewBox, layout);
  const read = (id) => {
    const tag = arranged.match(new RegExp(`<image[^>]*id="${id}"[^>]*>`))[0];
    const value = (name) => Number(tag.match(new RegExp(`\\s${name}="([^"]*)"`))[1]);
    return { x: value('x'), y: value('y'), width: value('width'), height: value('height') };
  };
  const unit = 1600 / layout.board.width;
  const giraffe = read('layer_1');
  check('the markup draws the giraffe where the layout put it', Math.abs(giraffe.y - (layout.layers[0].top - layout.board.top) * unit) < 0.01
    && Math.abs(giraffe.height - layout.layers[0].height * unit) < 0.01, JSON.stringify(giraffe));
  const shadow = read('slot_1');
  check('and the silhouette where its slot is', Math.abs(shadow.x - (layout.slots[0].left - layout.board.left) * unit) < 0.01, JSON.stringify(shadow));
  check('the background is untouched', arranged.includes('href="https://example.test/bg.png" x="0" y="0" width="1600" height="1200"'));
}

section('svg_assemble: the parts of one drawing move as one');

{
  // Game 59041: a flower put together at x = 800, its root and leaf missing.
  // The tray took the bottom right, and the root alone was moved from under
  // it, away from its stem.
  const viewBox = { minX: 0, minY: 0, width: 1600, height: 1200 };
  const slots = [
    { id: 'root', x: 711.2, y: 850, width: 177.6, height: 210 },
    { id: 'leaf', x: 817.67, y: 640, width: 129.61, height: 140 },
  ];
  const layers = [
    { id: 'flower', x: 715.33, y: 470, width: 169.34, height: 170 },
    { id: 'stem', x: 776.33, y: 625, width: 47.34, height: 240 },
    { id: 'sun', x: 1350, y: 60, width: 160, height: 160 },
  ];
  const authored = [...slots, ...layers];
  const overlaps = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left)
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top);

  [[1430, 734, 70], [812, 375, 46], [900, 400, 46], [1024, 768, 60]].forEach(([width, height, top]) => {
    const voice = { left: 0, top: height - 70, width: 70, height: 70 };
    const layout = rules.layoutSvgAssembleScene(width, height, viewBox, slots, 4, false, { top }, layers, [voice]);
    const rects = [...layout.slots, ...layout.layers];
    const unit = layout.board.width / 1600;
    // Where each part stands against the flower's head, in viewBox units.
    const head = rects.find((rect) => rect.id === 'flower');
    const headAt = authored.find((part) => part.id === 'flower');
    const scale = head.width / (headAt.width * unit);
    const keeps = ['root', 'leaf', 'stem'].every((id) => {
      const rect = rects.find((r) => r.id === id);
      const part = authored.find((p) => p.id === id);
      return Math.abs((rect.left - head.left) / (scale * unit) - (part.x - headAt.x)) < 0.01
        && Math.abs((rect.top - head.top) / (scale * unit) - (part.y - headAt.y)) < 0.01
        && Math.abs(rect.width / (scale * unit) - part.width) < 0.01;
    });
    check(`${width}x${height}: root, leaf and stem stay on the flower`, keeps, JSON.stringify(rects));
    check(`${width}x${height}: and none of them under the tray`, rects.every((rect) => !overlaps(rect, layout.tray)), JSON.stringify({ rects, tray: layout.tray }));
  });

  const plain = rules.layoutScene(1000, 600, { width: 1600, height: 1200 }, [{ x: 10, y: 10, width: 20, height: 20 }, { x: 60, y: 60, width: 20, height: 20 }]);
  const alone = rules.layoutScene(1000, 600, { width: 1600, height: 1200 }, [{ x: 10, y: 10, width: 20, height: 20 }, { x: 60, y: 60, width: 20, height: 20 }], null, {}, [], [[0], [1]]);
  check('a drawing of one picture is laid out as before', JSON.stringify(plain.content) === JSON.stringify(alone.content));
}

section('connect_pairs: two groups, joined pair by pair');

{
  ['connect_pairs', 'match_pairs', 'matching_pairs', 'make_pairs', 'pair_match', 'draw_lines'].forEach((type) => {
    check(`${type} resolves to connect-pairs`, rules.resolveGameKind(type, { pairs: [] }) === 'connect-pairs');
  });
  check('memory keeps its own type even with pairs', rules.resolveGameKind('memory_cards', { pairs: [] }) === 'memory-cards');

  const face = (value) => (value.startsWith('http') ? { type: 'image', value } : { type: 'text', value });
  const authored = {
    bg_image: 'https://example.test/room.png',
    time_limit: '60',
    pairs: [
      { id: 'sock', left: face('https://example.test/sock.png'), right: face('https://example.test/shoe.png') },
      { id: 'key', a: 'https://example.test/key.png', b: 'https://example.test/lock.png' },
      { id: 'cup', left: face('https://example.test/cup.png'), right: face('saucer') },
      { id: 'broken', left: face('https://example.test/bed.png') },
      { id: 'sock', left: face('A'), right: face('a') },
    ],
  };
  const config = rules.normalizeConnectPairsConfig(authored);
  check('a pair needs both faces', config.pairs.length === 4, JSON.stringify(config.pairs.map((pair) => pair.id)));
  check('pairs read from left/right or a/b', config.pairs[1].left.value === 'https://example.test/key.png' && config.pairs[1].right.value === 'https://example.test/lock.png');
  check('a face may be a word', config.pairs[2].right.type === 'text' && config.pairs[2].right.value === 'saucer');
  check('ids stay unique', new Set(config.pairs.map((pair) => pair.id)).size === 4, JSON.stringify(config.pairs.map((pair) => pair.id)));
  check('lives default to three, the timer is read', config.lives === 3 && config.time_limit === 60);
  check('every picture is preloaded, words are not', config.imageUris.length === 6 && config.imageUris.includes('https://example.test/room.png') && !config.imageUris.includes('saucer'), JSON.stringify(config.imageUris));

  const many = rules.normalizeConnectPairsConfig({
    pairs: Array.from({ length: 9 }, (_, index) => ({ id: `p${index}`, left: face(`L${index}`), right: face(`R${index}`) })),
  });
  check(`at most ${rules.CONNECT_PAIRS_MAX} pairs`, rules.CONNECT_PAIRS_MAX === 6 && many.pairs.length === 6);

  let orders = true;
  let across = true;
  for (let round = 0; round < 200; round += 1) {
    const shuffled = rules.normalizeConnectPairsConfig({
      pairs: Array.from({ length: 2 + (round % 5) }, (_, index) => ({ id: `p${index}`, left: face(`L${index}`), right: face(`R${index}`) })),
    });
    const ids = shuffled.pairs.map((pair) => pair.id).sort().join();
    orders = orders && [...shuffled.leftOrder].sort().join() === ids && [...shuffled.rightOrder].sort().join() === ids;
    across = across && shuffled.rightOrder.every((id, index) => id !== shuffled.leftOrder[index]);
  }
  check('both groups show every pair once', orders);
  check('no partner ever sits straight across', across);

  const tap = rules.resolveConnectPairsTap;
  const L = (pairId) => ({ side: 'left', pairId });
  const R = (pairId) => ({ side: 'right', pairId });
  check('a first tap picks the card', JSON.stringify(tap(null, [], L('a'))) === JSON.stringify({ type: 'select', pick: L('a') }));
  check('the picked card again drops the pick', tap(L('a'), [], L('a')).type === 'deselect');
  check('another card of the same group takes the pick', JSON.stringify(tap(L('a'), [], L('b'))) === JSON.stringify({ type: 'select', pick: L('b') }));
  check('either group may start', JSON.stringify(tap(R('b'), [], L('b'))) === JSON.stringify({ type: 'match', pairId: 'b' }));
  check('partners connect', JSON.stringify(tap(L('a'), [], R('a'))) === JSON.stringify({ type: 'match', pairId: 'a' }));
  check('strangers are a mistake, named left then right', JSON.stringify(tap(R('b'), [], L('a'))) === JSON.stringify({ type: 'mismatch', leftPairId: 'a', rightPairId: 'b' }));
  check('a connected card ignores taps', tap(null, ['a'], L('a')).type === 'ignored' && tap(L('b'), new Set(['a']), R('a')).type === 'ignored');

  const inside = (rect, width, height, insets = {}) =>
    rect.left >= (insets.left || 0) - 1e-6 && rect.top >= (insets.top || 0) - 1e-6
    && rect.left + rect.width <= width - (insets.right || 0) + 1e-6 && rect.top + rect.height <= height - (insets.bottom || 0) + 1e-6;
  const overlap = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

  const phone = rules.layoutConnectPairs(844, 330, 6, { top: 0 });
  check('six pairs on a phone in landscape go in two rows', phone.orientation === 'rows', phone.orientation);
  check('and stay big enough to tap', phone.card >= 100, String(phone.card));
  const cards = [...phone.left, ...phone.right];
  check('every card is on the stage', cards.every((rect) => inside(rect, 844, 330)), JSON.stringify(cards));
  check('no two cards overlap', cards.every((a, i) => cards.every((b, j) => i === j || !overlap(a, b))));
  check('the top row is the left group', phone.left.every((rect) => rect.top < phone.right[0].top));

  const tall = rules.layoutConnectPairs(600, 900, 6);
  check('a tall stage gets two columns', tall.orientation === 'columns' && tall.left.every((rect) => rect.left < tall.right[0].left));
  const big = rules.layoutConnectPairs(1500, 850, 3);
  check('cards stop growing on a large stage', big.card === rules.CONNECT_PAIRS_LAYOUT.maxCard, String(big.card));
  const insets = { top: 70, left: 10, right: 10, bottom: 10 };
  const chrome = rules.layoutConnectPairs(844, 390, 5, insets);
  check('the board keeps inside the insets', [...chrome.left, ...chrome.right].every((rect) => inside(rect, 844, 390, insets)));
  check('nothing to lay out, nothing laid out', rules.layoutConnectPairs(800, 600, 0).left.length === 0);

  const link = rules.connectPairsLink('columns', tall.left[0], tall.right[2]);
  check('a line runs from the left card\'s inner edge to the right card\'s', link.from.x === tall.left[0].left + tall.left[0].width && link.to.x === tall.right[2].left
    && link.to.y === tall.right[2].top + tall.right[2].height / 2);
  const rowLink = rules.connectPairsLink('rows', phone.left[1], phone.right[4]);
  check('in rows, from the bottom edge to the top edge', rowLink.from.y === phone.left[1].top + phone.left[1].height && rowLink.to.y === phone.right[4].top);

  const t = rules.GAME_TIMINGS.connectPairs;
  check('a connected pair is drawn within its glow', t.lineDrawMs <= t.matchFeedbackMs && t.wrongFeedbackMs > 0 && t.successSettleMs > 0);
}

section('several copies of one picture on a card');

{
  const within = (box) => box.left >= -1e-9 && box.top >= -1e-9 && box.left + box.width <= 1 + 1e-9 && box.top + box.height <= 1 + 1e-9;
  const apart = (boxes) => boxes.every((a, i) => boxes.every((b, j) => i === j
    || a.left + a.width <= b.left + 1e-9 || b.left + b.width <= a.left + 1e-9
    || a.top + a.height <= b.top + 1e-9 || b.top + b.height <= a.top + 1e-9));
  const shapes = [0.6, 1, 1.4, 2.2];
  let everyCase = true;

  for (let count = 1; count <= rules.PICTURE_COPIES_MAX; count++) {
    for (const aspect of shapes) {
      const boxes = rules.layoutPictureCopies(count, aspect);
      // In pixels a copy is square: its width on the card times the card's aspect equals its height.
      // One copy is the exception: it fills the card, as a picture without copies does.
      const square = count === 1 || boxes.every((box) => Math.abs(box.width * aspect - box.height) < 1e-9);
      const same = boxes.every((box) => Math.abs(box.height - boxes[0].height) < 1e-9);

      if (boxes.length !== count || !boxes.every(within) || !apart(boxes) || !square || !same) {
        everyCase = false;
        console.log(`    ${count} on ${aspect}: ${JSON.stringify(boxes)}`);
      }
    }
  }

  check('every count on every card shape: that many copies, all the same size, inside the card, none touching', everyCase);
  check('one copy fills the card like a plain picture', JSON.stringify(rules.layoutPictureCopies(1, 1.3)) === JSON.stringify([{ left: 0, top: 0, width: 1, height: 1 }]));

  const two = rules.layoutPictureCopies(2, 1);
  check('two on a square card sit side by side', Math.abs(two[0].top - two[1].top) < 1e-9);
  const tall = rules.layoutPictureCopies(2, 0.6);
  check('two on a tall card stand one over the other', Math.abs(tall[0].left - tall[1].left) < 1e-9);
  const three = rules.layoutPictureCopies(3, 1);
  check('three on a square card make a pyramid, one over two', three[0].top < three[1].top && Math.abs(three[1].top - three[2].top) < 1e-9);
  const wide = rules.layoutPictureCopies(3, 2.2);
  check('three on a wide card make a row', three.length === 3 && wide.every((box) => Math.abs(box.top - wide[0].top) < 1e-9));
  const six = rules.layoutPictureCopies(6, 1);
  // A third of the card, less the gap: still a picture, not a speck.
  check('six on a square card are each close to a third of it', six[0].width > 0.28, String(six[0].width));

  check('copies are whole and capped', rules.normalizePictureCopies('3') === 3 && rules.normalizePictureCopies(2.7) === 2
    && rules.normalizePictureCopies(40) === rules.PICTURE_COPIES_MAX && rules.normalizePictureCopies(0) === 1
    && rules.normalizePictureCopies(undefined) === 1 && rules.normalizePictureCopies('') === 1);

  const memory = rules.normalizeMemoryCardsConfig({ pairs: [
    { id: 'p1', a: { type: 'image', value: 'https://x/digit-3.png' }, b: { type: 'image', value: 'https://x/apple.png', copies: 3 } },
    { id: 'p2', a: { type: 'text', value: 'ორი', copies: 4 }, b: { type: 'image', value: 'https://x/cat.png', copies: '2' } },
  ] });
  check('a memory face carries its copies', memory.pairs[0].b.copies === 3 && memory.pairs[0].a.copies === 1 && memory.pairs[1].b.copies === 2);
  check('a written word is never repeated', memory.pairs[1].a.copies === 1);

  const answers = rules.normalizeAnswerChoiceConfig(game('answer_choice', {}), { answers: [
    { image: 'https://x/cat.png', copies: 3, is_correct: true },
    { image: 'https://x/cat.png', copies: 2 },
    { image: 'https://x/cat.png' },
  ] });
  check('an answer card carries its copies', answers.answers.find((answer) => answer.isCorrect).copies === 3 && answers.answers.map((answer) => answer.copies).sort().join(',') === '1,2,3');

  const order = rules.normalizeImageOrderConfig({ items: [
    { image: 'https://x/apple.png', copies: 1 },
    { image: 'https://x/apple.png', copies: 2 },
    'https://x/apple.png',
  ] });
  check('an order step carries its copies', order.items.map((item) => item.copies).join(',') === '1,2,1');

  const bins = rules.normalizeSortBinsConfig({
    bins: [
      { id: 'two', label: '2' },
      { id: 'three', image: 'https://x/apple.png', sb_bin_copies: 3 },
    ],
    items: [
      { image: 'https://x/cat.png', sb_item_copies: 2, sb_bin_id: 'two' },
      { image: 'https://x/cat.png', copies: 3, binId: 'three' },
      { image: 'https://x/dog.png', binId: 'two' },
    ],
  });
  const copiesOfItem = (image, bin) => bins.items.find((item) => item.image === image && item.binId === bin).copies;
  check('a thing to sort carries its copies', copiesOfItem('https://x/cat.png', 'two') === 2 && copiesOfItem('https://x/cat.png', 'three') === 3
    && copiesOfItem('https://x/dog.png', 'two') === 1);
  check('and so does a bin\'s picture: the "three" bin as three apples', bins.bins[1].copies === 3 && bins.bins[0].copies === 1);

  const counts = rules.normalizePatternNextConfig({
    pattern: [
      { id: 'one', image: 'https://x/apple.png', copies: 1 },
      { id: 'two', image: 'https://x/apple.png', pn_copies: 2 },
    ],
    repeats: 2,
  });
  // As the server serves them: `label` is a picture URL or a word.
  const falling = rules.normalizeCatchCorrectConfig({ items: [
    { label: 'https://x/apple.png', copies: 2, correct: true },
    { label: 'https://x/apple.png', correct: false },
    { label: 'https://x/pear.png', copies: 6, correct: false },
    { label: 'ორი', copies: 2, correct: false },
  ] });
  check('a falling picture carries its copies, a word never repeats',
    falling.items[0].copies === 2 && falling.items[1].copies === 1 && falling.items[3].copies === 1);
  check('and a falling picture shows no more than a glance can count',
    falling.items[2].copies === rules.CATCH_CORRECT_COPIES_MAX && rules.CATCH_CORRECT_COPIES_MAX === 3);

  check('a pattern of counts keeps them through the row, the answer and the choices',
    counts.sequence.map((item) => item.copies).join(',') === '1,2,1,2'
      && counts.answer.copies === 1
      && counts.choices.map((item) => item.copies).sort().join(',') === '1,2');
}

section('math_equation: an example with a place or two to fill');

{
  ['math_equation', 'math_example', 'number_sentence', 'compare_numbers', 'Math Equation'].forEach((type) => {
    check(`${type} resolves to math-equation`, rules.resolveGameKind(type, {}) === 'math-equation');
  });

  const n = (value, extra = {}) => ({ type: 'number', value, ...extra });
  const s = (value, extra = {}) => ({ type: 'sign', value, ...extra });
  const url = (name) => `https://x/${name}.webp`;
  const glyphs = {};
  ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach((d) => { glyphs[d] = url(`digit-${d}`); });
  Object.assign(glyphs, { '+': url('plus-sign'), '-': url('minus-sign'), '=': url('equals-sign'), '?': url('question-mark') });

  const values = (config) => config.cards.map((card) => card.value);
  const numbers = (config) => config.cards.filter((card) => card.kind === 'number').map((card) => card.value).sort((a, b) => a - b);

  // 1 + ? = 3
  const plus = rules.normalizeMathEquationConfig({ terms: [n(1), s('+'), n(2, { missing: true }), s('='), n(3)], glyphs, bg_image: url('bg-classroom') });
  check('the terms alternate as authored', plus.terms.map((term) => `${term.kind}:${term.value}`).join(' ') === 'number:1 sign:+ number:2 sign:= number:3');
  check('the missing place is the one to fill', plus.blankIds.join() === 'term_3');
  check('three number cards by default, the answer among them', numbers(plus).length === 3 && numbers(plus).includes(2));
  check('the wrong cards are near the answer', numbers(plus).join() === '1,2,3', numbers(plus).join());
  check('defaults: lives 3, no timer', plus.lives === 3 && plus.time_limit === null);
  check('the pictures the example draws are preloaded, and only those',
    plus.imageUris.includes(url('bg-classroom')) && plus.imageUris.includes(url('digit-1')) && plus.imageUris.includes(url('plus-sign'))
      && plus.imageUris.includes(url('question-mark')) && !plus.imageUris.includes(url('digit-7')) && !plus.imageUris.includes(url('minus-sign')));

  const tap = rules.resolveMathEquationTap;
  const card = (config, value) => config.cards.find((item) => item.value === value).id;
  check('the answer goes in and finishes the example', JSON.stringify(tap(plus, {}, card(plus, 2))) === JSON.stringify({ type: 'place', termId: 'term_3', complete: true }));
  check('a wrong number is a mistake', tap(plus, {}, card(plus, 3)).type === 'wrong');
  check('nothing happens once every place is filled', tap(plus, { term_3: card(plus, 2) }, card(plus, 1)).type === 'ignored');

  // No place marked: the answer is the one to find.
  const unmarked = rules.normalizeMathEquationConfig({ terms: [n(2), s('+'), n(2), s('='), n(4)] });
  check('with no place marked, the last number is missing', unmarked.blankIds.join() === 'term_5');

  // 5 > ? — every smaller number is right, so no smaller number is offered as wrong.
  const greater = rules.normalizeMathEquationConfig({ terms: [n(5), s('>'), n(3, { missing: true })] });
  check('5 > ?: no other card may also be right', numbers(greater).filter((value) => value < 5).join() === '3', numbers(greater).join());
  check('5 > ?: the wrong cards are 5 and up', numbers(greater).every((value) => value === 3 || value >= 5));
  check('5 > ?: exactly one way to finish it', rules.countMathEquationCompletions(greater) === 1);

  // Right is right: an author's "wrong" 4 in 5 > ? still makes it true, and is taken.
  const lenient = rules.normalizeMathEquationConfig({ terms: [n(5), s('>'), n(3, { missing: true })], wrong_answers: '4, 7' });
  check('authored wrong answers are offered', numbers(lenient).join() === '3,4,7' || numbers(lenient).join() === '3,4,6,7');
  check('a card that makes the example true is never a mistake', tap(lenient, {}, card(lenient, 4)).type === 'place');
  check('one that does not, is', tap(lenient, {}, card(lenient, 7)).type === 'wrong');

  // 1 ? 3 — the comparison is missing: the three comparison signs are the cards.
  const compare = rules.normalizeMathEquationConfig({ terms: [n(1), s('<', { missing: true }), n(3)], glyphs });
  check('a missing comparison offers <, = and >, in that order', values(compare).join(' ') === '< = >');
  check('1 ? 3 takes <', tap(compare, {}, 'sign_<').type === 'place' && tap(compare, {}, 'sign_>').type === 'wrong' && tap(compare, {}, 'sign_=').type === 'wrong');
  check('a sign the library has no picture of is simply not preloaded', !compare.imageUris.some((uri) => uri.includes('less')));

  // 1 + 4 ? 5
  const sums = rules.normalizeMathEquationConfig({ terms: [n(1), s('+'), n(4), s('=', { missing: true }), n(5)] });
  check('1 + 4 ? 5 takes =', tap(sums, {}, 'sign_=').type === 'place' && tap(sums, {}, 'sign_<').type === 'wrong');

  // A missing operation offers + and −.
  const operation = rules.normalizeMathEquationConfig({ terms: [n(3), s('-', { missing: true }), n(2), s('='), n(1)] });
  check('a missing operation offers + and −', values(operation).join(' ') === '+ -');
  check('3 ? 2 = 1 takes −', tap(operation, {}, 'sign_-').type === 'place' && tap(operation, {}, 'sign_+').type === 'wrong');
  check('the minus is read from any dash', rules.normalizeMathEquationConfig({ terms: [n(3), s('−'), n(1), s('='), n(2, { missing: true })] }).terms[1].value === '-');

  // Two places: ? + ? = 5 with 2 and 3 — either order is right.
  const two = rules.normalizeMathEquationConfig({ terms: [n(2, { missing: true }), s('+'), n(3, { missing: true }), s('='), n(5)], choice_count: 4 });
  check('two places, filled left to right', two.blankIds.join() === 'term_1,term_3');
  check('four number cards: both answers and two wrong ones', numbers(two).length === 4 && numbers(two).includes(2) && numbers(two).includes(3));
  check('? + ? = 5 has one pair of cards that completes it, either way round', rules.countMathEquationCompletions(two) === 2);
  const first = tap(two, {}, card(two, 3));
  check('3 first is right too', first.type === 'place' && first.termId === 'term_1' && !first.complete);
  check('then only 2 finishes it', tap(two, { term_1: card(two, 3) }, card(two, 2)).type === 'place'
    && tap(two, { term_1: card(two, 3) }, card(two, 2)).complete
    && numbers(two).filter((value) => value !== 2 && value !== 3).every((value) => tap(two, { term_1: card(two, 3) }, card(two, value)).type === 'wrong'));
  check('a card already in the example cannot be tapped again', tap(two, { term_1: card(two, 3) }, card(two, 3)).type === 'ignored');
  check('a first card that leaves no way to finish is wrong', numbers(two).filter((value) => value !== 2 && value !== 3)
    .every((value) => tap(two, {}, card(two, value)).type === 'wrong'));

  // A number and a sign missing: 3 ? 2 = ?
  const mixed = rules.normalizeMathEquationConfig({ terms: [n(3), s('+', { missing: true }), n(2), s('='), n(5, { missing: true })] });
  check('a sign and a number missing: + and − then the numbers', mixed.cards.filter((c) => c.kind === 'sign').map((c) => c.value).join(' ') === '+ -'
    && numbers(mixed).includes(5));
  check('a number is not a sign', tap(mixed, {}, card(mixed, 5)).type === 'wrong');
  check('− could still work if 1 were offered; it is not, so − is wrong', numbers(mixed).includes(1) || tap(mixed, {}, 'sign_-').type === 'wrong');
  check('and the numbers never give a second way out', rules.countMathEquationCompletions(mixed) === 1);

  check('at most two places', rules.normalizeMathEquationConfig({ terms: [n(1, { missing: true }), s('+'), n(1, { missing: true }), s('+'), n(1, { missing: true }), s('='), n(3)] }).blankIds.length === 2);

  // Three cows = ?
  const cows = rules.normalizeMathEquationConfig({ terms: [n(3, { image: url('cow') }), s('='), n(3, { missing: true })], glyphs });
  check('a number may be drawn as pictures', cows.terms[0].image === url('cow') && cows.imageUris.includes(url('cow')));
  check('a number drawn as pictures needs no digit pictures', !cows.imageUris.includes(url('digit-3')) || cows.cards.some((c) => c.value === 3));
  check('a number past ten, or zero, is drawn in digits', rules.normalizeMathEquationConfig({ terms: [n(12, { image: url('cow') }), s('='), n(12, { missing: true })] }).terms[0].image === null
    && rules.normalizeMathEquationConfig({ terms: [n(0, { image: url('cow') }), s('='), n(0, { missing: true })] }).terms[0].image === null);
  const asPictures = rules.normalizeMathEquationConfig({ terms: [n(2), s('+'), n(1), s('='), n(3, { missing: true })], answer_image: url('apple') });
  check('answer cards may be drawn as pictures, from one up', asPictures.cards.every((c) => c.image === url('apple') && c.value >= 1 && c.value <= 10));

  const big = rules.normalizeMathEquationConfig({ terms: [n(7), s('+'), n(8), s('<'), n(16, { missing: true })] });
  check('7 + 8 < ?: only numbers from 16 up are right, and only one is offered', numbers(big).filter((value) => value > 15).join() === '16', numbers(big).join());

  // Times and divided by.
  const example = (...terms) => rules.normalizeMathEquationConfig({ terms });
  const ways = (...terms) => rules.countMathEquationCompletions(example(...terms));
  const times = example(n(7), s('×'), n(8), s('='), n(56, { missing: true }));
  check('7 × 8 = ?: 56 is right', tap(times, {}, 'number_56').type === 'place' && rules.countMathEquationCompletions(times) === 1);
  check('and the wrong cards are the next lines of the times table, not 55 and 57', numbers(times).join() === '49,56,63', numbers(times).join());
  check('times is read from a star, an x or a dot', ['*', 'x', 'X', 'х', '·', 'times'].every((sign) => example(n(2), s(sign), n(3), s('='), n(6, { missing: true })).terms[1].value === '×'));
  check('divided by from a slash or a colon', ['/', ':', '÷', 'divided by'].every((sign) => example(n(6), s(sign), n(3), s('='), n(2, { missing: true })).terms[1].value === '÷'));
  const divide = example(n(12), s('÷'), n(3, { missing: true }), s('='), n(4));
  check('12 ÷ ? = 4: only 3 is right', rules.countMathEquationCompletions(divide) === 1 && tap(divide, {}, 'number_3').type === 'place'
    && numbers(divide).filter((value) => value !== 3).every((value) => tap(divide, {}, `number_${value}`).type === 'wrong'), numbers(divide).join());
  check('a division that leaves a remainder is no example', ways(n(7), s('÷'), n(2), s('='), n(3, { missing: true })) === 0);
  check('nor is one by zero', ways(n(7), s('÷'), n(0), s('='), n(0, { missing: true })) === 0);
  check('times and divided by come before plus and minus: 2 + 3 × 4 is 14', ways(n(2), s('+'), n(3), s('×'), n(4), s('='), n(14, { missing: true })) === 1
    && ways(n(2), s('+'), n(3), s('×'), n(4), s('='), n(20, { missing: true })) === 0);
  check('8 − 2 × 3 is 2, and 20 ÷ 4 + 1 is 6', ways(n(8), s('-'), n(2), s('×'), n(3), s('='), n(2, { missing: true })) === 1
    && ways(n(20), s('÷'), n(4), s('+'), n(1), s('='), n(6, { missing: true })) === 1);
  check('a row of them is worked left to right: 12 ÷ 3 × 2 is 8', ways(n(12), s('÷'), n(3), s('×'), n(2), s('='), n(8, { missing: true })) === 1);
  check('a total that dips below zero on the way is still no example', ways(n(2), s('-'), n(3), s('×'), n(1), s('+'), n(5), s('='), n(4, { missing: true })) === 0);
  check('both sides are worked out before they are compared: 3 × 4 > 2 × 5', ways(n(3), s('×'), n(4), s('>', { missing: true }), n(2), s('×'), n(5)) === 1);
  const whichSign = example(n(6), s('×', { missing: true }), n(3), s('='), n(18));
  check('a missing sign of an example that multiplies offers all four', values(whichSign).join('') === '+-×÷'
    && tap(whichSign, {}, 'sign_+').type === 'wrong' && tap(whichSign, {}, 'sign_×').type === 'place');
  check('a missing sign of a sum still offers + and − alone', values(operation).join('') === '+-');
  check('2 ? 2 = 4 with times in it takes + and × alike', rules.countMathEquationCompletions(example(n(2), s('×', { missing: true }), n(2), s('='), n(4))) === 2);

  // Numbers past ninety-nine.
  const hundreds = example(n(348), s('+'), n(125), s('='), n(473, { missing: true }));
  check('348 + 125 = ?: the wrong cards are a ten out, as a slip in carrying is', numbers(hundreds).join() === '463,473,483', numbers(hundreds).join());
  check('a number is written in up to six digits: the fourth grade counts to a million', rules.mathNumberGlyphs(396425).join() === '3,9,6,4,2,5'
    && example(n(1234567), s('='), n(1234567, { missing: true })).terms[0].value === rules.MATH_EQUATION_NUMBER_MAX && rules.MATH_EQUATION_NUMBER_MAX === 999999);
  check('an example has room for fifteen rows: 4 × (3 + 5) = 4 × 3 + 4 × 5', rules.MATH_EQUATION_TERMS_MAX === 15);
  const thousands = example(n(2500), s('+'), n(3750), s('='), n(6250, { missing: true }));
  check('2500 + 3750 = ?: a hundred out, then a ten', numbers(thousands).includes(6250) && numbers(thousands).length === 3 && numbers(thousands).every((value) => value <= 9999), numbers(thousands).join());
  check('the small sums keep the numbers next to the answer', numbers(example(n(8), s('+'), n(5), s('='), n(13, { missing: true }))).join() === '12,13,14');
  const column = rules.normalizeMathEquationConfig({ terms: [n(44294), s('-'), n(27499), s('='), n(16795, { missing: true })], choice_count: 4 });
  check('44 294 − 27 499 = ?: 16 795, and the wrong cards a ten or a hundred out, as a slip in a column is',
    numbers(column).length === 4 && numbers(column).includes(16795)
      && numbers(column).filter((value) => value !== 16795).every((value) => [10, 100, 1000, 10000].includes(Math.abs(value - 16795))), numbers(column).join());
  check('past twenty thousand a slip may be a thousand or ten thousand out too', (() => {
    const far = rules.normalizeMathEquationConfig({ terms: [n(396425), s('+'), n(1), s('='), n(396426, { missing: true })], wrong_answers: '', choice_count: 4 });
    return numbers(far).includes(396426) && numbers(far).every((value) => value <= rules.MATH_EQUATION_NUMBER_MAX);
  })());
  check('the column takes a six-digit sum', ways(n(396425), s('+'), n(408767), s('='), n(805192, { missing: true })) === 1
    && ways(n(396425), s('+'), n(408767), s('='), n(805182, { missing: true })) === 0);

  // Brackets: worked out first, as at school.
  check('brackets are read from ( ) and [ ], or the words', ['(', '[', 'open bracket', 'left_bracket'].every((sign) => example(s(sign), n(1), s(')'), s('='), n(1, { missing: true })).terms[0].value === '(')
    && [')', ']', 'close bracket'].every((sign) => example(s('('), n(1), s(sign), s('='), n(1, { missing: true })).terms[2].value === ')'));
  const bracket = rules.normalizeMathEquationConfig({ terms: [n(4), s('×'), s('('), n(3), s('+'), n(5), s(')'), s('='), n(32, { missing: true })] });
  check('4 × (3 + 5) = ?: 32, the brackets first', tap(bracket, {}, 'number_32').type === 'place' && rules.countMathEquationCompletions(bracket) === 1);
  check('and the first wrong card is 17, the brackets left out (4 × 3 + 5)', numbers(bracket).includes(17) && tap(bracket, {}, 'number_17').type === 'wrong', numbers(bracket).join());
  check('without brackets × still comes first: 4 × 3 + 5 is 17', ways(n(4), s('×'), n(3), s('+'), n(5), s('='), n(17, { missing: true })) === 1);
  const distributive = (missing) => [n(4), s('×'), s('('), n(3), s('+'), n(5), s(')'), s('='), n(4), s('×'), n(3), s('+'), n(4), s('×'), n(5, missing ? { missing: true } : {})];
  check('4 × (3 + 5) = 4 × 3 + 4 × 5 is true, and fifteen rows', distributive(true).length === 15 && ways(...distributive(true)) === 1);
  check('(2 × 3) × 8 = 2 × (3 × 8): the brackets move, the product stays', ways(s('('), n(2), s('×'), n(3), s(')'), s('×'), n(8), s('='), n(2), s('×'), s('('), n(3), s('×'), n(8, { missing: true }), s(')')) === 1);
  const sameAnyway = rules.normalizeMathEquationConfig({ terms: [s('('), n(2), s('×'), n(3), s(')'), s('×'), n(8), s('='), n(48, { missing: true })] });
  check('brackets that change nothing offer no slip of their own: 48 is never a wrong card', numbers(sameAnyway).filter((value) => value === 48).length === 1
    && rules.countMathEquationCompletions(sameAnyway) === 1);
  check('10 − (3 + 5) is 2; a bracket below zero is no example: (3 − 5) + 4', ways(n(10), s('-'), s('('), n(3), s('+'), n(5), s(')'), s('='), n(2, { missing: true })) === 1
    && ways(s('('), n(3), s('-'), n(5), s(')'), s('+'), n(4), s('='), n(2, { missing: true })) === 0);
  check('brackets inside brackets: 2 × ((1 + 2) × 3) is 18', ways(n(2), s('×'), s('('), s('('), n(1), s('+'), n(2), s(')'), s('×'), n(3), s(')'), s('='), n(18, { missing: true })) === 1);
  check('a bracket left open, closed twice or round the comparison is no example',
    ways(n(4), s('×'), s('('), n(3), s('+'), n(5), s('='), n(32, { missing: true })) === 0
      && ways(n(4), s('×'), n(3), s(')'), s('='), n(12, { missing: true })) === 0
      && ways(s('('), n(2), s('='), n(2, { missing: true }), s(')')) === 0
      && ways(s('('), s(')'), s('='), n(0, { missing: true })) === 0);
  check('a bracket is never a place to fill', example(n(4), s('×'), s('(', { missing: true }), n(3), s('+'), n(5), s(')'), s('='), n(32)).terms[2].missing === false);
  const signInBracket = example(n(4), s('×'), s('('), n(3), s('+', { missing: true }), n(5), s(')'), s('='), n(32));
  check('a sign missing inside a bracket offers all four, and only + is right', values(signInBracket).join('') === '+-×÷'
    && tap(signInBracket, {}, 'sign_+').type === 'place' && tap(signInBracket, {}, 'sign_×').type === 'wrong');
  check('the shape of an example is read apart from its numbers', rules.isMathExampleShape(example(...distributive(true)).terms)
    && rules.isMathExampleShape(example(n(2), s('-'), n(5), s('='), n(0)).terms)
    && !rules.isMathExampleShape(example(n(4), s('×'), s('('), n(3), s('='), n(12)).terms)
    && !rules.isMathExampleShape(example(n(4), s('+'), s('='), n(12)).terms)
    && !rules.isMathExampleShape(example(n(4), s('<'), n(5), s('<'), n(6)).terms));

  // Glyphs, pieces and the layout.
  check('a number is written digit by digit', rules.mathNumberGlyphs(15).join() === '1,5' && rules.mathNumberGlyphs(0).join() === '0');
  const within = (box) => box.left >= -1e-9 && box.top >= -1e-9 && box.left + box.width <= 1 + 1e-9 && box.top + box.height <= 1 + 1e-9;
  const pieces15 = rules.mathEquationPieces({ kind: 'number', value: 15 }, rules.mathEquationItemUnits({ kind: 'number', value: 15 }));
  check('15 is two digit pictures, side by side, filling its box', pieces15.length === 2 && pieces15.map((p) => p.glyph).join() === '1,5'
    && pieces15.every((p) => within(p.box)) && Math.abs(pieces15[0].box.left) < 1e-9 && Math.abs(pieces15[1].box.left + pieces15[1].box.width - 1) < 1e-9);
  const centred3 = rules.mathEquationPieces({ kind: 'number', value: 3 }, 1.6)[0].box;
  check('a one-digit card in a two-digit place sits in the middle', Math.abs(centred3.left - (1 - centred3.width) / 2) < 1e-9);

  // A long number in groups of three: 44 294, 396 425; four digits together.
  const E = rules.MATH_EQUATION_LAYOUT;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  check('four digits share their width evenly, as before', near(rules.mathDigitsUnits(4), 4 * E.digit)
    && rules.mathDigitSpans(4).every((span, i) => near(span.left, i / 4) && near(span.width, 1 / 4)));
  const between = (spans, i) => spans[i + 1].left - (spans[i].left + spans[i].width);
  const five = rules.mathDigitSpans(5);
  check('five digits: a thin space after the thousands', near(rules.mathDigitsUnits(5), 5 * E.digit + E.groupGap)
    && near(between(five, 0), 0) && between(five, 1) > 0 && near(between(five, 2), 0) && near(five[4].left + five[4].width, 1));
  const six = rules.mathDigitSpans(6);
  check('six digits: three and three', between(six, 2) > 0 && [0, 1, 3, 4].every((i) => near(between(six, i), 0)));
  const seven = rules.mathDigitSpans(7);
  check('a million: 1 000 000, two thin spaces', near(rules.mathDigitsUnits(7), 7 * E.digit + 2 * E.groupGap) && between(seven, 0) > 0 && between(seven, 3) > 0);
  const bigItem = { kind: 'number', value: 44294 };
  const pieces44 = rules.mathEquationPieces(bigItem, rules.mathEquationItemUnits(bigItem));
  check('44 294 is drawn as five digits with the space after 44, filling its box', pieces44.map((p) => p.glyph).join('') === '44294'
    && pieces44.every((p) => within(p.box)) && near(pieces44[0].box.left, 0) && near(pieces44[4].box.left + pieces44[4].box.width, 1)
    && pieces44[2].box.left - (pieces44[1].box.left + pieces44[1].box.width) > 0.05);
  const typed = rules.mathEquationPieces({ kind: 'number', value: 1679 }, rules.mathDigitsUnits(5));
  check('four digits typed into a five-digit place stay together, in its middle', typed.length === 4
    && near(between(typed.map((p) => p.box), 0), 0) && near(typed[0].box.left, 1 - (typed[3].box.left + typed[3].box.width)));
  check('a number as text: 44 294 and 396 425 with the thin no-break space, 2974 as it is', rules.formatMathNumber(44294) === '44 294'
    && rules.formatMathNumber(396425) === '396 425' && rules.formatMathNumber(2974) === '2974' && rules.formatMathNumber(1000000) === '1 000 000'
    && rules.MATH_NUMBER_SPACE === ' ');
  const bracketPiece = rules.mathEquationPieces({ kind: 'sign', value: '(' }, rules.mathEquationItemUnits({ kind: 'sign', value: '(' }));
  check('a bracket is narrow and as tall as the row', near(rules.mathEquationItemUnits({ kind: 'sign', value: ')' }), E.bracket) && E.bracket < E.sign
    && bracketPiece.length === 1 && bracketPiece[0].glyph === '(' && near(bracketPiece[0].box.height, E.bracketHeight) && within(bracketPiece[0].box));
  check('inside a bracket the places stand closer: 4 × (3 + 5)', rules.mathEquationGaps(bracket.terms).join() === [E.gap, E.gap, E.bracketGap, E.gap, E.gap, E.bracketGap, E.gap, E.gap].join());
  const sevenItem = { kind: 'number', value: 7, image: url('cow') };
  const small = rules.MATH_EQUATION_LAYOUT.pictureSmall;
  const sevenCows = rules.mathEquationPieces(sevenItem, rules.mathEquationItemUnits(sevenItem, small), small);
  check('seven cows are seven pictures in the box, three over four', sevenCows.length === 7
    && sevenCows.every((p) => p.image === url('cow') && p.glyph === null && within(p.box))
    && sevenCows.filter((p) => p.box.top < 0.5).length === 3);
  check('up to three copies anywhere in a game: big, in one row', rules.mathEquationPictureCell(cows) === rules.MATH_EQUATION_LAYOUT.pictureLarge);
  check('more than three anywhere: every copy small', rules.mathEquationPictureCell(asPictures) === small);
  const sameSize = asPictures.cards.map((c) => rules.mathEquationPieces(c, 2, small).map((p) => p.box.height)).flat();
  check('every copy in a game is the same size, so a count never looks like a size', sameSize.every((h) => Math.abs(h - sameSize[0]) < 1e-9));
  const onePiece = rules.mathEquationPieces({ kind: 'number', value: 1, image: url('cow') }, 0.9)[0].box;
  check('one big copy is its cell less the gap', Math.abs(onePiece.height - rules.MATH_EQUATION_LAYOUT.pictureLarge * (1 - rules.PICTURE_COPIES_GAP)) < 1e-9);
  const sign = rules.mathEquationPieces({ kind: 'sign', value: '<' }, 1.6);
  check('a sign is centred in its box, a little lower than a digit', sign.length === 1 && sign[0].glyph === '<' && within(sign[0].box) && sign[0].box.height < 1);
  check('an empty place shows a "?"', rules.mathEquationPieces({ kind: 'blank' }, 0.8)[0].glyph === '?');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left)
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top);
  const inStage = (rect, w, h, insets = {}) => rect.left >= (insets.left || 0) - 1e-6 && rect.top >= (insets.top || 0) - 1e-6
    && rect.left + rect.width <= w - (insets.right || 0) + 1e-6 && rect.top + rect.height <= h - (insets.bottom || 0) + 1e-6;
  const stages = [[844, 322, { top: 68 }], [1250, 750, {}], [390, 700, {}], [1024, 768, {}], [667, 300, { top: 60 }]];
  const fifteen = rules.normalizeMathEquationConfig({ terms: distributive(true), choice_count: 4 });
  const configs = [plus, greater, compare, two, mixed, cows, big, asPictures, times, divide, whichSign, hundreds, thousands, column, bracket, fifteen, signInBracket];
  let whole = true;
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutMathEquation(w, h, config, insets);
    const ok = layout
      && inStage(layout.panel, w, h, insets) && inStage(layout.tray, w, h, insets)
      && !overlap(layout.panel, layout.tray)
      && layout.terms.every((rect) => inStage(rect, w, h, insets) && rect.left >= layout.panel.left - 1e-6 && rect.left + rect.width <= layout.panel.left + layout.panel.width + 1e-6)
      && layout.cards.every((rect) => inStage(rect, w, h, insets))
      && layout.cards.length === config.cards.length
      && layout.contents.every((rect, i) => rect.width > 0 && rect.height > 0 && overlap(rect, layout.cards[i]));
    if (!ok) {
      whole = false;
      console.log(`    ${w}x${h} config ${index}: ${JSON.stringify(layout && { panel: layout.panel, tray: layout.tray })}`);
    }
  }));
  check('on every stage: the example and the cards are inside, apart, and every card has its place', whole);

  const phone = rules.layoutMathEquation(844, 322, plus, { top: 68 });
  check('the cards are a little smaller than the example', phone.contents[0].height < phone.row && phone.contents[0].height >= phone.row * 0.5);
  check('the example and the cards keep a gap', phone.tray.top - (phone.panel.top + phone.panel.height) >= 16 - 1e-6);
  const blank = phone.terms.find((rect) => rect.id === 'term_3');
  check('an empty place is as wide as the widest card', Math.abs(blank.units - phone.contentUnits) < 1e-9);
  const desk = rules.layoutMathEquation(2400, 1400, plus);
  check('the row stops growing on a big screen', desk.row === rules.MATH_EQUATION_LAYOUT.maxRow);
  const sideways = { top: 56, left: 59, right: 59, bottom: 21 };
  const longRow = rules.layoutMathEquation(852, 393, fifteen, sideways);
  const columnRow = rules.layoutMathEquation(852, 393, column, sideways);
  check('on a phone on its side fifteen rows still read: a digit 30 px high or more', longRow.row >= 30, String(longRow.row));
  check('and five-digit numbers bigger still', columnRow.row >= 40, String(columnRow.row));
  const termsOf = rules.layoutMathEquation(852, 393, bracket, sideways).terms;
  check('the places follow one another with the gaps between them', termsOf.every((rect, i) => i === 0
    || near(rect.left - (termsOf[i - 1].left + termsOf[i - 1].width), rules.mathEquationGaps(bracket.terms)[i - 1] * rect.height)));
  check('nothing to draw, nothing laid out', rules.layoutMathEquation(0, 0, plus) === null);

  const t = rules.GAME_TIMINGS.mathEquation;
  check('math_equation has its timings', t.flyMs > 0 && t.wrongFeedbackMs > 0 && t.successSettleMs > 0 && t.livesOutDelayMs > 0
    && rules.GAME_TIMINGS_BY_KIND['math-equation'] === t);
}

section('colour themes');

{
  const names = rules.THEME_NAMES;
  const palettes = rules.THEME_PALETTES;
  const keys = Object.keys(palettes.dark).sort().join(',');

  check('four themes, dark first', names.join(',') === 'dark,light,calm,contrast' && rules.DEFAULT_THEME === 'dark');
  check('every theme names the same colours', names.every((name) => Object.keys(palettes[name]).sort().join(',') === keys));
  check('every colour but the shadow and the overlay is #rrggbb', names.every((name) => Object.entries(palettes[name])
    .every(([key, value]) => (key === 'shadow' || key === 'overlay' ? /^rgba\(/.test(value) : /^#[0-9a-f]{6}$/.test(value)))));

  check('a retired name becomes one of the themes there are', rules.normalizeThemeName('darkblue') === 'dark'
    && rules.normalizeThemeName('violet') === 'dark' && rules.normalizeThemeName('accessibility') === 'contrast');
  check('a kept name stays', names.every((name) => rules.normalizeThemeName(name) === name));
  check('anything else is the default', rules.normalizeThemeName('sepia') === 'dark' && rules.normalizeThemeName(null) === 'dark'
    && rules.normalizeThemeName('toString') === 'dark');

  check('contrast is measured as WCAG does', Math.abs(rules.contrastRatio('#000000', '#ffffff') - 21) < 1e-9
    && rules.contrastRatio('#777777', '#777777') === 1);

  // What is read against what. Text needs 4.5 (WCAG AA); the high-contrast theme
  // promises 7 (AAA). A placeholder is a hint, not content: 3 is enough for it.
  const accents = ['primary', 'success', 'warning', 'danger', 'violet'];
  const upper = (word) => word[0].toUpperCase() + word.slice(1);
  const pairs = [
    ['text', 'background'], ['text', 'surface'], ['text', 'surfaceSoft'],
    ['textSecondary', 'background'], ['textSecondary', 'surface'], ['textSecondary', 'surfaceSoft'],
    ['muted', 'background'], ['muted', 'surface'], ['muted', 'surfaceSoft'],
    ...accents.flatMap((accent) => [
      ['on' + upper(accent), accent],
      [accent + 'Text', 'background'], [accent + 'Text', 'surface'], [accent + 'Text', accent + 'Soft'],
      ['text', accent + 'Soft'],
    ]),
  ];
  names.forEach((name) => {
    const palette = palettes[name];
    const floor = name === 'contrast' ? 7 : 4.5;
    const weak = pairs
      .map(([front, back]) => [front, back, rules.contrastRatio(palette[front], palette[back])])
      .filter(([, , ratio]) => ratio < floor);
    check(name + ': every text colour is readable on what it lies on', weak.length === 0,
      weak.map(([front, back, ratio]) => front + ' on ' + back + ' ' + ratio.toFixed(2)).join(', '));
    check(name + ': a placeholder can be made out', rules.contrastRatio(palette.placeholder, palette.surfaceSoft) >= 3
      && rules.contrastRatio(palette.placeholder, palette.surface) >= 3);
  });

  // Calm is calm by measure: nothing pure, and no accent as saturated as the light theme's.
  const saturation = (hex) => {
    const value = parseInt(hex.slice(1), 16);
    const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => channel / 255);
    const max = Math.max(...channels);
    const min = Math.min(...channels);
    return max === min ? 0 : (max - min) / (1 - Math.abs(max + min - 1));
  };
  check('calm has no pure black and no pure white', !Object.values(palettes.calm).includes('#000000')
    && !Object.values(palettes.calm).includes('#ffffff'));
  check('every accent of calm is far less saturated than in the light theme', accents.every((accent) => saturation(palettes.calm[accent]) < saturation(palettes.light[accent]) - 0.2));
  check('dark is not black on white: no pure black, no pure white', !Object.values(palettes.dark).includes('#000000')
    && !Object.values(palettes.dark).includes('#ffffff'));
  check('in every theme but high contrast a card differs from the page', ['dark', 'light', 'calm'].every((name) => palettes[name].surface !== palettes[name].background));
}

section('the hint of how a game is played shows the gesture, never the answer');

{
  const kindsWithGesture = Object.keys(rules.GAME_GESTURES).sort().join();
  check('every playable kind has its gesture', kindsWithGesture === Object.keys(rules.GAME_TIMINGS_BY_KIND).sort().join());
  check('a game played only by carrying is shown carried', rules.GAME_GESTURES['shadow-match'] === 'drag');
  check('a game played either way is shown carried too', rules.GAME_GESTURES['drag-drop-match'] === 'drag' && rules.GAME_GESTURES['sort-bins'] === 'drag');
  check('a game of cards to tap is picked, with no hand', rules.GAME_GESTURES['answer-choice'] === 'pick' && rules.GAME_GESTURES['memory-cards'] === 'pick'
    && rules.gestureHintOf('answer-choice') === null && rules.gestureHintOf('memory-cards') === null);
  check('pictures put in order are tapped, not carried, and the hand shows it', rules.GAME_GESTURES.images_order === 'tap' && rules.gestureHintOf('images_order') === 'tap');
  check('a thing tapped into its place is shown tapped', ['word-build', 'sentence-build', 'math-equation', 'money-pay', 'svg-assemble', 'word-sort'].every((kind) => rules.gestureHintOf(kind) === 'tap'));
  check('a game carried is shown carried', rules.gestureHintOf('shadow-match') === 'drag' && rules.gestureHintOf('sort-bins') === 'drag');
  check('no answer game gets a hand', ['answer-choice', 'select-option', 'text-choice', 'true-false', 'pattern-next', 'sound-match', 'count-pick', 'catch-correct'].every((kind) => rules.gestureHintOf(kind) === null));

  check('a few things are all visited, in order', rules.gestureHintTapStops(3).join() === '0,1,2');
  check('nothing to tap, nothing to visit', rules.gestureHintTapStops(0).length === 0);
  const many = 12;
  const first = rules.gestureHintTapStops(many, 0);
  check('of many things only some are visited at a time', first.length === rules.GESTURE_HINT.tapStops && new Set(first).size === first.length);
  const seen = new Set();
  for (let round = 0; round < many; round += 1) rules.gestureHintTapStops(many, round).forEach((index) => seen.add(index));
  check('but every one of them in the end', seen.size === many);
  check('and none outside the list', [...seen].every((index) => index >= 0 && index < many));

  const end = rules.gestureHintDragEnd({ x: 0, y: 100 }, { x: 200, y: 0 });
  check('the carrying hand stops short of where things go', end.x > 0 && end.x < 200 && end.y < 100 && end.y > 0);
  check('by the same share both ways', Math.abs(end.x / 200 - rules.GESTURE_HINT.dragReach) < 1e-9 && Math.abs((100 - end.y) / 100 - rules.GESTURE_HINT.dragReach) < 1e-9);
}

section('written words: every letter has its colour');

{
  const tone = rules.letterToneIndex;
  const all = Object.values(rules.LETTER_ALPHABETS).join('');
  check('three alphabets: 33 Georgian letters, 33 Russian, 26 English', rules.LETTER_ALPHABETS.ka.length === 33 && rules.LETTER_ALPHABETS.ru.length === 33 && rules.LETTER_ALPHABETS.en.length === 26);
  check('every letter of every alphabet has a tone', [...all].every((char) => Number.isInteger(tone(char)) && tone(char) >= 0 && tone(char) < rules.LETTER_TONE_COUNT));
  check('neighbours in an alphabet never share one', Object.values(rules.LETTER_ALPHABETS).every((alphabet) => [...alphabet].every((char, index) => index === 0 || tone(char) !== tone(alphabet[index - 1]))));
  check('and every tone of the palette is used by each alphabet', Object.values(rules.LETTER_ALPHABETS).every((alphabet) => new Set([...alphabet].map(tone)).size === rules.LETTER_TONE_COUNT));
  check('a capital has its small letter\'s tone', tone('Ж') === tone('ж') && tone('Q') === tone('q'));
  check('a digit keeps its own, as in a math example', tone('3') === 3 && tone('0') === 0);
  check('a space, a comma and a sign have none', tone(' ') === null && tone(',') === null && tone('?') === null && tone('') === null);

  check('a wide letter takes more room than a narrow one', rules.textLineAdvance('ლ') > rules.textLineAdvance('ი') && rules.textLineAdvance('m') > rules.textLineAdvance('i'));
  check('a longer line is wider', rules.textLineUnits('დათვი და მგელი') > rules.textLineUnits('დათვი'));
  check('a line\'s box holds its letters and the outline', Math.abs(rules.textLineUnits('ა') * rules.TEXT_ART.lineHeight - (rules.textLineAdvance('ა') + 2 * rules.TEXT_ART.pad)) < 1e-9);

  const lines = rules.breakTextLines;
  {
    // Of every way to break it in two, the one whose longer line is shortest.
    const words = 'რომელი ცხოველი იძინებს მთელი ზამთარი?'.split(' ');
    const longest = (parts) => Math.max(...parts.map((part) => rules.textLineAdvance(part)));
    const ways = words.slice(1).map((_, at) => [words.slice(0, at + 1).join(' '), words.slice(at + 1).join(' ')]);
    const broken = lines(words.join(' '), 2);
    check('a text is broken at its spaces, as evenly as it goes', broken.length === 2 && ways.every((way) => longest(broken) <= longest(way) + 1e-9), broken.join('|'));
  }
  check('never into more lines than it has words', lines('დათვი', 3).join('|') === 'დათვი' && lines('Кто спит', 3).length === 2);
  check('and no word is lost or split', lines('one two three four five six seven', 3).join(' ') === 'one two three four five six seven' && lines('  two   spaces ', 1).join('|') === 'two spaces');
  check('nothing to write is no line', lines('   ', 2).length === 0);
}

section('text_choice: a question to read and answers in words');

{
  ['text_choice', 'text_question', 'quiz', 'Text Choice'].forEach((type) => {
    check(`${type} resolves to text-choice`, rules.resolveGameKind(type, {}) === 'text-choice');
  });

  const game = { id: 'g7' };
  const make = (extra = {}) => rules.normalizeTextChoiceConfig(game, {
    question: ' რომელი ცხოველი იძინებს მთელი ზამთარი? ',
    bg_image: 'https://x/bg-forest.webp',
    answers: [
      { id: 'bear', text: 'დათვი', is_correct: true },
      { id: 'wolf', text: 'მგელი', is_correct: false },
      { id: 'fox', text: 'მელა', is_correct: false },
    ],
    ...extra,
  });

  const quiz = make();
  check('the question is kept as written, trimmed', quiz.question === 'რომელი ცხოველი იძინებს მთელი ზამთარი?');
  check('the answers are all there, shuffled or not', quiz.answers.map((a) => a.id).sort().join() === 'bear,fox,wolf');
  check('the right one is known', quiz.correctOptionIds.join() === 'bear');
  check('defaults: lives 3, no timer, the background to preload', quiz.lives === 3 && quiz.time_limit === null && quiz.imageUris.join() === 'https://x/bg-forest.webp');
  check('a picture the question is about is preloaded too', make({ question_image: 'https://x/bear.webp' }).imageUris.includes('https://x/bear.webp'));

  const crowded = make({ answers: [
    { text: 'ერთი' }, { text: 'ორი' }, { text: '' }, { text: 'სამი' }, { text: 'ოთხი' }, { id: 'right', text: 'ხუთი', is_correct: true }, { text: 'ექვსი' },
  ] });
  check('an answer with no text is dropped, and four at most are kept', crowded.answers.length === rules.TEXT_CHOICE_ANSWERS_MAX && crowded.answers.every((a) => a.text !== ''));
  check('the right answer is never the one left out', crowded.correctOptionIds.join() === 'right');

  const tap = rules.resolveTextChoiceTap;
  check('the right answer ends the game', JSON.stringify(tap(quiz, [], [], 'bear')) === '{"type":"right","complete":true}');
  check('a wrong one is wrong', tap(quiz, [], [], 'wolf').type === 'wrong');
  check('once crossed out it takes no more taps', tap(quiz, [], ['wolf'], 'wolf').type === 'ignored');
  check('nor does an answer the game does not have', tap(quiz, [], [], 'nobody').type === 'ignored');

  const several = make({ answers: [
    { id: 'sparrow', text: 'ბეღურა', is_correct: true },
    { id: 'eagle', text: 'არწივი', is_correct: true },
    { id: 'bat', text: 'ღამურა', is_correct: false },
    { id: 'bee', text: 'ფუტკარი', is_correct: false },
  ] });
  check('several right answers: the first leaves the game open', JSON.stringify(tap(several, [], [], 'eagle')) === '{"type":"right","complete":false}');
  check('the last one found ends it', JSON.stringify(tap(several, ['eagle'], ['bat'], 'sparrow')) === '{"type":"right","complete":true}');
  check('one already found takes no more taps', tap(several, ['eagle'], [], 'eagle').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  const configs = [
    quiz,
    several,
    make({ question_image: 'https://x/bear.webp' }),
    make({ question: '', question_image: 'https://x/bear.webp' }),
    make({ question: '' }),
    make({ question: 'The whale is a fish.', answers: [{ text: 'True' }, { text: 'False', is_correct: true }] }),
    make({ question: 'Какое животное кормит своих детёнышей молоком и живёт в море?', answers: [{ text: 'синий кит', is_correct: true }, { text: 'белая акула' }, { text: 'морской конёк' }, { text: 'осьминог' }] }),
    make({ question: 'Что нужно растению, чтобы расти?', answers: [{ text: 'вода, свет и тепло', is_correct: true }, { text: 'только вода' }, { text: 'только темнота' }] }),
  ];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutTextChoice(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const sizes = layout ? layout.cards.flatMap((card) => card.lines.map((line) => line.height)) : [];
    const ok = layout
      && layout.cards.length === config.answers.length
      && layout.cards.every((card) => inside(card, stage) && card.lines.length > 0 && card.lines.every((line) => inside(line, card)))
      && layout.cards.every((card, i) => layout.cards.every((other, j) => i === j || !overlap(card, other)))
      && sizes.every((size) => Math.abs(size - sizes[0]) < 1e-6)
      && (!layout.panel || (inside(layout.panel, stage) && layout.cards.every((card) => !overlap(card, layout.panel))))
      && layout.question.every((line) => inside(line, layout.panel))
      && (!layout.picture || (inside(layout.picture, layout.panel) && layout.question.every((line) => !overlap(line, layout.picture))))
      && Boolean(layout.panel) === (config.question !== '' || Boolean(config.questionImage))
      && layout.question.map((line) => line.text).join(' ') === config.question
      && layout.cards.every((card, i) => card.id === config.answers[i].id && card.lines.map((line) => line.text).join(' ') === config.answers[i].text);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the question and the answers are whole, apart, inside the safe area, the answers at one size', whole, detail);

  const phone = rules.layoutTextChoice(852, 393, quiz, { top: 56 });
  check('a line is drawn in a box as wide as its letters ask', phone.cards.every((card) => card.lines.every((line) => line.width <= rules.textLineUnits(line.text) * line.height + 1e-6)));
  check('no answers, no game', rules.layoutTextChoice(852, 393, make({ answers: [] }), {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.textChoice.wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['text-choice'] === rules.GAME_TIMINGS.textChoice && rules.GAME_GESTURES['text-choice'] === 'pick');
}

section('letters drawn in code: outlines, not pictures');

{
  const sets = rules.LETTER_SETS;
  const letters = [...Object.values(sets).join('')];
  const tone = { light: '#ffa3a3', deep: '#f43f5e', outline: '#8f1239' };

  check('the alphabets drawn are the ones written with: the same letters in the same order', sets.ka === rules.LETTER_ALPHABETS.ka && sets.ruLower === rules.LETTER_ALPHABETS.ru && sets.enLower === rules.LETTER_ALPHABETS.en);
  check('Russian and English have their capitals, letter for letter', sets.ru.toLowerCase() === sets.ruLower && sets.en.toLowerCase() === sets.enLower);
  check('every letter has an outline with ink in it', letters.every((char) => { const shape = rules.glyphShape(char); return shape && shape.path.length > 20 && shape.box.width > 0 && shape.box.height > 0 && shape.advance > 0; }));
  check('and so has every digit and the marks of a sentence', [...'0123456789.,!?:;-–«»()+−×÷=<>'].every((char) => rules.glyphShape(char) !== null));
  check('a character we have no outline of says so, as does a name of Object', rules.glyphShape('字') === null && rules.glyphShape('constructor') === null && rules.glyphShape('') === null);

  const arts = letters.map((char) => rules.letterArt(char));
  check('every letter can be drawn on a card', arts.every(Boolean));
  check('what is drawn is a square, as a picture of the library is', arts.every((art) => Math.abs(art.view.width - art.view.height) < 1e-6 && Math.abs(art.box.width - art.box.height) < 1e-6));
  check('the ink and its outline are inside it', arts.every((art) => {
    const ring = art.outline / 2;
    return art.ink.x - ring >= art.view.x - 1e-6 && art.ink.y - ring >= art.view.y - 1e-6
      && art.ink.x + art.ink.width + ring <= art.view.x + art.view.width + 1e-6
      && art.ink.y + art.ink.height + ring <= art.view.y + art.view.height + 1e-6;
  }));
  check('a letter is light: a thin outline, no thickness under it (owner, 2026-10-25, look C)', arts.every((art) => art.outline < art.box.width * 0.05)
    && rules.TEXT_ART_LOOK.outline < 0.06 && !('depth' in arts[0]));
  check('the letters of one alphabet are drawn at one scale: "ა" stays smaller than "ქ"', Object.keys(sets).every((name) => new Set([...sets[name]].map((char) => Math.round(rules.letterArt(char).view.width))).size === 1)
    && rules.letterArt('ა').ink.height < rules.letterArt('ქ').ink.height * 0.75);
  check('and on one line: a letter with a tail hangs under it', rules.letterArt('ა').box.y === rules.letterArt('ქ').box.y && rules.letterArt('р').box.y === rules.letterArt('а').box.y);
  check('each stands in the middle of its square from left to right', arts.every((art) => Math.abs((art.ink.x + art.ink.width / 2) - (art.box.x + art.box.width / 2)) < 1e-6));
  check('a digit, a sign and a letter of another alphabet are not letters to draw', rules.letterArt('3') === null && rules.letterArt('?') === null && rules.letterArt('ß') === null && rules.letterArt('') === null);
  check('a capital and its small letter are two drawings', rules.letterArt('Б').path !== rules.letterArt('б').path && rules.letterSetOf('Б') === 'ru' && rules.letterSetOf('б') === 'ruLower' && rules.letterSetOf('ბ') === 'ka');

  const svg = rules.letterSvg('ჭ', tone);
  check('a letter is an SVG document in its colours', svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && svg.endsWith('</svg>') && svg.includes(tone.light) && svg.includes(tone.deep) && svg.includes(tone.outline) && svg.includes(rules.letterArt('ჭ').path));
  const uri = rules.letterPictureUri('ჭ', tone);
  check('and the address of a picture that is fetched from nowhere', uri.startsWith(rules.LETTER_PICTURE_PREFIX) && decodeURIComponent(uri.slice(rules.LETTER_PICTURE_PREFIX.length)) === svg);
  check('safe inside a quoted attribute, a CSS url() and another SVG', letters.every((char) => !/["'()<>\s&]/.test(rules.letterPictureUri(char, tone))));
  check('the players take it for a picture, not for a word', rules.isImageReference(uri) && !rules.isImageReference('ჭ'));
  check('with a size of its own, for a canvas that asks the picture how big it is', svg.includes(`width="${rules.LETTER_PICTURE_PX}" height="${rules.LETTER_PICTURE_PX}"`) && rules.LETTER_PICTURE_PX >= 256);
  check('what is not a letter has no address', rules.letterPictureUri('7', tone) === null && rules.letterSvg(' ', tone) === null);
  check('a letter weighs little as an address', letters.every((char) => rules.letterPictureUri(char, tone).length < 3200), String(Math.max(...letters.map((char) => rules.letterPictureUri(char, tone).length))));

  const line = rules.layoutTextLine('და 5 კატა?');
  check('a line of writing is laid out a character at a time, left to right', line.glyphs.length === 10 && line.glyphs.every((glyph, index) => index === 0 || Math.abs(glyph.x - (line.glyphs[index - 1].x + line.glyphs[index - 1].advance)) < 1e-9));
  check('as wide as the players are told it is', Math.abs(line.width - rules.textLineAdvance('და 5 კატა?')) < 1e-9);
  check('a space has room and no ink; a letter, a digit and a mark have both', line.glyphs[2].path === null && line.glyphs[2].advance > 0.1 && Boolean(line.glyphs[0].path && line.glyphs[3].path && line.glyphs[9].path));
  check('a character we cannot draw still takes its room', rules.layoutTextLine('字').glyphs[0].path === null && rules.layoutTextLine('字').width > 0.5);
}

section('math_input: an example whose answer is typed');

{
  ['math_input', 'number_input', 'type_answer', 'Math Input'].forEach((type) => {
    check(`${type} resolves to math-input`, rules.resolveGameKind(type, {}) === 'math-input');
  });
  check('a math example with cards is still its own game', rules.resolveGameKind('math_equation', {}) === 'math-equation');

  const n = (value, extra = {}) => ({ type: 'number', value, ...extra });
  const s = (value, extra = {}) => ({ type: 'sign', value, ...extra });
  const make = (terms, extra = {}) => rules.normalizeMathInputConfig({ terms, ...extra });

  // 7 × 8 = ?
  const times = make([n(7), s('×'), n(8), s('='), n(56, { missing: true })], { bg_image: 'https://x/bg-classroom.webp' });
  check('the terms are read as a math example\'s', times.terms.map((term) => `${term.kind}:${term.value}`).join(' ') === 'number:7 sign:× number:8 sign:= number:56');
  check('the place to fill is the number marked', times.blankId === 'term_5' && times.terms.filter((term) => term.missing).length === 1);
  check('defaults: lives 3, no timer, the background to preload', times.lives === 3 && times.time_limit === null && times.imageUris.join() === 'https://x/bg-classroom.webp');
  check('with none marked the last number is typed', make([n(2), s('+'), n(2), s('='), n(4)]).blankId === 'term_5');
  check('a sign is never typed: one marked missing just stands there', make([n(6), s('×', { missing: true }), n(3), s('='), n(18)]).terms[1].missing === false
    && make([n(6), s('×', { missing: true }), n(3), s('='), n(18)]).blankId === 'term_5');
  check('of two numbers marked only the first is typed', make([n(2, { missing: true }), s('+'), n(3, { missing: true }), s('='), n(5)]).blankId === 'term_1');
  const cows = make([n(3, { image: 'https://x/cow.webp' }), s('+'), n(2, { image: 'https://x/cow.webp' }), s('='), n(5, { missing: true, image: 'https://x/cow.webp' })]);
  check('numbers may stand as pictures, the answer is typed in digits', cows.terms[0].image === 'https://x/cow.webp' && cows.terms[4].image === null && cows.imageUris.join() === 'https://x/cow.webp');

  check('the place has room for two digits at least, so 8 is not told by its width', make([n(5), s('+'), n(3), s('='), n(8, { missing: true })]).maxDigits === 2);
  check('and for as many as the longest number of the example', times.maxDigits === 2
    && make([n(348), s('+'), n(125), s('='), n(473, { missing: true })]).maxDigits === 3
    && make([n(50), s('+'), n(50), s('='), n(100, { missing: true })]).maxDigits === 3
    && make([n(2500), s('+'), n(3750), s('='), n(6250, { missing: true })]).maxDigits === 4);
  const column = make([n(44294), s('-'), n(27499), s('='), n(16795, { missing: true })]);
  const million = make([n(396425), s('+'), n(408767), s('='), n(805192, { missing: true })]);
  check('five digits for 44 294 − 27 499, six for 396 425 + 408 767', column.maxDigits === 5 && million.maxDigits === 6);
  const distributed = make([n(4), s('×'), s('('), n(3), s('+'), n(5), s(')'), s('='), n(4), s('×'), n(3), s('+'), n(4), s('×'), n(5, { missing: true })]);
  const bracketed = make([n(4), s('×'), s('('), n(3), s('+'), n(5), s(')'), s('='), n(32, { missing: true })]);

  const press = rules.pressMathInputKey;
  check('digits are typed one after another', press(press('', '5', 2), '6', 2) === '56');
  check('no more than the place has room for', press('56', '7', 2) === '56' && press('56', '7', 3) === '567');
  check('wiping takes the last digit', press('56', 'erase', 2) === '5' && press('', 'erase', 2) === '');
  check('a lone zero is typed over, so no number starts with one', press('0', '7', 2) === '7' && press('', '0', 2) === '0' && press('0', '0', 2) === '0');
  check('the tick types nothing', press('56', 'enter', 2) === '56');
  check('twelve keys: the ten digits, wiping and the tick', rules.MATH_INPUT_KEYS.length === 12 && new Set(rules.MATH_INPUT_KEYS).size === 12
    && rules.MATH_INPUT_KEYS[5] === 'erase' && rules.MATH_INPUT_KEYS[11] === 'enter');

  const enter = rules.resolveMathInputEntry;
  check('56 makes 7 × 8 = ? true', JSON.stringify(enter(times, '56')) === '{"type":"right","value":56}');
  check('54 does not', JSON.stringify(enter(times, '54')) === '{"type":"wrong","value":54}');
  check('with nothing typed the tick does nothing', enter(times, '').type === 'ignored');
  const greater = make([n(5), s('>'), n(3, { missing: true })]);
  check('5 > ? takes any number under five, as the example with cards does', enter(greater, '0').type === 'right' && enter(greater, '4').type === 'right' && enter(greater, '5').type === 'wrong');
  const factor = make([n(7), s('×'), n(8, { missing: true }), s('='), n(56)]);
  check('a number in the middle is typed the same way', enter(factor, '8').type === 'right' && enter(factor, '7').type === 'wrong');
  check('a division that does not come out whole is wrong, not a crash', enter(make([n(12), s('÷'), n(3, { missing: true }), s('='), n(4)]), '5').type === 'wrong'
    && enter(make([n(12), s('÷'), n(3, { missing: true }), s('='), n(4)]), '0').type === 'wrong');
  check('the order of working is the example\'s: 2 + 3 × 4 = 14', enter(make([n(2), s('+'), n(3), s('×'), n(4), s('='), n(14, { missing: true })]), '14').type === 'right'
    && enter(make([n(2), s('+'), n(3), s('×'), n(4), s('='), n(14, { missing: true })]), '20').type === 'wrong');
  check('16795 is typed into 44 294 − 27 499, and it is right; 16805 is not', enter(column, '16795').type === 'right' && enter(column, '16805').type === 'wrong'
    && ['1', '6', '7', '9', '5', '0'].reduce((entry, key) => press(entry, key, column.maxDigits), '') === '16795');
  check('six digits are typed, and 805 192 is right', enter(million, '805192').type === 'right' && press('80519', '2', million.maxDigits) === '805192' && press('805192', '3', million.maxDigits) === '805192');
  check('brackets first: 4 × (3 + 5) = 32, not 17', enter(bracketed, '32').type === 'right' && enter(bracketed, '17').type === 'wrong');
  check('4 × (3 + 5) = 4 × 3 + 4 × ?: 5', enter(distributed, '5').type === 'right' && enter(distributed, '8').type === 'wrong');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  const configs = [times, greater, factor, cows, make([n(348), s('+'), n(125), s('='), n(473, { missing: true })]), make([n(2500), s('+'), n(3750), s('='), n(6250, { missing: true })]),
    column, million, distributed, bracketed];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutMathInput(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout
      && inside(layout.panel, stage) && inside(layout.pad, stage) && !overlap(layout.panel, layout.pad)
      && layout.terms.length === config.terms.length && layout.terms.every((rect) => inside(rect, layout.panel))
      && layout.keys.length === 12 && layout.keys.every((key, i) => key.key === rules.MATH_INPUT_KEYS[i] && inside(key, layout.pad))
      && layout.keys.every((key, i) => layout.keys.every((other, j) => i === j || !overlap(key, other)))
      && layout.keys.every((key) => Math.abs(key.width - layout.keys[0].width) < 1e-6 && Math.abs(key.height - layout.keys[0].height) < 1e-6);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the example and the keys are whole, apart and inside the safe area', whole, detail);

  const phone = rules.layoutMathInput(852, 393, times, { top: 56, left: 59, right: 59, bottom: 21 });
  check('a phone on its side has two rows of six keys, big enough to hit', new Set(phone.keys.map((key) => Math.round(key.top))).size === 2 && phone.keys[0].height >= rules.MATH_INPUT_LAYOUT.minKey);
  const upright = rules.layoutMathInput(390, 700, times, { top: 60 });
  check('an upright stage has three columns', new Set(upright.keys.map((key) => Math.round(key.left))).size === 3);
  // Read row by row, the digits come in their order and wiping and the tick after them all, on every pad.
  const readOrder = (layout) => layout.keys.slice().sort((x, y) => Math.round(x.top) - Math.round(y.top) || x.left - y.left).map((key) => key.key);
  const square = rules.layoutMathInput(1024, 768, times, {});
  check('wiping never stands among the digits, whichever way the pad is laid out', [phone, upright, square].every((layout) => {
    const order = readOrder(layout);
    const columns = new Set(layout.keys.map((key) => Math.round(key.left))).size;
    const last = order.slice(-columns);
    return order.filter((key) => /\d/.test(key)).join('') === '1234567890'
      && (columns === 6 ? order[5] === 'erase' : last.includes('erase')) && order[11] === 'enter';
  }), JSON.stringify([phone, upright, square].map(readOrder)));
  check('a phone\'s pad: 0 between wiping and the tick', readOrder(upright).slice(-3).join(' ') === 'erase 0 enter');
  const low = rules.layoutMathInput(667, 250, times, { top: 60 });
  check('where there is little height the example gives way and the keys stay hittable', low.keys[0].height >= rules.MATH_INPUT_LAYOUT.minKey - 1 && inside(low.pad, { left: 0, top: 60, width: 667, height: 190 }), JSON.stringify([low.row, low.keys[0].height]));
  const blankRect = phone.terms.find((rect) => rect.id === times.blankId);
  check('the place is as wide as the digits it takes', Math.abs(blankRect.units - times.maxDigits * rules.MATH_EQUATION_LAYOUT.digit) < 1e-9);
  const columnPhone = rules.layoutMathInput(852, 393, column, { top: 56, left: 59, right: 59, bottom: 21 });
  const columnBlank = columnPhone.terms.find((rect) => rect.id === column.blankId);
  check('a five-digit place has room for its thin space', Math.abs(columnBlank.units - rules.mathDigitsUnits(5)) < 1e-9);
  const longPhone = rules.layoutMathInput(852, 393, distributed, { top: 56, left: 59, right: 59, bottom: 21 });
  check('on a phone on its side the long examples still read, the keys still hittable', columnPhone.row >= 28 && longPhone.row >= 28
    && columnPhone.keys[0].height >= rules.MATH_INPUT_LAYOUT.minKey && longPhone.keys[0].height >= rules.MATH_INPUT_LAYOUT.minKey, JSON.stringify([columnPhone.row, longPhone.row]));
  check('no example, no game', rules.layoutMathInput(852, 393, make([]), {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.mathInput.wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['math-input'] === rules.GAME_TIMINGS.mathInput && rules.GAME_GESTURES['math-input'] === 'pick');
}

section('word_build: a word put together from its letters');

{
  ['word_build', 'build_word', 'spell_word', 'Word Build'].forEach((type) => {
    check(`${type} resolves to word-build`, rules.resolveGameKind(type, {}) === 'word-build');
  });
  check('a question in words is still its own game', rules.resolveGameKind('text_choice', {}) === 'text-choice');

  const make = (word, extra = {}) => rules.normalizeWordBuildConfig({ word, ...extra });
  const sorted = (letters) => [...letters].sort().join('');

  const cow = make('ძროხა', { extra_letters: 2, question_image: 'https://x/cow.webp', bg_image: 'https://x/bg-farm.webp' });
  check('the word is read a letter a place', cow.letters.join('') === 'ძროხა');
  check('its tiles are its letters and two that do not belong', cow.tiles.length === 7
    && cow.tiles.filter((tile) => !cow.letters.includes(tile.letter)).length === 2
    && sorted(cow.tiles.filter((tile) => cow.letters.includes(tile.letter)).map((tile) => tile.letter)) === sorted(cow.letters));
  check('the letters that do not belong are of the word\'s own alphabet', cow.tiles.every((tile) => rules.LETTER_ALPHABETS.ka.includes(tile.letter)));
  check('every tile has its own id', new Set(cow.tiles.map((tile) => tile.id)).size === 7);
  check('defaults: lives 3, no timer, the background and the picture to preload', cow.lives === 3 && cow.time_limit === null
    && cow.questionImage === 'https://x/cow.webp' && cow.imageUris.join() === 'https://x/bg-farm.webp,https://x/cow.webp');

  let mixed = true;
  for (let i = 0; i < 60; i += 1) {
    const again = make('სახლი');
    if (again.tiles.map((tile) => tile.letter).join('') === 'სახლი') mixed = false;
  }
  check('the tiles never lie in the word\'s own order', mixed);

  const russian = make('Корова', { extra_letters: 'пс' });
  check('a capital is its small letter', russian.letters.join('') === 'корова');
  check('letters that do not belong can be named', russian.tiles.length === 8 && sorted(russian.tiles.map((tile) => tile.letter)) === sorted([...'корова', 'п', 'с']));
  check('a named letter the word has is not one that does not belong', make('корова', { extra_letters: 'ок' }).tiles.length === 6);
  check('an English word is built from English letters', make('cat', { extra_letters: 3 }).tiles.every((tile) => rules.LETTER_ALPHABETS.en.includes(tile.letter)));
  check('no more than four letters that do not belong', make('cat', { extra_letters: 9 }).tiles.length === 3 + rules.WORD_BUILD_EXTRA_MAX
    && make('cat', { extra_letters: 'bdfghjk' }).tiles.length === 3 + rules.WORD_BUILD_EXTRA_MAX);
  check('what is no letter is left out: a space, a hyphen, a digit', make('ice-cream 2').letters.join('') === 'icecream');
  check('a word past eight letters is cut to eight', make('hippopotamus').letters.length === rules.WORD_BUILD_LETTERS_MAX);
  check('no word, no tiles', make('').letters.length === 0 && make('', { extra_letters: 3 }).tiles.length === 0);

  // მამა: two of each letter, and either goes first.
  const dad = { letters: [...'მამა'], tiles: [{ id: 'a', letter: 'ა' }, { id: 'b', letter: 'მ' }, { id: 'c', letter: 'ა' }, { id: 'd', letter: 'მ' }, { id: 'e', letter: 'ს' }] };
  const tap = rules.resolveWordBuildTap;
  check('the letter that comes next goes to its place', JSON.stringify(tap(dad, [], 'b')) === '{"type":"place","slot":0,"complete":false}');
  check('either tile of that letter is right', tap(dad, [], 'd').type === 'place');
  check('a letter of the word out of its turn is a mistake', JSON.stringify(tap(dad, [], 'a')) === '{"type":"wrong","slot":0}');
  check('so is one that does not belong', tap(dad, ['b'], 'e').type === 'wrong');
  check('a tile in the word already is not tapped again', tap(dad, ['b', 'a'], 'b').type === 'ignored');
  check('the last letter completes the word', JSON.stringify(tap(dad, ['b', 'a', 'd'], 'c')) === '{"type":"place","slot":3,"complete":true}');
  check('a built word takes no more', tap(dad, ['b', 'a', 'd', 'c'], 'e').type === 'ignored');
  check('a tile the game does not have is ignored', tap(dad, [], 'zzz').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  const configs = [cow, russian, make('ია'), make('elephant', { extra_letters: 4, question_image: 'https://x/e.webp' }), make('elephant', { extra_letters: 4 }), make('cat', { question_image: 'https://x/c.webp' })];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutWordBuild(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout
      && inside(layout.panel, stage) && inside(layout.tray, stage) && !overlap(layout.panel, layout.tray)
      && layout.slots.length === config.letters.length && layout.slots.every((rect) => inside(rect, layout.panel))
      && layout.slots.every((rect, i) => layout.slots.every((other, j) => i === j || !overlap(rect, other)))
      && (config.questionImage ? layout.picture && inside(layout.picture, layout.panel) && layout.slots.every((rect) => !overlap(rect, layout.picture)) : layout.picture === null)
      && layout.tiles.length === config.tiles.length && layout.tiles.every((rect) => inside(rect, layout.tray))
      && layout.tiles.every((rect, i) => layout.tiles.every((other, j) => i === j || !overlap(rect, other)))
      && layout.tiles.every((rect) => Math.abs(rect.width - layout.tiles[0].width) < 1e-6 && Math.abs(rect.height - layout.tiles[0].height) < 1e-6);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the word and its tiles are whole, apart and inside the safe area', whole, detail);

  const phone = rules.layoutWordBuild(852, 393, cow, { top: 56, left: 59, right: 59, bottom: 21 });
  check('a phone on its side has the tiles in one row, big enough to hit', new Set(phone.tiles.map((rect) => Math.round(rect.top))).size === 1 && phone.tiles[0].height >= rules.WORD_BUILD_LAYOUT.minTile);
  check('the picture stands at the left of the word', phone.picture.left + phone.picture.width < phone.slots[0].left);
  const long = rules.layoutWordBuild(852, 393, configs[3], { top: 56, left: 59, right: 59, bottom: 21 });
  check('twelve tiles stand in two rows, still big enough to hit', new Set(long.tiles.map((rect) => Math.round(rect.top))).size === 2 && long.tiles[0].height >= rules.WORD_BUILD_LAYOUT.minTile, String(long.tiles[0].height));
  const low = rules.layoutWordBuild(667, 250, configs[3], { top: 60 });
  check('where there is little height the word gives way before the tiles', low.tiles[0].height >= low.slots[0].height * 0.5 && inside(low.tray, { left: 0, top: 60, width: 667, height: 190 }), JSON.stringify([low.slots[0].height, low.tiles[0].height]));
  check('a place and a tile have one shape', Math.abs(phone.slots[0].width / phone.slots[0].height - phone.tiles[0].width / phone.tiles[0].height) < 1e-6);
  check('the box of a letter holds the widest letter of every alphabet', Object.values(rules.LETTER_ALPHABETS).every((set) => [...set].every((char) => rules.textLineUnits(char) <= rules.WORD_BUILD_LETTER_UNITS))
    && rules.WORD_BUILD_LETTER_UNITS > 0.8 && rules.WORD_BUILD_LETTER_UNITS < 1);
  const letterBox = rules.wordBuildLetterBox(74, 88);
  const em = letterBox.height / rules.TEXT_ART.lineHeight;
  const inks = Object.values(rules.LETTER_ALPHABETS).flatMap((set) => [...set].map((char) => rules.glyphShape(char).box));
  check('every letter is written at one size, and its ink keeps inside the face of its tile',
    inks.every((box) => (box.width / rules.OUTLINE_EM) * em < 74 && (box.height / rules.OUTLINE_EM) * em < 88)
      && Math.abs(letterBox.width / letterBox.height - rules.WORD_BUILD_LETTER_UNITS) < 1e-9, JSON.stringify(letterBox));
  check('the letter is as big as the face allows: the widest fills most of it', Math.max(...inks.map((box) => box.width / rules.OUTLINE_EM)) * em > 74 * 0.82);
  check('a face with no room draws nothing', rules.wordBuildLetterBox(0, 50).height === 0);
  check('no word, no game', rules.layoutWordBuild(852, 393, make(''), {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.wordBuild.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['word-build'] === rules.GAME_TIMINGS.wordBuild && rules.GAME_GESTURES['word-build'] === 'tap');
}

section('label_diagram: a picture whose parts are named');

{
  ['label_diagram', 'label_map', 'name_parts', 'Label Diagram'].forEach((type) => {
    check(`${type} resolves to label-diagram`, rules.resolveGameKind(type, {}) === 'label-diagram');
  });
  check('a word to build is still its own game', rules.resolveGameKind('word_build', {}) === 'word-build');

  const make = (data) => rules.normalizeLabelDiagramConfig(data);
  const pic = (name) => `https://x/${name}.webp`;

  // A farm: four animals with names, a tree that is only there, and a name of nothing on it.
  const farm = make({
    board_width: 2048, board_height: 1152, bg_image: pic('bg-farm'), lives: 2,
    placements: [
      { image: pic('goat'), x: 62, y: 52, width: 14, height: 28, label: 'თხა' },
      { image: pic('cow'), x: 8, y: 48, width: 20, height: 34, label: '  ძროხა ' },
      { image: pic('tree'), x: 44, y: 8, width: 14, height: 28 },
      { image: pic('hen'), x: 82, y: 62, width: 9, height: 18, label: 'ქათამი' },
      { image: pic('horse'), x: 36, y: 40, width: 20, height: 40, label: 'ცხენი' },
    ],
    extra_labels: ['ღორი', 'თხა', '', 'ღორი'],
  });
  check('every picture stands on the sheet, in the order it was placed', farm.parts.map((part) => part.image).join() === ['goat', 'cow', 'tree', 'hen', 'horse'].map(pic).join());
  check('the named ones are asked left to right, and numbered so', farm.order.join() === 'part_2,part_5,part_1,part_4'
    && farm.parts.map((part) => part.number).join('') === '31042');
  check('a name is tidied; a picture with none is only there', farm.parts[1].label === 'ძროხა' && farm.parts[2].label === null);
  check('a card for every name, and one for a name of nothing — said once, and never a part\'s own', farm.labels.length === 5
    && [...farm.labels.map((label) => label.text)].sort().join() === ['თხა', 'ძროხა', 'ქათამი', 'ცხენი', 'ღორი'].sort().join()
    && new Set(farm.labels.map((label) => label.id)).size === 5);
  check('defaults and what to preload: the picture and everything on it', farm.lives === 2 && farm.time_limit === null
    && farm.board.width === 2048 && farm.imageUris.length === 6 && farm.imageUris[0] === pic('bg-farm'));

  // A plant runs down the page: asked top to bottom.
  const plant = make({
    board_width: 900, board_height: 1200, bg_image: pic('plant'),
    placements: [
      { x: 40, y: 86, width: 8, height: 6, label: 'root' },
      { x: 60, y: 35, width: 8, height: 6, label: 'leaf' },
      { x: 45, y: 8, width: 8, height: 6, label: 'flower' },
      { x: 44, y: 55, width: 8, height: 6, label: 'stem' },
      { x: 10, y: 10, width: 8, height: 6 },
    ],
  });
  check('a picture that runs down is asked top to bottom', plant.order.map((id) => plant.parts.find((part) => part.id === id).label).join() === 'flower,leaf,stem,root');
  check('a point is a part with no picture of its own; one with no name is nothing', plant.parts.length === 4 && plant.parts.every((part) => part.image === null)
    && plant.imageUris.join() === pic('plant'));

  const many = make({
    board_width: 1000, board_height: 500, bg_image: pic('map'),
    placements: Array.from({ length: 8 }, (_, index) => ({ x: 5 + index * 11, y: 40, width: 6, height: 10, label: `town ${index + 1}` })),
    extra_labels: ['nowhere'],
  });
  check('no more than six parts are asked: the leftmost, and the points past them are gone', many.order.length === rules.LABEL_DIAGRAM_PARTS_MAX
    && many.parts.length === 6 && many.labels.length === rules.LABEL_DIAGRAM_LABELS_MAX && !many.labels.some((label) => label.text === 'nowhere'));
  check('no picture size, or nothing on the picture, is no game', make({ bg_image: pic('map'), placements: [{ x: 1, y: 1, width: 5, height: 5, label: 'a' }] }).board === null
    && make({ board_width: 10, board_height: 10, placements: [] }).board === null);

  const tap = rules.resolveLabelDiagramTap;
  const cardOf = (config, text, used = []) => config.labels.find((label) => label.text === text && !used.includes(label.id)).id;
  check('the name of the part asked is right', JSON.stringify(tap(farm, [], cardOf(farm, 'ძროხა'))) === '{"type":"right","partId":"part_2","complete":false}');
  check('the name of another part is a mistake, and says which part was asked', JSON.stringify(tap(farm, [], cardOf(farm, 'თხა'))) === '{"type":"wrong","partId":"part_2"}');
  check('so is a name of nothing on the picture', tap(farm, [], cardOf(farm, 'ღორი')).type === 'wrong');
  const afterCow = [cardOf(farm, 'ძროხა')];
  check('a card given to its part is not taken again', tap(farm, afterCow, afterCow[0]).type === 'ignored');
  check('then the next part is asked', JSON.stringify(tap(farm, afterCow, cardOf(farm, 'ცხენი'))) === '{"type":"right","partId":"part_5","complete":false}');
  const three = [...afterCow, cardOf(farm, 'ცხენი'), cardOf(farm, 'თხა')];
  check('the last name completes the picture', JSON.stringify(tap(farm, three, cardOf(farm, 'ქათამი'))) === '{"type":"right","partId":"part_4","complete":true}');
  check('a picture all named takes no more', tap(farm, [...three, cardOf(farm, 'ქათამი')], cardOf(farm, 'ღორი')).type === 'ignored');
  check('a card the game does not have is ignored', tap(farm, [], 'zzz').type === 'ignored');

  // Two cows: two cards "cow", and either names either.
  const twins = make({ board_width: 100, board_height: 50, bg_image: pic('bg'), placements: [
    { image: pic('cow'), x: 10, y: 10, width: 20, height: 30, label: 'cow' },
    { image: pic('cow'), x: 60, y: 10, width: 20, height: 30, label: 'cow' },
  ] });
  check('two parts of one name have a card each, and either card is right for either', twins.labels.length === 2
    && tap(twins, [], twins.labels[1].id).type === 'right' && tap(twins, [twins.labels[1].id], twins.labels[0].id).complete === true);

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const world = make({ board_width: 2048, board_height: 1152, bg_image: pic('world'), placements: [
    { x: 18, y: 30, width: 4, height: 7, label: 'North America' }, { x: 28, y: 62, width: 4, height: 7, label: 'South America' },
    { x: 50, y: 28, width: 4, height: 7, label: 'Europe' }, { x: 53, y: 52, width: 4, height: 7, label: 'Africa' },
    { x: 70, y: 32, width: 4, height: 7, label: 'Asia' }, { x: 84, y: 68, width: 4, height: 7, label: 'Australia' },
  ] });
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  const configs = [farm, plant, world, twins, many];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutLabelDiagram(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const rim = rules.LABEL_DIAGRAM_LAYOUT.sheetRim;
    const framed = layout && { left: layout.sheet.left - rim, top: layout.sheet.top - rim, width: layout.sheet.width + rim * 2, height: layout.sheet.height + rim * 2 };
    const ok = layout
      && inside(framed, stage) && inside(layout.tray, stage) && !overlap(framed, layout.tray)
      && Math.abs(layout.sheet.width / layout.sheet.height - config.board.width / config.board.height) < 1e-6
      && layout.parts.length === config.parts.length
      && layout.parts.every((rect, i) => Math.abs(rect.left - (layout.sheet.left + config.parts[i].x / 100 * layout.sheet.width)) < 1e-6
        && Math.abs(rect.top - (layout.sheet.top + config.parts[i].y / 100 * layout.sheet.height)) < 1e-6)
      && layout.pins.length === config.order.length && layout.pins.every((pin, i) => pin.partId === config.order[i] && pin.number === i + 1)
      && layout.cards.length === config.labels.length && layout.cards.every((card, i) => card.id === config.labels[i].id && inside(card, layout.tray)
        && inside(card.badge, card) && card.lines.length >= 1 && card.lines.every((line) => inside(line, card) && line.left >= card.badge.left + card.badge.width))
      && layout.cards.every((card, i) => layout.cards.every((other, j) => i === j || !overlap(card, other)));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the sheet is whole and uncropped, its parts where the author put them, the cards apart from it and inside the safe area', whole, detail);

  const phone = rules.layoutLabelDiagram(852, 393, farm, { top: 56, left: 115, right: 59, bottom: 21 });
  check('a phone on its side has the cards in a column at the right of the sheet, big enough to read', phone.arrangement === 'column'
    && phone.tray.left > phone.sheet.left + phone.sheet.width && phone.cards[0].lines[0].height >= rules.LABEL_DIAGRAM_LAYOUT.minLine
    && phone.cards.every((card) => Math.abs(card.width - phone.cards[0].width) < 1e-6));
  const tablet = rules.layoutLabelDiagram(1024, 768, farm, { top: 68 });
  check('where the stage is tall the cards stand in a row under the sheet', tablet.arrangement === 'row' && tablet.tray.top > tablet.sheet.top + tablet.sheet.height);
  const pinOf = (layout, config, partId) => ({ pin: layout.pins.find((pin) => pin.partId === partId), rect: layout.parts[config.parts.findIndex((part) => part.id === partId)] });
  const cowPin = pinOf(phone, farm, 'part_2');
  const held = (pin, rect) => Math.max(0, Math.min(pin.left + pin.width, rect.left + rect.width) - Math.max(pin.left, rect.left))
    * Math.max(0, Math.min(pin.top + pin.height, rect.top + rect.height) - Math.max(pin.top, rect.top));
  check('a pin stands at the edge of its picture, touching it but covering little of it', held(cowPin.pin, cowPin.rect) > 0
    && held(cowPin.pin, cowPin.rect) <= cowPin.pin.width * cowPin.pin.height * rules.LABEL_DIAGRAM_LAYOUT.pinHold + 1e-6);
  check('no two pins lie on one another', [phone, tablet].every((layout) => layout.pins.every((pin, i) => layout.pins.every((other, j) => i === j || held(pin, other) === 0))));
  check('every pin stays on its sheet', [phone, tablet].every((layout) => layout.pins.every((pin) => inside(pin, layout.sheet))));
  check('a pin is big enough to see and never a blot', phone.pins.every((pin) => pin.width >= rules.LABEL_DIAGRAM_LAYOUT.minPin && pin.width <= rules.LABEL_DIAGRAM_LAYOUT.maxPin));
  const wide = rules.layoutLabelDiagram(1250, 750, world, {});
  check('a name of two words may be broken in two lines, never cut', wide.cards.every((card) => card.lines.map((line) => line.text).join(' ') === world.labels.find((label) => label.id === card.id).text));
  check('no picture, no game', rules.layoutLabelDiagram(852, 393, make({ placements: [] }), {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.labelDiagram.wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['label-diagram'] === rules.GAME_TIMINGS.labelDiagram && rules.GAME_GESTURES['label-diagram'] === 'tap');
}

section('reading_text: a text to read and questions about it');

{
  ['reading_text', 'reading', 'reading_comprehension', 'Reading Text'].forEach((type) => {
    check(`${type} resolves to reading-text`, rules.resolveGameKind(type, {}) === 'reading-text');
  });
  check('a question in words is still its own game', rules.resolveGameKind('text_choice', {}) === 'text-choice');

  const story = 'ნინომ ბაღში პატარა კატა იპოვა. კატა ძალიან მშიერი იყო. ნინომ მას რძე მისცა და სახლში წაიყვანა. დედამ თქვა, რომ კატა მათთან დარჩება. ნინომ კატას ფისო დაარქვა.';
  const make = (questions, extra = {}) => rules.normalizeReadingTextConfig({ id: 7 }, { text: story, questions, ...extra });
  const q = (question, right, ...wrong) => ({
    question,
    answers: [{ text: right, is_correct: true }, ...wrong.map((text) => ({ text }))],
  });
  const game = make([
    q('სად იპოვა ნინომ კატა?', 'ბაღში', 'სკოლაში', 'მაღაზიაში'),
    q('რა მისცა ნინომ კატას?', 'რძე', 'წყალი'),
    q('რა დაარქვა კატას?', 'ფისო', 'მურა', 'ციცი'),
  ], { bg_image: 'https://x/bg-room.webp', time_limit: 120 });

  check('the text is kept in one line of words', game.text === story);
  check('three questions, in their order', game.questions.length === 3 && game.questions[1].question === 'რა მისცა ნინომ კატას?');
  check('every question has its right answer among its answers', game.questions.every((item) => item.answers.some((answer) => answer.id === item.correctId && answer.isCorrect)));
  check('the answers are kept whole: three, two, three', game.questions.map((item) => item.answers.length).join() === '3,2,3');
  check('every answer has its own id', new Set(game.questions.flatMap((item) => item.answers.map((answer) => answer.id))).size === 8);
  check('defaults: lives 3, the background to preload', game.lives === 3 && game.time_limit === 120 && game.imageUris.join() === 'https://x/bg-room.webp');

  let moved = false;
  for (let i = 0; i < 40; i += 1) {
    if (make([q('?', 'a', 'b', 'c')]).questions[0].answers[0].text !== 'a') moved = true;
  }
  check('the right answer is not always the first card', moved);

  check('a question without a right answer is dropped', make([{ question: 'რა?', answers: [{ text: 'a' }, { text: 'b' }] }]).questions.length === 0);
  check('a question with one answer is dropped', make([q('რა?', 'a')]).questions.length === 0);
  check('a question with no words is dropped', make([q('', 'a', 'b')]).questions.length === 0);
  const two = make([{ question: 'რა?', answers: [{ text: 'a', is_correct: true }, { text: 'b', is_correct: true }, { text: 'c' }] }]).questions[0];
  check('of two marked right the first is the answer, the second goes', two.answers.length === 2 && two.answers.find((answer) => answer.id === two.correctId).text === 'a' && !two.answers.some((answer) => answer.text === 'b'));
  check('no more than three answers, the right one kept', make([q('რა?', 'a', 'b', 'c', 'd', 'e')]).questions[0].answers.length === rules.READING_TEXT_ANSWERS_MAX
    && make([{ question: 'რა?', answers: [{ text: 'b' }, { text: 'c' }, { text: 'd' }, { text: 'a', is_correct: true }] }]).questions[0].answers.some((answer) => answer.text === 'a'));
  check('no more than three questions', make([q('1', 'a', 'b'), q('2', 'a', 'b'), q('3', 'a', 'b'), q('4', 'a', 'b')]).questions.length === rules.READING_TEXT_QUESTIONS_MAX);
  check('the text may come as a passage, its lines kept and the spaces of each made one', rules.normalizeReadingTextConfig({ id: 1 }, { passage: ' one \r\n two  three \n \n\n four ', questions: [] }).text === 'one\ntwo three\n\nfour');

  const tap = rules.resolveReadingTextTap;
  const first = game.questions[0];
  const wrong = first.answers.find((answer) => answer.id !== first.correctId).id;
  check('the right answer of the question asked is right', JSON.stringify(tap(game, 0, [], first.correctId)) === '{"type":"right","complete":false}');
  check('a wrong one is a mistake', tap(game, 0, [], wrong).type === 'wrong');
  check('a wrong one crossed out is not tapped again', tap(game, 0, [wrong], wrong).type === 'ignored');
  check('an answer of another question is ignored', tap(game, 0, [], game.questions[1].correctId).type === 'ignored');
  check('the last question completes the game', tap(game, 2, [], game.questions[2].correctId).complete === true);
  check('past the last question nothing is right', tap(game, 3, [], game.questions[2].correctId).type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const russian = make([q('Где Нино нашла котёнка?', 'В саду', 'В школе', 'В магазине')], { text: 'Нино нашла в саду маленького котёнка. Котёнок был очень голодный. Нино дала ему молока и отнесла домой. Мама сказала, что котёнок останется у них. Нино назвала его Мурзик.' });
  const short = make([q('What is red?', 'The ball', 'The cat')], { text: 'Tom has a red ball.' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [game, russian, short].forEach((config, index) => {
    const layout = rules.layoutReadingText(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.sheet, stage)
      && layout.lines.length > 0 && layout.lines.every((line) => inside(line, layout.sheet))
      && layout.lines.join(' ') !== '' && layout.lines.map((line) => line.text).join(' ') === config.text
      && layout.steps.length === config.questions.length
      && layout.steps.every((step, s) => step.panel && inside(step.panel, stage) && !overlap(step.panel, layout.sheet)
        && step.cards.length === config.questions[s].answers.length
        && step.cards.every((card) => inside(card, stage) && !overlap(card, layout.sheet) && !overlap(card, step.panel)));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the text, the question and its answers are whole, apart and inside the safe area', whole, detail);

  const phone = rules.layoutReadingText(852, 393, game, { top: 56, left: 59, right: 59, bottom: 21 });
  const long = make(game.questions.map((item) => ({ question: item.question, answers: item.answers.map((answer) => ({ text: answer.text, is_correct: answer.id === item.correctId })) })), { text: [story, story, story].join(' ') });
  const longPhone = rules.layoutReadingText(852, 393, long, { top: 56, left: 59, right: 59, bottom: 21 });
  check('a long text on a phone on its side has the questions beside it, still big enough to read', longPhone.arrangement === 'side' && longPhone.steps[0].panel.left > longPhone.sheet.left + longPhone.sheet.width && longPhone.lines[0].height >= 16, JSON.stringify([longPhone.arrangement, longPhone.lines[0].height]));
  check('on a phone on its side a short text is written big', phone.lines[0].height >= 26, String(phone.lines[0].height));
  const upright = rules.layoutReadingText(390, 700, game, { top: 60 });
  check('an upright stage has them under it', upright.arrangement === 'stack' && upright.steps[0].panel.top > upright.sheet.top + upright.sheet.height);
  check('the lines of the text start at one edge', new Set(phone.lines.map((line) => Math.round(line.left))).size === 1);
  check('no text or no question, no game', rules.layoutReadingText(852, 393, { text: '', questions: game.questions }, {}) === null
    && rules.layoutReadingText(852, 393, { text: story, questions: [] }, {}) === null);

  // A poem keeps its lines and stanzas (2026-12-04): grade 4 learns the line, the rhyme at its end and the stanza.
  check('keepAuthorLines: lines kept, a stanza after one empty line, the spaces of a line made one', rules.keepAuthorLines('  ა  ბ \r\n გ\r\rდ\n \n\n\nე ') === 'ა ბ\nგ\n\nდ\n\nე' && rules.keepAuthorLines('ა ბ') === 'ა ბ');
  const poemQuestions = [
    q('რომელი სიტყვები ერითმება ერთმანეთს?', 'ცივი — ხტივით', 'ტყე — ქვეყანას', 'თეთრი — მინდორი'),
    q('რამდენი სტრიქონია ლექსში?', 'ოთხი', 'სამი', 'ხუთი'),
    q('რომელ დროზეა ლექსი?', 'ზამთარზე', 'ზაფხულზე'),
  ].map((item) => ({ question: item.question, answers: item.answers }));
  const verse4 = 'ზამთარი მოვიდა თეთრი და ცივი,\nთოვლით დაფარა მინდორი, ტყე.\nბავშვები გარბიან ციგებით ხტივით,\nსიცილით ავსებენ მთელ ქვეყანას.';
  const verse8 = `${verse4}\n\nფანჯარასთან ზის პატარა ნინო,\nუყურებს თოვლის ფანტელებს ჩუმად.\nდედა უმღერის ტკბილ ნანას ისევ,\nცეცხლი კი ღუღუნებს ბუხარში წყნარად.`;
  const poem4 = make(poemQuestions, { text: verse4 });
  const poem8 = make(poemQuestions, { text: verse8 });
  let poemWhole = true;
  let poemDetail = '';
  // The smallest phone on its side (568 by 320, its stage 568 by 272), 667 by 375 (its stage 667 by 323), and the screens themselves.
  [[568, 272, {}], [667, 323, {}], [568, 320, { top: 52, left: 56 }], [667, 375, { top: 56, left: 64 }]].forEach(([w, h, insets]) => [[poem4, 22], [poem8, 17]].forEach(([config, least], index) => {
    const layout = rules.layoutReadingText(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0), height: h - (insets.top || 0) };
    const authored = config.text.split('\n').filter(Boolean);
    const size = layout && layout.lines[0].height;
    const stanzaAt = 4;
    const ok = layout && layout.lines.map((line) => line.text).join('|') === authored.join('|')
      && layout.lines.every((line) => inside(line, layout.sheet) && Math.abs(line.left - layout.lines[0].left) < 1e-6) && inside(layout.sheet, stage)
      && layout.lines.slice(1).every((line, i) => Math.abs(line.top - layout.lines[i].top - size * (i + 1 === stanzaAt && index === 1 ? 1 + rules.READING_TEXT_LAYOUT.stanzaGap : 1)) < 1e-6)
      && layout.steps.every((step) => !overlap(step.panel, layout.sheet) && step.cards.every((card) => inside(card, stage) && !overlap(card, layout.sheet)))
      && size >= least;
    if (!ok && poemWhole) { poemWhole = false; poemDetail = `${w}x${h} poem ${index}: ${layout && layout.arrangement} ${size} ${layout && layout.lines.map((line) => line.text).join('|')}`; }
  }));
  check('a poem stands in its lines, whole, a stanza after a little air, big on a phone on its side (4 lines 22 px, 8 lines 17 px a line)', poemWhole, poemDetail);
  const longVerse = make(poemQuestions, { text: 'ზამთარი მოვიდა თეთრი და ცივი, თოვლით დაფარა მინდორი და ტყე, ბავშვები გარბიან ციგებით ხტივით,\nსიცილით ავსებენ.' });
  const narrowVerse = rules.layoutReadingText(390, 700, longVerse, { top: 60 });
  check('a line too long to keep goes on on the next, and the author\'s next line still starts its own', narrowVerse.lines.length > 2 && narrowVerse.lines[narrowVerse.lines.length - 1].text === 'სიცილით ავსებენ.', narrowVerse.lines.map((line) => line.text).join('|'));
  const proseLines = rules.layoutReadingText(852, 393, game, { top: 56, left: 59, right: 59, bottom: 21 });
  check('a text with no line break is set as one paragraph, as before', proseLines.lines.map((line) => line.text).join(' ') === story && proseLines.lines.slice(1).every((line, i) => Math.abs(line.top - proseLines.lines[i].top - line.height) < 1e-6));
  check('the timings and the gesture are there', rules.GAME_TIMINGS.readingText.nextQuestionMs > 0 && rules.GAME_TIMINGS_BY_KIND['reading-text'] === rules.GAME_TIMINGS.readingText && rules.GAME_GESTURES['reading-text'] === 'pick');
}

section('word_problem: a problem in words, its answer typed');

{
  ['word_problem', 'story_problem', 'math_word_problem', 'Word Problem'].forEach((type) => {
    check(`${type} resolves to word-problem`, rules.resolveGameKind(type, {}) === 'word-problem');
  });
  check('a typed example is still its own game', rules.resolveGameKind('math_input', {}) === 'math-input');

  const text = 'ნინოს ჰქონდა 12 ვაშლი. 5 ვაშლი გიოს აჩუქა. რამდენი ვაშლი დარჩა ნინოს?';
  const game = rules.normalizeWordProblemConfig({ text, answer: 7, unit: 'ვაშლი', bg_image: 'https://x/bg-garden.webp', time_limit: 90 });
  check('the problem, its answer and its unit', game.text === text && game.answer === 7 && game.unit === 'ვაშლი');
  check('room for two digits at least', game.maxDigits === 2);
  check('as many as the answer has', rules.normalizeWordProblemConfig({ text, answer: 1250 }).maxDigits === 4);
  check('defaults: lives 3, the background to preload', game.lives === 3 && game.time_limit === 90 && game.imageUris.join() === 'https://x/bg-garden.webp');
  check('the problem may come as problem, its line breaks as spaces', rules.normalizeWordProblemConfig({ problem: ' a\nb  c ', answer: '3' }).text === 'a b c' && rules.normalizeWordProblemConfig({ problem: 'a', answer: '3' }).answer === 3);
  check('an answer past 999 999, negative or missing is none', [1000000, -2, undefined, 'x'].every((answer) => rules.normalizeWordProblemConfig({ text, answer }).answer === -1));
  const big = rules.normalizeWordProblemConfig({ text: 'ქალაქში 396425 ადამიანი ცხოვრობს, სოფელში — 2974. რამდენია სულ?', answer: 399399 });
  check('an answer of six digits, 399 399, is typed in six', big.answer === 399399 && big.maxDigits === 6);
  check('a long number of the text is written in groups, 2974 as it is', big.text === 'ქალაქში 396 425 ადამიანი ცხოვრობს, სოფელში — 2974. რამდენია სულ?', big.text);
  const group = rules.groupMathNumbersInText;
  check('written with spaces it is grouped the same, and four digits are left as written', group('44 294 и 44 294') === '44 294 и 44 294'
    && group('2 974 и 2974') === '2 974 и 2974' && group('805192.') === '805 192.' && group('1000000') === '1 000 000');
  check('a price, a decimal or a phone number is left alone', group('12.50 и 3,75') === '12.50 и 3,75' && group('0.123456') === '0.123456');
  check('a line never breaks inside a long number', rules.breakTextLines('aaaa 396 425 bbbb cccc', 4).every((line) => !line.startsWith('425'))
    && rules.breakTextLines('aaaa 396 425 bbbb cccc', 4).length === 4);
  check('the thin space is narrower than a word\'s and is no word space', rules.textCharAdvance(' ') < rules.textCharAdvance(' ')
    && rules.isWordSpace(' ') && !rules.isWordSpace(' ') && !rules.isWordSpace('a'));

  const enter = rules.resolveWordProblemEntry;
  check('the answer is right', JSON.stringify(enter(game, '7')) === '{"type":"right","value":7}');
  check('another number is a mistake', enter(game, '8').type === 'wrong' && enter(game, '70').type === 'wrong');
  check('nothing typed, nothing happens', enter(game, '').type === 'ignored');
  check('a game with no answer takes nothing', enter({ answer: -1 }, '0').type === 'ignored');
  check('zero can be the answer', enter({ answer: 0 }, '0').type === 'right');
  check('a key types as in the typed example', rules.pressMathInputKey('1', '2', game.maxDigits) === '12' && rules.pressMathInputKey('12', '3', game.maxDigits) === '12');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const russian = rules.normalizeWordProblemConfig({ text: 'В корзине было 25 груш. Мама положила ещё 18 груш, а потом 9 груш съели дети. Сколько груш осталось в корзине?', answer: 34, unit: 'груш' });
  const english = rules.normalizeWordProblemConfig({ text: 'Tom has 3 boxes with 6 pencils in each. How many pencils does he have?', answer: 18 });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  const million = rules.normalizeWordProblemConfig({ text: 'В городе живут 396425 человек, а в селе 2974. Сколько всего?', answer: 399399, unit: 'человек' });
  stages.forEach(([w, h, insets]) => [game, russian, english, big, million].forEach((config, index) => {
    const layout = rules.layoutWordProblem(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const answers = [layout && layout.answer, layout && layout.unit, layout && layout.pad].filter(Boolean);
    const ok = layout && inside(layout.sheet, stage)
      && layout.lines.length > 0 && layout.lines.every((line) => inside(line, layout.sheet))
      && layout.lines.map((line) => line.text).join(' ') === config.text
      && answers.every((rect) => inside(rect, stage) && !overlap(rect, layout.sheet))
      && (config.unit === '' ? layout.unit === null : layout.unit.text === config.unit && !overlap(layout.unit, layout.answer))
      && !overlap(layout.answer, layout.pad)
      && layout.keys.length === 12 && layout.keys.every((key) => inside(key, layout.pad) && key.height >= 40);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the problem, the answer and the keys are whole, apart, inside the safe area and big enough to hit', whole, detail);

  const phone = rules.layoutWordProblem(852, 393, russian, { top: 56, left: 59, right: 59, bottom: 21 });
  check('on a phone on its side the pad stands beside the problem', phone.arrangement === 'side' && phone.pad.left > phone.sheet.left + phone.sheet.width, phone.arrangement);
  check('and the problem is written big enough to read', phone.lines[0].height >= 18, String(phone.lines[0].height));
  const padOrder = phone.keys.slice().sort((x, y) => Math.round(x.top) - Math.round(y.top) || x.left - y.left).map((key) => key.key).join(' ');
  check('its pad of four columns reads the digits in order, wiping and the tick last', padOrder === '1 2 3 4 5 6 7 8 9 0 erase enter', padOrder);
  const upright = rules.layoutWordProblem(390, 700, russian, { top: 60 });
  check('an upright stage has them under it', upright.arrangement === 'stack' && upright.answer.top > upright.sheet.top + upright.sheet.height);
  check('no words, no game', rules.layoutWordProblem(852, 393, { text: '', unit: '', maxDigits: 2 }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.wordProblem.wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['word-problem'] === rules.GAME_TIMINGS.wordProblem && rules.GAME_GESTURES['word-problem'] === 'pick');
}

section('money_pay: pay a price, or give the change, with lari');

{
  ['money_pay', 'give_change', 'shop_pay', 'Money Pay'].forEach((type) => {
    check(`${type} resolves to money-pay`, rules.resolveGameKind(type, {}) === 'money-pay');
  });

  check('a coin up to 2 lari, a note from 5', rules.moneyPieceKind(200) === 'coin' && rules.moneyPieceKind(500) === 'note');
  check('a price is said in lari and tetri, in the game\'s language',
    JSON.stringify(rules.formatMoneyLines(350, 'ka')) === '["3 ლარი","50 თეთრი"]'
      && JSON.stringify(rules.formatMoneyLines(300, 'ru')) === '["3 лари"]'
      && JSON.stringify(rules.formatMoneyLines(50, 'en')) === '["50 tetri"]'
      && JSON.stringify(rules.formatMoneyLines(120, 'xx')) === '["1 ლარი","20 თეთრი"]');
  check('whether some pieces make a sum exactly',
    rules.moneyPayReachable([200, 100, 50], 350) && !rules.moneyPayReachable([200, 100, 50], 40) && !rules.moneyPayReachable([100], 0));

  const purse = [{ value: 100, count: 3 }, { value: 500, count: 1, image: 'https://x/banknote-5-lari.webp' }, { value: 50, count: 2 }, { value: 20, count: 3 }, { value: 7, count: 2 }];
  const game = rules.normalizeMoneyPayConfig({ price: 350, pieces: purse, item_image: 'https://x/ball.webp', bg_image: 'https://x/bg-shop.webp', language: 'ru', time_limit: 90 });
  check('the purse one piece an entry, the biggest first, a value that is no money left out',
    game.pieces.map((piece) => piece.value).join() === '500,100,100,100,50,50,20,20,20'
      && game.pieces[0].kind === 'note' && game.pieces[0].image === 'https://x/banknote-5-lari.webp' && game.pieces[1].image === null
      && new Set(game.pieces.map((piece) => piece.id)).size === game.pieces.length);
  check('pay mode: the counter must hold the price', game.mode === 'pay' && game.price === 350 && game.target === 350 && game.paid === null && game.language === 'ru');
  check('the pictures to preload', game.imageUris.join() === 'https://x/bg-shop.webp,https://x/ball.webp,https://x/banknote-5-lari.webp' && game.lives === 3 && game.time_limit === 90);
  check('no more than twelve pieces', rules.normalizeMoneyPayConfig({ price: 10, pieces: [{ value: 10, count: 30 }] }).pieces.length === rules.MONEY_PAY_PIECES_MAX);

  const change = rules.normalizeMoneyPayConfig({ price: 350, paid: { value: 500, image: 'https://x/banknote-5-lari.webp' }, pieces: [{ value: 100, count: 2 }, { value: 50, count: 1 }] });
  check('change mode: the buyer paid, the counter takes the change', change.mode === 'change' && change.paid.value === 500 && change.paid.kind === 'note' && change.target === 150);
  check('a price the purse cannot make, or no change, is no game',
    rules.normalizeMoneyPayConfig({ price: 40, pieces: [{ value: 50, count: 2 }] }).target === -1
      && rules.normalizeMoneyPayConfig({ price: 500, paid: 500, pieces: [{ value: 50, count: 2 }] }).target === -1
      && rules.normalizeMoneyPayConfig({ price: 0, pieces: [{ value: 50, count: 2 }] }).target === -1);

  const tap = rules.resolveMoneyPayTap;
  check('a piece goes on the counter while there is still some to make', JSON.stringify(tap(game, [], 'piece-100-1')) === '{"type":"placed","total":100}');
  check('the piece that makes the sum wins', JSON.stringify(tap(game, ['piece-100-1', 'piece-100-2', 'piece-100-3'], 'piece-50-1')) === '{"type":"right","total":350}');
  check('one that would go past it is a mistake and stays', JSON.stringify(tap(game, ['piece-100-1'], 'piece-500-1')) === '{"type":"over","total":100}');
  check('a piece on the counter comes back for nothing', JSON.stringify(tap(game, ['piece-100-1', 'piece-50-1'], 'piece-100-1')) === '{"type":"returned","total":50}');
  check('nothing else is taken', tap(game, [], 'nope').type === 'ignored' && tap({ pieces: game.pieces, target: -1 }, [], 'piece-100-1').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const full = rules.normalizeMoneyPayConfig({ price: 1290, pieces: [{ value: 1000, count: 1 }, { value: 500, count: 1 }, { value: 200, count: 2 }, { value: 100, count: 2 }, { value: 50, count: 2 }, { value: 20, count: 2 }, { value: 10, count: 2 }], item_image: 'https://x/bag.webp' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [game, change, full].forEach((config, index) => {
    const layout = rules.layoutMoneyPay(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const homes = config.pieces.map((piece) => layout && layout.homes[piece.id]);
    // The fullest counter there can be: the cheapest pieces that still keep within the sum.
    const cheapest = [...config.pieces].sort((a, b) => a.value - b.value);
    const most = [];
    let sum = 0;
    for (const piece of cheapest) { if (sum + piece.value > config.target) break; most.push(piece); sum += piece.value; }
    const placed = layout ? Object.values(rules.moneyPayCounterPlaces(layout, most)) : [];
    const shop = [layout && layout.item, layout && layout.tag, layout && layout.paid].filter(Boolean);
    const ok = layout && homes.every((rect) => rect && inside(rect, layout.purse))
      && homes.every((a, i) => homes.every((b, j) => i === j || !overlap(a, b)))
      && placed.length === most.length && placed.every((rect) => inside(rect, layout.counter))
      && [layout.counter, layout.purse, ...shop].every((rect) => inside(rect, stage))
      && !overlap(layout.counter, layout.purse) && shop.every((rect) => !overlap(rect, layout.counter) && !overlap(rect, layout.purse))
      && layout.tagLines.every((line) => inside(line, layout.tag)) && layout.tagLines[0].height >= rules.MONEY_PAY_LAYOUT.minTagLine
      && layout.coin >= rules.MONEY_PAY_LAYOUT.minCoin
      && (config.paid ? layout.paid !== null : layout.paid === null);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the shop, the counter and the purse are whole, apart, inside the safe area, the price readable and the coins big enough to hit', whole, detail);
  check('a note is twice a coin wide', (() => { const layout = rules.layoutMoneyPay(852, 393, game, {}); return Math.abs(layout.homes['piece-500-1'].width - layout.coin * 2) < 1e-6 && Math.abs(layout.homes['piece-100-1'].width - layout.coin) < 1e-6; })());
  check('no money, no game', rules.layoutMoneyPay(852, 393, { pieces: [], paid: null, price: 100, target: 100, language: 'ka', item_image: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.moneyPay.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['money-pay'] === rules.GAME_TIMINGS.moneyPay && rules.GAME_GESTURES['money-pay'] === 'tap');
}

section('clock_set: set the hands of a clock, or read one');

{
  ['clock_set', 'read_clock', 'what_time', 'Clock Set'].forEach((type) => {
    check(`${type} resolves to clock-set`, rules.resolveGameKind(type, {}) === 'clock-set');
  });

  check('a time is written with two digits of minutes', rules.clockTimeLabel({ hour: 7, minute: 5 }) === '7:05' && rules.clockTimeLabel({ hour: 12, minute: 30 }) === '12:30');
  const angles = rules.clockHandAngles({ hour: 7, minute: 30 });
  check('the short hand moves on with the minutes', angles.hour === 225 && angles.minute === 180 && rules.clockHandAngles({ hour: 12, minute: 0 }).hour === 0);
  check('the likeliest mistake comes first: the hands read the other way round',
    rules.clockConfusions({ hour: 7, minute: 30 }).map(rules.clockTimeLabel).slice(0, 3).join() === '6:35,8:30,6:30'
      && rules.clockConfusions({ hour: 3, minute: 0 }).every((time) => !(time.hour === 3 && time.minute === 0)));

  const set = rules.normalizeClockSetConfig({ time: '19:30', bg_image: 'https://x/bg-room.webp', time_limit: 60 });
  check('set mode by default, a 24-hour time read on the dial', set.mode === 'set' && set.time.hour === 7 && set.time.minute === 30 && set.options.length === 0);
  check('the hour and the minute apart, and the defaults', rules.normalizeClockSetConfig({ hour: '3', minute: '15' }).time.minute === 15 && set.lives === 3 && set.imageUris.join() === 'https://x/bg-room.webp');
  check('no time, or minutes off the dial, is no game', [{}, { time: '7:31' }, { hour: 30 }, { time: 'seven' }].every((config) => rules.normalizeClockSetConfig(config).time === null));

  const read = rules.normalizeClockSetConfig({ mode: 'read', time: '7:30', wrong: ['8:30', { hour: 6, minute: 35 }, '7:30', 'nope'] });
  const labels = read.options.map((option) => option.label).sort();
  check('read mode: the right time among the wrong ones written, mixed', labels.join() === '6:35,7:30,8:30', labels.join());
  check('three times at least: the wrong ones missing are made up', rules.normalizeClockSetConfig({ mode: 'read', time: '3:00' }).options.length === 3
    && rules.normalizeClockSetConfig({ mode: 'read', time: '3:00', wrong: ['4:00', '2:00', '3:30', '9:15'] }).options.length === 4);

  const hands = { hour: null, minute: null, active: 'hour' };
  const first = rules.pressClockNumber(hands, 7);
  const second = rules.pressClockNumber(first, 6);
  check('a number moves the hand that glows: the short one first, then the long one', first.hour === 7 && first.active === 'minute' && second.minute === 30 && second.active === 'hour' && rules.pressClockNumber(second, 12).hour === 12 && rules.pressClockNumber({ ...second, active: 'minute' }, 12).minute === 0);
  check('no such number, no move', rules.pressClockNumber(hands, 13) === hands);
  check('the tick: nothing before both hands are set, then right or wrong',
    rules.resolveClockSetCheck(set, { hour: 7, minute: null }).type === 'ignored'
      && rules.resolveClockSetCheck(set, { hour: 7, minute: 30 }).type === 'right'
      && rules.resolveClockSetCheck(set, { hour: 6, minute: 30 }).type === 'wrong');
  const right = read.options.find((option) => option.label === '7:30');
  const wrong = read.options.find((option) => option.label === '8:30');
  check('a card: right, wrong, or none of them', rules.resolveClockReadTap(read, right.id).type === 'right' && rules.resolveClockReadTap(read, wrong.id).type === 'wrong' && rules.resolveClockReadTap(read, 'nope').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const four = rules.normalizeClockSetConfig({ mode: 'read', time: '10:45', wrong: ['9:50', '11:45', '10:15'] });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [set, read, four].forEach((config, index) => {
    const layout = rules.layoutClockSet(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const rest = [layout && layout.target, layout && layout.check, ...(layout ? layout.options : [])].filter(Boolean);
    const ok = layout && inside(layout.clock, stage) && Math.abs(layout.clock.width - layout.clock.height) < 1e-6
      && layout.numbers.length === 12 && layout.numbers.every((number) => inside(number.glyph, layout.clock) && number.zone.width >= 40 && Math.hypot(number.glyph.left + number.glyph.width / 2 - layout.clock.left - layout.clock.width / 2, number.glyph.top - layout.clock.top - layout.clock.height / 2) < layout.clock.width / 2 * 0.78 && Math.hypot(number.glyph.left + number.glyph.width / 2 - layout.clock.left - layout.clock.width / 2, number.glyph.top + number.glyph.height - layout.clock.top - layout.clock.height / 2) < layout.clock.width / 2 * 0.78)
      && rest.every((rect) => inside(rect, stage) && !overlap(rect, layout.clock))
      && (config.mode === 'set'
        ? layout.target.text === '7:30' && layout.target.height >= rules.CLOCK_SET_LAYOUT.minLine && inside(layout.target, layout.targetCard) && inside(layout.targetCard, stage) && !overlap(layout.targetCard, layout.check) && !overlap(layout.targetCard, layout.clock) && layout.check.height >= 40
        : layout.options.length === config.options.length && layout.options.every((card, i) => card.id === config.options[i].id && inside(card.line, card) && card.line.height >= rules.CLOCK_SET_LAYOUT.minLine
          && layout.options.every((other, j) => i === j || !overlap(card, other))));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the clock is whole and square, its numbers big enough to tap, the time and the cards beside it, apart, readable', whole, detail);
  check('no time, no game', rules.layoutClockSet(852, 393, { mode: 'set', time: null, options: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.clockSet.turnMs > 0 && rules.GAME_TIMINGS_BY_KIND['clock-set'] === rules.GAME_TIMINGS.clockSet && rules.GAME_GESTURES['clock-set'] === 'tap');
}

section('fraction_pick: shade a fraction of a shape, or pick the shape that shows it');

{
  ['fraction_pick', 'fractions', 'shade_fraction', 'Fraction Pick'].forEach((type) => {
    check(`${type} resolves to fraction-pick`, rules.resolveGameKind(type, {}) === 'fraction-pick');
  });

  const label = (fraction) => `${fraction.shaded}/${fraction.parts}`;
  check('a fraction from 3/4, the two numbers, or an object', label(rules.readFraction('3/4')) === '3/4' && label(rules.readFraction(2, 5)) === '2/5' && label(rules.readFraction({ numerator: 1, denominator: 3 })) === '1/3');
  check('none a shape cannot show', [rules.readFraction('0/4'), rules.readFraction('5/4'), rules.readFraction('1/13'), rules.readFraction('1/1'), rules.readFraction('half')].every((value) => value === null));
  check('the same amount is the same', rules.sameFractionValue({ shaded: 2, parts: 4 }, { shaded: 1, parts: 2 }) && !rules.sameFractionValue({ shaded: 1, parts: 3 }, { shaded: 1, parts: 4 }));
  check('the likeliest mistakes: the part left unshaded first, none the same amount, never the whole',
    rules.fractionConfusions({ shaded: 3, parts: 4 }).map(label).join() === '1/4,2/4,3/5'
      && rules.fractionConfusions({ shaded: 1, parts: 2 }).every((fraction) => fraction.shaded < fraction.parts && !rules.sameFractionValue(fraction, { shaded: 1, parts: 2 })));

  const shade = rules.normalizeFractionPickConfig({ fraction: '3/4', bg_image: 'https://x/bg.webp', time_limit: 60 });
  check('shade mode on a circle by default', shade.mode === 'shade' && shade.shape === 'circle' && label(shade.fraction) === '3/4' && shade.options.length === 0 && shade.lives === 3 && shade.imageUris.join() === 'https://x/bg.webp');
  const pick = rules.normalizeFractionPickConfig({ mode: 'pick', shape: 'bar', fraction: '1/2', wrong: ['2/4', '1/3', '1/3', 'x'] });
  check('pick mode: the right shape among the wrong ones, one of the same amount left out, mixed',
    pick.shape === 'bar' && pick.options.map((option) => label(option.fraction)).sort().join() === '1/2,1/3,1/4', pick.options.map((option) => label(option.fraction)).join());
  check('three shapes at least, four at most', rules.normalizeFractionPickConfig({ mode: 'pick', fraction: '2/3', wrong: ['1/3', '1/4', '3/4', '2/5', '1/5'] }).options.length === 4);
  check('no fraction, no game', rules.normalizeFractionPickConfig({ fraction: '7/4' }).fraction === null);

  check('a part tapped is shaded, tapped again it is not', rules.toggleFractionPart([], 2, 4).join() === '2' && rules.toggleFractionPart([0, 2], 2, 4).join() === '0' && rules.toggleFractionPart([1], 3, 4).join() === '1,3' && rules.toggleFractionPart([1], 9, 4).join() === '1');
  check('the tick: right for as many parts as the top number, any of them',
    rules.resolveFractionShadeCheck(shade, []).type === 'ignored' && rules.resolveFractionShadeCheck(shade, [0, 2, 3]).type === 'right' && rules.resolveFractionShadeCheck(shade, [1, 2, 3]).type === 'right' && rules.resolveFractionShadeCheck(shade, [0, 1]).type === 'wrong');
  const right = pick.options.find((option) => label(option.fraction) === '1/2');
  const wrong = pick.options.find((option) => label(option.fraction) === '1/3');
  check('a shape: right, wrong, or none of them', rules.resolveFractionPickTap(pick, right.id).type === 'right' && rules.resolveFractionPickTap(pick, wrong.id).type === 'wrong' && rules.resolveFractionPickTap(pick, 'nope').type === 'ignored');
  check('a point falls in the part drawn there, and outside in none',
    rules.fractionPartAt('circle', 4, 0.7, 0.3) === 0 && rules.fractionPartAt('circle', 4, 0.7, 0.7) === 1 && rules.fractionPartAt('circle', 4, 0.3, 0.7) === 2 && rules.fractionPartAt('circle', 4, 0.3, 0.3) === 3
      && rules.fractionPartAt('circle', 4, 0.02, 0.02) === -1 && rules.fractionPartAt('bar', 5, 0.05, 0.5) === 0 && rules.fractionPartAt('bar', 5, 0.95, 0.5) === 4 && rules.fractionPartAt('bar', 5, 0.5, 0.99) === -1);
  check('a circle is cut from the top clockwise, a bar from the left, into as many parts as asked',
    rules.fractionPartPaths('circle', 4).length === 4 && rules.fractionPartPaths('circle', 4)[0] === 'M50 50L50 4A46 46 0 0 1 96 50Z'
      && rules.fractionPartPaths('bar', 3)[0] === 'M4 4H101.33V96H4Z' && rules.fractionShapeViewBox('bar').width === 300);

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const bar = rules.normalizeFractionPickConfig({ fraction: '5/8', shape: 'bar' });
  const pickCircle = rules.normalizeFractionPickConfig({ mode: 'pick', fraction: '2/3', wrong: ['1/3', '3/4', '2/5'] });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [shade, bar, pick, pickCircle].forEach((config, index) => {
    const layout = rules.layoutFractionPick(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const card = layout && layout.fraction;
    const things = layout ? [layout.shape, layout.check, ...layout.options].filter(Boolean) : [];
    const ok = layout && inside(card.card, stage) && [card.top, card.bar, card.bottom].every((rect) => inside(rect, card.card))
      && !overlap(card.top, card.bottom) && card.top.height >= rules.FRACTION_PICK_LAYOUT.minNumber
      && things.every((rect) => inside(rect, stage) && !overlap(rect, card.card))
      && things.every((a, i) => things.every((b, j) => i === j || !overlap(a, b)))
      && (config.mode === 'shade'
        ? layout.check.height >= 40 && Math.abs(layout.shape.width / layout.shape.height - (config.shape === 'bar' ? 3 : 1)) < 1e-6
        : layout.options.length === config.options.length && layout.options.every((option, i) => option.id === config.options[i].id && option.height >= 60));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the fraction, the shape and its tick, or the shapes to pick, are whole, apart, inside the safe area and big enough', whole, detail);
  check('no fraction, no layout', rules.layoutFractionPick(852, 393, { mode: 'shade', shape: 'circle', fraction: null, options: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.fractionPick.fillMs > 0 && rules.GAME_TIMINGS_BY_KIND['fraction-pick'] === rules.GAME_TIMINGS.fractionPick && rules.GAME_GESTURES['fraction-pick'] === 'pick');
}

section('sentence_build: a sentence put together from its words');

{
  ['sentence_build', 'build_sentence', 'word_order', 'Sentence Build'].forEach((type) => {
    check(`${type} resolves to sentence-build`, rules.resolveGameKind(type, {}) === 'sentence-build');
  });
  check('a word is still its own game', rules.resolveGameKind('word_build', {}) === 'word-build');

  const ka = rules.normalizeSentenceBuildConfig({ sentence: '  ნინომ ბაღში  პატარა კატა იპოვა. ', extra_words: 'სკოლაში, ძაღლი კატა', question_image: 'https://x/cat.webp', bg_image: 'https://x/bg.webp', time_limit: 90 });
  check('the sentence a word a place, its end mark apart', ka.words.join(' ') === 'ნინომ ბაღში პატარა კატა იპოვა' && ka.ending === '.');
  check('the tiles: its words and the ones that do not belong — none of them a word of it', ka.tiles.length === 7 && ka.tiles.map((tile) => tile.word).sort().join() === ['ნინომ', 'ბაღში', 'პატარა', 'კატა', 'იპოვა', 'სკოლაში', 'ძაღლი'].sort().join());
  check('mixed, never already in order', !ka.tiles.slice(0, 5).every((tile, index) => tile.word === ka.words[index]));
  check('defaults: lives 3, the background and the picture to preload', ka.lives === 3 && ka.time_limit === 90 && ka.imageUris.join() === 'https://x/bg.webp,https://x/cat.webp');
  const ru = rules.normalizeSentenceBuildConfig({ sentence: 'Кошка спит на окне?', extra_words: ['собака', 'Собака'] });
  check('a question mark, and a word that does not belong given twice is one tile', ru.ending === '?' && ru.tiles.length === 5);
  check('no end mark is none', rules.normalizeSentenceBuildConfig({ sentence: 'Tom runs fast' }).ending === '');
  check('one word is no sentence, and no game', rules.normalizeSentenceBuildConfig({ sentence: 'Cat.' }).words.length === 0 && rules.normalizeSentenceBuildConfig({ sentence: 'Cat.' }).tiles.length === 0);
  check('ten words at most, three that do not belong', rules.normalizeSentenceBuildConfig({ sentence: 'a b c d e f g h i j k l', extra_words: 'p q r s t' }).tiles.length === 13);

  const tap = rules.resolveSentenceBuildTap;
  const game = { words: ['The', 'cat', 'sleeps'], tiles: [{ id: 'a', word: 'cat' }, { id: 'b', word: 'sleeps' }, { id: 'c', word: 'the' }, { id: 'd', word: 'dog' }] };
  check('the word that comes next goes to its place, whatever its case', JSON.stringify(tap(game, [], 'c')) === '{"type":"place","slot":0,"complete":false}');
  check('another word is a mistake', JSON.stringify(tap(game, ['c'], 'b')) === '{"type":"wrong","slot":1}' && tap(game, ['c'], 'd').type === 'wrong');
  check('the last word completes it', JSON.stringify(tap(game, ['c', 'a'], 'b')) === '{"type":"place","slot":2,"complete":true}');
  check('a tile placed already, or the sentence built, takes nothing', tap(game, ['c'], 'c').type === 'ignored' && tap(game, ['c', 'a', 'b'], 'd').type === 'ignored' && tap(game, [], 'zz').type === 'ignored');
  const twice = { words: ['a', 'cat', 'and', 'a', 'dog'], tiles: [{ id: 'x', word: 'a' }, { id: 'y', word: 'a' }] };
  check('a word the sentence has twice: either tile goes first', tap(twice, [], 'y').type === 'place' && tap(twice, ['y', 'q', 'r'], 'x').type === 'place');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const en = rules.normalizeSentenceBuildConfig({ sentence: 'The big brown dog runs in the green park every morning!', extra_words: 'cat, slowly, red' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [ka, ru, en].forEach((config, index) => {
    const layout = rules.layoutSentenceBuild(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.panel, stage) && inside(layout.tray, stage) && !overlap(layout.panel, layout.tray)
      && layout.slots.length === config.words.length && layout.slots.every((slot) => inside(slot, layout.panel))
      && layout.slots.every((a, i) => layout.slots.every((b, j) => i === j || !overlap(a, b)))
      && layout.tiles.length === config.tiles.length && layout.tiles.every((tile) => inside(tile, layout.tray) && tile.height >= 40)
      && layout.tiles.every((a, i) => layout.tiles.every((b, j) => i === j || !overlap(a, b)))
      // A tile flies into the place of its word: of the same spelling, they are the same size.
      && config.tiles.every((tile, i) => { const slot = config.words.findIndex((word) => word === tile.word); return slot < 0 || Math.abs(layout.slots[slot].width - layout.tiles[i].width) < 1e-6; })
      && (config.ending ? inside(layout.ending, layout.panel) && !layout.slots.some((slot) => overlap(slot, layout.ending)) : layout.ending === null)
      && (config.questionImage ? inside(layout.picture, layout.panel) && !layout.slots.some((slot) => overlap(slot, layout.picture)) : layout.picture === null);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the sentence, its end mark and its picture on the panel, the tiles below, apart, inside the safe area and big enough to hit', whole, detail);
  check('no sentence, no layout', rules.layoutSentenceBuild(852, 393, { words: [], tiles: [], ending: '', questionImage: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.sentenceBuild.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['sentence-build'] === rules.GAME_TIMINGS.sentenceBuild && rules.GAME_GESTURES['sentence-build'] === 'tap');
}

section('syllable_build: a word put together from its syllables');

{
  ['syllable_build', 'build_syllables', 'Syllable Build'].forEach((type) => {
    check(`${type} resolves to syllable-build`, rules.resolveGameKind(type, {}) === 'syllable-build');
  });
  check('a word of letters and a sentence of words are still their own games', rules.resolveGameKind('word_build', {}) === 'word-build' && rules.resolveGameKind('sentence_build', {}) === 'sentence-build');

  const ka = rules.normalizeSyllableBuildConfig({ word: ' ბა-ყა-ყი ', extra_syllables: 'ყუ, ბი ყა', question_image: 'https://x/frog.webp', bg_image: 'https://x/bg.webp', time_limit: 90 });
  check('the word cut at its hyphens, a syllable a place, and whole', ka.syllables.join('|') === 'ბა|ყა|ყი' && ka.word === 'ბაყაყი');
  check('the tiles: its syllables and the ones that do not belong — none of them a syllable of it', ka.tiles.length === 5 && ka.tiles.map((tile) => tile.syllable).sort().join() === ['ბა', 'ყა', 'ყი', 'ყუ', 'ბი'].sort().join());
  check('mixed, never already in order', !ka.tiles.slice(0, 3).every((tile, index) => tile.syllable === ka.syllables[index]));
  check('defaults: lives 3, the background and the picture to preload', ka.lives === 3 && ka.time_limit === 90 && ka.imageUris.join() === 'https://x/bg.webp,https://x/frog.webp');
  const ru = rules.normalizeSyllableBuildConfig({ word: 'Ма-ма', extra_syllables: ['па', 'Па', 'ма'] });
  check('a capital is its small letter; a syllable that does not belong given twice, or of the word, is one tile or none', ru.syllables.join('|') === 'ма|ма' && ru.tiles.length === 3);
  check('a word that has a syllable twice: two tiles of it', ru.tiles.filter((tile) => tile.syllable === 'ма').length === 2);
  check('what is no letter is left out of a syllable', rules.normalizeSyllableBuildConfig({ word: 'ap-ple!' }).syllables.join('|') === 'ap|ple');
  check('one syllable is no word to build, and no game', rules.normalizeSyllableBuildConfig({ word: 'კატა' }).syllables.length === 0 && rules.normalizeSyllableBuildConfig({ word: 'კატა' }).tiles.length === 0);
  check('six syllables at most, three that do not belong', rules.normalizeSyllableBuildConfig({ word: 'a-b-c-d-e-f-g-h', extra_syllables: 'p q r s t' }).tiles.length === 9);

  const tap = rules.resolveSyllableBuildTap;
  const game = { syllables: ['მა', 'მა', 'ლო'], tiles: [{ id: 'a', syllable: 'ლო' }, { id: 'b', syllable: 'მა' }, { id: 'c', syllable: 'მა' }, { id: 'd', syllable: 'ბა' }] };
  check('the syllable that comes next goes to its place, either tile of it', JSON.stringify(tap(game, [], 'c')) === '{"type":"place","slot":0,"complete":false}' && tap(game, ['c'], 'b').type === 'place');
  check('another syllable is a mistake', JSON.stringify(tap(game, ['c'], 'a')) === '{"type":"wrong","slot":1}' && tap(game, ['c'], 'd').type === 'wrong');
  check('the last syllable completes it', JSON.stringify(tap(game, ['c', 'b'], 'a')) === '{"type":"place","slot":2,"complete":true}');
  check('a tile placed already, or the word built, takes nothing', tap(game, ['c'], 'c').type === 'ignored' && tap(game, ['c', 'b', 'a'], 'd').type === 'ignored' && tap(game, [], 'zz').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const en = rules.normalizeSyllableBuildConfig({ word: 'wa-ter-mel-on-sea-son', extra_syllables: 'mal ter sum' });
  const pic = rules.normalizeSyllableBuildConfig({ word: 'პო-მი-დო-რი', extra_syllables: 'პა მე', question_image: 'https://x/t.webp' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let joined = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [ka, ru, en, pic].forEach((config, index) => {
    const layout = rules.layoutSyllableBuild(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.panel, stage) && inside(layout.tray, stage) && !overlap(layout.panel, layout.tray)
      && inside(layout.strip, layout.panel)
      && layout.slots.length === config.syllables.length && layout.slots.every((slot) => inside(slot, layout.strip))
      && layout.tiles.length === config.tiles.length && layout.tiles.every((tile) => inside(tile, layout.tray) && tile.height >= 40)
      && layout.tiles.every((a, i) => layout.tiles.every((b, j) => i === j || !overlap(a, b)))
      && layout.tileTexts.every((text, i) => inside(text, layout.tiles[i]))
      && (config.questionImage ? inside(layout.picture, layout.panel) && !overlap(layout.picture, layout.strip) : layout.picture === null);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    if (!layout) return;
    // The places touch and fill the strip; a syllable's writing lands where the whole word has its letters.
    const em = layout.line / rules.TEXT_ART.lineHeight;
    const glyphs = rules.layoutTextLine(config.word).glyphs;
    const wordInk = layout.strip.left + rules.SYLLABLE_BUILD_LAYOUT.stripPad * layout.line;
    let letter = 0;
    const lands = config.syllables.every((syllable, i) => {
      const x = glyphs[letter].x;
      letter += [...syllable].length;
      return Math.abs(layout.slotTexts[i].left + rules.TEXT_ART.pad * em - (wordInk + x * em)) < 1e-6
        && Math.abs(layout.slotTexts[i].width - rules.textLineUnits(syllable) * layout.line) < 1e-6;
    });
    const last = layout.slots[layout.slots.length - 1];
    const touch = layout.slots.every((slot, i) => (i === 0
      ? Math.abs(slot.left - layout.strip.left) < 1e-6
      : Math.abs(layout.slots[i - 1].left + layout.slots[i - 1].width - slot.left) < 1e-6))
      && Math.abs(last.left + last.width - (layout.strip.left + layout.strip.width)) < 1e-6;
    // A tile's writing is as big as its syllable's in the word: it flies, it is never scaled.
    const sameSize = config.tiles.every((tile, i) => Math.abs(layout.tileTexts[i].width - rules.textLineUnits(tile.syllable) * layout.line) < 1e-6
      && Math.abs(layout.tileTexts[i].height - layout.line) < 1e-6);
    if (!(lands && touch && sameSize) && joined) { joined = false; detail = `${w}x${h} config ${index} joined: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the strip and its picture on the panel, the tiles below, apart, inside the safe area and big enough to hit', whole, detail);
  check('the places touch, one strip; a syllable lands where the whole word writes its letters, at the size it had on its tile', joined, detail);
  check('no word, no layout', rules.layoutSyllableBuild(852, 393, { syllables: [], tiles: [], questionImage: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.syllableBuild.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['syllable-build'] === rules.GAME_TIMINGS.syllableBuild && rules.GAME_GESTURES['syllable-build'] === 'tap');
}

section('word_dictation: a word heard and typed');

{
  ['word_dictation', 'dictation', 'Word Dictation'].forEach((type) => {
    check(`${type} resolves to word-dictation`, rules.resolveGameKind(type, {}) === 'word-dictation');
  });
  check('a typed example is still its own game', rules.resolveGameKind('math_input', {}) === 'math-input');

  const ka = rules.normalizeWordDictationConfig({ word: ' დათვი ', keys: 'ა ბ გ დ ე ვ თ', question_image: 'https://x/bear.webp', bg_image: 'https://x/bg.webp', time_limit: 120 });
  check('the word a letter a cell', ka.letters.join('') === 'დათვი');
  check('the keys given, every letter of the word among them, in the alphabet\'s order', ka.keys.join('') === 'აბგდევთი');
  check('defaults: lives 3, the background and the picture to preload', ka.lives === 3 && ka.time_limit === 120 && ka.imageUris.join() === 'https://x/bg.webp,https://x/bear.webp');
  check('no keys given: the word\'s whole alphabet', rules.normalizeWordDictationConfig({ word: 'кот' }).keys.join('') === rules.LETTER_ALPHABETS.ru
    && rules.normalizeWordDictationConfig({ word: 'ბავშვი' }).keys.length === 33);
  check('keys written together, as a list, or with a capital, all read; another alphabet\'s left out', rules.normalizeWordDictationConfig({ word: 'Мама', keys: ['Мп', 'аzо'] }).keys.join('') === 'амоп');
  check('a word of one letter is no game', rules.normalizeWordDictationConfig({ word: 'а' }).letters.length === 0 && rules.normalizeWordDictationConfig({ word: 'а' }).keys.length === 0);

  const press = rules.pressWordDictationKey;
  check('a letter fills the next cell while one is empty, and no more', press(['д'], 'а', 3).join('') === 'да' && press(['д', 'а', 'м'], 'а', 3).join('') === 'дам');
  check('the arrow wipes the last letter; the tick types nothing', press(['д', 'а'], rules.WORD_DICTATION_ERASE, 3).join('') === 'д' && press([], rules.WORD_DICTATION_ERASE, 3).length === 0
    && press(['д'], rules.WORD_DICTATION_ENTER, 3).join('') === 'д');

  const entry = rules.resolveWordDictationEntry;
  const word = { letters: ['ლ', 'ო', 'მ', 'ი'] };
  check('the tick asks nothing while a cell is empty', entry(word, ['ლ', 'ო']).type === 'ignored');
  check('the word is right letter for letter', entry(word, ['ლ', 'ო', 'მ', 'ი']).type === 'right');
  check('a wrong word: its wrong letters, and what stays — the letters before the first of them',
    JSON.stringify(entry(word, ['ლ', 'ი', 'მ', 'ო'])) === '{"type":"wrong","wrongAt":[1,3],"keep":1}'
    && JSON.stringify(entry(word, ['ა', 'ო', 'მ', 'ი'])) === '{"type":"wrong","wrongAt":[0],"keep":0}');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const all = rules.normalizeWordDictationConfig({ word: 'ბავშვი', question_image: 'https://x/c.webp' });
  const long = rules.normalizeWordDictationConfig({ word: 'სამზარეულო' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [740, 340, { top: 56 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [ka, all, long].forEach((config, index) => {
    const layout = rules.layoutWordDictation(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.panel, stage) && inside(layout.pad, stage) && !overlap(layout.panel, layout.pad)
      && layout.cells.length === config.letters.length && layout.cells.every((cell) => inside(cell, layout.panel))
      && layout.cells.every((a, i) => layout.cells.every((b, j) => i === j || !overlap(a, b)))
      && layout.keys.length === config.keys.length + 2 && layout.keys.every((key) => inside(key, layout.pad) && key.height >= 36)
      && layout.keys.every((a, i) => layout.keys.every((b, j) => i === j || !overlap(a, b)))
      // The letters first, in the alphabet's order; wiping and the tick last.
      && layout.keys.map((key) => key.key).join('|') === [...config.keys, 'erase', 'enter'].join('|')
      && (config.questionImage ? inside(layout.picture, layout.panel) && !layout.cells.some((cell) => overlap(cell, layout.picture)) : layout.picture === null);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the cells and the picture on the panel, the pad below — all 33 letters too — apart, inside the safe area and big enough to hit', whole, detail);
  check('no word, no layout', rules.layoutWordDictation(852, 393, { letters: [], keys: [], questionImage: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.wordDictation.wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['word-dictation'] === rules.GAME_TIMINGS.wordDictation && rules.GAME_GESTURES['word-dictation'] === 'pick');
}

section('letter_trace: a letter traced with a finger');

{
  ['letter_trace', 'trace_letter', 'Letter Trace'].forEach((type) => {
    check(`${type} resolves to letter-trace`, rules.resolveGameKind(type, {}) === 'letter-trace');
  });

  const ka = rules.LETTER_SETS.ka;
  const missing = [...ka].filter((char) => !rules.LETTER_STROKES[char] || rules.LETTER_STROKES[char].length === 0);
  check('every Georgian letter has its strokes', missing.length === 0, missing.join(''));
  let inBox = true;
  let even = true;
  let detail = '';
  for (const char of ka) {
    const shape = rules.glyphShape(char);
    for (const flat of rules.LETTER_STROKES[char]) {
      if (flat.length < 8 || flat.length % 2) { inBox = false; detail = `${char}: a stroke of ${flat.length / 2} points`; }
      for (let k = 0; k + 1 < flat.length; k += 2) {
        const [x, y] = [flat[k], flat[k + 1]];
        // Inside the letter's ink box, a little round it for the pen's tip.
        if (x < shape.box.x - 30 || x > shape.box.x + shape.box.width + 30 || y < shape.box.y - 30 || y > shape.box.y + shape.box.height + 30) { inBox = false; detail = `${char}: ${x},${y} outside`; }
        if (k >= 2 && Math.hypot(x - flat[k - 2], y - flat[k - 1]) > 34) { even = false; detail = `${char}: points ${Math.round(Math.hypot(x - flat[k - 2], y - flat[k - 1]))} apart`; }
      }
    }
  }
  check('every stroke runs inside its letter, its points no more than a step apart', inBox && even, detail);
  check('the letters of two strokes have two, the others one', [...'დლღტქჭჯ'].every((char) => rules.LETTER_STROKES[char].length === 2)
    && [...ka].filter((char) => !'დლღტქჭჯ'.includes(char)).every((char) => rules.LETTER_STROKES[char].length === 1));

  const one = rules.normalizeLetterTraceConfig({ text: 'ბ', question_image: 'https://x/frog.webp', bg_image: 'https://x/bg.webp', time_limit: 120 });
  check('one letter: its strokes, twice over, the picture and the background to preload', one.text === 'ბ' && one.strokes.length === 1 && one.rounds === 2
    && one.letters[0].x === 0 && one.letters[0].path.length > 20 && one.imageUris.join() === 'https://x/bg.webp,https://x/frog.webp');
  const word = rules.normalizeLetterTraceConfig({ text: 'დედა!x' });
  check('a short word: its letters side by side, every stroke of each in order; what has no strokes left out', word.text === 'დედა'
    && word.letters.every((letter, index) => index === 0 || letter.x > word.letters[index - 1].x)
    && word.strokes.length === 2 + 1 + 2 + 1 && word.strokes.map((stroke) => stroke.letter).join('') === '001223'
    && word.strokes[2].points[0].x > word.letters[1].x - 50);
  check('four letters at most; nothing known, nothing to trace', rules.normalizeLetterTraceConfig({ text: 'აბგდე' }).letters.length === 4
    && rules.normalizeLetterTraceConfig({ text: 'cat' }).strokes.length === 0);

  const game = rules.normalizeLetterTraceConfig({ text: 'ო' });
  const pts = game.strokes[0].points;
  const touch = rules.letterTraceTouch;
  const move = rules.resolveLetterTraceMove;
  check('a finger put down at the start takes the stroke up; far from it, not', touch(game, { stroke: 0, point: 0 }, pts[0]) && !touch(game, { stroke: 0, point: 0 }, pts[Math.floor(pts.length / 2)]));
  check('and where the ink stopped, later', touch(game, { stroke: 0, point: 20 }, { x: pts[20].x + 40, y: pts[20].y }));
  const ahead = move(game, { stroke: 0, point: 0 }, pts[5]);
  check('along the line the ink goes on, as far as the finger', ahead.type === 'move' && ahead.point >= 5 && !ahead.done);
  const back = move(game, { stroke: 0, point: 10 }, pts[3]);
  check('never back', back.type === 'move' && back.point === 10);
  const far = move(game, { stroke: 0, point: 0 }, { x: pts[0].x + 400, y: pts[0].y });
  check('off the line: the ink stays where it was', far.type === 'off' && far.point === 0);
  const jump = move(game, { stroke: 0, point: 0 }, pts[pts.length - 1]);
  check('never jumping ahead to a part of the path far along it, however near on the screen', jump.point < 12);
  let progress = { stroke: 0, point: 0 };
  let done = false;
  for (let index = 1; index < pts.length && !done; index++) {
    const step = move(game, progress, pts[index]);
    if (step.type === 'move') { progress = { stroke: 0, point: step.point }; done = step.done; }
  }
  check('followed to its end, the stroke is done', done);
  const bowl = rules.normalizeLetterTraceConfig({ text: 'ბ' }).strokes[0].points;
  const end = bowl[bowl.length - 1];
  // ბ's bowl closes where it began: its last point is near the junction passed early on.
  const early = bowl.findIndex((p) => Math.hypot(p.x - end.x, p.y - end.y) < 40);
  check('a loop that closes on itself is not cut short where it passes its own end', early > 0 && early < bowl.length - 20
    && move({ strokes: [{ letter: 0, points: bowl }] }, { stroke: 0, point: early }, end).point < early + 12);

  const lettersDone = (progress, traced) => rules.letterTraceLettersDone(word, progress, traced).map((value) => (value ? 1 : 0)).join('');
  check('a letter is drawn whole once each of its strokes is traced: დ of two strokes, then ე, then all at the end',
    lettersDone({ stroke: 0, point: 5 }) === "0000" && lettersDone({ stroke: 1, point: 0 }) === "0000" && lettersDone({ stroke: 2, point: 0 }) === "1000"
      && lettersDone({ stroke: 3, point: 0 }) === "1100" && lettersDone({ stroke: 0, point: 0 }, true) === "1111");
  const tall = Math.min(...[...ka].map((char) => rules.glyphShape(char).box.y));
  const deep = Math.max(...[...ka].map((char) => rules.glyphShape(char).box.y + rules.glyphShape(char).box.height));
  const smallTop = -rules.glyphShape('ა').box.y;
  const lines = rules.LETTER_TRACE_LAYOUT.lines;
  check("the copybook's lines are the letters' own: the tall ones' top, the small ones' (ა), the line, the deep ones' foot",
    Math.abs(tall - lines[0]) <= 10 && Math.abs(-smallTop - lines[1]) <= 6 && lines[2] === 0 && Math.abs(deep - lines[3]) <= 6
      && rules.LETTER_TRACE_LAYOUT.top < tall && rules.LETTER_TRACE_LAYOUT.bottom > deep,
    `tall ${tall}, small ${-smallTop}, deep ${deep}`);
  check('the ink is broad enough to fill a letter behind the finger, not draw a line through it', rules.LETTER_TRACE_LAYOUT.ink >= 180);

  const at = rules.letterTracePointAt;
  check('the dot that shows the way starts at the start and ends at the end', Math.hypot(at(pts, 0).x - pts[0].x, at(pts, 0).y - pts[0].y) < 1e-6
    && Math.hypot(at(pts, 1).x - pts[pts.length - 1].x, at(pts, 1).y - pts[pts.length - 1].y) < 1e-6);

  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [390, 700, { top: 60 }]];
  let fits = true;
  stages.forEach(([w, h, insets]) => [one, word].forEach((config, index) => {
    const layout = rules.layoutLetterTrace(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const first = rules.letterTraceToStage(layout, { x: 0, y: rules.LETTER_TRACE_LAYOUT.top });
    const lastX = rules.letterTraceToStage(layout, { x: config.width, y: rules.LETTER_TRACE_LAYOUT.bottom });
    const back = rules.letterTraceFromStage(layout, rules.letterTraceToStage(layout, { x: 123, y: -456 }));
    const ok = layout && inside(layout.panel, stage) && layout.scale > 0
      && first.x >= layout.panel.left && lastX.x <= layout.panel.left + layout.panel.width + 1e-6
      && first.y >= layout.panel.top - 1e-6 && lastX.y <= layout.panel.top + layout.panel.height + 1e-6
      && Math.abs(back.x - 123) < 1e-6 && Math.abs(back.y + 456) < 1e-6
      && (config.questionImage ? inside(layout.picture, layout.panel) && layout.picture.left + layout.picture.width <= first.x : layout.picture === null);
    if (!ok && fits) { fits = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the sheet, its lines and the letters inside the safe area, the picture before them', fits, detail);
  check('nothing to trace, no layout', rules.layoutLetterTrace(852, 393, { width: 0, questionImage: null, letters: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.letterTrace.demoMs > 0 && rules.GAME_TIMINGS_BY_KIND['letter-trace'] === rules.GAME_TIMINGS.letterTrace && rules.GAME_GESTURES['letter-trace'] === 'drag');
}

section('text_order: strips of writing put in their order');

{
  ['text_order', 'story_order', 'Text Order'].forEach((type) => {
    check(`${type} resolves to text-order`, rules.resolveGameKind(type, {}) === 'text-order');
  });
  check('a sentence of words and a row of pictures are still their own games', rules.resolveGameKind('sentence_order', {}) === 'sentence-build' && rules.resolveGameKind('images_order', {}) === 'images_order');

  const story = ['ირაკლი სკოლაში წავიდა.', 'ბიჭებმა ზაფხულის ამბები მოუყვნენ.', 'ზარი დაირეკა.', 'მასწავლებელმა წიგნები დაურიგა.'];
  const ka = rules.normalizeTextOrderConfig({ strips: story, bg_image: 'https://x/bg.webp', question_image: 'https://x/school.webp', time_limit: 120 });
  check('the order is the strips as written; every strip is there once', ka.order.join('|') === story.join('|') && ka.strips.length === 4 && ka.strips.map((strip) => strip.text).sort().join('|') === [...story].sort().join('|'));
  check('defaults: no example, lives 3, the background and the picture to preload', ka.example === 0 && ka.lives === 3 && ka.time_limit === 120 && ka.imageUris.join() === 'https://x/bg.webp,https://x/school.webp');
  let mixed = true;
  for (let round = 0; round < 200; round += 1) {
    const config = rules.normalizeTextOrderConfig({ strips: story });
    if (config.strips[0].text === story[0] || config.strips.every((strip, index) => strip.text === story[index])) mixed = false;
    const three = rules.normalizeTextOrderConfig({ strips: story.slice(0, 3), show_example: 1 });
    if (three.strips[0].text !== story[0] || three.strips[1].text !== story[2]) mixed = false;
  }
  check('mixed, never in order already, and the one that comes first never on top (with an example: the next)', mixed);
  check('a text of a strip a line is read too, its spaces made one', rules.normalizeTextOrderConfig({ strips: ' ა  ბ \n\n გ\r\nდ ' }).order.join('|') === 'ა ბ|გ|დ');
  check('five strips at most; one strip is no game', rules.normalizeTextOrderConfig({ strips: ['1', '2', '3', '4', '5', '6', '7'] }).strips.length === 5
    && rules.normalizeTextOrderConfig({ strips: ['ერთი'] }).strips.length === 0 && rules.normalizeTextOrderConfig({}).order.length === 0);
  const shown = rules.normalizeTextOrderConfig({ strips: story, show_example: '1' });
  check('show_example stands the first in place from the start, on top', shown.example === 1 && shown.strips[0].text === story[0]
    && rules.textOrderStartPlaced(shown).join() === shown.strips[0].id && rules.textOrderStartPlaced(ka).length === 0);
  check('show_example is read as true, 1, or "yes", and never with two strips', rules.normalizeTextOrderConfig({ strips: story, show_example: true }).example === 1
    && rules.normalizeTextOrderConfig({ strips: story, show_example: 'yes' }).example === 1
    && rules.normalizeTextOrderConfig({ strips: story, show_example: 0 }).example === 0
    && rules.normalizeTextOrderConfig({ strips: ['ა', 'ბ'], show_example: 1 }).example === 0);

  const tap = rules.resolveTextOrderTap;
  const game = { order: ['ა', 'ბ', 'გ'], strips: [{ id: 'c', text: 'გ' }, { id: 'a', text: 'ა' }, { id: 'b', text: 'ბ' }] };
  check('the strip that comes next goes to the next row', JSON.stringify(tap(game, [], 'a')) === '{"type":"place","slot":0,"complete":false}' && tap(game, ['a'], 'b').type === 'place');
  check('another strip is a mistake', JSON.stringify(tap(game, ['a'], 'c')) === '{"type":"wrong","slot":1}');
  check('the last strip completes it', JSON.stringify(tap(game, ['a', 'b'], 'c')) === '{"type":"place","slot":2,"complete":true}');
  check('a strip placed already, all in place, or a strip the game has not, takes nothing', tap(game, ['a'], 'a').type === 'ignored' && tap(game, ['a', 'b', 'c'], 'c').type === 'ignored' && tap(game, [], 'zz').type === 'ignored');
  check('two strips that read the same are either of them', tap({ order: ['ა', 'ა', 'ბ'], strips: [{ id: 'x', text: 'ბ' }, { id: 'y', text: 'ა' }, { id: 'z', text: 'ა' }] }, ['z'], 'y').type === 'place');
  check('the rows: those placed in their order, then the rest as they stood', rules.textOrderRows(game, ['a', 'b']).join() === 'a,b,c' && rules.textOrderRows(game, ['a']).join() === 'a,c,b' && rules.textOrderRows(game, []).join() === 'c,a,b');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  // Five strips of sixty characters, the most a game has, on the smallest phones on their side.
  const longest = ['თეკლე დილით ადრე ადგა და სკოლაში ფეხით წავიდა მეგობართან.', 'სალომემ ბროწეული ბებიასთან ერთად შეჭამა ბაღში, ხის ქვეშ.', 'ბიჭებმა ზაფხულის ამბები მოუყვნენ მასწავლებელს და ერთმანეთს.', 'მასწავლებელმა ახალი წიგნები დაურიგა ყველა ბავშვს კლასში.', 'ზარი დაირეკა და ბავშვები ეზოში გაიქცნენ სათამაშოდ ერთად.'];
  check('the longest strips are of the most characters a game takes', longest.every((text) => text.length <= rules.TEXT_ORDER_CHARS_MAX && text.length >= 55));
  const configs = [
    ka,
    rules.normalizeTextOrderConfig({ strips: longest }),
    rules.normalizeTextOrderConfig({ strips: longest, question_image: 'https://x/p.webp' }),
    rules.normalizeTextOrderConfig({ strips: ['ბატი', 'გედი', 'თევზი', 'კატა', 'ლომი'] }),
    rules.normalizeTextOrderConfig({ strips: ['Помой руки.', 'Почисти банан.', 'Нарежь банан кружочками.'], show_example: 1, question_image: 'https://x/p.webp' }),
  ];
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [667, 375, { top: 56, left: 64 }], [640, 360, { top: 52, left: 60 }], [568, 320, { top: 52, left: 56 }], [1250, 750, {}], [1024, 768, { top: 70 }], [390, 700, { top: 60 }]];
  let whole = true;
  let readable = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutTextOrder(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const row = layout && layout.rows[0];
    const ok = layout && layout.rows.length === config.strips.length
      && layout.rows.every((rect) => inside(rect, stage) && Math.abs(rect.height - row.height) < 1e-6 && Math.abs(rect.width - row.width) < 1e-6 && rect.height >= 44)
      && layout.rows.every((a, i) => layout.rows.every((b, j) => i === j || !overlap(a, b)))
      && inside({ left: row.left + layout.badge.left, top: row.top + layout.badge.top, width: layout.badge.width, height: layout.badge.height }, row)
      && layout.lines.length === config.strips.length
      && layout.lines.every((parts, i) => parts.join(' ') === config.strips[i].text
        && layout.textTops[i] >= 0 && layout.textTops[i] + parts.length * layout.line <= row.height + 1e-6
        && parts.every((part) => layout.textLeft + rules.textLineUnits(part) * layout.line <= row.width + 1e-6))
      && (config.questionImage ? inside(layout.picture, stage) && layout.rows.every((rect) => !overlap(rect, layout.picture)) : layout.picture === null)
      && inside(layout.bounds, stage);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    // A phone on its side writes the longest strips at a book's size at least, the stories of the course bigger:
    // judged by how tall the small letters stand (ა's height), so that a new face is judged fairly — FiraGO's
    // were 9.06 and 10.66 px at 17 and 20 px, before the Georgian letters became Noto's (owner, 2026-11-29).
    const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
    const least = index === 0 || index === 3 ? 10.5 : 9;
    if (layout && w >= 560 && h < 450 && layout.line * small < least && readable) { readable = false; detail = `${w}x${h} config ${index}: small letters ${layout.line * small} px`; }
  }));
  check('on every stage the strips stand in one column of equal rows, apart, inside the safe area, big enough to hit, the picture beside them', whole, detail);
  check('on the smallest phone on its side five strips of sixty characters are read, a story of four bigger', readable, detail);
  const short = rules.layoutTextOrder(1024, 768, configs[3], {});
  check('a word a strip makes a narrower column than a sentence, its writing at its biggest', short.rows[0].width < rules.layoutTextOrder(1024, 768, configs[1], {}).rows[0].width && short.line > rules.TEXT_ORDER_LAYOUT.maxLine - 0.01);
  check('a strip too long for one line beside a picture takes two rather than tiny letters', Math.max(...rules.layoutTextOrder(667, 375, configs[2], { top: 56, left: 64 }).lines.map((parts) => parts.length)) === 2);
  const squat = rules.layoutTextOrder(568, 240, configs[1], { top: 40 });
  check('a stage too short for five strips a finger high takes them lower, never none', squat !== null && squat.rows.every((rect) => rect.height >= rules.TEXT_ORDER_LAYOUT.leastRow - 1e-6));
  check('no strips, no layout', rules.layoutTextOrder(852, 393, { strips: [], questionImage: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.textOrder.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['text-order'] === rules.GAME_TIMINGS.textOrder && rules.GAME_GESTURES['text-order'] === 'tap');
}

section('text_gaps: a paragraph with gaps and a bank of words');

{
  ['text_gaps', 'fill_gaps', 'Text Gaps', 'cloze'].forEach((type) => {
    check(`${type} resolves to text-gaps`, rules.resolveGameKind(type, {}) === 'text-gaps');
  });
  check('a sentence of words and strips in order are still their own games', rules.resolveGameKind('sentence_build', {}) === 'sentence-build' && rules.resolveGameKind('text_order', {}) === 'text-order');

  const autumn = 'შემოდგომა მოვიდა. ტყეში ფოთლები [ყვითლდება]. ციყვი თხილს [აგროვებს]. ფრინველები თბილ ქვეყნებში [მიფრინავენ]. ბავშვები პარკში [სეირნობენ].';
  const ka = rules.normalizeTextGapsConfig({ text: autumn, extra: 'აგროვებენ\nმიფრინავს', bg_image: 'https://x/bg.webp', time_limit: 150 });
  check('the gaps are read in their order', ka.answers.join('|') === 'ყვითლდება|აგროვებს|მიფრინავენ|სეირნობენ');
  check('the paragraph keeps its words and the marks that cling to a gap',
    ka.pieces.length === 15 && JSON.stringify(ka.pieces[4].parts) === '[{"type":"gap","gap":0},{"type":"text","text":"."}]'
      && JSON.stringify(ka.pieces[0].parts) === '[{"type":"text","text":"შემოდგომა"}]');
  check('the bank: a word a gap and the extra ones, each once', ka.bank.length === 6
    && ka.bank.map((chip) => chip.text).sort().join('|') === ['ყვითლდება', 'აგროვებს', 'მიფრინავენ', 'სეირნობენ', 'აგროვებენ', 'მიფრინავს'].sort().join('|')
    && new Set(ka.bank.map((chip) => chip.id)).size === 6);
  check('defaults: no example, lives 3, the background to preload', ka.example === 0 && ka.lives === 3 && ka.time_limit === 150 && ka.imageUris.join() === 'https://x/bg.webp');
  let mixed = true;
  for (let round = 0; round < 200; round += 1) {
    const config = rules.normalizeTextGapsConfig({ text: autumn, extra: 'აგროვებენ' });
    if (config.bank[0].text === 'ყვითლდება' || config.answers.every((answer, index) => config.bank[index].text === answer)) mixed = false;
    const shown = rules.normalizeTextGapsConfig({ text: autumn, show_example: 1 });
    if (shown.bank[0].text === 'აგროვებს' || shown.bank.some((chip) => chip.text === 'ყვითლდება')) mixed = false;
  }
  check('mixed: the next gap\'s word never first, never all in order; the example\'s word not in the bank', mixed);
  check('a gap may hold two words, a gap glued to a word keeps the word, a bracket left open is dropped',
    rules.parseTextGaps('ის [თაფლად  დნება], როცა ხედავს. ბიჭი[ს] [').answers.join('|') === 'თაფლად დნება|ს'
      && rules.parseTextGaps('ის [თაფლად დნება], როცა ხედავს. ბიჭი[ს] [').pieces.length === 5
      && JSON.stringify(rules.parseTextGaps('ბიჭი[ს]').pieces[0].parts) === '[{"type":"text","text":"ბიჭი"},{"type":"gap","gap":0}]');
  check('lines are made one paragraph; an empty bracket is no gap', rules.parseTextGaps(' ა [ბ]\n\nგ [] დ ').pieces.map((piece) => piece.parts.length).join() === '1,1,1,1' && rules.parseTextGaps('ა [ბ]\nგ [] დ').answers.length === 1);
  const seven = rules.normalizeTextGapsConfig({ text: '[ა] [ბ] [გ] [დ] [ე] [ვ] [ზ]' });
  check('five gaps at most: the rest stand written in', seven.answers.length === 5 && seven.pieces.length === 7 && JSON.stringify(seven.pieces[6].parts) === '[{"type":"text","text":"ზ"}]');
  check('one gap is no game', rules.normalizeTextGapsConfig({ text: 'ციყვი თხილს [აგროვებს].' }).answers.length === 0 && rules.normalizeTextGapsConfig({ text: 'ციყვი თხილს [აგროვებს].' }).pieces.length === 0 && rules.normalizeTextGapsConfig({}).bank.length === 0);
  const extras = rules.normalizeTextGapsConfig({ text: autumn, extra: ['აგროვებს', 'მიფრინავს', 'მიფრინავს', 'Აგროვებენ', 'სეირნობს'] });
  check('an extra word that is a gap\'s word or twice is dropped, two at most', extras.bank.length === 6 && extras.bank.filter((chip) => chip.id.startsWith('extra_')).sort((a, b) => a.id.localeCompare(b.id)).map((chip) => chip.text).join('|') === 'მიფრინავს|Აგროვებენ');
  check('show_example is read as true, 1, or "yes", and never with two gaps', rules.normalizeTextGapsConfig({ text: autumn, show_example: 'yes' }).example === 1
    && rules.normalizeTextGapsConfig({ text: autumn, show_example: 0 }).example === 0
    && rules.normalizeTextGapsConfig({ text: 'ა [ბ] [გ]', show_example: 1 }).example === 0);

  const tap = rules.resolveTextGapsTap;
  const game = { answers: ['ა', 'ბ', 'გ'], example: 0, bank: [{ id: 'c', text: 'გ' }, { id: 'x', text: 'ე' }, { id: 'a', text: 'ა' }, { id: 'b', text: 'ბ' }] };
  check('the word of the gap that glows goes to it', JSON.stringify(tap(game, [], 'a')) === '{"type":"place","gap":0,"complete":false}' && tap(game, ['a'], 'b').type === 'place');
  check('another word, or an extra one, is a mistake', JSON.stringify(tap(game, ['a'], 'c')) === '{"type":"wrong","gap":1}' && tap(game, [], 'x').type === 'wrong');
  check('the last gap completes it', JSON.stringify(tap(game, ['a', 'b'], 'c')) === '{"type":"place","gap":2,"complete":true}');
  check('a word placed already, all gaps filled, or a word the game has not, takes nothing', tap(game, ['a'], 'a').type === 'ignored' && tap(game, ['a', 'b', 'c'], 'x').type === 'ignored' && tap(game, [], 'zz').type === 'ignored');
  check('with an example the second gap glows first', JSON.stringify(tap({ ...game, example: 1 }, [], 'b')) === '{"type":"place","gap":1,"complete":false}' && tap({ ...game, example: 1 }, [], 'a').type === 'wrong');
  check('two words that read the same are either of them, whatever their case', tap({ answers: ['და', 'და'], example: 0, bank: [{ id: 'p', text: 'და' }, { id: 'q', text: 'და' }] }, ['q'], 'p').type === 'place'
    && tap({ answers: ['Белка'], example: 0, bank: [{ id: 'p', text: 'белка' }] }, [], 'p').type === 'place');
  check('the gap that glows, and what stands in each', rules.textGapsNextGap(game, ['a']) === 1 && rules.textGapsNextGap(game, ['a', 'b', 'c']) === -1
    && JSON.stringify(rules.textGapsInGap({ ...game, example: 1 }, ['b'], 0)) === '{"type":"example","text":"ა"}'
    && JSON.stringify(rules.textGapsInGap({ ...game, example: 1 }, ['b'], 1)) === '{"type":"chip","chipId":"b"}'
    && rules.textGapsInGap(game, ['a'], 2).type === 'empty');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  // Sixty words and five gaps, a long word among them, and two extra words: the most a game has.
  const longest = 'ტყე ჩვენი ძალიან საიმედო და ერთგული მეგობარია. ის გვაძლევს სუფთა [ჰაერს], წყაროს წყალს და გემრიელ კენკრას. ტყეში ბევრი ცხოველი და ფრინველი [ბინადრობს], ზაფხულში აქ ყოველთვის გრილა და მშვიდი ჩრდილი დგას. შემოდგომაზე ხეებს ფოთლები [სცვივა], ციყვები თხილს, წაბლს და რკოს ზამთრისთვის [აგროვებენ]. ადამიანებმა ტყეს უნდა [გაუფრთხილდნენ], რადგან ტყე ჩვენი სახლის ნაწილია და მის გარეშე სიცოცხლე ძნელია. ბავშვებო, ტყე ყველამ ერთად დავიცვათ.';
  check('the longest paragraph has the most words a game takes', longest.replace(/[[\]]/g, '').split(/\s+/).length === rules.TEXT_GAPS_WORDS_MAX);
  const configs = [
    ka,
    rules.normalizeTextGapsConfig({ text: longest, extra: 'ბინადრობენ\nაგროვებს' }),
    rules.normalizeTextGapsConfig({ text: longest, extra: 'ბინადრობენ', show_example: 1 }),
    rules.normalizeTextGapsConfig({ text: 'Осень пришла. Листья [желтеют]. Белка [собирает] орехи. Птицы [улетают] на юг.', extra: 'собирают' }),
    rules.normalizeTextGapsConfig({ text: 'The [cat] sat on the [mat]. It was [happy].', extra: 'dog\nhat' }),
  ];
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [667, 375, { top: 56, left: 64 }], [640, 360, { top: 52, left: 60 }], [568, 320, { top: 52, left: 56 }], [1250, 750, {}], [1024, 768, { top: 70 }], [390, 700, { top: 60 }]];
  let whole = true;
  let readable = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutTextGaps(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const gap = layout && layout.gaps[0];
    const written = config.pieces.flatMap((piece) => piece.parts.filter((part) => part.type === 'text').map((part) => part.text));
    const boxes = layout ? [...layout.texts.map((item) => item.rect), ...layout.gaps] : [];
    const ok = layout && layout.gaps.length === config.answers.length
      && layout.gaps.every((rect) => rect && Math.abs(rect.width - gap.width) < 1e-6 && Math.abs(rect.height - gap.height) < 1e-6 && inside(rect, layout.sheet))
      && layout.texts.map((item) => item.text).join('|') === written.join('|')
      && layout.texts.every((item) => inside(item.rect, layout.sheet) && Math.abs(item.rect.width - rules.textLineUnits(item.text) * layout.line) < 1e-6)
      && boxes.every((a, i) => boxes.every((b, j) => i === j || !overlap(a, b)))
      && [...config.answers, ...config.bank.map((chip) => chip.text)].every((word) => rules.textLineUnits(word) * layout.line <= gap.width + 1e-6)
      && layout.chips.length === config.bank.length
      && layout.chips.every((rect, i) => rect.height >= 44 - 1e-6 && inside(rect, stage) && !overlap(rect, layout.sheet)
        && rules.textLineUnits(config.bank[i].text) * layout.line <= rect.width + 1e-6
        && layout.chips.every((other, j) => i === j || !overlap(rect, other)))
      && inside(layout.sheet, stage) && inside(layout.bounds, stage);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    // A phone on its side writes the longest paragraph at a book's size at least, a short one bigger: judged by
    // how tall the small letters stand (ა's height), as text_order's strips are.
    const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
    // Sixty words and seven words in the bank on the smallest phone, 568 by 320, are the one case under a book's size.
    const least = index === 1 || index === 2 ? (w < 600 ? 7.5 : 9) : 10.5;
    if (layout && w >= 560 && h < 450 && layout.line * small < least && readable) { readable = false; detail = `${w}x${h} config ${index}: small letters ${layout.line * small} px`; }
  }));
  check('on every stage the paragraph is written whole on its sheet, every gap of one size, the bank under it, apart, a finger high', whole, detail);
  check('on a phone on its side sixty words are read (at 9 px from 640 by 360 up), a short paragraph bigger', readable, detail);
  const wide = rules.layoutTextGaps(1250, 750, configs[4], {});
  check('a short paragraph writes at its biggest on a big screen', wide.line > rules.TEXT_GAPS_LAYOUT.maxLine - 0.01);
  const squat = rules.layoutTextGaps(568, 260, configs[1], { top: 40 });
  check('a stage too short for the bank a finger high takes it lower, never none', squat !== null && squat.chips.every((rect) => rect.height >= rules.TEXT_GAPS_LAYOUT.leastChip - 1e-6));
  check('no gaps, no layout', rules.layoutTextGaps(852, 393, { pieces: [], answers: [], bank: [] }, {}) === null);
}

section('text_find: words or a sentence found in a text');

{
  ['text_find', 'find_in_text', 'Text Find', 'underline'].forEach((type) => {
    check(`${type} resolves to text-find`, rules.resolveGameKind(type, {}) === 'text-find');
  });
  check('a scene to search and a paragraph with gaps are still their own games', rules.resolveGameKind('find_in_scene', {}) === 'find-in-scene' && rules.resolveGameKind('text_gaps', {}) === 'text-gaps');

  const belura = 'ბელურა [პატარა], [თეთრი] და ცელქი ფისო იყო. მას რბილი ბეწვი ჰქონდა.';
  const ka = rules.normalizeTextFindConfig({ text: belura, question: '  შეეხე ყველა სიტყვას,\n რომელიც პასუხობს კითხვას: როგორი? ', bg_image: 'https://x/bg.webp', time_limit: 120 });
  check('words: every word a thing of its own, the brackets the things to find', ka.unit === 'word' && ka.pieces.length === 11 && ka.items === 11 && ka.targets.join() === '1,2');
  check('a word keeps the marks that cling to it', ka.pieces[1].text === 'პატარა,' && ka.pieces[1].fixed === null && ka.pieces[6].text === 'იყო.' && ka.pieces.every((piece, index) => piece.item === index));
  check('defaults: the question in one line, no example, lives 3, the background to preload', ka.question === 'შეეხე ყველა სიტყვას, რომელიც პასუხობს კითხვას: როგორი?' && ka.example === 0 && ka.lives === 3 && ka.time_limit === 120 && ka.imageUris.join() === 'https://x/bg.webp');

  const fix = rules.parseTextFind('მეგობრებმა [ფიცარის|ფიცრის], და «[ხან და ხან|ხანდახან]» მოდიოდნენ.');
  check('a misspelt word turns into its right form, with the same marks', fix.targets.join() === '1,3'
    && fix.pieces[1].text === 'ფიცარის,' && fix.pieces[1].fixed === 'ფიცრის,'
    && fix.pieces[3].text === '«ხან და ხან»' && fix.pieces[3].fixed === '«ხანდახან»' && fix.pieces.length === 5);
  check('a bar with the same word, or nothing after it, is no fix', rules.parseTextFind('[ა|ა] [ბ|] [გ]').pieces.every((piece) => piece.fixed === null) && rules.parseTextFind('[ა|ა] [ბ|] [გ]').targets.length === 3);
  const long = rules.parseTextFind('ის [ძალიან ძალიან ძალიან ცელქი] იყო [და]');
  check('among words a bracket of four words stands written in', long.targets.length === 1 && long.pieces.length === 7 && long.pieces[6].text === 'და');
  const seven = rules.parseTextFind('[ა] [ბ] [გ] [დ] [ე] [ვ] [ზ] [თ]');
  check('six words to find at most: the rest stand written in', seven.targets.length === rules.TEXT_FIND_WORD_TARGETS_MAX && seven.pieces.length === 8);
  check('spaces made one; an empty bracket or one left open is dropped', rules.parseTextFind(' ა [ბ]\n\nგ [] დ [ე ').pieces.map((piece) => piece.text).join('|') === 'ა|ბ|გ|დ|ე' && rules.parseTextFind('ა [ბ]\nგ [] დ [ე ').targets.length === 1);
  // A poem keeps its lines (2026-12-04): a piece that starts one says so, a stanza's too; a text in one line has neither.
  const verse = rules.parseTextFind('ზამთარი [თეთრი]\r\nმოვიდა  ჩუმად,\n\n\nთოვლი [ცივი] და\n[დიდი] არის.');
  check('a poem\'s lines are kept: a piece that starts one says so, a stanza\'s too', verse.pieces.map((piece) => `${piece.text}${piece.newLine ? (piece.stanza ? '2' : '1') : ''}`).join(' ') === 'ზამთარი თეთრი მოვიდა1 ჩუმად, თოვლი2 ცივი და დიდი1 არის.'
    && verse.targets.join() === '1,5,7');
  check('a text in one line has no line marks', belura && ka.pieces.every((piece) => !('newLine' in piece) && !('stanza' in piece)));
  const acrossLine = rules.parseTextFind('ის [ძალიან\nცელქი] იყო', 'word');
  check('among words a bracket over a line break stays one piece, on the line it starts', acrossLine.pieces.length === 3 && acrossLine.pieces[1].text === 'ძალიან ცელქი' && !acrossLine.pieces[1].newLine && !acrossLine.pieces[2].newLine);
  const verseSentences = rules.parseTextFind('მოვიდა ზამთარი,\nთოვლი მოიტანა.\n[ბავშვები გარბიან\nციგებით მთაზე.]', 'sentence');
  check('a line break ends no sentence: a sentence over two lines is one thing, its second line marked', verseSentences.items === 2 && verseSentences.targets.join() === '1'
    && verseSentences.pieces.filter((piece) => piece.item === 0).length === 4 && verseSentences.pieces[2].newLine === true && verseSentences.pieces[6].newLine === true && verseSentences.pieces[6].item === 1);
  check('a bracket inside a word makes the word the thing', rules.parseTextFind('ფიც[არ]ის').pieces.length === 1 && rules.parseTextFind('ფიც[არ]ის').targets.join() === '0' && rules.parseTextFind('ფიც[არ]ის').pieces[0].text === 'ფიცარის');

  const story = 'ერთ სოფელში გლეხი ცხოვრობდა. მას დიდი ოჯახი ჰყავდა! [სახლში ხშირად პურიც კი არ ჰქონდათ.] ერთ დღეს გლეხი ქალაქში წავიდა… «რა ვქნა?» — ფიქრობდა ის.';
  const sentences = rules.normalizeTextFindConfig({ text: story, unit: 'sentence', question: 'რომელი წინადადება გვიჩვენებს, რომ გლეხი ღარიბი იყო?' });
  check('sentences: each a thing, tapped whole, the bracket one of them', sentences.unit === 'sentence' && sentences.items === 5 && sentences.targets.join() === '2'
    && sentences.pieces.filter((piece) => piece.item === 2).map((piece) => piece.text).join(' ') === 'სახლში ხშირად პურიც კი არ ჰქონდათ.'
    && sentences.pieces.filter((piece) => piece.item === 4).map((piece) => piece.text).join(' ') === '«რა ვქნა?» — ფიქრობდა ის.'
    && sentences.pieces.length === 24);
  const outside = rules.parseTextFind('ის მოვიდა. [ბიჭი ჩუმად იჯდა]. მერე წავიდა.', 'sentence');
  check('a sentence\'s mark outside its bracket clings to it', outside.items === 3 && outside.targets.join() === '1' && outside.pieces[4].text === 'იჯდა.' && outside.pieces[4].item === 1);
  check('two sentences to find at most, and no fix among them', rules.parseTextFind('[ა.] [ბ.] [გ.]', 'sentence').targets.length === rules.TEXT_FIND_SENTENCE_TARGETS_MAX && rules.parseTextFind('[ა.] [ბ.] [გ.]', 'sentence').items === 3
    && rules.parseTextFind('[ფიცარის|ფიცრის] ცურავს.', 'sentence').pieces[0].fixed === null);
  check('the unit is read in the three languages, anything else is words', ['sentence', 'Sentence', 'წინადადება', 'предложение'].every((unit) => rules.normalizeTextFindConfig({ text: '[ა.]', unit }).unit === 'sentence')
    && rules.normalizeTextFindConfig({ text: '[ა.]', unit: 'line' }).unit === 'word');
  check('show_example is read as true, 1 or "yes", and never with one thing to find', rules.normalizeTextFindConfig({ text: belura, show_example: 'yes' }).example === 1
    && rules.normalizeTextFindConfig({ text: belura, show_example: 0 }).example === 0
    && rules.normalizeTextFindConfig({ text: 'ის [ცელქი] იყო', show_example: 1 }).example === 0);
  check('nothing to find is no game', rules.normalizeTextFindConfig({ text: 'ის ცელქი იყო' }).pieces.length === 0 && rules.normalizeTextFindConfig({}).items === 0);

  const tap = rules.resolveTextFindTap;
  const game = { items: 6, targets: [1, 3, 4], example: 0 };
  check('a thing to find is found, in any order', JSON.stringify(tap(game, [], 3)) === '{"type":"found","item":3,"complete":false}' && tap(game, [3], 1).type === 'found');
  check('anything else is a mistake', JSON.stringify(tap(game, [1], 0)) === '{"type":"wrong","item":0}' && tap(game, [], 5).type === 'wrong');
  check('the last completes it', JSON.stringify(tap(game, [1, 4], 3)) === '{"type":"found","item":3,"complete":true}');
  check('a thing found already, all found, or one the text has not, takes nothing', tap(game, [1], 1).type === 'ignored' && tap(game, [1, 3, 4], 0).type === 'ignored' && tap(game, [], 6).type === 'ignored' && tap(game, [], -1).type === 'ignored');
  check('the example is found already', tap({ ...game, example: 1 }, [], 1).type === 'ignored' && JSON.stringify(tap({ ...game, example: 1 }, [3], 4)) === '{"type":"found","item":4,"complete":true}');
  check('what stands found, and the rings', rules.textFindItemState({ ...game, example: 1 }, [4], 1) === 'example' && rules.textFindItemState(game, [4], 4) === 'found' && rules.textFindItemState(game, [4], 3) === null
    && rules.textFindRings({ ...game, example: 1 }, [4]).join() === 'example,found,hidden' && rules.textFindRings(game, []).join() === 'hidden,hidden,hidden');
  const fixed = rules.normalizeTextFindConfig({ text: 'მეგობრებმა [ფიცარის|ფიცრის] დახმარებით [ვაჭარის|ვაჭრის] ნავით ცურავდნენ.', show_example: 1 });
  check('a misspelt word is written wrong until found, right after — the example\'s from the start',
    rules.textFindPieceText(fixed, [], fixed.pieces[1]) === 'ფიცრის' && rules.textFindPieceText(fixed, [], fixed.pieces[3]) === 'ვაჭარის' && rules.textFindPieceText(fixed, [3], fixed.pieces[3]) === 'ვაჭრის' && rules.textFindPieceText(fixed, [3], fixed.pieces[0]) === 'მეგობრებმა');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  // The most a game has: fifty words of which six to find, and ninety words of sentences.
  const fifty = 'ბელურა [პატარა], [თეთრი] და [ცელქი] ფისო იყო. მას [რბილი] ბეწვი და [მწვანე] თვალები ჰქონდა. ის მთელი დღე ეზოში დარბოდა, ფოთლებს დასდევდა და ჩიტებს უთვალთვალებდა. საღამოს ბელურა [დაღლილი] ბრუნდებოდა სახლში და თბილ ბალიშზე იძინებდა. გოგონას ძალიან უყვარდა თავისი ერთგული და მოსიყვარულე მეგობარი, ბელურაც გოგონას გვერდით სიამოვნებით იწვა და ხმამაღლა კრუტუნებდა ხოლმე.';
  const ninety = 'ერთ პატარა სოფელში ღარიბი გლეხი ცხოვრობდა. მას დიდი ოჯახი ჰყავდა: ცოლი და ხუთი შვილი. [სახლში ხშირად პურიც კი არ ჰქონდათ.] გლეხი დილიდან საღამომდე მინდორში მუშაობდა, მაგრამ მოსავალი მაინც ცოტა მოდიოდა. ერთ დღეს გლეხმა გადაწყვიტა, ქალაქში წასულიყო და სამუშაო ეძებნა. გზაში მან ბებერი მოხუცი შეხვდა, რომელსაც მძიმე ტვირთი მიჰქონდა. გლეხმა მოხუცს ტვირთის ტარებაში დაეხმარა. მოხუცმა მადლობა გადაუხადა და პატარა ქისა აჩუქა. [როცა გლეხმა ქისა გახსნა, შიგ ოქროს მონეტები დაინახა.] ის სახლში გახარებული დაბრუნდა, ოჯახს ყველაფერი უამბო და იმ საღამოს ყველამ ერთად ივახშმა. მას შემდეგ გლეხი არასოდეს ივიწყებდა, რომ სიკეთე ყოველთვის ბრუნდება.';
  const words = (text) => text.replace(/[[\]]/g, '').split(/\s+/).filter(Boolean).length;
  check('the longest texts have the most words a game takes', words(fifty) === rules.TEXT_FIND_WORDS_MAX && words(ninety) === rules.TEXT_FIND_SENTENCE_WORDS_MAX);
  const configs = [
    rules.normalizeTextFindConfig({ text: fifty, question: 'შეეხე ყველა სიტყვას, რომელიც პასუხობს კითხვას: როგორი?' }),
    rules.normalizeTextFindConfig({ text: ninety, unit: 'sentence', question: 'რომელი წინადადება გვიჩვენებს, რომ გლეხი ღარიბი იყო? იპოვე ორივე წინადადება ტექსტში.' }),
    fixed,
    rules.normalizeTextFindConfig({ text: 'Белка [собирает] орехи, а птицы [улетают] на юг.', question: 'Найди все глаголы' }),
    rules.normalizeTextFindConfig({ text: 'The [cat] sat on the mat.', question: '' }),
    // Poems in their lines and stanzas: words found, and a sentence over two lines.
    rules.normalizeTextFindConfig({ text: 'ზამთარი მოვიდა [თეთრი] და [ცივი],\nთოვლით დაფარა მინდორი, ტყე.\n\nბავშვები გარბიან [მხიარული],\nსიცილით ავსებენ მთელ ქვეყანას.', question: 'შეეხე სიტყვებს, რომლებიც პასუხობს კითხვას: როგორი?' }),
    rules.normalizeTextFindConfig({ text: 'მოვიდა ზამთარი თეთრი და ცივი,\nთოვლით დაფარა მინდორი და ტყე.\n[ბავშვები გარბიან ციგებით მთაზე,\nსიცილით ავსებენ მთელ ქვეყანას.]\n\nსაღამოს ბრუნდებიან სახლში,\nბუხართან თბებიან დედასთან ერთად.', unit: 'sentence', question: 'რომელი წინადადება მოგვითხრობს ბავშვებზე?' }),
  ];
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [667, 375, { top: 56, left: 64 }], [640, 360, { top: 52, left: 60 }], [568, 320, { top: 52, left: 56 }], [1250, 750, {}], [1024, 768, { top: 70 }], [390, 700, { top: 60 }]];
  let whole = true;
  let fingers = true;
  let detail = '';
  let fingerDetail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutTextFind(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const head = layout ? [...layout.question.map((item) => item.rect), ...layout.rings] : [];
    const ok = layout && layout.pieces.length === config.pieces.length && layout.hits.length === config.pieces.length
      && layout.pieces.every((rect, i) => inside(rect, layout.sheet) && inside(rect, layout.hits[i])
        && rules.textLineUnits(config.pieces[i].text) * layout.line <= rect.width + 1e-6
        && (!config.pieces[i].fixed || rules.textLineUnits(config.pieces[i].fixed) * layout.line <= rect.width + 1e-6))
      && layout.hits.every((a, i) => inside(a, layout.sheet) && layout.hits.every((b, j) => i === j || !overlap(a, b)))
      && layout.question.map((item) => item.text).join(' ') === config.question
      && layout.question.every((item) => Math.abs(item.rect.width - rules.textLineUnits(item.text) * layout.questionLine) < 1e-6)
      && layout.rings.length === config.targets.length
      && head.every((a, i) => inside(a, stage) && !overlap(a, layout.sheet) && head.every((b, j) => i === j || !overlap(a, b)))
      && config.pieces.every((piece, i) => layout.bands.some((band) => band.item === piece.item && inside(layout.pieces[i], band.rect)))
      && layout.bands.every((a, i) => layout.bands.every((b, j) => i === j || !overlap(a.rect, b.rect)))
      && inside(layout.sheet, stage) && inside(layout.bounds, stage);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    // On a phone on its side a word is a finger's row high (fifty of them on the smallest, 568 by 320), and
    // ninety words of sentences are read: judged by how tall the small letters stand (ა's height).
    const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
    if (layout && w >= 560 && h < 450 && fingers) {
      const row = layout.hits[Math.floor(config.pieces.length / 2)].height;
      if (config.unit === 'word' && row < (w < 600 ? 30 : 34)) { fingers = false; fingerDetail = `${w}x${h} config ${index}: a word's row ${row} px`; }
      if (config.unit === 'sentence' && layout.line * small < (w < 600 ? 7.5 : 8.5)) { fingers = false; fingerDetail = `${w}x${h} config ${index}: small letters ${layout.line * small} px`; }
    }
  }));
  check('on every stage the question, its rings and the text stand whole and apart, every piece in its own tap, its two forms in its box', whole, detail);
  check('on a phone on its side fifty words are a finger\'s row high (30 px on the smallest, 34 from 640 by 360), ninety words of sentences read (small letters 7.5 px on the smallest, 8.5 from 640 by 360)', fingers, fingerDetail);
  const wide = rules.layoutTextFind(1250, 750, configs[4], {});
  check('a short text writes at its biggest on a big screen, its ring alone in the head', wide.line > rules.TEXT_FIND_LAYOUT.maxLine - 0.01 && wide.question.length === 0 && wide.rings.length === 1);
  const across = rules.layoutTextFind(568, 320, configs[1], { top: 52, left: 56 });
  const linesOf = (item) => new Set(configs[1].pieces.map((piece, i) => (piece.item === item ? Math.round(across.pieces[i].top) : null)).filter((top) => top !== null)).size;
  check('a sentence is a band on each line it holds', Array.from({ length: configs[1].items }, (_x, item) => item).every((item) => across.bands.filter((band) => band.item === item).length === linesOf(item))
    && across.bands.length > configs[1].items);
  check('nothing to find, no layout', rules.layoutTextFind(852, 393, { unit: 'word', question: '', pieces: [], targets: [] }, {}) === null);
  // A poem on the smallest phone on its side (568 by 320, its stage 568 by 272) and 667 by 375 (its stage 667 by 323).
  const rowsOf = (config, layout) => {
    const rows = [];
    config.pieces.forEach((piece, i) => {
      const top = Math.round(layout.pieces[i].top * 100) / 100;
      if (!rows.length || rows[rows.length - 1].top !== top) rows.push({ top, first: i });
    });
    return rows;
  };
  let poemRows = true;
  let poemDetail = '';
  [[568, 272], [667, 323], [568, 320], [667, 375]].forEach(([w, h]) => [configs[5], configs[6]].forEach((config) => {
    const layout = rules.layoutTextFind(w, h, config, {});
    const rows = rowsOf(config, layout);
    const lineStarts = config.pieces.map((piece, i) => (i === 0 || piece.newLine ? i : -1)).filter((i) => i >= 0);
    const row = layout.line * (config.unit === 'word' ? rules.TEXT_FIND_LAYOUT.wordSpacing : rules.TEXT_FIND_LAYOUT.sentenceSpacing);
    const air = rules.TEXT_FIND_LAYOUT.stanzaGap * layout.line;
    const ok = rows.map((item) => item.first).join() === lineStarts.join()
      && rows.slice(1).every((item, i) => Math.abs(item.top - rows[i].top - row - (config.pieces[item.first].stanza ? air : 0)) < 0.02)
      && layout.line >= (config.unit === 'word' ? 24 : 20);
    if (!ok && poemRows) { poemRows = false; poemDetail = `${w}x${h} ${config.unit}: rows ${JSON.stringify(rows)} line ${layout.line}`; }
  }));
  check('a poem stands in its lines, whole, a stanza after a little air, big on a phone on its side', poemRows, poemDetail);
  const narrowPoem = rules.normalizeTextFindConfig({ text: 'ზამთარი მოვიდა თეთრი და ცივი, თოვლით დაფარა მინდორი და ტყე,\n[ბავშვები] გარბიან.', question: '' });
  const narrow = rules.layoutTextFind(390, 700, narrowPoem, { top: 60 });
  check('a line too long for a narrow stage goes on on the next', rowsOf(narrowPoem, narrow).length > 2 && narrow.line > 14, JSON.stringify([rowsOf(narrowPoem, narrow).length, narrow.line]));
  check('the timings and the gesture are there', rules.GAME_TIMINGS.textFind.markMs > 0 && rules.GAME_TIMINGS_BY_KIND['text-find'] === rules.GAME_TIMINGS.textFind && rules.GAME_GESTURES['text-find'] === 'pick' && rules.GAME_KIND_KEYS['text-find'] === 'textFind');
}

section('punctuation: the marks of a text put in their places');

{
  ['punctuation', 'put_marks', 'Punctuation', 'punctuation_marks'].forEach((type) => {
    check(`${type} resolves to punctuation`, rules.resolveGameKind(type, {}) === 'punctuation');
  });

  const show = (parsed) => parsed.pieces.map((piece) => (piece.newLine ? '/' : '') + piece.parts.map((part) => (part.type === 'word' ? part.text : part.mark === null ? part.text : `[${part.text}${part.place}]`)).join('')).join(' ');
  const list = rules.parsePunctuation('ბავშვებმა იყიდეს ვაშლი[,] მსხალი[,] ატამი და ქლიავი[.]');
  check('a mark to put stands in the space before the next word', show(list) === 'ბავშვებმა იყიდეს ვაშლი[,3] მსხალი[,4] ატამი და ქლიავი[.7]' && list.words.length === 7
    && JSON.stringify(list.marks) === '[{"text":",","place":3},{"text":",","place":4},{"text":".","place":7}]');
  const speech = rules.parsePunctuation('[„]ამ ცხენს მე ვიყიდი[“,] [—] თქვა გლეხმა. [„]რატომ[?][“] [-] ჰკითხა ვაჭარმა.');
  check('speech: the quotes, the comma and the dash of one space share its place; a bracket may hold more than one mark; a hyphen is the dash',
    show(speech) === '[„0]ამ ცხენს მე ვიყიდი[“4][,4] [—4] თქვა გლეხმა. [„6]რატომ[?7][“7] [—7] ჰკითხა ვაჭარმა.' && speech.marks.length === 8);
  const dialogue = rules.parsePunctuation('გოგონამ იკითხა[:]\n [–] ეს ვინ იყო[?]\n\n[—] ეს ბელურაა[, —] უპასუხა გამყიდველმა.');
  check('a dialogue\'s lines start lines of their own, a space in a bracket stays a space', show(dialogue) === 'გოგონამ იკითხა[:2] /[—2] ეს ვინ იყო[?5] /[—5] ეს ბელურაა[,7] [—7] უპასუხა გამყიდველმა.');
  check('five lines at most, the rest run on', rules.parsePunctuation('ა[.]\nბ.\nგ.\nდ.\nე.\nვ.\nზ.').pieces.filter((piece) => piece.newLine).length === rules.PUNCTUATION_LINES_MAX - 1);
  check('a hyphen or an apostrophe between letters is the word\'s own; a number is a word', rules.parsePunctuation('დაღლილ-დაქანცული ბავშვი don\'t 1 500[.]').words.join('|') === 'დაღლილ-დაქანცული|ბავშვი|don\'t|1|500');
  check('what in a bracket is not a mark stands written, as do marks past eight', rules.parsePunctuation('ა[ბ,] გ').marks.length === 1 && rules.parsePunctuation('ა[ბ,] გ').words.join('|') === 'აბ|გ'
    && rules.parsePunctuation('ა[,] ბ[,] გ[,] დ[,] ე[,] ვ[,] ზ[,] თ[,] ი[,] კ[.]').marks.length === rules.PUNCTUATION_MARKS_MAX);
  check('an empty bracket or one left open is dropped', show(rules.parsePunctuation('ა[] ბ [, გ')) === 'ა ბ , გ' && rules.parsePunctuation('ა[] ბ [, გ').marks.length === 0);

  const game = rules.normalizePunctuationConfig({ text: 'გოგონამ იკითხა[:]\n[—] ეს ვინ იყო[?]\n[—] ეს ბელურაა[,] [—] უპასუხა გამყიდველმა.', extra: '. !, ? ;', bg_image: 'https://x/bg.webp', time_limit: 120 });
  check('the tray: the marks the text lacks and two more, in one order, never one it lacks twice', game.tray.join(' ') === '. , ? ! : —' && game.places === 10 && game.marks.length === 6 && game.lives === 3
    && game.imageUris.join() === 'https://x/bg.webp' && game.time_limit === 120);
  check('extra marks may be a list; a short dash is the dash', rules.normalizePunctuationConfig({ text: 'ა[,] ბ', extra: ['–', ':'] }).tray.join('') === ',:—');
  check('show_example is read as true, 1 or "yes", and never with one mark to put', rules.normalizePunctuationConfig({ text: 'ა[,] ბ[.]', show_example: 'yes' }).example === 1
    && rules.normalizePunctuationConfig({ text: 'ა[,] ბ[.]', show_example: 0 }).example === 0 && rules.normalizePunctuationConfig({ text: 'ა[,] ბ', show_example: 1 }).example === 0);
  check('no mark to put is no game', rules.normalizePunctuationConfig({ text: 'ა, ბ.' }).pieces.length === 0 && rules.normalizePunctuationConfig({ text: 'ა, ბ.' }).tray.length === 0
    && rules.normalizePunctuationConfig({}).places === 0);

  const tap = rules.resolvePunctuationTap;
  check('a mark the place lacks goes in, in any order', JSON.stringify(tap(game, [], 5, '?')) === '{"type":"place","mark":2,"complete":false}' && tap(game, [2], 2, ':').type === 'place');
  check('a place lacking two takes both, each a move, either first', JSON.stringify(tap(game, [], 7, '—')) === '{"type":"place","mark":5,"complete":false}' && JSON.stringify(tap(game, [5], 7, ',')) === '{"type":"place","mark":4,"complete":false}');
  check('a mark the place does not lack, or a place lacking none, is a mistake', JSON.stringify(tap(game, [], 5, ',')) === '{"type":"wrong","place":5,"text":","}' && tap(game, [], 3, ',').type === 'wrong' && tap(game, [], 0, '—').type === 'wrong');
  check('a mark the place holds already costs nothing: put a moment ago, or written', tap(game, [0], 2, ':').type === 'ignored' && tap(game, [], 9, '.').type === 'ignored');
  check('the last completes it', JSON.stringify(tap(game, [0, 1, 2, 3, 4], 7, '—')) === '{"type":"place","mark":5,"complete":true}');
  check('no mark, a place the text has not, or every mark in, takes nothing', tap(game, [], 2, 'ა').type === 'ignored' && tap(game, [], 10, ':').type === 'ignored' && tap(game, [], -1, ':').type === 'ignored'
    && tap(game, [0, 1, 2, 3, 4, 5], 2, ',').type === 'ignored');
  check('a short dash tapped is the dash', tap(game, [], 2, '–').type === 'place');
  const example = { ...game, example: 1 };
  check('the example stands already', tap(example, [], 2, ':').type === 'ignored' && rules.punctuationMarkState(example, [], 0) === 'example' && rules.punctuationMarkState(example, [3], 3) === 'placed' && rules.punctuationMarkState(example, [3], 2) === null
    && JSON.stringify(tap(example, [1, 2, 3, 4], 7, '—')) === '{"type":"place","mark":5,"complete":true}');
  check('the rings: the example\'s, those put, then those missing', rules.punctuationRings(example, [4, 2]).join() === 'example,placed,placed,hidden,hidden,hidden' && rules.punctuationRings(game, []).every((ring) => ring === 'hidden'));

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  // The most a game has: forty words and eight marks to put, and the tray's six kinds of mark.
  const forty = 'ზამთარი მოვიდა[.] მთელი ღამე თოვდა[,] დილით კი მზე ამოვიდა[.] ბავშვებმა ეზოში თოვლის ბაბუა გააკეთეს[,] მერე ციგით ისრიალეს. დედამ ფანჯრიდან დაუძახა[:] [„]ბავშვებო, სახლში შემოდით[!][“] ბავშვები სიცილით შემოცვივდნენ და თბილ ჩაის დალევა მოინდომეს. პატარა ძაღლიც მათ გაჰყვა სახლში და ღუმელთან მშვიდად დაწვა.';
  check('the longest text has the most words and marks a game takes', rules.parsePunctuation(forty).words.length === rules.PUNCTUATION_WORDS_MAX && rules.parsePunctuation(forty).marks.length === rules.PUNCTUATION_MARKS_MAX);
  const configs = [
    rules.normalizePunctuationConfig({ text: forty, extra: '?—' }),
    game,
    rules.normalizePunctuationConfig({ text: '[„]ამ ცხენს მე ვიყიდი[“][,] [—] თქვა გლეხმა. [„]რატომ[?][“] [—] ჰკითხა ვაჭარმა.', extra: '.:' }),
    rules.normalizePunctuationConfig({ text: 'Дети купили яблоки[,] груши[,] персики и сливы[.]', extra: ':' }),
    rules.normalizePunctuationConfig({ text: 'Hello[,] Tom[!]' }),
  ];
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [667, 375, { top: 56, left: 64 }], [640, 360, { top: 52, left: 60 }], [568, 320, { top: 52, left: 56 }], [1250, 750, {}], [1024, 768, { top: 70 }], [390, 700, { top: 60 }]];
  let whole = true;
  let still = true;
  let fingers = true;
  let detail = '';
  let stillDetail = '';
  let fingerDetail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const none = rules.layoutPunctuation(w, h, config, insets, []);
    const all = rules.layoutPunctuation(w, h, config, insets, config.marks.map((_m, i) => i));
    [none, all].forEach((layout, at) => {
      const things = layout ? [...layout.rings, layout.sheet, ...layout.keys] : [];
      const ok = layout && layout.words.length === config.places - 1
        && layout.marks.length === config.pieces.flatMap((piece) => piece.parts).filter((part) => part.type === 'mark' && (part.mark === null || at === 1)).length
        && [...layout.words.map((word) => word.rect), ...layout.marks.map((mark) => mark.rect), ...layout.slots.map((slot) => slot.rect)].every((rect) => inside(rect, layout.sheet))
        && layout.words.every((word) => Math.abs(word.rect.width - rules.textLineUnits(word.text) * layout.line) < 1e-6)
        && layout.hits.every((a, i) => inside(a.rect, layout.sheet) && a.rect.width > 0 && layout.hits.every((b, j) => i === j || !overlap(a.rect, b.rect)))
        && Array.from({ length: config.places }, (_p, place) => place).every((place) => layout.hits.some((hit) => hit.place === place) && layout.slots.some((slot) => slot.place === place))
        && layout.words.every((word, i) => rules.punctuationPlaceAt(layout, word.rect.left + word.rect.width * 0.3, word.rect.top + word.rect.height / 2) === i
          && rules.punctuationPlaceAt(layout, word.rect.left + word.rect.width * 0.7, word.rect.top + word.rect.height / 2) === i + 1)
        && layout.rings.length === config.marks.length && layout.keys.length === config.tray.length
        && things.every((a, i) => inside(a, stage) && things.every((b, j) => i === j || !overlap(a, b)))
        && inside(layout.bounds, stage);
      if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index} ${at ? 'all put' : 'none put'}: ${JSON.stringify(layout)}`; }
    });
    // The lines are set for the text with every mark in: a mark put moves words to the right on their line, never to another.
    if (none && all && still) {
      const same = none.line === all.line && JSON.stringify(none.sheet) === JSON.stringify(all.sheet)
        && none.words.every((word, i) => word.rect.top === all.words[i].rect.top && word.rect.left <= all.words[i].rect.left + 1e-6);
      if (!same) { still = false; stillDetail = `${w}x${h} config ${index}`; }
    }
    // On a phone on its side a place is a finger's row high, forty words of it on the smallest (568 by 320), and the keys a finger wide.
    if (none && w >= 560 && h < 450 && fingers) {
      const row = none.hits[Math.floor(none.hits.length / 2)].rect.height;
      if (row < (w < 600 ? 30 : 34) || none.keys[0].width < rules.PUNCTUATION_LAYOUT.minKey) { fingers = false; fingerDetail = `${w}x${h} config ${index}: a row ${row} px, a key ${none.keys[0].width} px`; }
    }
  }));
  check('on every stage the rings, the text and the tray stand whole and apart, every place with its tap and its bar, a word\'s halves the places on its two sides', whole, detail);
  check('a mark put moves the words after it on its line to the right and none to another line', still, stillDetail);
  check('on a phone on its side forty words are a finger\'s row high (30 px on the smallest, 34 from 640 by 360) and the keys a finger wide', fingers, fingerDetail);
  const across = rules.layoutPunctuation(667, 375, game, { top: 56, left: 64 }, []);
  const lineOf = (word) => Math.round(across.words[word].rect.top);
  check('a dialogue\'s line starts a line: its dash\'s place has a tap at the end of one line and at the start of the next', lineOf(1) !== lineOf(2) && lineOf(4) !== lineOf(5)
    && across.hits.filter((hit) => hit.place === 2).length === 2 && across.hits.filter((hit) => hit.place === 0).length === 1 && across.hits.filter((hit) => hit.place === game.places - 1).length === 1);
  // Owner, 2026-12-07: "слишком большое красное" — the red of a wrong place was its whole tap, to the sheet's edge at a line's end.
  const centre = (rect) => rect.left + rect.width / 2;
  check('a wrong place flashes red round its space alone: a box on each bar, the writing\'s height, under a line wide, never its whole tap',
    across.spaces.length === across.slots.length
      && across.spaces.every((space, i) => space.place === across.slots[i].place
        && Math.abs(centre(space.rect) - centre(across.slots[i].rect)) < 1e-6
        && Math.abs(space.rect.width - rules.PUNCTUATION_LAYOUT.spaceWidth * across.line) < 1e-6
        && space.rect.width < across.line
        && space.rect.top < across.slots[i].rect.top && space.rect.top + space.rect.height > across.slots[i].rect.top + across.slots[i].rect.height
        && inside(space.rect, across.sheet))
      && across.hits.filter((hit) => hit.place === 2).every((hit) => across.spaces.some((space) => space.place === 2 && inside(space.rect, hit.rect)))
      && Math.max(...across.hits.filter((hit) => hit.place === 2).map((hit) => hit.rect.width)) > 10 * across.spaces.find((space) => space.place === 2).rect.width);
  const putDash = rules.layoutPunctuation(667, 375, game, { top: 56, left: 64 }, [1]);
  // Owner, 2026-12-07: «почему 2 красные? ошибка та одна» — a client flashes the space of the tap it got, by its index.
  check('the spaces and the bars stand in the taps\' order, so the tap a child made names its own space',
    across.spaces.every((space, i) => space.place === across.hits[i].place) && across.slots.every((slot, i) => slot.place === across.hits[i].place));
  // Owner, 2026-12-07, on his grade-4 dialogue: no bar at a line's start, none where a mark already stands — written,
  // the example's or put («когда вставили то прочерк должен исчезать») — unless the tray holds a mark to open a line.
  const lineStart = (layout, i) => Math.abs(layout.hits[i].rect.left - layout.sheet.left) < 1e-6;
  const lineEnd = (layout, i) => Math.abs(layout.hits[i].rect.left + layout.hits[i].rect.width - layout.sheet.left - layout.sheet.width) < 1e-6;
  const spot = (layout, place, test) => layout.slots.findIndex((slot, i) => slot.place === place && test(layout, i));
  const owner = rules.normalizePunctuationConfig({ text: '— ბაბუ, სხვენზე რა ფრთხიალებს[?]\n— ღამურაა. ნუ გეშინია, ის არაფერს დაგიშავებს.\n— ხომ არ მიკბენს[?]\n— არა, შვილო. ნახე, რა ჭკვიანურად ეკიდება[!]\n— ვაი, რატომ არ ვარდება[?]', extra: '' });
  const ownerNone = rules.layoutPunctuation(1227, 650, owner, {}, []);
  const ownerPut = rules.layoutPunctuation(1227, 650, owner, {}, [0]);
  const sameLine = (layout, i) => !lineStart(layout, i) && !lineEnd(layout, i);
  check('his dialogue: a tray of ? and ! offers no bar at a line\'s start, nor after a written mark (ბაბუ, | ღამურაა. | დაგიშავებს.)',
    JSON.stringify(owner.tray) === JSON.stringify(['?', '!'])
      && ownerNone.slots.every((slot, i) => !lineStart(ownerNone, i) || !slot.shown)
      && !ownerNone.slots[spot(ownerNone, 1, sameLine)].shown && !ownerNone.slots[spot(ownerNone, 5, sameLine)].shown
      && !ownerNone.slots[spot(ownerNone, 10, lineEnd)].shown
      && ownerNone.slots[spot(ownerNone, 2, sameLine)].shown && ownerNone.slots[spot(ownerNone, 4, lineEnd)].shown);
  check('a mark put takes its bar away on its line alone, and nothing else changes',
    !ownerPut.slots[spot(ownerPut, 4, lineEnd)].shown
      && ownerPut.slots.every((slot, i) => (slot.place === 4 && lineEnd(ownerPut, i)) || slot.shown === ownerNone.slots[i].shown));
  check('a tray with a dash to put offers the line\'s start where none stands, and a dash put there takes it away, not the line end before',
    across.slots[spot(across, 2, lineStart)].shown && across.slots[spot(across, 2, lineEnd)].shown
      && !putDash.slots[spot(putDash, 2, lineStart)].shown && putDash.slots[spot(putDash, 2, lineEnd)].shown);
  const withExample = rules.layoutPunctuation(667, 375, { ...game, example: 1 }, { top: 56, left: 64 }, []);
  check('the example\'s mark takes its bar away as one put does', !withExample.slots[spot(withExample, game.marks[0].place, lineEnd)].shown);
  check('a dash put at a line\'s start moves that line\'s words, not the line before', putDash.words[2].rect.left > across.words[2].rect.left + 1 && putDash.words[1].rect.left === across.words[1].rect.left
    && putDash.marks.some((mark) => mark.mark === 1 && mark.text === '—' && mark.rect.left < putDash.words[2].rect.left));
  check('a short text writes at its biggest on a big screen', rules.layoutPunctuation(1250, 750, configs[4], {}).line > rules.PUNCTUATION_LAYOUT.maxLine - 0.01);
  check('no mark to put, no layout', rules.layoutPunctuation(852, 393, { pieces: [], places: 0, marks: [], example: 0, tray: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.punctuation.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND.punctuation === rules.GAME_TIMINGS.punctuation && rules.GAME_GESTURES.punctuation === 'tap' && rules.GAME_KIND_KEYS.punctuation === 'punctuation');
  check('every mark of the tray has its own outline', rules.PUNCTUATION_MARKS.every((mark) => rules.glyphShape(mark) !== null));
}

section('table_fill: a table filled from a bank of words');

{
  ['table_fill', 'fill_table', 'Table Fill', 'tablefill'].forEach((type) => {
    check(`${type} resolves to table-fill`, rules.resolveGameKind(type, {}) === 'table-fill');
  });
  check('a bank of words in a paragraph and baskets of words are still their own games', rules.resolveGameKind('text_gaps', {}) === 'text-gaps' && rules.resolveGameKind('word_sort', {}) === 'word-sort');

  const write = ['| მხოლობითი | მრავლობითი', 'I პირი | ვწერ | [ვწერთ]', 'II პირი | [წერ] | [წერთ]', 'III პირი | [წერს] | წერენ'].join('\n');
  const ka = rules.normalizeTableFillConfig({ text: write, extra: 'დაწერა\nწერდა', bg_image: 'https://x/bg.webp', time_limit: 150 });
  check('the columns\' headers, the rows\' headers in the first column', ka.columns.join('|') === '|მხოლობითი|მრავლობითი' && ka.rowHeaders === true
    && ka.rows.length === 3 && ka.rows.every((row) => row.length === 3 && row[0].header && !row[1].header && !row[2].header));
  check('the cells to fill are numbered row by row, their words read in that order', ka.answers.join('|') === 'ვწერთ|წერ|წერთ|წერს'
    && JSON.stringify(ka.rows[1]) === '[{"text":"II პირი","fill":null,"header":true},{"text":"წერ","fill":1,"header":false},{"text":"წერთ","fill":2,"header":false}]'
    && ka.rows[0][1].fill === null && ka.rows[0][1].text === 'ვწერ');
  check('the bank: a word a cell and the extra ones, each once', ka.bank.length === 6
    && ka.bank.map((chip) => chip.text).sort().join('|') === ['ვწერთ', 'წერ', 'წერთ', 'წერს', 'დაწერა', 'წერდა'].sort().join('|')
    && new Set(ka.bank.map((chip) => chip.id)).size === 6);
  check('defaults: lives 3, the background to preload', ka.lives === 3 && ka.time_limit === 150 && ka.imageUris.join() === 'https://x/bg.webp');
  let mixed = true;
  for (let round = 0; round < 200; round += 1) {
    const config = rules.normalizeTableFillConfig({ text: write });
    if (config.answers.every((answer, index) => config.bank[index].text === answer)) mixed = false;
  }
  check('mixed: the words never stand in the cells\' order', mixed);

  const synonyms = rules.parseTableFill('სიტყვა | სინონიმი | ანტონიმი\nდიდი | [უზარმაზარი] | [პატარა]\nსწრაფი | ჩქარი | [ნელი]');
  check('a first header written: no rows\' headers, the first column is cells like the rest', synonyms.rowHeaders === false && synonyms.columns.length === 3
    && synonyms.rows.every((row) => row.every((cell) => !cell.header)) && synonyms.answers.join('|') === 'უზარმაზარი|პატარა|ნელი');
  const bare = rules.parseTableFill('| |\nდიდი | [პატარა] | ა\nსწრაფი | [ნელი] | ბ');
  check('a first line of empty cells: no headers on top and none at the left', bare.columns.length === 0 && bare.rowHeaders === false && bare.answers.join('|') === 'პატარა|ნელი');
  const odd = rules.parseTableFill('| ა | ბ | გ\n[დ] | ვ[წერ] | [ე]\nზ | [ თ   ი ]');
  check('a short row is filled out, a header in brackets and a bracket round part of a cell stand written, spaces made one',
    odd.rows[1].length === 4 && odd.rows[1][3].text === '' && odd.rows[1][3].fill === null && odd.rows[0][0].text === 'დ' && odd.rows[0][0].fill === null
      && odd.rows[0][1].text === 'ვწერ' && odd.rows[0][1].fill === null && odd.answers.join('|') === 'ე|თ ი');
  const nine = rules.parseTableFill('ა | ბ | გ\n[1] | [2] | [3]\n[4] | [5] | [6]\n[7] | [8] | [9]');
  check('eight cells to fill at most: the rest stand written', nine.answers.length === rules.TABLE_FILL_CELLS_MAX && nine.rows[2][2].fill === null && nine.rows[2][2].text === '9');
  check('one cell to fill, or one line, is no game', rules.normalizeTableFillConfig({ text: 'ა | ბ\nგ | [დ]' }).rows.length === 0
    && rules.normalizeTableFillConfig({ text: '[ა] | [ბ]' }).answers.length === 0 && rules.normalizeTableFillConfig({}).bank.length === 0);
  const extras = rules.normalizeTableFillConfig({ text: write, extra: ['წერს', 'წერდა', 'წერდა', 'Დაწერა', 'წერენ'] });
  check('an extra word that is a cell\'s word or twice is dropped, two at most', extras.bank.length === 6
    && extras.bank.filter((chip) => chip.id.startsWith('extra_')).sort((a, b) => a.id.localeCompare(b.id)).map((chip) => chip.text).join('|') === 'წერდა|Დაწერა');

  const tap = rules.resolveTableFillTap;
  const game = { answers: ['ა', 'ბ', 'ა2'], bank: [{ id: 'c', text: 'ა2' }, { id: 'x', text: 'ე' }, { id: 'a', text: 'ა' }, { id: 'b', text: 'ბ' }] };
  check('the cell\'s word goes in, in any order', JSON.stringify(tap(game, [], 'b', 1)) === '{"type":"place","cell":1,"complete":false}' && tap(game, [{ cell: 1, chip: 'b' }], 'c', 2).type === 'place');
  check('another cell\'s word, or an extra one, is a mistake', JSON.stringify(tap(game, [], 'a', 1)) === '{"type":"wrong","cell":1}' && tap(game, [], 'x', 0).type === 'wrong');
  check('the last cell completes it, whichever it is', JSON.stringify(tap(game, [{ cell: 2, chip: 'c' }, { cell: 0, chip: 'a' }], 'b', 1)) === '{"type":"place","cell":1,"complete":true}');
  check('a word in a cell already, a cell filled, a cell the table has not, or a word the game has not, takes nothing',
    tap(game, [{ cell: 0, chip: 'a' }], 'a', 1).type === 'ignored' && tap(game, [{ cell: 0, chip: 'a' }], 'b', 0).type === 'ignored'
      && tap(game, [], 'a', 3).type === 'ignored' && tap(game, [], 'a', -1).type === 'ignored' && tap(game, [], 'zz', 0).type === 'ignored');
  const twin = { answers: ['წერ', 'წერ'], bank: [{ id: 'p', text: 'წერ' }, { id: 'q', text: 'Წერ' }] };
  check('two cells of one word take either chip, whatever its case', tap(twin, [], 'q', 0).type === 'place' && tap(twin, [{ cell: 0, chip: 'q' }], 'p', 1).type === 'place');
  check('what a cell holds', rules.tableFillCellChip([{ cell: 2, chip: 'c' }], 2) === 'c' && rules.tableFillCellChip([{ cell: 2, chip: 'c' }], 0) === null);

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  // The tables the course plans, and the most a game has: four rows of nearly fifty letters, five rows of thirty-odd.
  const tenses = ['| აწმყო | წარსული | მომავალი', 'მე | ვხატავ | [დავხატე] | [დავხატავ]', 'შენ | [ხატავ] | დახატე | [დახატავ]', 'ის | ხატავს | [დახატა] | დახატავს'].join('\n');
  const compound = ['ორი სიტყვა | ერთი სიტყვა', 'წითელი ნისკარტი | [წითელნისკარტიანი]', 'ფართო ფოთოლი | [ფართოფოთლოვანი]', 'თხელი ტუჩი | [თხელტუჩა]'].join('\n');
  const cases = ['| ირემი | ქალაქი', 'ვინ? რამ? | [ირემმა] | ქალაქმა', 'ვის? რას? | ირემს | [ქალაქს]', 'ვისი? რისი? | [ირმის] | [ქალაქის]', 'რით? | [ირმით] | ქალაქით', 'რად? | ირმად | [ქალაქად]'].join('\n');
  const four = ['| აწმყო | უწყვეტელი | II კავშირებითი | I თურმეობითი', 'მე | [ვხატავ] | ვხატავდი | [დავხატავდე] | დამიხატავს', 'შენ | ხატავ | [ხატავდი] | დახატავდე | [დაგიხატავს]',
    'ის | [ხატავს] | ხატავდა | [დახატავდეს] | დაუხატავს', 'ჩვენ | ვხატავთ | [ვხატავდით] | [დავხატავდეთ] | დაგვიხატავს'].join('\n');
  const five = ['| აწმყო | უწყვეტელი | II კავშირებითი', 'მე | [ვხატავ] | ვხატავდი | [დავხატავდე]', 'შენ | ხატავ | [ხატავდი] | დახატავდე', 'ის | [ხატავს] | ხატავდა | [დახატავდეს]',
    'ჩვენ | ვხატავთ | [ვხატავდით] | დავხატავდეთ', 'თქვენ | [ხატავთ] | ხატავდით | [დახატავდეთ]'].join('\n');
  const rowLetters = (text) => rules.tableFillRowLetters(rules.parseTableFill(text));
  check('a row\'s letters: each column\'s longest cell, its header too, spaces not counted', rules.tableFillRowLetters(ka) === 7 + 9 + 10
    && rowLetters(four) >= 44 && rowLetters(four) <= rules.TABLE_FILL_ROW_LETTERS_MAX && rowLetters(five) >= 30 && rowLetters(five) <= rules.TABLE_FILL_TALL_ROW_LETTERS_MAX
    && rules.parseTableFill(five).rows.length === rules.TABLE_FILL_ROWS_MAX && rules.parseTableFill(five).answers.length === rules.TABLE_FILL_CELLS_MAX);
  const configs = [
    ka,
    rules.normalizeTableFillConfig({ text: tenses, extra: 'ხატავდა\nდახატეს' }),
    rules.normalizeTableFillConfig({ text: compound, extra: 'ნისკარტიანი\nფოთლოვანი' }),
    rules.normalizeTableFillConfig({ text: cases, extra: 'ირმებმა\nქალაქში' }),
    rules.normalizeTableFillConfig({ text: four, extra: 'ხატავენ\nხატავდნენ' }),
    rules.normalizeTableFillConfig({ text: 'Word | Synonym | Opposite\nbig | [huge] | [small]\nfast | quick | [slow]', extra: 'dark' }),
    rules.normalizeTableFillConfig({ text: five, extra: 'ხატავენ\nხატავდნენ' }),
  ];
  const stages = [[852, 393, { top: 56, left: 115, right: 59, bottom: 21 }], [667, 375, { top: 56, left: 64 }], [640, 360, { top: 52, left: 60 }], [568, 320, { top: 52, left: 56 }], [1250, 750, {}], [1024, 768, { top: 70 }], [390, 700, { top: 60 }]];
  let whole = true;
  let readable = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => configs.forEach((config, index) => {
    const layout = rules.layoutTableFill(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const boxes = layout ? [...layout.heads.map((head) => head.rect), ...layout.cells.map((cell) => cell.rect)] : [];
    const least = rules.TABLE_FILL_LAYOUT.leastRow;
    const ok = layout && layout.cells.length === config.rows.length * config.rows[0].length
      && layout.heads.length === config.columns.filter(Boolean).length
      && boxes.every((rect) => inside(rect, layout.sheet)) && boxes.every((a, i) => boxes.every((b, j) => i === j || !overlap(a, b)))
      && layout.cells.every((cell) => cell.rect.height >= least - 1e-6 && cell.lines.every((text) => inside(text.rect, cell.rect))
        && cell.lines.map((text) => text.text).join(' ') === config.rows[cell.row][cell.column].text
        && cell.lines.every((text) => Math.abs(text.rect.width - rules.textLineUnits(text.text) * (cell.header ? layout.headLine : layout.line)) < 1e-6))
      && layout.heads.every((head) => head.lines.every((text) => inside(text.rect, head.rect)) && head.lines.map((text) => text.text).join(' ') === config.columns[head.column])
      && layout.chips.length === config.bank.length
      && layout.chips.every((rect, i) => rect.height >= rules.TABLE_FILL_LAYOUT.leastChip - 1e-6 && inside(rect, stage) && !overlap(rect, layout.sheet)
        && rules.textLineUnits(config.bank[i].text) * layout.line <= rect.width + 1e-6
        && layout.chips.every((other, j) => i === j || !overlap(rect, other)))
      && inside(layout.sheet, stage) && inside(layout.bounds, stage);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    // A phone on its side writes a table of the course at a book's size at least, judged by the small letters (ა's height);
    // the widest, of four rows and of five, a little under it, and more on the smallest phone, 568 by 320.
    const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
    const want = index === 4 ? (w < 600 ? 6.5 : 10) : index === 6 ? (w < 600 ? 8 : 9) : (w < 600 ? 9 : 11);
    if (layout && w >= 560 && h < 450 && layout.line * small < want && readable) { readable = false; detail = `${w}x${h} config ${index}: small letters ${layout.line * small} px`; }
  }));
  check('on every stage the table is drawn whole on its sheet, its cells apart and a finger high, the bank apart from it', whole, detail);
  check('on a phone on its side a table of the course is read at 11 px small letters (9 on the smallest phone), the widest of four rows at 10, of five at 9', readable, detail);
  const across = (config) => rules.layoutTableFill(667, 375, config, { top: 56, left: 64 });
  check('the bank stands under a table of three rows', across(configs[0]).bankBeside === false && across(configs[1]).bankBeside === false
    && Math.min(...across(configs[0]).chips.map((rect) => rect.top)) > across(configs[0]).sheet.top + across(configs[0]).sheet.height);
  check('beside a table of five rows, where under it the writing would be smaller', across(configs[3]).bankBeside === true
    && Math.min(...across(configs[3]).chips.map((rect) => rect.left)) > across(configs[3]).sheet.left + across(configs[3]).sheet.width);
  const columnsOf = (layout) => [...new Set(layout.cells.map((cell) => cell.column))].map((column) => layout.cells.find((cell) => cell.column === column).rect.width);
  const word = across(configs[2]);
  check('each column as wide as its own longest word', columnsOf(word)[1] > columnsOf(word)[0] && Math.abs(columnsOf(across(configs[0]))[1] - columnsOf(across(configs[0]))[2]) > 1);
  const narrow = rules.layoutTableFill(390, 700, configs[2], { top: 60 });
  check('a cell of two words takes two lines where that makes the writing bigger, a word never broken', narrow.cells.some((cell) => cell.lines.length === 2)
    && narrow.cells.filter((cell) => cell.column === 1).every((cell) => cell.lines.length === 1));
  check('a short table writes at its biggest on a big screen', rules.layoutTableFill(1250, 750, configs[0], {}).line > rules.TABLE_FILL_LAYOUT.maxLine - 0.01);
  const squat = rules.layoutTableFill(568, 250, configs[3], { top: 40 });
  check('a stage too short for rows and words a finger high takes them lower, never none', squat !== null && squat.chips.every((rect) => rect.height >= rules.TABLE_FILL_LAYOUT.leastChip - 1e-6));
  check('five rows on the smallest phone are still read, their rows lower', rules.layoutTableFill(568, 320, configs[3], { top: 68, left: 88 }).line >= 14);
  check('no rows, no layout', rules.layoutTableFill(852, 393, { columns: [], rowHeaders: false, rows: [], bank: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.tableFill.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['table-fill'] === rules.GAME_TIMINGS.tableFill && rules.GAME_GESTURES['table-fill'] === 'tap' && rules.GAME_KIND_KEYS['table-fill'] === 'tableFill');
}

section('crossword: words found by their meaning, crossing a key word');

{
  ['crossword', 'Crossword', 'cross_word', 'krossvord'].forEach((type) => {
    check(`${type} resolves to crossword`, rules.resolveGameKind(type, {}) === 'crossword');
  });
  check('a dictation and a table are still their own games', rules.resolveGameKind('word_dictation', {}) === 'word-dictation' && rules.resolveGameKind('table_fill', {}) === 'table-fill');

  const batRows = [
    '[ღ]ამით | როდის ფხიზლობს ღამურა?',
    'ბრმ[ა] | როგორ დაახასიათებდი ღამურას მხედველობას?',
    'მწერით | რით იკვებება ღამურა?',
    'ფირუზი | რა ჰქვია ლურჯი ფერის ძვირფას ქვას?',
    'ზურმუხტი | რა ჰქვია მწვანე ფერის ძვირფას თვალს?',
    'დ[ა]ცინვა | „მასხრად აგდება“ — ერთი სიტყვით',
  ].join('\n');
  const bat = rules.normalizeCrosswordConfig({ key: 'ღამურა', rows: batRows, bg_image: 'https://x/bg.webp', time_limit: 150 });
  check('a row a letter of the key word, each crossing it where the bracket or its only letter says',
    bat.key.join('') === 'ღამურა' && bat.rows.length === 6 && bat.rows.map((row) => row.cross).join() === '0,3,0,3,2,1'
      && bat.rows.map((row) => row.letters.join('')).join('|') === 'ღამით|ბრმა|მწერით|ფირუზი|ზურმუხტი|დაცინვა'
      && bat.rows.every((row, index) => row.letters[row.cross] === bat.key[index]));
  check('the key word down one column, every row placed by it, the grid as wide as its rows reach',
    bat.keyColumn === 3 && bat.rows.map((row) => row.start).join() === '3,0,3,0,1,2' && bat.columns === 9
      && bat.rows.every((row) => row.start + row.cross === bat.keyColumn));
  check('the questions read whole, the key word\'s alphabet the keys', bat.rows[0].question === 'როდის ფხიზლობს ღამურა?'
    && bat.rows[5].question === '„მასხრად აგდება“ — ერთი სიტყვით' && bat.keys.join('') === rules.LETTER_ALPHABETS.ka);
  check('defaults: lives 3, the background to preload', bat.lives === 3 && bat.time_limit === 150 && bat.imageUris.join() === 'https://x/bg.webp');
  const ru = rules.normalizeCrosswordConfig({ key: 'Кот', rows: 'Кит | большой зверь в море\nПОЛЁТ | путь птицы по небу\nутёнок | детёныш утки', lives: 2 });
  check('Russian, capitals read small, ё a letter of its own; the alphabet of the key word', ru.rows.map((row) => row.cross).join() === '0,1,1'
    && ru.keys.length === 33 && ru.keys.includes('ё') && ru.rows[1].letters.join('') === 'полёт' && ru.lives === 2);
  check('е is not ё: a word with ё alone does not cross an е', rules.normalizeCrosswordConfig({ key: 'ле', rows: 'лиса | ?\nёлка | ?' }).rows.length === 0);
  const en = rules.normalizeCrosswordConfig({ key: 'tree', rows: 'cat | a pet\nred | a colour\nsweet | like sugar\nme | not you' });
  check('English: a word with the key letter twice and no bracket crosses at its first', en.rows.map((row) => row.cross).join() === '2,0,2,1' && en.keys.length === 26);
  check('a word that lacks its key letter, a bracket on another letter, a row too many or too few, is no game',
    rules.normalizeCrosswordConfig({ key: 'ცა', rows: 'ცხენი | ?\nმზე | ?' }).rows.length === 0
      && rules.normalizeCrosswordConfig({ key: 'ცა', rows: 'ცხენი | ?\n[ბ]ანანი | ?' }).rows.length === 0
      && rules.normalizeCrosswordConfig({ key: 'ცა', rows: 'ცხენი | ?\nბანანი | ?\nსახლი | ?' }).rows.length === 0
      && rules.normalizeCrosswordConfig({ key: 'ცა', rows: 'ცხენი | ?' }).keys.length === 0
      && rules.normalizeCrosswordConfig({}).rows.length === 0);
  const parsed = rules.parseCrosswordRows('  ბ ა-ნ[ა]ნი  |  ყვითელი   ხილი \n\nცა');
  check('a word read letter by letter, the first bracketed letter marked, a line with no question', parsed.length === 2
    && parsed[0].letters.join('') === 'ბანანი' && parsed[0].marked === 3 && parsed[0].question === 'ყვითელი ხილი' && parsed[1].question === '' && parsed[1].marked === null);
  check('which letter crosses', rules.crosswordCrossing({ letters: [...'დაცინვა'], marked: 6 }, 'ა') === 6 && rules.crosswordCrossing({ letters: [...'დაცინვა'], marked: null }, 'ა') === 1
    && rules.crosswordCrossing({ letters: [...'დაცინვა'], marked: 0 }, 'ა') === -1 && rules.crosswordCrossing({ letters: [...'ცა'], marked: null }, 'ბ') === -1);

  const press = rules.pressCrosswordKey;
  check('a letter fills the next cell, never past the last; the arrow wipes the last', press([], 'ღ', 2).join('') === 'ღ' && press(['ღ', 'ა'], 'მ', 2).join('') === 'ღა'
    && press(['ღ', 'ა'], rules.CROSSWORD_ERASE, 2).join('') === 'ღ' && press([], rules.CROSSWORD_ERASE, 2).length === 0);
  const resolve = rules.resolveCrosswordEntry;
  check('a row is checked once full: right, or wrong with its wrong letters', resolve(bat, 1, [...'ბრმ']).type === 'ignored' && resolve(bat, 1, [...'ბრმა']).type === 'right'
    && JSON.stringify(resolve(bat, 1, [...'ბრმე'])) === '{"type":"wrong","wrongAt":[3]}' && resolve(bat, 9, [...'ბრმა']).type === 'ignored');
  check('the next row not yet solved, going on past the last', rules.crosswordNextRow([true, false, true, false], 1) === 3 && rules.crosswordNextRow([false, true, true, true], 3) === 0
    && rules.crosswordNextRow([true, true, false], 2) === 2 && rules.crosswordNextRow([true, true, true], 0) === -1);

  // The workbook's widest: five words of up to ten letters, fifteen cells across.
  const fairy = rules.normalizeCrosswordConfig({ key: 'ფერია', rows: [
    'ფარშევანგი | რომელი ფრინველის ბოლოსგან დაწნული კალათები ჰქონდათ ფერიებს?',
    'ცეცხლი | ვინ მიიჩნევს ბედნიერებად ადამიანების გათბობას?',
    'ძლიერი | „სუსტის“ ანტონიმი',
    'მშვენ[ი]ერი | „ლამაზის“ სინონიმი',
    'დ[ა]ინახავს | „თვალს მოჰკრავს“ — ერთი სიტყვით',
  ].join('\n') });
  check('the widest crossword is fifteen cells, the most a game has', fairy.columns === rules.CROSSWORD_COLUMNS_MAX && fairy.keyColumn === 5);
  const short = rules.normalizeCrosswordConfig({ key: 'ცხენი', rows: 'ცა | რა არის ჩვენს თავზე?\nხე | რა იზრდება ტყეში?\nმზე | რა ანათებს დღისით?\nნავი | რით ცურავენ წყალზე?\nწვიმა | რა მოდის ღრუბლიდან?' });
  check('short words crossing at their ends', short.rows.length === 5 && short.columns === 6 &&short.rows[2].cross === 2);

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const configs = [bat, fairy, short, ru, en];
  // Stages: the player's on phones on their side (the header taken), an iPhone's cut-outs, the desktop window, a tablet held upright.
  const stages = [
    [667, 323, {}, { x: 66, y: 61 }], [568, 272, {}, { x: 59, y: 54 }], [852, 341, { left: 59, right: 59, bottom: 21 }, { x: 115, y: 82 }],
    [640, 312, {}, { x: 60, y: 56 }], [1000, 560, {}, { x: 70, y: 66 }], [768, 520, {}, { x: 66, y: 61 }], [390, 640, {}, {}],
  ];
  let whole = true;
  let detail = '';
  const sizes = {};
  stages.forEach(([w, h, insets, voice]) => configs.forEach((config, index) => {
    const layout = rules.layoutCrossword(w, h, config, insets, voice);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const corner = voice.x ? { left: 0, top: h - voice.y, width: voice.x, height: voice.y } : null;
    const cells = layout ? layout.cells.flat() : [];
    const things = layout ? [layout.sheet, layout.question, ...layout.keys] : [];
    const ok = layout && layout.cells.length === config.rows.length && layout.cells.every((row, i) => row.length === config.rows[i].letters.length)
      && cells.every((rect) => inside(rect, layout.sheet) && Math.abs(rect.width - layout.cell) < 1e-6)
      && cells.every((a, i) => cells.every((b, j) => i === j || !overlap(a, b)))
      && layout.cells.every((row, i) => Math.abs(row[config.rows[i].cross].left - layout.cells[0][config.rows[0].cross].left) < 1e-6)
      && layout.rowBands.every((band, i) => inside(band, layout.sheet) && layout.cells[i].every((rect) => inside(rect, band)))
      && layout.keys.length === config.keys.length + 1 && layout.keys[layout.keys.length - 1].key === rules.CROSSWORD_ERASE
      && layout.keys.every((rect) => rect.height >= rules.CROSSWORD_LAYOUT.leastKey - 1e-6)
      && things.every((rect) => inside(rect, stage) && (!corner || !overlap(rect, corner)))
      && things.every((a, i) => things.every((b, j) => i === j || !overlap(a, b)))
      && layout.questions.length === config.rows.length
      && layout.questions.every((lines, i) => lines.map((text) => text.text).join(' ') === config.rows[i].question
        && lines.every((text) => inside(text.rect, layout.question) && !overlap(text.rect, layout.badge)
          && Math.abs(text.rect.width - rules.textLineUnits(text.text) * layout.questionLine) < 1e-6))
      && inside(layout.badge, layout.question);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    if (layout) sizes[`${w}x${h}:${index}`] = layout;
  }));
  check('on every stage the grid stands whole on its sheet, its rows across the key column, the question and the keys apart from it and from the speaker', whole, detail);
  // A phone on its side: cells big enough to write a letter in, the question read at a book's size, keys a finger wide.
  const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
  const phones = ['667x323', '568x272', '640x312', '852x341'];
  const readable = phones.every((phone) => [0, 1, 2].every((index) => {
    const layout = sizes[`${phone}:${index}`];
    const want = phone === '568x272' ? (index === 1 ? 19 : 23) : (index === 1 ? 22 : 26);
    return layout && layout.cell >= want && layout.questionLine * small >= 9.5 && layout.keys[0].height >= rules.CROSSWORD_LAYOUT.minKey;
  }));
  check('on a phone on its side the cells are 23 px at least (19 for the widest on the smallest phone), the question at 9.5 px small letters, the keys a finger high',
    readable, phones.map((phone) => [0, 1, 2].map((index) => `${phone}:${index} ${sizes[`${phone}:${index}`]?.cell.toFixed(1)}`).join(' ')).join(' | '));
  check('a narrow grid has the keys beside it, the widest has them under it on the smallest phone', sizes['667x323:0'].keysBeside === true && sizes['568x272:1'].keysBeside === false
    && Math.min(...sizes['568x272:1'].keys.map((rect) => rect.top)) > sizes['568x272:1'].sheet.top + sizes['568x272:1'].sheet.height);
  check('keys under the grid start right of the speaker; the grid over them may use the whole width', sizes['568x272:1'].keys.every((rect) => rect.left >= 59)
    && sizes['568x272:1'].sheet.left < 59);
  const lines = (layout) => layout.questions.map((set) => set.length);
  check('a question is set in four lines at most, every question in one box', Object.values(sizes).every((layout) => lines(layout).every((count) => count >= 1 && count <= rules.CROSSWORD_LAYOUT.questionLines)));
  check('a crossword is drawn at its biggest on a big screen', sizes['1000x560:2'].cell > rules.CROSSWORD_LAYOUT.maxCell - 0.01);
  check('no rows, no layout', rules.layoutCrossword(852, 393, { rows: [], columns: 0, keys: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.crossword.checkDelayMs > 0 && rules.GAME_TIMINGS_BY_KIND.crossword === rules.GAME_TIMINGS.crossword
    && rules.GAME_GESTURES.crossword === 'pick' && rules.GAME_KIND_KEYS.crossword === 'crossword');
}

section('word_form: a word written in the form its sentence needs');

{
  ['word_form', 'Word Form', 'wordform', 'write_form'].forEach((type) => {
    check(`${type} resolves to word-form`, rules.resolveGameKind(type, {}) === 'word-form');
  });
  check('a dictation, the gaps and a crossword are still their own games', rules.resolveGameKind('word_dictation', {}) === 'word-dictation'
    && rules.resolveGameKind('text_gaps', {}) === 'text-gaps' && rules.resolveGameKind('crossword', {}) === 'crossword');

  const casesText = [
    'გზაზე [ურემმა] ჩამოიარა. | ურემი',
    'მეფეს ოქროს [თასს] მიართმევენ. | (თასი)',
    '[ირმის] ნუკრმა ბალახი გაუწოდა პატარა კურდღელს. | ირემი',
    'წელს [ქუთაისს] ბევრი ტურისტი მოინახულებს. | ქუთაისი',
  ].join('\n');
  const cases = rules.normalizeWordFormConfig({ sentences: casesText, bg_image: 'https://x/bg.webp', time_limit: 160 });
  check('a sentence a line: its form in brackets, its base word after the bar (round brackets dropped)', cases.sentences.length === 4
    && cases.sentences.map((s) => s.answer).join() === 'ურემმა,თასს,ირმის,ქუთაისს'
    && cases.sentences.map((s) => s.base).join() === 'ურემი,თასი,ირემი,ქუთაისი'
    && cases.sentences[0].letters.join('') === 'ურემმა');
  check('the sentence is the text game\'s pieces: the gap with the marks that cling to it', cases.sentences[0].pieces.length === 3
    && cases.sentences[0].pieces[1].parts[0].type === 'gap' && cases.sentences[0].pieces[2].parts[0].text === 'ჩამოიარა.');
  check('the keys are the alphabet whole; the gap takes the longest form and two letters more', cases.keys.join('') === rules.LETTER_ALPHABETS.ka
    && cases.slotLetters === 7 + rules.WORD_FORM_SPARE_LETTERS);
  check('defaults: lives 3, the background to preload', cases.lives === 3 && cases.time_limit === 160 && cases.imageUris.join() === 'https://x/bg.webp');

  const voc = rules.normalizeWordFormConfig({ sentences: ['[მეგობარო], ხვალ ჩემთან მოდი! | მეგობარი', 'გმადლობთ, [ექიმო], ახლა უკეთ ვარ. | ექიმი'], lives: 2 });
  check('a list of lines, a gap with its comma', voc.sentences.length === 2 && voc.sentences[0].pieces[0].parts.length === 2
    && voc.sentences[0].pieces[0].parts[1].text === ',' && voc.sentences[1].answer === 'ექიმო' && voc.lives === 2);
  const ru = rules.normalizeWordFormConfig({ sentences: '[Мальчику] подарили щенка. | мальчик\nМы гуляли по осеннему [лесу]. | лес\nЁжик нашёл [ёлку]. | ёлка' });
  check('Russian: the form drawn as written, a capital typed small, ё a key of its own', ru.sentences.length === 3 && ru.sentences[0].answer === 'Мальчику'
    && ru.sentences[0].letters.join('') === 'мальчику' && ru.keys.length === 33 && ru.keys.includes('ё') && ru.sentences[2].letters[0] === 'ё');

  const left = rules.normalizeWordFormConfig({ sentences: [
    'ბიჭმა [წიგნი] [წაიკითხა]. | წიგნი',
    'გოგონამ [ლამაზი ყვავილი] დაკრიფა. | ლამაზი',
    'ეს [მე-3] კლასია. | მესამე',
    'ბავშვი [ა] იცინის. | ის',
    'ეს არის [ფარშევანგისფერი] ფრთა. | ფარშევანგი',
    'დედა [მზარეულობს] სამზარეულოში.',
    'ბებიამ [ფუნთუშა] გამოაცხო. | ფუნთუშა',
    'He [writes] a letter. | write',
  ] });
  check('two gaps, two words, a hyphen, one letter, eleven letters, no base word, another alphabet: left out', left.sentences.length === 1
    && left.sentences[0].answer === 'ფუნთუშა');
  const five = rules.normalizeWordFormConfig({ sentences: [1, 2, 3, 4, 5].map((n) => `ბავშვმა [ვაშლი] ჭამა ${n}. | ვაშლი`).join('\n') });
  check('four sentences at most', five.sentences.length === rules.WORD_FORM_SENTENCES.max);
  check('nothing to play', rules.normalizeWordFormConfig({}).sentences.length === 0 && rules.normalizeWordFormConfig({}).keys.length === 0
    && rules.normalizeWordFormConfig({ sentences: 'ურემი ჩამოიარა. | ურემი' }).slotLetters === 0);

  const press = rules.pressWordFormKey;
  check('a letter after the last while the gap takes one, the arrow wipes the last, the tick changes nothing',
    press([], 'ა', 3).join('') === 'ა' && press([...'აბგ'], 'დ', 3).join('') === 'აბგ' && press([...'აბ'], rules.WORD_FORM_ERASE, 3).join('') === 'ა'
      && press([], rules.WORD_FORM_ERASE, 3).length === 0 && press([...'აბ'], rules.WORD_FORM_ENTER, 3).join('') === 'აბ');
  const resolve = rules.resolveWordFormEntry;
  check('the tick: nothing typed does nothing, the form is right, any other is wrong with its letters out of place',
    resolve(cases, 0, []).type === 'ignored' && resolve(cases, 0, [...'ურემმა']).type === 'right'
      && JSON.stringify(resolve(cases, 0, [...'ურემს'])) === '{"type":"wrong","wrongAt":[4]}'
      && JSON.stringify(resolve(cases, 0, [...'ურემმაა'])) === '{"type":"wrong","wrongAt":[6]}'
      && JSON.stringify(resolve(cases, 0, [...'ურემ'])) === '{"type":"wrong","wrongAt":[]}'
      && resolve(cases, 9, [...'ურემმა']).type === 'ignored');

  const slot = { left: 100, top: 50, width: 120, height: 36 };
  const typed = rules.wordFormEntryRect(slot, 30, 'ურ');
  const long = rules.wordFormEntryRect(slot, 30, 'ლაპარაკობსსს');
  const shown = rules.wordFormEntryRect(slot, 30, 'ურემმა', true);
  check('what is typed stands from the gap\'s left at the line\'s height, shrunk where it would not fit; the right form in its middle',
    Math.abs(typed.left - (100 + 30 * rules.WORD_FORM_LAYOUT.gapPad)) < 1e-6 && Math.abs(typed.height - 30) < 1e-6
      && long.height < 30 && long.left + long.width <= slot.left + slot.width - 30 * rules.WORD_FORM_LAYOUT.gapPad + 1e-6
      && Math.abs(shown.left + shown.width / 2 - (slot.left + slot.width / 2)) < 1e-6);

  const verbs = rules.normalizeWordFormConfig({ sentences: [
    'ნინო ტელეფონით დიდხანს [ლაპარაკობს]. | ვლაპარაკობ',
    'ბებია ეზოში მეზობელთან [საუბრობს]. | ვსაუბრობ',
    'ორატორი დიდ დარბაზში ხალხის წინაშე თავისუფლად და ლამაზად [მეტყველებს]. | ვმეტყველებ',
  ].join('\n') });
  const pron = rules.normalizeWordFormConfig({ sentences: [
    '[ჩემს] დაღლილ მიწას ვუპატრონებ. | ჩემი',
    '[შენმა] მეგობარმა მაღალი შეფასება დაიმსახურა. | შენი',
    'უცხოელები ხშირად საუბრობენ [ჩვენი] ქვეყნის სილამაზეზე. | ჩვენი',
  ].join('\n') });
  const en = rules.normalizeWordFormConfig({ sentences: 'Yesterday we [played] in the park. | play\nShe [writes] a letter every week. | write' });

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const configs = [cases, voc, ru, verbs, pron, en];
  // Stages: the player's on phones on their side (the header taken), an iPhone's cut-outs, the desktop window, a tablet held upright.
  const stages = [
    [667, 323, {}, { x: 66, y: 61 }], [568, 272, {}, { x: 59, y: 54 }], [852, 341, { left: 59, right: 59, bottom: 21 }, { x: 115, y: 82 }],
    [640, 312, {}, { x: 60, y: 56 }], [1000, 560, {}, { x: 70, y: 66 }], [768, 520, {}, { x: 66, y: 61 }], [390, 640, {}, {}],
  ];
  let whole = true;
  let detail = '';
  const sizes = {};
  stages.forEach(([w, h, insets, voice]) => configs.forEach((config, index) => {
    const layout = rules.layoutWordForm(w, h, config, insets, voice);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const corner = voice.x ? { left: 0, top: h - voice.y, width: voice.x, height: voice.y } : null;
    const things = layout ? [layout.sheet, ...layout.dots, ...layout.keys] : [];
    const ok = layout && layout.sentences.length === config.sentences.length && layout.dots.length === config.sentences.length
      && layout.sentences.every((set, i) => {
        const pieces = set.texts.map((text) => text.text).join(' ');
        return set.texts.every((text) => inside(text.rect, layout.sheet) && !overlap(text.rect, set.slot) && !overlap(text.rect, set.tag)
            && Math.abs(text.rect.width - rules.textLineUnits(text.text) * layout.line) < 1e-6)
          && set.texts.every((a, j) => set.texts.every((b, k) => j === k || !overlap(a.rect, b.rect)))
          && inside(set.slot, layout.sheet) && inside(set.tag, layout.sheet) && set.tag.top + set.tag.height <= set.slot.top + 1e-6
          && inside(set.tagText.rect, set.tag) && set.tagText.text === config.sentences[i].base
          && set.tip.x >= set.tag.left && set.tip.x <= set.tag.left + set.tag.width && set.tip.y <= set.slot.top + 1e-6
          && Math.abs(set.slot.width - layout.sentences[0].slot.width) < 1e-6
          && rules.textLineUnits(config.sentences[i].answer) * layout.line <= set.slot.width
          && pieces.length > 0;
      })
      && layout.dots.every((dot) => dot.top + dot.height <= layout.sheet.top + 1e-6)
      && layout.keys.length === config.keys.length + 2 && layout.keys[layout.keys.length - 2].key === rules.WORD_FORM_ERASE
      && layout.keys[layout.keys.length - 1].key === rules.WORD_FORM_ENTER
      && layout.keys.every((rect) => rect.height >= rules.WORD_FORM_LAYOUT.leastKey - 1e-6)
      && things.every((rect) => inside(rect, stage) && (!corner || !overlap(rect, corner)))
      && things.every((a, i) => things.every((b, j) => i === j || !overlap(a, b)));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
    if (layout) sizes[`${w}x${h}:${index}`] = layout;
  }));
  check('on every stage the sentence stands whole on its sheet, its gap one width, the tag over the gap, the dots over the sheet, the keys apart from it and from the speaker', whole, detail);
  // A phone on its side: the sentence at a book's size and bigger, the keys a finger high.
  const small = -rules.glyphShape('ა').box.y / rules.OUTLINE_EM;
  const phones = ['667x323', '568x272', '640x312', '852x341'];
  const readable = phones.every((phone) => configs.every((_config, index) => {
    const layout = sizes[`${phone}:${index}`];
    return layout && layout.line * small >= (phone === '568x272' ? 9.5 : 11) && layout.tagLine * small >= 7 && layout.keys[0].height >= rules.WORD_FORM_LAYOUT.minKey;
  }));
  check('on a phone on its side the sentence is written at 11 px small letters at least (9.5 on the smallest), the keys a finger high',
    readable, phones.map((phone) => configs.map((_c, index) => `${phone}:${index} ${sizes[`${phone}:${index}`]?.line.toFixed(1)}`).join(' ')).join(' | '));
  const linesOf = (set) => new Set(set.texts.map((text) => Math.round(text.rect.top + text.rect.height / 2))).size;
  check('on a phone on its side the workbook\x27s sentences are read whole: each in one line, at a size that reads well, the keys under them',
    [0, 1].every((index) => sizes['667x323:' + index].line >= rules.WORD_FORM_LAYOUT.comfortLine && !sizes['667x323:' + index].keysBeside
      && sizes['667x323:' + index].sentences.every((set) => linesOf(set) === 1)),
    [0, 1].map((index) => sizes['667x323:' + index].sentences.map(linesOf).join()).join(' | '));
  check('a long sentence takes more lines rather than smaller letters', sizes['667x323:3'].line >= rules.WORD_FORM_LAYOUT.comfortLine);
  const bare = rules.layoutWordForm(667, 323, verbs, {}, {});
  check('with no speaker the keys under the sheet give up a little height rather than set a sentence a word a line beside them',
    bare && !bare.keysBeside && bare.keys[0].height >= rules.WORD_FORM_LAYOUT.comfortKey - 1e-6 && bare.line >= rules.WORD_FORM_LAYOUT.comfortLine
      && Math.max(...bare.sentences.map(linesOf)) <= 2, bare && `${bare.line} ${bare.keys[0].height} ${bare.sentences.map(linesOf)}`);
  check('keys under the sheet start right of the speaker', Object.entries(sizes).filter(([key, layout]) => key.startsWith('568x272') && !layout.keysBeside)
    .every(([, layout]) => layout.keys.every((rect) => rect.left >= 59)));
  check('no sentences, no layout', rules.layoutWordForm(852, 393, { sentences: [], keys: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.wordForm.rightSettleMs > 0 && rules.GAME_TIMINGS_BY_KIND['word-form'] === rules.GAME_TIMINGS.wordForm
    && rules.GAME_GESTURES['word-form'] === 'pick' && rules.GAME_KIND_KEYS['word-form'] === 'wordForm');
}

section('word_sort: words sorted into baskets');

{
  ['word_sort', 'sort_words', 'word_groups', 'Word Sort'].forEach((type) => {
    check(`${type} resolves to word-sort`, rules.resolveGameKind(type, {}) === 'word-sort');
  });
  check('pictures to sort are still their own game', rules.resolveGameKind('sort_bins', {}) === 'sort-bins');

  const words = [['дом', 1], ['бежит', 2], ['красный', 3], ['книга', 1], ['читает', 2], ['большой', 3], ['мяч', 1], ['поёт', 2]];
  const game = rules.normalizeWordSortConfig({ bins: [{ label: 'Предмет' }, 'Действие', 'Признак'], words: words.map(([word, bin]) => ({ word, bin })), bg_image: 'https://x/bg.webp', time_limit: 90 });
  check('the baskets by their names, the words by their baskets counted from 1', game.bins.map((bin) => bin.label).join() === 'Предмет,Действие,Признак' && game.words.length === 8
    && game.words.find((word) => word.word === 'красный').bin === 'bin_3' && game.words.find((word) => word.word === 'дом').bin === 'bin_1');
  check('mixed, never three of one basket running', game.words.every((word, index) => index < 2 || !(word.bin === game.words[index - 1].bin && word.bin === game.words[index - 2].bin)));
  check('defaults: lives 3, the background to preload', game.lives === 3 && game.time_limit === 90 && game.imageUris.join() === 'https://x/bg.webp');
  check('a word given its basket by name', rules.normalizeWordSortConfig({ bins: ['a', 'b'], words: [{ word: 'w1', bin: 'A' }, { word: 'w2', bin: 'b' }, { word: 'w3', bin: 'a' }, { word: 'w4', bin: 'b' }] }).words.length === 4);
  check('a word of no basket, and an empty word, are left out', rules.normalizeWordSortConfig({ bins: ['a', 'b'], words: [{ word: 'w1', bin: 1 }, { word: 'w2', bin: 2 }, { word: 'w3', bin: 1 }, { word: 'w4', bin: 2 }, { word: 'w5', bin: 5 }, { word: ' ', bin: 1 }] }).words.length === 4);
  check('a basket of no word is left out; fewer than two baskets or four words is no game',
    rules.normalizeWordSortConfig({ bins: ['a', 'b', 'c'], words: [{ word: 'w1', bin: 1 }, { word: 'w2', bin: 2 }, { word: 'w3', bin: 1 }, { word: 'w4', bin: 2 }] }).bins.length === 2
      && rules.normalizeWordSortConfig({ bins: ['a', 'b'], words: [{ word: 'w1', bin: 1 }, { word: 'w2', bin: 1 }, { word: 'w3', bin: 1 }, { word: 'w4', bin: 1 }] }).words.length === 0
      && rules.normalizeWordSortConfig({ bins: ['a', 'b'], words: [{ word: 'w1', bin: 1 }, { word: 'w2', bin: 2 }] }).words.length === 0);
  check('eight words at most, three baskets', rules.normalizeWordSortConfig({ bins: ['a', 'b', 'c', 'd'], words: Array.from({ length: 12 }, (_u, i) => ({ word: 'w' + i, bin: (i % 4) + 1 })) }).words.length === 8);

  const first = game.words[0];
  const elsewhere = game.bins.find((bin) => bin.id !== first.bin).id;
  check('the basket the word asked belongs in is right, another one is a mistake', JSON.stringify(rules.resolveWordSortTap(game, 0, first.bin)) === JSON.stringify({ type: 'right', word: first.id, complete: false })
    && rules.resolveWordSortTap(game, 0, elsewhere).type === 'wrong');
  check('the last word completes it, and nothing is asked after', rules.resolveWordSortTap(game, 7, game.words[7].bin).complete === true && rules.resolveWordSortTap(game, 8, 'bin_1').type === 'ignored' && rules.resolveWordSortTap(game, 0, 'nope').type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const two = rules.normalizeWordSortConfig({ bins: ['საგანი', 'მოქმედება'], words: [['სახლი', 1], ['ხტება', 2], ['წიგნი', 1], ['კითხულობს', 2], ['ბურთი', 1], ['მღერის', 2]].map(([word, bin]) => ({ word, bin })) });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [game, two].forEach((config, index) => {
    const layout = rules.layoutWordSort(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const most = Math.max(...config.bins.map((bin) => config.words.filter((word) => word.bin === bin.id).length));
    const ok = layout && inside(layout.card, stage) && layout.line >= rules.WORD_SORT_LAYOUT.minLine
      && layout.bins.length === config.bins.length && layout.bins.every((bin, i) => bin.id === config.bins[i].id && inside(bin, stage) && !overlap(bin, layout.card)
        && inside(bin.label, bin) && bin.slots.length === most && bin.slots.every((slot) => inside(slot, bin) && !overlap(slot, bin.label)))
      && layout.bins.every((a, i) => layout.bins.every((b, j) => i === j || !overlap(a, b)));
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the word asked and the baskets are whole, apart, inside the safe area, every word with room in its basket', whole, detail);
  check('no words, no layout', rules.layoutWordSort(852, 393, { bins: [], words: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.wordSort.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['word-sort'] === rules.GAME_TIMINGS.wordSort && rules.GAME_GESTURES['word-sort'] === 'tap');
}

section('number_line: a number placed on a line, or a jump landed');

{
  ['number_line', 'number_ray', 'line_jump', 'Number Line'].forEach((type) => {
    check(`${type} resolves to number-line`, rules.resolveGameKind(type, {}) === 'number-line');
  });

  const place = rules.normalizeNumberLineConfig({ start: 0, end: 20, step: 1, label_every: 5, target: 13, bg_image: 'https://x/bg.webp', time_limit: 60 });
  check('the line: a tick every step from the start to the end', place.ticks.length === 21 && place.ticks[0].value === 0 && place.ticks[20].value === 20 && place.target === 13 && place.from === null);
  check('numbered: the start, the end and every fifth — never the number asked', place.ticks.filter((tick) => tick.labelled).map((tick) => tick.value).join() === '0,5,10,15,20'
    && rules.normalizeNumberLineConfig({ start: 0, end: 20, label_every: 5, target: 15 }).ticks.find((tick) => tick.value === 15).labelled === false);
  check('defaults: 0 to 10 by 1, lives 3, the background to preload', rules.normalizeNumberLineConfig({ target: 4 }).ticks.length === 11 && place.lives === 3 && place.time_limit === 60 && place.imageUris.join() === 'https://x/bg.webp');
  const jump = rules.normalizeNumberLineConfig({ start: 0, end: 100, step: 10, label_every: 2, from: 30, jump: 40 });
  check('a jump: from where, how far, and where it lands', jump.target === 70 && jump.from === 30 && jump.jump === 40 && rules.normalizeNumberLineConfig({ start: 0, end: 10, from: 8, jump: -3 }).target === 5);
  check('no game: a number off the line, a jump that leaves it, a line too long or not cut evenly',
    rules.normalizeNumberLineConfig({ target: 11 }).target === -1
      && rules.normalizeNumberLineConfig({ from: 8, jump: 5 }).target === -1
      && rules.normalizeNumberLineConfig({ start: 0, end: 30, target: 5 }).target === -1
      && rules.normalizeNumberLineConfig({ start: 0, end: 10, step: 3, target: 3 }).target === -1
      && rules.normalizeNumberLineConfig({ start: 0, end: 10, target: 2.5 }).target === -1);

  check('the tick of the number asked is right, another is a mistake, no tick nothing',
    rules.resolveNumberLineTap(place, 13).type === 'right' && rules.resolveNumberLineTap(place, 12).type === 'wrong' && rules.resolveNumberLineTap(place, 13.5).type === 'ignored' && rules.resolveNumberLineTap(place, 40).type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const hundreds = rules.normalizeNumberLineConfig({ start: 100, end: 1000, step: 100, label_every: 2, target: 700 });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [place, jump, hundreds].forEach((config, index) => {
    const layout = rules.layoutNumberLine(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const labels = layout ? layout.ticks.map((tick) => tick.label).filter(Boolean) : [];
    const ok = layout && inside(layout.card, stage) && layout.number >= rules.NUMBER_LINE_LAYOUT.minNumber
      && layout.line.left >= stage.left - 1e-6 && layout.line.right <= stage.left + stage.width + 1e-6 && layout.line.y - (layout.card.top + layout.card.height) >= layout.number * rules.NUMBER_LINE_LAYOUT.markerRoom - 1e-6
      && layout.ticks.length === config.ticks.length && layout.ticks.every((tick, i) => tick.value === config.ticks[i].value && (tick.label !== null) === config.ticks[i].labelled)
      && labels.every((label) => inside(label, stage) && !overlap(label, layout.card)) && labels.every((a, i) => labels.every((b, j) => i === j || !overlap(a, b)))
      && layout.ticks.every((tick) => tick.zone.width >= 28 && tick.zone.height >= 40 && !overlap(tick.zone, layout.card))
      && layout.ticks.every((a, i) => layout.ticks.every((b, j) => i === j || !overlap(a.zone, b.zone)))
      && (config.from !== null ? layout.arc !== null && layout.line.y - layout.arc.height >= layout.card.top + layout.card.height - 1e-6 : layout.arc === null);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the card, the line, its numbers and the places to tap are whole, apart, inside the safe area and big enough', whole, detail);
  check('no number asked, no layout', rules.layoutNumberLine(852, 393, { ticks: place.ticks, target: -1, from: null, jump: null }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.numberLine.moveMs > 0 && rules.GAME_TIMINGS_BY_KIND['number-line'] === rules.GAME_TIMINGS.numberLine && rules.GAME_GESTURES['number-line'] === 'tap');
}

section('true_false: a series of statements, each true or not');

{
  ['true_false', 'yes_no', 'fact_check', 'True False'].forEach((type) => {
    check(`${type} resolves to true-false`, rules.resolveGameKind(type, {}) === 'true-false');
  });

  const game = rules.normalizeTrueFalseConfig({
    statements: [
      { text: ' The whale is  a fish. ', answer: false, image: 'https://x/whale.webp' },
      { text: 'Bears sleep in winter.', answer: 'true' },
      { text: 'The Sun is a star.', answer: 1 },
      { text: 'Maybe.', answer: 'maybe' },
      { text: '', answer: true },
      { text: 'Fish breathe air.', answer: 'нет' },
    ],
    bg_image: 'https://x/bg.webp',
    time_limit: 60,
  });
  check('the statements as written, the ones with no answer or no text left out', game.statements.map((s) => s.text).join('|') === 'The whale is a fish.|Bears sleep in winter.|The Sun is a star.|Fish breathe air.'
    && game.statements.map((s) => s.answer).join() === 'false,true,true,false' && game.statements[0].image === 'https://x/whale.webp' && game.statements[1].image === null);
  check('defaults: lives 3; the background and the pictures to preload', game.lives === 3 && game.time_limit === 60 && game.imageUris.join() === 'https://x/bg.webp,https://x/whale.webp');
  check('three statements at least, eight at most', rules.normalizeTrueFalseConfig({ statements: [{ text: 'a', answer: true }, { text: 'b', answer: false }] }).statements.length === 0
    && rules.normalizeTrueFalseConfig({ statements: Array.from({ length: 12 }, (_u, i) => ({ text: 's' + i, answer: i % 2 === 0 })) }).statements.length === 8);

  const tap = rules.resolveTrueFalseTap;
  check('the right answer, and the next comes', JSON.stringify(tap(game, 0, false)) === '{"type":"right","complete":false}' && JSON.stringify(tap(game, 1, false)) === '{"type":"wrong","complete":false}');
  check('the last statement completes the series, right or not', JSON.stringify(tap(game, 3, false)) === '{"type":"right","complete":true}' && JSON.stringify(tap(game, 3, true)) === '{"type":"wrong","complete":true}' && tap(game, 4, true).type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const plain = rules.normalizeTrueFalseConfig({ statements: [{ text: 'Солнце — это звезда, которая светит днём и греет нашу Землю.', answer: true }, { text: 'Луна светит сама.', answer: false }, { text: 'კატა ცხოველია.', answer: true }] });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [390, 700, { top: 60 }], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [game, plain].forEach((config, index) => config.statements.forEach((_s, at) => {
    const layout = rules.layoutTrueFalse(w, h, config, at, insets);
    const first = rules.layoutTrueFalse(w, h, config, 0, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.card, stage) && inside(layout.yes, stage) && inside(layout.no, stage)
      && !overlap(layout.yes, layout.no) && !overlap(layout.card, layout.yes) && !overlap(layout.card, layout.no)
      && layout.yes.height >= rules.TRUE_FALSE_LAYOUT.minButton
      && layout.lines.length > 0 && layout.lines.every((line) => inside(line, layout.card)) && layout.lines.map((line) => line.text).join(' ') === config.statements[at].text
      && (config.statements.some((s) => s.image) ? inside(layout.picture, stage) && !overlap(layout.picture, layout.card) && !overlap(layout.picture, layout.yes) : layout.picture === null)
      // Nothing moves as the statements change but the writing.
      && JSON.stringify([layout.card, layout.yes, layout.no, layout.picture]) === JSON.stringify([first.card, first.yes, first.no, first.picture]);
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index} statement ${at}: ${JSON.stringify(layout)}`; }
  })));
  check('on every stage the statement, its picture and the two buttons are whole, apart, inside the safe area; nothing moves but the writing', whole, detail);
  check('no statements, no layout', rules.layoutTrueFalse(852, 393, { statements: [] }, 0, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.trueFalse.nextMs > 0 && rules.GAME_TIMINGS_BY_KIND['true-false'] === rules.GAME_TIMINGS.trueFalse && rules.GAME_GESTURES['true-false'] === 'pick');
}

section('grid_route: a hero steered across a grid, or a route followed');

{
  ['grid_route', 'follow_route', 'map_route', 'Grid Route'].forEach((type) => {
    check(`${type} resolves to grid-route`, rules.resolveGameKind(type, {}) === 'grid-route');
  });

  const steer = rules.normalizeGridRouteConfig({ columns: 6, rows: 4, start: { column: 0, row: 3 }, goal: '5,0', blocked: ['2,3', { column: 2, row: 2 }, '4,1', '9,9', '0,3'], plan_image: 'https://x/park.webp', bg_image: 'https://x/bg.webp' });
  check('steer: the grid, the start, the treasure and the rocks on the grid — not the start', steer.mode === 'steer' && steer.columns === 6 && steer.goal.column === 5 && steer.goal.row === 0
    && steer.blocked.length === 3 && steer.imageUris.join() === 'https://x/bg.webp,https://x/park.webp' && steer.lives === 3);
  check('the fewest moves round the rocks', rules.gridRouteShortest(steer) === 8 && rules.gridRouteShortest({ columns: 3, rows: 1, start: { column: 0, row: 0 }, goal: { column: 2, row: 0 }, blocked: [{ column: 1, row: 0 }] }) === -1);
  const follow = rules.normalizeGridRouteConfig({ mode: 'follow', columns: 5, rows: 4, start: '0,3', route: [{ direction: 'up', count: 2 }, { direction: '→', count: '3' }, { direction: 'sideways', count: 1 }] });
  check('follow: the route as steps, ending where it takes the hero', follow.mode === 'follow' && follow.route.length === 2 && follow.route[1].direction === 'right' && follow.goal.column === 3 && follow.goal.row === 1);
  check('no game: a route off the grid, a goal on a rock or at the start, a grid too big',
    rules.normalizeGridRouteConfig({ mode: 'follow', columns: 3, rows: 3, start: '0,0', route: [{ direction: 'left', count: 1 }] }).goal === null
      && rules.normalizeGridRouteConfig({ columns: 4, rows: 3, start: '0,0', goal: '2,2', blocked: ['2,2'] }).goal === null
      && rules.normalizeGridRouteConfig({ columns: 4, rows: 3, start: '1,1', goal: '1,1' }).goal === null
      && rules.normalizeGridRouteConfig({ columns: 12, rows: 3, start: '0,0', goal: '2,2' }).goal === null);
  check('a step lands where it says', JSON.stringify(rules.moveGridCell({ column: 2, row: 2 }, 'up', 2)) === '{"column":2,"row":0}' && JSON.stringify(rules.moveGridCell({ column: 2, row: 2 }, 'left')) === '{"column":1,"row":2}');

  const move = rules.resolveGridRouteMove;
  check('an arrow steps the hero; onto the treasure it arrives', JSON.stringify(move(steer, { column: 0, row: 3 }, 'up')) === '{"type":"moved","at":{"column":0,"row":2},"arrived":false}'
    && move(steer, { column: 5, row: 1 }, 'up').arrived === true);
  check('a rock or the edge stops it: a mistake', move(steer, { column: 1, row: 3 }, 'right').type === 'blocked' && move(steer, { column: 0, row: 3 }, 'left').type === 'blocked' && move(steer, { column: 0, row: 3 }, 'down').type === 'blocked');
  check('on the treasure nothing more', move(steer, { column: 5, row: 0 }, 'down').type === 'ignored');
  check('follow: the square the route ends on is right, another wrong', rules.resolveGridRouteTap(follow, { column: 3, row: 1 }).type === 'right' && rules.resolveGridRouteTap(follow, { column: 2, row: 1 }).type === 'wrong' && rules.resolveGridRouteTap(follow, { column: 7, row: 1 }).type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const big = rules.normalizeGridRouteConfig({ mode: 'follow', columns: 8, rows: 5, start: '0,4', route: [{ direction: 'up', count: 3 }, { direction: 'right', count: 4 }, { direction: 'down', count: 1 }, { direction: 'right', count: 2 }] });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [steer, follow, big].forEach((config, index) => {
    const layout = rules.layoutGridRoute(w, h, config, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const controls = layout ? [...layout.arrows, ...(layout.routeCard ? [layout.routeCard] : [])] : [];
    const ok = layout && inside(layout.grid, stage) && Math.abs(layout.grid.width - layout.cell * config.columns) < 1e-6 && Math.abs(layout.grid.height - layout.cell * config.rows) < 1e-6
      && controls.every((rect) => inside(rect, stage) && !overlap(rect, layout.grid))
      && (config.mode === 'steer'
        ? layout.arrows.length === 4 && layout.arrows.every((a) => a.width >= rules.GRID_ROUTE_LAYOUT.minButton) && layout.arrows.every((a, i) => layout.arrows.every((b, j) => i === j || !overlap(a, b)))
        : layout.cell >= rules.GRID_ROUTE_LAYOUT.minCell && layout.steps.length === config.route.length && layout.steps.every((step) => inside(step, layout.routeCard) && step.height >= rules.GRID_ROUTE_LAYOUT.minStep))
      && JSON.stringify(rules.gridRouteCellRect(layout, { column: 1, row: 1 })) === JSON.stringify({ left: layout.grid.left + layout.cell, top: layout.grid.top + layout.cell, width: layout.cell, height: layout.cell });
    if (!ok && whole) { whole = false; detail = `${w}x${h} config ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the grid and the arrows or the route are whole, apart, inside the safe area and big enough', whole, detail);
  check('no goal, no layout', rules.layoutGridRoute(852, 393, { mode: 'steer', columns: 4, rows: 3, goal: null, route: [] }, {}) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.gridRoute.stepMs > 0 && rules.GAME_TIMINGS_BY_KIND['grid-route'] === rules.GAME_TIMINGS.gridRoute && rules.GAME_GESTURES['grid-route'] === 'tap');
}

section('chart_read: a chart read, and questions about it');

{
  ['chart_read', 'bar_chart', 'pictograph', 'Chart Read'].forEach((type) => {
    check(`${type} resolves to chart-read`, rules.resolveGameKind(type, {}) === 'chart-read');
  });

  const fruit = [{ image: 'https://x/apple.webp', value: 7 }, { image: 'https://x/pear.webp', value: 4 }, { image: 'https://x/plum.webp', value: 9 }];
  const config = rules.normalizeChartReadConfig({
    bars: [...fruit, { image: '', value: 3 }, { image: 'https://x/x.webp', value: 2.5 }],
    questions: [{ ask: 'most' }, { ask: 'count', bar: 1 }, { ask: 'difference', bar: 2, other: 1 }, { ask: 'least' }],
    bg_image: 'https://x/bg.webp',
    language: 'ru',
  });
  check('bars with a picture and a whole number; three questions at most', config.bars.length === 3 && config.bars[2].value === 9 && config.questions.length === 3
    && config.bars[0].color !== config.bars[1].color && config.imageUris.length === 4);
  check('the scale: a number every 1 to the top', config.scaleStep === 1 && config.scaleMax === 9
    && rules.normalizeChartReadConfig({ bars: [{ image: 'a', value: 17 }, { image: 'b', value: 6 }], questions: [{ ask: 'most' }] }).scaleMax === 18
    && rules.normalizeChartReadConfig({ bars: [{ image: 'a', value: 17 }, { image: 'b', value: 6 }], questions: [{ ask: 'most' }], scale_step: 5 }).scaleMax === 20);
  const [most, count, difference] = config.questions;
  check('the answers: the biggest bar, the count, the difference', most.answer === 2 && most.options.length === 0 && count.answer === 4 && difference.answer === 5);
  check('the numbers to pick: four, smallest first, the right one among them', count.options.length === 4 && count.options.includes(4)
    && count.options.every((value, index) => index === 0 || value > count.options[index - 1]) && difference.options.includes(5) && difference.options.every((value) => value >= 0));
  check('no question: a tie on top, a bar that is none, a difference the wrong way round',
    rules.normalizeChartReadConfig({ bars: [{ image: 'a', value: 5 }, { image: 'b', value: 5 }], questions: [{ ask: 'most' }] }).bars.length === 0
      && rules.normalizeChartReadConfig({ bars: fruit, questions: [{ ask: 'count', bar: 3 }, { ask: 'difference', bar: 1, other: 0 }] }).questions.length === 0
      && rules.normalizeChartReadConfig({ bars: [{ image: 'a', value: 12 }, { image: 'b', value: 5 }], style: 'pictures', questions: [{ ask: 'most' }] }).bars.length === 0);

  const tap = rules.resolveChartReadTap;
  check('a bar asked: the right bar, a wrong one, nothing else', tap(config, 0, 2).type === 'right' && tap(config, 0, 0).type === 'wrong' && tap(config, 0, 7).type === 'ignored');
  check('a number asked: only its numbers count; the last right answer completes', tap(config, 1, 4).type === 'right' && tap(config, 1, count.options.find((v) => v !== 4)).type === 'wrong'
    && tap(config, 1, 40).type === 'ignored' && tap(config, 2, 5).complete === true && tap(config, 3, 0).type === 'ignored');

  const pieces = rules.chartQuestionPieces(difference, 'ru');
  check('the question in its language, the pictures among the words', pieces.map((p) => p.bar !== undefined ? '#' + p.bar : p.text).join(' ') === 'На сколько #2 больше, чем #1 ?'
    && pieces[pieces.length - 1].glued === true && rules.chartQuestionPieces(most, 'de')[0].text === 'რომელი');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const five = rules.normalizeChartReadConfig({ bars: [...fruit, { image: 'c', value: 20 }, { image: 'd', value: 13 }], questions: [{ ask: 'difference', bar: 3, other: 4 }, { ask: 'least' }], language: 'ka' });
  const pictures = rules.normalizeChartReadConfig({ style: 'pictures', bars: fruit, questions: [{ ask: 'count', bar: 0 }, { ask: 'most' }], language: 'en' });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [600, 800, {}]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [config, five, pictures].forEach((game, which) => game.questions.forEach((question, index) => {
    const layout = rules.layoutChartRead(w, h, game, index, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.chart, stage) && inside(layout.card, stage) && !overlap(layout.chart, layout.card)
      && layout.bars.every((bar) => inside(bar.icon, layout.chart) && (bar.column ? inside(bar.column, layout.plot) : true) && bar.units.every((u) => inside(u, layout.plot)))
      && layout.bars.every((a, i) => layout.bars.every((b, j) => i === j || !overlap(a.zone, b.zone)))
      && layout.scale.every((line) => inside(line.label, layout.chart))
      && layout.pieces.length > 0 && layout.pieces.every((piece) => inside(piece, layout.card)) && layout.pieces.every((a, i) => layout.pieces.every((b, j) => i === j || !overlap(a, b)))
      && layout.options.length === question.options.length
      && layout.options.every((o) => inside(o, stage) && !overlap(o, layout.card) && !overlap(o, layout.chart) && o.height >= rules.CHART_READ_LAYOUT.minOption - 1e-6)
      && layout.options.every((a, i) => layout.options.every((b, j) => i === j || !overlap(a, b)))
      && layout.pieces.filter((p) => p.text !== undefined).every((p) => p.height >= 14);
    if (!ok && whole) { whole = false; detail = `${w}x${h} game ${which} question ${index}: ${JSON.stringify(layout)}`; }
  })));
  check('on every stage the chart, the card and the numbers are whole, apart, inside the safe area and readable', whole, detail);
  const first = rules.layoutChartRead(852, 393, config, 0, {});
  const second = rules.layoutChartRead(852, 393, config, 1, {});
  check('the chart and the card stay put from question to question', JSON.stringify(first.chart) === JSON.stringify(second.chart) && JSON.stringify(first.card) === JSON.stringify(second.card));
  check('the bars stand on one floor, as tall as they count', (() => {
    const bars = first.bars.map((bar) => bar.column);
    const floor = first.plot.top + first.plot.height;
    return bars.every((bar) => Math.abs(bar.top + bar.height - floor) < 1e-6) && Math.abs(bars[2].height / bars[1].height - 9 / 4) < 1e-6;
  })());
  check('the timings and the gesture are there', rules.GAME_TIMINGS.chartRead.nextQuestionMs > 0 && rules.GAME_TIMINGS_BY_KIND['chart-read'] === rules.GAME_TIMINGS.chartRead && rules.GAME_GESTURES['chart-read'] === 'pick');
  check('a chart with no key is as it was: unit 1, no sign, no key drawn', config.unit === 1 && config.sign === null && first.key === null
    && rules.normalizeChartReadConfig({ style: 'bars', unit: 3, sign: 'https://x/star.webp', bars: fruit, questions: [{ ask: 'most' }] }).unit === 1);

  // A pictograph with a key: one fish stands for 4 (the textbook, p. 74 №109).
  const people = [{ image: 'https://x/gogi.webp', value: 7 }, { image: 'https://x/rezo.webp', value: 10 }, { image: 'https://x/ato.webp', value: 2 }, { image: 'https://x/nika.webp', value: 6 }];
  const fish = rules.normalizeChartReadConfig({
    style: 'pictures', unit: 4, sign: 'https://x/fish.webp', bars: people, language: 'ru',
    questions: [{ ask: 'count', bar: 0 }, { ask: 'difference', bar: 1, other: 3 }, { ask: 'pair', bar: 1, other: 2 }],
  });
  const [fishCount, fishDifference, fishPair] = fish.questions;
  check('a key: the answers count things, signs times the unit', fish.unit === 4 && fish.sign === 'https://x/fish.webp' && fishCount.answer === 28 && fishDifference.answer === 16
    && fish.imageUris.includes('https://x/fish.webp') && rules.chartBarThings(fish, fish.bars[1]) === 40);
  check('a key\'s numbers to pick: a sign more and fewer, and the signs counted with the key forgotten', [24, 28, 32].every((v) => fishCount.options.includes(v)) && fishCount.options.includes(7)
    && fishDifference.options.includes(4) && fishDifference.options.includes(12) && fishDifference.options.includes(20) && fishCount.options.length === 4);
  check('two together: a tap holds the first, the second answers, a tap again lets go', fishPair.total === 48 && fishPair.options.length === 0 && rules.chartQuestionTakesBar(fishPair)
    && tap(fish, 2, 1).type === 'held' && tap(fish, 2, 1, 1).type === 'released' && tap(fish, 2, 2, 1).type === 'right' && tap(fish, 2, 1, 2).complete === true
    && tap(fish, 2, 0, 1).type === 'wrong' && tap(fish, 2, 9, 1).type === 'ignored');
  check('two together is no question where two other bars make the same',
    rules.normalizeChartReadConfig({ style: 'pictures', unit: 2, sign: 's', bars: [{ image: 'a', value: 1 }, { image: 'b', value: 4 }, { image: 'c', value: 2 }, { image: 'd', value: 3 }], questions: [{ ask: 'pair', bar: 0, other: 1 }] }).questions.length === 0);
  const said = (pieces) => pieces.map((p) => (p.sign ? '$' : p.bar !== undefined ? '#' + p.bar : p.text)).join(' ');
  check('a key\'s questions count its sign', said(rules.chartQuestionPieces(fishCount, 'ru', true)) === 'Сколько $ у #0 ?'
    && said(rules.chartQuestionPieces(fishPair, 'en', true)) === 'Which two have 48 $ together?'
    && said(rules.chartQuestionPieces(fishCount, 'ru')) === 'Сколько #0 ?');

  // The key's own question (p. 87 №167): three and two diamonds, 35 children in all.
  const classes = rules.normalizeChartReadConfig({
    style: 'pictures', unit: 7, sign: 'https://x/diamond.webp', language: 'ka',
    bars: [{ image: 'https://x/class-a.webp', value: 3 }, { image: 'https://x/class-b.webp', value: 2 }],
    questions: [{ ask: 'count', bar: 1 }, { ask: 'unit' }, { ask: 'unit' }],
  });
  check('the key\'s own question: asked first, once, of everything together', classes.questions.length === 2 && classes.questions[0].ask === 'unit' && classes.questions[0].total === 35
    && classes.questions[0].answer === 7 && classes.questions[0].options.includes(5) && classes.questions[0].options.every((v) => v >= 1)
    && rules.chartKeyHidden(classes, 0) && !rules.chartKeyHidden(classes, 1) && classes.questions[1].answer === 14 && classes.questions[1].id === 'question_2');
  check('no key, no key\'s question', rules.normalizeChartReadConfig({ style: 'pictures', bars: fruit, questions: [{ ask: 'unit' }] }).questions.length === 0);

  // Half a sign: one book stands for 2 (p. 66 №63), 3.5 books are 7.
  const books = rules.normalizeChartReadConfig({
    style: 'pictures', unit: 2, sign: 'https://x/book.webp', language: 'en',
    bars: [{ image: 'a', value: 3.5 }, { image: 'b', value: 9 }, { image: 'c', value: 2.5 }, { image: 'd', value: 1.5 }],
    questions: [{ ask: 'count', bar: 0 }, { ask: 'difference', bar: 1, other: 2 }],
  });
  check('half a sign with an even unit; none with an odd one or no key', books.bars.length === 4 && books.questions[0].answer === 7 && books.questions[1].answer === 13
    && books.questions[0].options.includes(4)
    && rules.normalizeChartReadConfig({ style: 'pictures', unit: 3, sign: 's', bars: [{ image: 'a', value: 3.5 }, { image: 'b', value: 2 }, { image: 'c', value: 4 }], questions: [{ ask: 'most' }] }).bars.length === 2
    && rules.normalizeChartReadConfig({ style: 'pictures', bars: [{ image: 'a', value: 3.5 }, { image: 'b', value: 2 }, { image: 'c', value: 4 }], questions: [{ ask: 'most' }] }).bars.length === 2);

  let keyWhole = true;
  let keyDetail = '';
  stages.forEach(([w, h, insets]) => [fish, classes, books].forEach((game, which) => game.questions.forEach((question, index) => {
    const layout = rules.layoutChartRead(w, h, game, index, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && layout.key && inside(layout.chart, stage) && !overlap(layout.chart, layout.card)
      && [layout.key.icon, layout.key.equals, layout.key.value].every((r) => inside(r, layout.chart) && !overlap(r, layout.plot) && layout.bars.every((bar) => !overlap(r, bar.icon)))
      && !overlap(layout.key.icon, layout.key.equals) && !overlap(layout.key.equals, layout.key.value)
      && layout.bars.every((bar, at) => bar.units.length === Math.ceil(game.bars[at].value) && bar.units.every((u) => inside(u, layout.plot)) && inside(bar.icon, layout.chart))
      && layout.pieces.every((piece) => inside(piece, layout.card)) && layout.pieces.some((piece) => piece.sign)
      && layout.pieces.every((a, i) => layout.pieces.every((b, j) => i === j || !overlap(a, b)))
      && layout.options.length === question.options.length
      && layout.options.every((o) => inside(o, stage) && !overlap(o, layout.card) && !overlap(o, layout.chart));
    if (!ok && keyWhole) { keyWhole = false; keyDetail = `${w}x${h} game ${which} question ${index}: ${JSON.stringify(layout)}`; }
  })));
  check('a key stands under the floor, whole, apart from the bars, on every stage', keyWhole, keyDetail);
  const half = rules.layoutChartRead(852, 393, books, 0, {}).bars[0].units;
  check('half a sign is the last of its stack, marked so', half.length === 4 && half[3].part === 0.5 && half.slice(0, 3).every((u) => u.part === undefined));
}

section('find_in_scene: every one of a kind found on a big picture');

{
  ['find_in_scene', 'hidden_objects', 'Find In Scene'].forEach((type) => {
    check(`${type} resolves to find-in-scene`, rules.resolveGameKind(type, {}) === 'find-in-scene');
  });

  const tower = (x, y, extra = {}) => ({ x, y, width: 4, height: 10, target: true, ...extra });
  const config = rules.normalizeFindInSceneConfig({
    bg_image: 'https://x/svaneti.webp',
    board_width: 1600,
    board_height: 900,
    placements: [tower(10, 30), tower(40, 25, { image: 'https://x/tower.webp' }), tower(70, 40), { image: 'https://x/cow.webp', x: 50, y: 70, width: 10, height: 12 }, { x: 5, y: 5, width: 3, height: 3 }],
  });
  check('the things to find, the pictures that only stand there; a point that is not to find is nothing', config.targets.length === 3 && config.things.length === 4
    && config.icon === 'https://x/tower.webp' && config.board.width === 1600 && config.imageUris.length === 3);
  check('an icon the author picked comes first', rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 10, board_height: 10, icon: 'https://x/icon.webp', placements: [tower(1, 1), tower(50, 50)] }).icon === 'https://x/icon.webp');
  check('no game: one thing to find, no picture or no size', rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [tower(1, 1)] }).targets.length === 0
    && rules.normalizeFindInSceneConfig({ board_width: 10, board_height: 10, placements: [tower(1, 1), tower(50, 50)] }).targets.length === 0
    && rules.normalizeFindInSceneConfig({ bg_image: 'b', placements: [tower(1, 1), tower(50, 50)] }).targets.length === 0);
  check('eight to find at most', rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: Array.from({ length: 10 }, (_v, i) => tower(i * 9, 10)) }).targets.length === 8);

  const tap = rules.resolveFindInSceneTap;
  const [first, second, third] = config.targets;
  check('a tap on one found it; on it again nothing; on nothing a miss', tap(config, [], { x: 12, y: 35 }).type === 'found' && tap(config, [], { x: 12, y: 35 }).id === first
    && tap(config, [first], { x: 12, y: 35 }).type === 'ignored' && tap(config, [], { x: 90, y: 90 }).type === 'miss' && tap(config, [], { x: 55, y: 75 }).type === 'miss');
  check('the last one found completes', tap(config, [first, second], { x: 72, y: 45 }).complete === true && tap(config, [first, second, third], { x: 12, y: 35 }).type === 'ignored');
  check('a small thing takes a finger: the box is grown by the slop', tap(config, [], { x: 8.5, y: 35 }).type === 'miss' && tap(config, [], { x: 8.5, y: 35 }, { x: 4, y: 4 }).type === 'found');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const eight = rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 1000, board_height: 1000, placements: Array.from({ length: 8 }, (_v, i) => tower(i * 11, 20)) });
  const shell = (x, y, extra = {}) => ({ x, y, width: 9, height: 14, target: true, image: 'https://x/shell.webp', ...extra });
  // Four shells and a starfish on a beach; one shell at the very top, where the strip goes.
  const beach = rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 1600, board_height: 900, placements: [shell(5, 80), shell(25, 82), { image: 'https://x/star.webp', x: 45, y: 80, width: 9, height: 14 }, shell(46, 2), shell(88, 85)] });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [600, 800, {}]];
  const safeOf = (w, h, insets) => ({ left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) });
  const stripOk = (layout, safe, count) => inside(layout.card, safe) && layout.card.width > layout.card.height
    && Math.abs(layout.card.left + layout.card.width / 2 - (safe.left + safe.width / 2)) < 1 && layout.card.top - safe.top < 30
    && inside(layout.icon, layout.card) && layout.icon.width >= 40 && layout.dots.length === count
    && layout.dots.every((dot) => inside(dot, layout.card) && dot.width >= 16 && !overlap(dot, layout.icon))
    && layout.dots.every((a, i) => layout.dots.every((b, j) => i === j || !overlap(a, b)))
    // A slot round each dot, where a thing found lands: the example's size, inside the strip, apart from the rest.
    && layout.slots.length === count
    && layout.slots.every((slot, i) => inside(slot, layout.card) && inside(layout.dots[i], slot) && !overlap(slot, layout.icon)
      && Math.abs(slot.width - layout.icon.width) < 1e-6 && Math.abs(slot.height - layout.icon.height) < 1e-6
      && Math.abs(slot.top - layout.icon.top) < 1e-6 && slot.width >= layout.dots[i].width * 1.2
      && Math.abs(slot.left + slot.width / 2 - (layout.dots[i].left + layout.dots[i].width / 2)) < 1e-6)
    && layout.slots.every((a, i) => layout.slots.every((b, j) => i === j || !overlap(a, b)));
  const covers = (sheet, w, h) => sheet.left <= 1e-6 && sheet.top <= 1e-6 && sheet.left + sheet.width >= w - 1e-6 && sheet.top + sheet.height >= h - 1e-6;

  let wide = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => {
    const layout = rules.layoutFindInScene(w, h, beach, insets);
    const safe = safeOf(w, h, insets);
    const ok = layout && !layout.whole && covers(layout.sheet, w, h)
      && Math.abs(layout.sheet.width / layout.sheet.height - beach.board.width / beach.board.height) < 1e-6
      && stripOk(layout, safe, beach.targets.length)
      && layout.things.every((thing) => inside(thing, safe) && !overlap(thing, layout.card))
      && layout.things.every((a, i) => layout.things.every((b, j) => i === j || !overlap(a, b)));
    if (!ok && wide) { wide = false; detail = `${w}x${h}: ${JSON.stringify(layout)}`; }
  });
  check('pictures to find: the picture covers the stage, the strip at the top in the middle, every picture whole and clear of it', wide, detail);

  let stageTaps = true;
  stages.forEach(([w, h, insets]) => {
    const layout = rules.layoutFindInScene(w, h, beach, insets);
    beach.things.forEach((thing, index) => {
      const rect = layout.things[index];
      const result = rules.resolveFindInSceneStageTap(beach, layout, [], rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (thing.target ? result.type !== 'found' || result.id !== thing.id : result.type !== 'miss') stageTaps = false;
    });
  });
  check('a picture is found where it is drawn, moved or not; one that only stands there is a miss', stageTaps);

  let points = true;
  detail = '';
  let fellBack = false;
  stages.forEach(([w, h, insets]) => [config, eight].forEach((game, which) => {
    const layout = rules.layoutFindInScene(w, h, game, insets);
    const safe = safeOf(w, h, insets);
    const below = layout && layout.sheet.top >= layout.card.top + layout.card.height - 1e-6;
    const pointsSeen = layout && game.things.every((thing, index) => thing.image || (inside(layout.things[index], safe) && !overlap(layout.things[index], layout.card)));
    const ok = layout && stripOk(layout, safe, game.targets.length) && pointsSeen && (layout.whole
      ? inside(layout.sheet, safe) && below && Math.abs(layout.sheet.width / layout.sheet.height - game.board.width / game.board.height) < 1e-6
        && layout.things.every((thing) => inside(thing, layout.sheet))
      : covers(layout.sheet, w, h));
    if (layout && layout.whole) fellBack = true;
    if (!ok && points) { points = false; detail = `${w}x${h} game ${which}: ${JSON.stringify(layout)}`; }
  }));
  check('a point of the picture to find is never cut nor under the strip: the picture is shown whole under it when it would be', points && fellBack, detail);

  // The speaker in its corner, as the players pass it: nothing to find lies under it.
  let speakerClear = true;
  detail = '';
  stages.forEach(([w, h, insets]) => [beach, config, eight].forEach((game, which) => {
    const speaker = { left: (insets.left || 0) + 8, top: h - (insets.bottom || 0) - 64, width: 56, height: 56 };
    const layout = rules.layoutFindInScene(w, h, game, insets, [speaker]);
    const ok = layout && layout.things.every((thing, index) => !overlap(thing, speaker) || (!game.things[index].target && game.things[index].image === null))
      && (!layout.whole || !overlap(layout.sheet, speaker));
    if (!ok && speakerClear) { speakerClear = false; detail = `${w}x${h} game ${which}: ${JSON.stringify(layout)}`; }
  }));
  check('nothing to find lies under the speaker, and a picture shown whole keeps out of its corner', speakerClear, detail);

  // Apples painted at the very edges of an orchard: seen at the window's edge, so the picture still covers it.
  const orchard = rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 1600, board_height: 1200, placements: [[5.31, 53.17], [9.69, 56], [87.19, 55.83], [95.13, 58.17], [8.13, 84.17], [90.25, 86.67], [84.13, 92.08]].map(([x, y]) => ({ x, y, width: 5, height: 6.7, target: true })) });
  const orchardLayout = rules.layoutFindInScene(811, 544, orchard, {});
  check('a point at the very edge of the picture keeps it over the whole window', orchardLayout && !orchardLayout.whole && covers(orchardLayout.sheet, 811, 544));

  // Three apples side by side and a pear: their rings never run into one another.
  const fruit = (x, extra = {}) => ({ x, y: 55, width: 16, height: 30, target: true, image: 'https://x/apple.webp', ...extra });
  const row = rules.normalizeFindInSceneConfig({ bg_image: 'b', board_width: 1600, board_height: 900, placements: [fruit(8), fruit(25), fruit(42), fruit(59), fruit(77, { target: false, image: 'https://x/pear.webp' })] });
  let ringsApart = true;
  detail = '';
  stages.forEach(([w, h, insets]) => [row, beach, config].forEach((game, which) => {
    const layout = rules.layoutFindInScene(w, h, game, insets);
    const ok = layout && layout.rings.length === layout.things.length
      && layout.rings.every((a, i) => layout.rings.every((b, j) => i === j || !overlap(a, b)))
      && layout.rings.every((ringRect, i) => {
        const thing = layout.things[i];
        const middle = { left: thing.left + thing.width / 2, top: thing.top + thing.height / 2, width: 0, height: 0 };
        return inside(middle, ringRect);
      });
    if (!ok && ringsApart) { ringsApart = false; detail = `${w}x${h} game ${which}: ${JSON.stringify(layout && layout.rings)}`; }
  }));
  const lone = rules.findInSceneRings([{ left: 100, top: 100, width: 10, height: 10 }]);
  check('the rings of things side by side never run into one another; a small one is a fingertip', ringsApart
    && Math.abs(lone[0].width - rules.FIND_IN_SCENE_LAYOUT.minHit) < 1e-6, detail);

  // A slot is the example's size; eight on a narrow stage still fit, the strip made lower so they stay so.
  const roomy = rules.layoutFindInScene(1250, 750, beach, {});
  const narrow = rules.layoutFindInScene(420, 700, eight, {});
  check('a slot is the size of the picture of what to find, and eight fit a narrow stage at that size', roomy
    && roomy.slots.every((slot) => Math.abs(slot.width - roomy.icon.width) < 1e-6 && Math.abs(slot.height - roomy.icon.height) < 1e-6)
    && narrow && narrow.slots.length === 8 && inside(narrow.card, { left: 0, top: 0, width: 420, height: 700 })
    && narrow.slots.every((slot, i) => inside(slot, narrow.card) && inside(narrow.dots[i], slot) && Math.abs(slot.width - narrow.icon.width) < 1e-6));
  const flight = rules.findInSceneFlight({ left: 100, top: 300, width: 80, height: 160 }, { left: 400, top: 10, width: 64, height: 64 });
  check('a thing flies from its middle on the scene to its slot\'s, its longer side the slot\'s', Math.abs(flight.dx - (140 - 432)) < 1e-6
    && Math.abs(flight.dy - (380 - 42)) < 1e-6 && Math.abs(flight.scale - 160 / 64) < 1e-6
    && rules.GAME_TIMINGS.findInScene.flyMs < rules.GAME_TIMINGS.findInScene.successSettleMs);

  const layout = rules.layoutFindInScene(852, 393, config, {});
  const point = rules.findInScenePoint(layout, layout.things[0].left + 2, layout.things[0].top + 2);
  check('a point of the stage is read in percent of the picture', Math.abs(point.x - (10 + (2 / layout.sheet.width) * 100)) < 1e-6 && tap(config, [], point, layout.slop).type === 'found');
  check('the timings and the gesture are there', rules.GAME_TIMINGS.findInScene.successSettleMs > 0 && rules.GAME_TIMINGS_BY_KIND['find-in-scene'] === rules.GAME_TIMINGS.findInScene && rules.GAME_GESTURES['find-in-scene'] === 'pick');
}

section('map_place: pictures put on their places on a map');

{
  ['map_place', 'place_on_map', 'Map Place'].forEach((type) => {
    check(`${type} resolves to map-place`, rules.resolveGameKind(type, {}) === 'map-place');
  });

  const sight = (name, x, y) => ({ image: `https://x/${name}.webp`, x, y, width: 8, height: 10 });
  const config = rules.normalizeMapPlaceConfig({
    bg_image: 'https://x/georgia.webp',
    board_width: 1600,
    board_height: 900,
    placements: [sight('narikala', 60, 55), sight('svetitskhoveli', 55, 45), sight('gergeti', 50, 20), { x: 20, y: 60, width: 4, height: 6 }, { x: 0, y: 0, width: 0, height: 5 }],
  });
  check('a card a picture, a place for each and one nobody\'s; a box of nothing is nothing', config.items.length === 3 && config.spots.length === 4
    && config.spots[3].item === null && config.items.every((item) => config.spots.find((spot) => spot.id === item.spot).item === item.id)
    && config.imageUris.length === 4);
  check('no game: one picture, no picture of the map or no size', rules.normalizeMapPlaceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [sight('a', 1, 1)] }).items.length === 0
    && rules.normalizeMapPlaceConfig({ board_width: 10, board_height: 10, placements: [sight('a', 1, 1), sight('b', 50, 50)] }).items.length === 0);
  check('six cards and three places nobody\'s at most', (() => {
    const many = rules.normalizeMapPlaceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [...Array.from({ length: 8 }, (_v, i) => sight(`s${i}`, i * 10, 10)), ...Array.from({ length: 5 }, (_v, i) => ({ x: i * 10, y: 80, width: 3, height: 3 }))] });
    return many.items.length === 6 && many.spots.length === 9;
  })());

  const drop = rules.resolveMapPlaceDrop;
  const item = (name) => config.items.find((entry) => entry.image.includes(name));
  const narikala = item('narikala');
  const gergeti = item('gergeti');
  check('its own place is right; another is wrong; nowhere only goes back', drop(config, [], narikala.id, narikala.spot).type === 'right'
    && drop(config, [], narikala.id, gergeti.spot).type === 'wrong' && drop(config, [], narikala.id, 'spot_4').type === 'wrong' && drop(config, [], narikala.id, null).type === 'ignored');
  check('a card put, or a place taken, takes nothing more; the last one completes', drop(config, [narikala.id], narikala.id, narikala.spot).type === 'ignored'
    && drop(config, [narikala.id], gergeti.id, narikala.spot).type === 'ignored'
    && drop(config, config.items.filter((entry) => entry !== gergeti).map((entry) => entry.id), gergeti.id, gergeti.spot).complete === true);

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const six = rules.normalizeMapPlaceConfig({ bg_image: 'b', board_width: 1000, board_height: 1000, placements: Array.from({ length: 6 }, (_v, i) => sight(`s${i}`, i * 15, 40)) });
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [600, 800, {}]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => [config, six].forEach((game, which) => {
    const layout = rules.layoutMapPlace(w, h, game, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.sheet, stage) && inside(layout.tray, stage) && !overlap(layout.sheet, layout.tray)
      && Math.abs(layout.sheet.width / layout.sheet.height - game.board.width / game.board.height) < 1e-6
      && layout.cards.length === game.items.length && layout.cards.every((card) => inside(card, layout.tray) && card.width >= rules.MAP_PLACE_LAYOUT.minCard)
      && layout.cards.every((a, i) => layout.cards.every((b, j) => i === j || !overlap(a, b)))
      && layout.spots.every((spot) => inside(spot, layout.sheet) && spot.pin.width >= rules.MAP_PLACE_LAYOUT.minPin);
    if (!ok && whole) { whole = false; detail = `${w}x${h} game ${which}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the map is whole and the cards beside it, big enough to carry, inside the safe area', whole, detail);
  const layout = rules.layoutMapPlace(852, 393, config, {});
  const spot = layout.spots[0];
  check('a card let go near a pin lands on it, over nothing on nothing', rules.mapPlaceSpotAt(layout, spot.left + spot.width / 2 + 3, spot.top + spot.height / 2 - 3) === spot.id
    && rules.mapPlaceSpotAt(layout, layout.sheet.left + 2, layout.sheet.top + 2) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.mapPlace.flyMs > 0 && rules.GAME_TIMINGS_BY_KIND['map-place'] === rules.GAME_TIMINGS.mapPlace && rules.GAME_GESTURES['map-place'] === 'drag');
}

section('story_scene: a story told on a scene, the child helping along');

{
  ['story_scene', 'tell_story', 'Story Scene'].forEach((type) => {
    check(`${type} resolves to story-scene`, rules.resolveGameKind(type, {}) === 'story-scene');
  });

  const config = rules.normalizeStorySceneConfig({
    bg_image: 'https://x/narikala.webp',
    board_width: 1600,
    board_height: 900,
    placements: [
      { image: 'https://x/lantern.webp', x: 20, y: 50, width: 10, height: 18 },
      { image: 'https://x/firefly.webp', x: 60, y: 20, width: 8, height: 12 },
      { x: 75, y: 70, width: 6, height: 8 },
    ],
    pieces: [
      { text: 'ღამით ნარიყალაზე ქარმა ჩემი ციცინათელები გაფანტა.', voice: 'https://x/v1.mp3', action: 'listen' },
      { text: 'შეეხე ფარანს!', voice: 'https://x/v2.mp3', action: 'tap', thing: 0 },
      { text: 'მიიყვანე ციცინათელა იქ.', voice: 'https://x/v3.mp3', action: 'drag', thing: 1, place: 2 },
      { text: 'გაუწყვეტელი', action: 'drag', thing: 2, place: 0 },
      { text: '', voice: '' },
    ],
  });
  check('the things in their order, the pieces with their actions; an empty piece is none', config.things.length === 3 && config.pieces.length === 4
    && config.pieces.map((piece) => piece.action).join() === 'listen,tap,drag,listen' && config.pieces[2].thing === 'thing_2' && config.pieces[2].place === 'thing_3'
    && config.voiceUris.length === 3 && config.time_limit === null);
  check('no game: no picture, no size, no piece', rules.normalizeStorySceneConfig({ board_width: 10, board_height: 10, pieces: [{ text: 'a' }] }).pieces.length === 0
    && rules.normalizeStorySceneConfig({ bg_image: 'b', pieces: [{ text: 'a' }] }).pieces.length === 0
    && rules.normalizeStorySceneConfig({ bg_image: 'b', board_width: 10, board_height: 10, pieces: [] }).pieces.length === 0);

  const step = rules.resolveStorySceneStep;
  check('a piece listened to goes on with the button alone', step(config, 0, { kind: 'next' }).type === 'done' && step(config, 0, { kind: 'tap', thingId: 'thing_1' }).type === 'ignored');
  check('a tap on its thing goes on, on another nothing', step(config, 1, { kind: 'tap', thingId: 'thing_1' }).type === 'done' && step(config, 1, { kind: 'tap', thingId: 'thing_2' }).type === 'ignored'
    && step(config, 1, { kind: 'next' }).type === 'ignored');
  check('its thing carried to its place goes on; anywhere else nothing; the last piece completes', step(config, 2, { kind: 'drop', thingId: 'thing_2', placeId: 'thing_3' }).type === 'done'
    && step(config, 2, { kind: 'drop', thingId: 'thing_2', placeId: null }).type === 'ignored' && step(config, 2, { kind: 'drop', thingId: 'thing_1', placeId: 'thing_3' }).type === 'ignored'
    && step(config, 3, { kind: 'next' }).complete === true && step(config, 4, { kind: 'next' }).type === 'ignored');

  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) > Math.max(a.left, b.left) + 1e-6
    && Math.min(a.top + a.height, b.top + b.height) > Math.max(a.top, b.top) + 1e-6;
  const inside = (inner, outer) => inner.left >= outer.left - 1e-6 && inner.top >= outer.top - 1e-6
    && inner.left + inner.width <= outer.left + outer.width + 1e-6 && inner.top + inner.height <= outer.top + outer.height + 1e-6;
  const stages = [[852, 393, { top: 56, left: 59, right: 59, bottom: 21 }], [844, 322, { top: 68 }], [1250, 750, {}], [1024, 768, {}], [667, 300, { top: 60 }], [600, 800, {}]];
  let whole = true;
  let detail = '';
  stages.forEach(([w, h, insets]) => config.pieces.forEach((piece, index) => {
    const layout = rules.layoutStoryScene(w, h, config, index, insets);
    const stage = { left: insets.left || 0, top: insets.top || 0, width: w - (insets.left || 0) - (insets.right || 0), height: h - (insets.top || 0) - (insets.bottom || 0) };
    const ok = layout && inside(layout.sheet, stage) && inside(layout.caption, stage) && inside(layout.next, stage)
      && !overlap(layout.sheet, layout.caption) && !overlap(layout.sheet, layout.next) && !overlap(layout.caption, layout.next)
      && Math.abs(layout.sheet.width / layout.sheet.height - 16 / 9) < 1e-6 && layout.things.every((thing) => inside(thing, layout.sheet))
      && layout.lines.every((line) => inside(line, layout.caption) && line.height >= rules.STORY_SCENE_LAYOUT.minLine) && layout.next.height >= 48;
    if (!ok && whole) { whole = false; detail = `${w}x${h} piece ${index}: ${JSON.stringify(layout)}`; }
  }));
  check('on every stage the scene is whole over its caption and the go-on button, inside the safe area', whole, detail);
  const first = rules.layoutStoryScene(852, 393, config, 0, {});
  const second = rules.layoutStoryScene(852, 393, config, 1, {});
  check('the scene stays put from piece to piece; a short piece is written on its caption', JSON.stringify(first.sheet) === JSON.stringify(second.sheet) && second.lines.length > 0);
  const tall = rules.layoutStoryScene(600, 800, config, 0, {});
  check('on a wide stage the caption and its button stand beside the scene, which takes the whole height; on a tall one, under it',
    first.caption.left >= first.sheet.left + first.sheet.width && first.next.left >= first.sheet.left + first.sheet.width
      && first.sheet.height > 393 * 0.8 && tall.caption.top >= tall.sheet.top + tall.sheet.height);
  check('every thing is drawn bigger round its own middle', Math.abs(first.things[0].width - first.sheet.width * 0.1 * rules.STORY_SCENE_LAYOUT.thingGrow) < 1e-6
    && Math.abs(first.things[0].left + first.things[0].width / 2 - (first.sheet.left + first.sheet.width * 0.25)) < 1e-6);
  const crowded = rules.normalizeStorySceneConfig({
    bg_image: 'https://x/tbilisi.webp',
    board_width: 1600,
    board_height: 900,
    placements: [
      { image: 'https://x/landmark-narikala.webp', x: 5, y: 55, width: 29, height: 30 },
      { image: 'https://x/landmark-sulfur-baths.webp', x: 35, y: 52, width: 32, height: 35 },
      { image: 'https://x/uploads/tsitsina-surprised.webp?v=2', x: 70, y: 40, width: 22, height: 50 },
    ],
    pieces: [{ text: 'Hi.', action: 'listen' }],
  });
  const desk = rules.layoutStoryScene(1430, 660, crowded, 0, { top: 70 });
  const [fortress, baths, guide] = desk.things;
  const apart = (a, b) => a.left + a.width + 8 - 1e-6 <= b.left || b.left + b.width + 8 - 1e-6 <= a.left || a.top + a.height + 8 - 1e-6 <= b.top || b.top + b.height + 8 - 1e-6 <= a.top;
  check('Tsitsina\'s own picture is not drawn on the scene: she tells the story from the corner', guide.width === 0 && rules.isTsitsinaPicture('https://x/uploads/tsitsina-happy.webp?v=1') && !rules.isTsitsinaPicture('https://x/firefly.webp'));
  check('things grow only while they keep their gap from one another', apart(fortress, baths) && fortress.width > 1430 * 0.1);
  check('on a wide window the caption\'s column takes the width the scene leaves: no empty sides',
    Math.abs(desk.sheet.left - (desk.caption.left + desk.caption.width - (desk.sheet.width + desk.caption.width + (desk.caption.left - desk.sheet.left - desk.sheet.width)))) < 1e-6
      && desk.caption.left + desk.caption.width > 1430 - 60 && desk.sheet.left < 60,
    JSON.stringify({ sheet: desk.sheet, caption: desk.caption }));
  const lantern = first.things[0];
  check('a tap or a carry is read on the nearest thing grown to a fingertip', rules.storySceneThingAt(first, config.things, lantern.left + lantern.width / 2, lantern.top + lantern.height / 2) === 'thing_1'
    && rules.storySceneThingAt(first, config.things, first.sheet.left + first.sheet.width - 2, first.sheet.top + 2) === null);
  check('the timings and the gesture are there', rules.GAME_TIMINGS.storyScene.stepMs > 0 && rules.GAME_TIMINGS_BY_KIND['story-scene'] === rules.GAME_TIMINGS.storyScene && rules.GAME_GESTURES['story-scene'] === 'tap');
}

section('story_scene: a choice of the way, its reply its own');

{
  const config = rules.normalizeStorySceneConfig({
    bg_image: 'https://x/road.webp',
    board_width: 1600,
    board_height: 900,
    placements: [
      { image: 'https://x/umbrella.webp', x: 20, y: 50, width: 10, height: 18 },
      { image: 'https://x/hat.webp', x: 45, y: 50, width: 10, height: 18 },
      { image: 'https://x/kite.webp', x: 70, y: 50, width: 10, height: 18 },
    ],
    pieces: [
      { text: 'What shall we take?', action: 'choose', choices: [
        { thing: 0, text: 'An umbrella: Svaneti is rainy!', voice: 'https://x/c1.mp3' },
        { thing: 1, text: 'A hat: the sun is high.', voice: 'https://x/c2.mp3' },
        { thing: 1, text: 'twice' },
        { thing: 9, text: 'none' },
      ] },
      { text: 'Only one to choose', action: 'choose', choices: [{ thing: 2, text: 'kite' }] },
    ],
  });
  const [choose, single] = config.pieces;
  check('two or three things to choose among, each its reply; a thing twice or not there is none; one choice is no choice', choose.action === 'choose'
    && choose.choices.length === 2 && choose.choices[1].text === 'A hat: the sun is high.' && single.action === 'listen' && config.voiceUris.length === 2);

  const step = rules.resolveStorySceneStep;
  const picked = step(config, 0, { kind: 'tap', thingId: 'thing_2' });
  check('a tap on one of its things chooses it; on another thing nothing; the button waits for a choice', picked.type === 'chosen' && picked.choice.text === 'A hat: the sun is high.'
    && step(config, 0, { kind: 'tap', thingId: 'thing_3' }).type === 'ignored' && step(config, 0, { kind: 'next' }).type === 'ignored');
  check('once chosen, the button goes on and no other choice is taken', step(config, 0, { kind: 'next' }, 'thing_2').type === 'done' && step(config, 0, { kind: 'tap', thingId: 'thing_1' }, 'thing_2').type === 'ignored');
  const own = rules.layoutStoryScene(852, 393, config, 0, {});
  const reply = rules.layoutStoryScene(852, 393, config, 0, {}, 'A hat: the sun is high.');
  check('the caption tells the reply once chosen, the scene where it was', reply.lines.map((line) => line.text).join(' ') === 'A hat: the sun is high.' && JSON.stringify(own.sheet) === JSON.stringify(reply.sheet));
}

section('hidden_light: a light found under the right answer');

{
  ['hidden_light', 'find_the_light', 'Hidden Light'].forEach((type) => {
    check(`${type} resolves to hidden-light`, rules.resolveGameKind(type, {}) === 'hidden-light');
  });

  const config = rules.normalizeHiddenLightConfig({ id: 9 }, {
    bg_image: 'https://x/vineyard.webp',
    light: 'https://x/light.webp',
    lives: 3,
    questions: [
      { question: 'რა არის ქვევრი?', voice: 'https://x/q1.mp3', answers: [
        { text: 'თიხის დიდი ქოთანი', is_correct: true }, { text: 'ხის ყუთი' }, { text: 'რკინის ქვაბი' }, { text: 'მეოთხე' },
      ] },
      { question: 'როდის არის რთველი?', answers: [{ text: 'შემოდგომაზე', is_correct: true }, { text: 'ზამთარში' }] },
      { question: 'უპასუხოდ', answers: [{ text: 'ერთი' }, { text: 'ორი' }] },
      { question: '', answers: [{ text: 'ერთი', is_correct: true }, { text: 'ორი' }] },
    ],
  });

  check('a question with no right answer or no words is dropped; three cards at most, the right one kept', config.questions.length === 2
    && config.questions[0].answers.length === 3 && config.questions[0].answers.some((answer) => answer.id === config.questions[0].correctId)
    && config.questions[0].voice === 'https://x/q1.mp3' && config.questions[1].voice === null);
  check('the background and the light are fetched before the clock', JSON.stringify(config.imageUris) === JSON.stringify(['https://x/vineyard.webp', 'https://x/light.webp']));

  const tap = rules.resolveHiddenLightTap;
  const right = config.questions[0].correctId;
  const empty = config.questions[0].answers.find((answer) => answer.id !== right).id;
  check('the light is under the right card; an empty one costs a life once; the last light ends the game',
    tap(config, 0, [], right).type === 'found' && tap(config, 0, [], right).complete === false
    && tap(config, 0, [], empty).type === 'empty' && tap(config, 0, [empty], empty).type === 'ignored'
    && tap(config, 1, [], config.questions[1].correctId).complete === true && tap(config, 2, [], right).type === 'ignored');

  const fits = (w, h, insets) => {
    const layout = rules.layoutHiddenLight(w, h, config, 0, insets);
    const inside = (box) => box.left >= (insets.left || 0) - 0.5 && box.top >= (insets.top || 0) - 0.5
      && box.left + box.width <= w - (insets.right || 0) + 0.5 && box.top + box.height <= h - (insets.bottom || 0) + 0.5;
    return layout && layout.slots.length === 2 && inside(layout.row) && layout.step.cards.length === 3
      && layout.step.cards.every(inside) && layout.step.cards.every((card) => card.top > layout.row.top + layout.row.height);
  };
  check('the row of lights along the top, the question and its cards under it, inside the stage and its edges',
    fits(852, 393, { left: 59, right: 59, bottom: 21 }) && fits(1024, 768, {}) && fits(640, 480, { top: 10 }));
  check('no layout for a question that is not there', rules.layoutHiddenLight(852, 393, config, 5, {}) === null);
}

section('sound_match: what starts like a word, or rhymes with it');
{
  ['sound_match', 'rhyme', 'first_sound', 'Sound Match'].forEach((type) => {
    check(`${type} resolves to sound-match`, rules.resolveGameKind(type, {}) === 'sound-match');
  });
  check('it is picked, and has its timings', rules.GAME_GESTURES['sound-match'] === 'pick'
    && rules.GAME_TIMINGS_BY_KIND['sound-match'].wrongFeedbackMs > 0 && rules.GAME_TIMINGS_BY_KIND['sound-match'].successSettleMs > 0);

  const config = rules.normalizeSoundMatchConfig({ id: 7 }, {
    mode: 'rhyme',
    word: 'Кот',
    word_image: 'https://x/cat.webp',
    bg_image: 'https://x/room.webp',
    lives: 2,
    answers: [
      { image: 'https://x/mole.webp', name: 'КрОт', right: true, voice: 'https://x/krot.mp3' },
      { image: 'https://x/mouth.webp', name: 'рот', right: true, voice: 'https://x/rot.mp3' },
      { image: 'https://x/hippo.webp', name: 'бегемот', right: true },
      { image: 'https://x/hedgehog.webp', name: 'ёж', right: true },
      { image: 'https://x/house.webp', name: 'дом', right: false },
      { image: '', name: 'нет картинки', right: false },
      { image: 'https://x/ball.webp', name: 'мяч', right: false },
      { image: 'https://x/fish.webp', name: 'рыба', right: false },
      { image: 'https://x/car.webp', name: 'машина', right: false },
    ],
  });
  const rights = config.answers.filter((answer) => answer.isCorrect);
  check('three right cards at most and six in all, the right ones kept first; a card with no picture is dropped',
    config.answers.length === 6 && rights.length === 3 && config.correctOptionIds.length === 3
    && !config.answers.some((answer) => answer.name === 'нет картинки') && !config.answers.some((answer) => answer.name === 'ёж'));
  check('the mode, the word and the names in small letters; a mode it does not know is the first sound',
    config.mode === 'rhyme' && config.word === 'кот' && rights.some((answer) => answer.name === 'крот')
    && rules.normalizeSoundMatchConfig({ id: 1 }, { mode: 'odd' }).mode === 'first_sound');
  check('the background, the word\'s picture and every card are fetched before the clock',
    config.imageUris.length === 8 && config.imageUris[0] === 'https://x/room.webp' && config.imageUris[1] === 'https://x/cat.webp');
  check('lives as authored', config.lives === 2 && rules.normalizeSoundMatchConfig({ id: 1 }, {}).lives === 3);
  check('a card says its name by its own clip, fetched with the pictures; a word with no clip says nothing',
    config.answers.find((answer) => answer.name === 'крот').voice === 'https://x/krot.mp3'
    && config.answers.find((answer) => answer.name === 'дом').voice === null
    && config.voiceUris.length === 2 && config.voiceUris.includes('https://x/rot.mp3'));
  check('the last card waits for its word before the win',
    rules.GAME_TIMINGS.soundMatch.spokenSettleMs > rules.GAME_TIMINGS.soundMatch.successSettleMs);

  const tap = rules.resolveSoundMatchTap;
  const [first, second, third] = config.correctOptionIds;
  const wrong = config.answers.find((answer) => !answer.isCorrect).id;
  check('every right card must be found; a wrong one costs a life once; a card found is not found twice',
    tap(config, [], [], first).type === 'right' && tap(config, [], [], first).complete === false
    && tap(config, [first, second], [], third).complete === true
    && tap(config, [], [], wrong).type === 'wrong' && tap(config, [], [wrong], wrong).type === 'ignored'
    && tap(config, [first], [], first).type === 'ignored' && tap(config, [], [], 'nobody').type === 'ignored');

  const fits = (w, h, insets, cfg) => {
    const layout = rules.layoutSoundMatch(w, h, cfg, insets);
    const inside = (box) => box.left >= (insets.left || 0) - 0.5 && box.top >= (insets.top || 0) - 0.5
      && box.left + box.width <= w - (insets.right || 0) + 0.5 && box.top + box.height <= h - (insets.bottom || 0) + 0.5;
    const apart = (a, b) => a.left + a.width <= b.left + 0.5 || b.left + b.width <= a.left + 0.5
      || a.top + a.height <= b.top + 0.5 || b.top + b.height <= a.top + 0.5;
    const boxes = [...(layout && layout.word ? [layout.word] : []), ...(layout ? layout.cards : [])];
    return Boolean(layout) && layout.cards.length === cfg.answers.length && boxes.every(inside)
      && boxes.every((box, i) => boxes.every((other, j) => i === j || apart(box, other)))
      && layout.cards.every((card) => card.width === layout.cards[0].width && card.width === card.height);
  };
  const bare = { ...config, wordImage: null };
  check('the word\'s picture and the cards stand apart, inside the stage and its edges, every card one square size',
    fits(852, 393, { left: 59, right: 59, bottom: 21 }, config) && fits(1024, 768, {}, config) && fits(640, 480, { top: 10 }, config)
    && fits(852, 393, { left: 59, right: 59, bottom: 21 }, bare) && fits(390, 844, {}, config));
  const wide = rules.layoutSoundMatch(852, 393, config, {});
  check('on a wide stage the word\'s picture stands at the left of the cards, bigger than one',
    wide.word.left + wide.word.width < Math.min(...wide.cards.map((card) => card.left)) && wide.word.width > wide.cards[0].width);
  check('no layout with no cards or no room', rules.layoutSoundMatch(852, 393, { answers: [], wordImage: null }, {}) === null
    && rules.layoutSoundMatch(100, 100, config, { left: 60, right: 60 }) === null);
}

section('coloring pages');

{
  const stroke = (c, p, extra = {}) => ({ t: 's', c, w: 12, p, ...extra });
  const ops = [
    { t: 'f', a: 3, c: 1 },
    stroke(2, [100, 100, 110, 104, 90, 120]),
    { t: 'x' },
    { t: 'f', a: 5, c: 18 },
    stroke(0, [10, 10, 12, 14]),
    stroke(0, [12, 14, 20, 30], { j: 1 }),
    stroke(0, [20, 30, 25, 31], { j: 1 }),
  ];

  check('20 free crayons: 18 colours, the rainbow and the glitter', rules.COLORING_FREE_CRAYON_COUNT === 20 && rules.COLORING_RAINBOW === 18 && rules.COLORING_GLITTER === 19);
  check('7 crayons for stars after them, 27 in all', rules.COLORING_FIRST_STAR_CRAYON === 20 && rules.COLORING_STAR_CRAYONS.length === 7 && rules.COLORING_CRAYON_COUNT === 27);
  check('a star crayon by its number and back',
    rules.coloringStarCrayonKey(20) === 'gold' && rules.coloringStarCrayonKey(26) === 'stars' && rules.coloringStarCrayonKey(19) === null && rules.coloringStarCrayonKey(27) === null
    && rules.coloringStarCrayonIndex('hearts') === 25 && rules.coloringStarCrayonIndex('red') === -1);
  check('what each crayon paints with',
    rules.coloringCrayonTile(3) === null && rules.coloringCrayonTile(18) === 'rainbow' && rules.coloringCrayonTile(19) === 'glitter' && rules.coloringCrayonTile(22) === 'neon-pink');
  check('every star crayon has a tone', rules.COLORING_STAR_CRAYONS.every((key, i) => /^#[0-9a-f]{6}$/.test(rules.coloringCrayonTone(20 + i))) && rules.coloringCrayonTone(0) === rules.COLORING_COLORS[0]);
  check('the box: four a row for the free ones, five once star crayons stand in it',
    JSON.stringify(rules.coloringCrayonGrid(20)) === '{"columns":4,"rows":5}' && JSON.stringify(rules.coloringCrayonGrid(27)) === '{"columns":5,"rows":6}' && JSON.stringify(rules.coloringCrayonGrid(23)) === '{"columns":5,"rows":5}');
  check('what came before a clean sheet is not kept', JSON.stringify(rules.compactColoringOps(ops)) === JSON.stringify(ops.slice(3)));
  check('a drawing with no clean sheet is kept whole', rules.compactColoringOps(ops.slice(0, 2)).length === 2);
  check('back takes a scribble of many pieces whole', rules.undoColoringOp(ops).length === 4);
  check('back takes one action otherwise', rules.undoColoringOp(ops.slice(0, 3)).length === 2 && rules.undoColoringOp([]).length === 0);
  check('back over a clean sheet brings the drawing back', rules.undoColoringOp(ops.slice(0, 3)).at(-1).t === 's');

  const packed = rules.packColoringOps(ops);
  check('a stroke is kept as steps from its first point', JSON.stringify(packed[1].p) === JSON.stringify([100, 100, 10, 4, -20, 16]));
  check('packing changes nothing it is given', ops[1].p[2] === 110);
  check('unpacked, a drawing is what it was', JSON.stringify(rules.unpackColoringOps(packed)) === JSON.stringify(ops));
  check('what is saved starts after the clean sheet, packed', JSON.stringify(rules.coloringSavedOps(ops)) === JSON.stringify(rules.packColoringOps(ops.slice(3))));

  const scribble = [];
  for (let s = 0; s < 6000; s++) {
    const p = [];
    for (let i = 0; i < 300; i++) p.push(500 + (i % 7), 300 + (i % 11) * 3);
    scribble.push(stroke(s % 18, p));
  }
  const kept = rules.coloringSavedOps(scribble);
  check('hours of scribbling still fit what is kept', JSON.stringify(kept).length <= rules.COLORING_SAVE_MAX_CHARS, String(JSON.stringify(kept).length));
  check('thinned, no stroke is lost and each ends where it ended',
    kept.length === scribble.length && rules.unpackColoringOps(kept)[0].p.slice(-2).join() === scribble[0].p.slice(-2).join());

  const inside = (layout, width, height) => [layout.tools, layout.box, layout.paper].every((rect) => rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width + 0.01 && rect.y + rect.height <= height + 0.01);
  const page = { w: 1024, h: 768 };
  const phone = rules.layoutColoringScreen(800, 370, page);
  check('on a phone on its side the sheet is nearly as tall as the screen', phone.paper.height >= 330, String(phone.paper.height));
  check('the sheet keeps its shape', Math.abs(phone.paper.width / phone.paper.height - 4 / 3) < 0.01);
  check('the sheet stands between the toys and the box',
    phone.paper.x >= phone.tools.x + phone.tools.width && phone.paper.x + phone.paper.width <= phone.box.x);
  check('everything is on the screen, on a small phone, a big one, a tablet and a desktop',
    [[640, 360], [800, 370], [852, 393], [1024, 768], [768, 1024], [1920, 1080]].every(([w, h]) => inside(rules.layoutColoringScreen(w, h, page), w, h)));
  const edges = { left: 59, right: 59, top: 0, bottom: 21 };
  const notched = rules.layoutColoringScreen(852, 393, page, edges);
  check('nothing a child touches lies under the phone\'s edges',
    notched.tools.x >= 59 && notched.box.x + notched.box.width <= 852 - 59 && notched.tools.y + notched.tools.height <= 393 - 21);
  check('the toys stop growing on a big screen', rules.layoutColoringScreen(3840, 2160, page).unit === 1.8);
  const wide = rules.layoutColoringScreen(800, 370, page, undefined, 27);
  check('star crayons in the box make it a column wider, the sheet still between',
    Math.abs(wide.box.width - phone.box.width - 37 * phone.unit) < 0.01 && wide.paper.x + wide.paper.width <= wide.box.x
    && [[640, 360], [852, 393], [768, 1024]].every(([w, h]) => inside(rules.layoutColoringScreen(w, h, page, undefined, 27), w, h)));
  check('the free twenty keep the box as it was', rules.layoutColoringScreen(800, 370, page, undefined, 20).box.width === phone.box.width);
  check('a screen not measured yet breaks nothing', rules.layoutColoringScreen(0, 0, page).paper.width === 0);

  check('the mirror turns a line about the middle', rules.mirrorColoringPoints([100, 50, 110, 60], 1024).join() === '924,50,914,60');
  const movie = rules.coloringMovie(ops);
  check('the movie shows what is on the sheet, in order', movie.steps.length === 4 && movie.steps[0].from === 0
    && movie.steps.every((step, i) => i === 0 || step.from === movie.steps[i - 1].to) && Math.abs(movie.steps[3].to - movie.duration) < 0.001);
  check('hours of drawing are nine seconds of movie', rules.coloringMovie(Array.from({ length: 900 }, () => stroke(1, [1, 1, 9, 9]))).duration === rules.COLORING_MOVIE_MS);
  check('nothing drawn, no movie', rules.coloringMovie([{ t: 'x' }]).duration === 0);
  check('a line grows from its first point to its last', rules.coloringStrokeSoFar([1, 2, 3, 4, 5, 6], 0).length === 2 && rules.coloringStrokeSoFar([1, 2, 3, 4, 5, 6], 1).length === 6);
}

section('a label kept whole: catch circles and memory cards');
{
  const NB = ' ';
  const whole = rules.keepNumbersWhole;
  check('Game Forge\'s plain spaces in a long number become the thin no-break one',
    whole('375 900') === `375${NB}900` && whole('45 000') === `45${NB}000` && whole('1 000 000') === `1${NB}000${NB}000`);
  check('a number written whole is grouped as the players write it', whole('375900') === `375${NB}900` && whole('45000') === `45${NB}000`);
  check('four digits written with a space are joined, written whole they stay whole',
    whole('5 304') === `5${NB}304` && whole('5 000') === `5${NB}000` && whole('2974') === '2974');
  check('a sum keeps its word spaces around the signs and each number whole',
    whole('30 000 + 5 000 + 200') === `30${NB}000 + 5${NB}000 + 200` && whole('5 000 + 300') === `5${NB}000 + 300`);
  check('words, a short number, a price and a decimal are left alone',
    ['кошка', 'ძაღლი', '8', '450', '12.50', '0,375', '3 + 4', 'A'].every((label) => whole(label) === label));
  check('a picture\'s address is never touched', whole('https://x/2026/09/45000.webp') === 'https://x/2026/09/45000.webp'
    && whole('/wp-content/uploads/12 345.png') === '/wp-content/uploads/12 345.png');
  check('done twice it changes nothing more', whole(whole('30 000 + 5 000 + 200')) === whole('30 000 + 5 000 + 200'));

  const hasNumberSplit = (fit) => fit.lines.some((line) => /^\d{3}(?!\d)/.test(line) && fit.lines.indexOf(line) > 0
    && /\d$/.test(fit.lines[fit.lines.indexOf(line) - 1]));
  const insideCircle = (fit, diameter) => fit.lines.every((line, index) => {
    const halfWidth = (rules.textLineAdvance(line) * fit.fontSize) / 2;
    const far = (Math.abs(index - (fit.lines.length - 1) / 2) * fit.lineHeight + 0.4) * fit.fontSize;
    return Math.hypot(halfWidth, far) <= diameter / 2 + 1e-6;
  });

  // The site on a phone on its side, 852 × 393: a circle of 118 with a rim of 4, 110 inside, at 35 px.
  const phone = rules.catchLabelFontSize(852, 393);
  check('a catch label is set at a share of the stage: 35 px on a phone on its side, 72 on a desktop',
    phone === 35 && rules.catchLabelFontSize(1250, 750) === 72);
  const six = rules.fitTextInCircle(whole('375 900'), 110, phone);
  check('six digits stand on one line inside the circle, smaller than a short label', six.lines.length === 1
    && six.lines[0] === `375${NB}900` && six.fontSize < phone && six.fontSize >= 24 && insideCircle(six, 110), JSON.stringify(six));
  check('a short label keeps its full size', rules.fitTextInCircle('7', 110, phone).fontSize === phone
    && rules.fitTextInCircle(whole('5 304'), 110, phone).fontSize === phone);
  const sum = rules.fitTextInCircle(whole('5 000 + 300'), 110, phone);
  check('a sum too wide for one line breaks at a sign, never in a number', sum.lines.length === 2
    && sum.lines.join('|') === `5${NB}000|+ 300` && !hasNumberSplit(sum) && insideCircle(sum, 110), JSON.stringify(sum));
  check('every fit lies inside its circle, on a phone and a desktop',
    ['375 900', '45 000', '30 000 + 5 000 + 200', '999 999', 'გამოთვალე', 'кошка и собака', 'A']
      .every((label) => [[110, 35], [166, 72], [60, 20]].every(([d, max]) => insideCircle(rules.fitTextInCircle(whole(label), d, max), d))));
  check('a circle not measured yet breaks nothing', rules.fitTextInCircle('375 900', 0, 35).fontSize === 1
    && rules.fitTextInCircle('', 110, 35).lines.length === 0);

  const card = rules.memoryCardTextFit(whole('30 000 + 5 000 + 200'), 90, 110);
  check('a memory card\'s three-term sum: each number on its own line whole, as a column',
    card.lines.join('|') === `30${NB}000|+ 5${NB}000|+ 200`, JSON.stringify(card));
  const face = rules.MEMORY_CARD_FACE;
  check('a card\'s words stay at its size when they fit, under it when a number would not',
    Math.abs(rules.memoryCardTextFit('кот', 120, 140).fontSize - 120 * face.text) < 0.11
      && rules.memoryCardTextFit(whole('999 999'), 60, 70).fontSize < face.textMin);
  check('every fitted line is within the face\'s room', [[60, 70], [90, 110], [140, 140]].every(([w, h]) => {
    const side = Math.min(w, h);
    const room = w - 2 * (Math.max(face.rimMin, Math.round(side * face.rim)) + side * face.padding);
    const fit = rules.memoryCardTextFit(whole('30 000 + 5 000 + 200'), w, h);
    return fit.lines.every((line) => rules.textLineAdvance(line) * fit.fontSize <= room);
  }));
}

section('words on the cards of connect_pairs, memory_cards and catch_correct are drawn, every character of them');
{
  const NB = ' ';
  // Every character production's text cards held on 2026-11-27 (843 cards of 1105 games): digits, the signs
  // of a sum, the thin space of a long number, the ellipsis of a letter left out ("…ოთოლი") and the alphabets.
  const seen = '0123456789 +−×÷=()?…' + NB + 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ'
    + 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
  const missing = [...seen].filter((char) => char !== ' ' && char !== NB && rules.glyphShape(char) === null);
  check('every one has an outline of ours: nothing falls back to the device\'s type', missing.length === 0, missing.join(' '));
  check('the ellipsis is a mark of a line, as wide as three dots and no wider',
    rules.textLineAdvance('…') > rules.textLineAdvance('.') && rules.textLineAdvance('…') <= rules.textLineAdvance('...') + 0.01
      && rules.layoutTextLine('…ოთოლი').glyphs[0].path !== null);
  check('a long number keeps its thin space, drawn as a narrow gap and no glyph',
    rules.layoutTextLine(rules.keepNumbersWhole('5 000 + 303')).glyphs[1].char === NB
      && rules.layoutTextLine(rules.keepNumbersWhole('5 000 + 303')).glyphs[1].path === null);

  const face = rules.CONNECT_PAIRS_CARD;
  const room = (card) => card * (1 - face.padding * 2);
  const inside = (fit, card) => fit.lines.every((line) => rules.textLineAdvance(line) * fit.fontSize <= room(card) + 1e-6)
    && fit.lines.length * fit.lineHeight * fit.fontSize <= room(card) + 1e-6;
  check('a connect_pairs card: a lone letter as big as the card allows, a word smaller, inside its room',
    rules.connectPairsTextFit('ა', 120).fontSize === Math.floor(120 * face.text * 10) / 10
      && rules.connectPairsTextFit('ტელევიზორი', 120).fontSize < rules.connectPairsTextFit('კატა', 120).fontSize
      && ['ა', 'კატა', 'ტელევიზორი', 'твёрдый знак', '6 × 7', '5 000 + 303', '…ოთოლი', '1000 − 260']
        .every((label) => [60, 120, 200].every((card) => inside(rules.connectPairsTextFit(label, card), card))));
  const two = rules.connectPairsTextFit('твёрдый знак', 120);
  check('two words break at their space, a number never inside itself',
    two.lines.join('|') === 'твёрдый|знак' && rules.connectPairsTextFit('5 000 + 303', 90).lines.every((line) => !/^\d{3}\b/.test(line) || line.startsWith('+')),
    JSON.stringify(two));
  check('a card not measured yet breaks nothing', rules.connectPairsTextFit('კატა', 0).fontSize === 1
    && rules.connectPairsTextFit('', 120).lines.length === 0);
}

section('the text games keep a long number whole: true_false, text_choice, reading_text, word_problem, word_sort');
{
  const NB = ' ';
  // Every number of the text, as written with plain spaces, stands whole in one of the lines.
  const numbersWhole = (text, lines) => (text.match(/\d{1,3}(?: \d{3})+/g) ?? [])
    .every((number) => lines.some((line) => line.includes(number.replace(/ /g, NB))));
  // Grade 4 of «Логика и математика», as Game Forge wrote it (G90872, G90896, G90920), and one long enough to wrap.
  const statements = [
    '48 999, ათიათასეულებამდე დამრგვალებული, 40 000-ია.',
    '120 500 − 20 000 = 118 500',
    '870 000 + 50 000 = 820 000',
    'Число 305 020 больше числа 350 020, а 5 000 меньше, чем 45 000.',
  ];
  const series = rules.normalizeTrueFalseConfig({ statements: statements.map((text) => ({ text, answer: false })) });
  check('a statement keeps its words and its numbers, each number with the thin no-break space',
    series.statements.map((s) => s.text).join('|') === statements.map((text) => text.replace(/(\d) (\d{3})/g, `$1${NB}$2`)).join('|'));
  check('a statement the SQL already wrote with U+202F is not undone by the collapse of its spaces',
    rules.normalizeTrueFalseConfig({ statements: [1, 2, 3].map(() => ({ text: `120${NB}500  −\n20${NB}000`, answer: true })) }).statements[0].text === `120${NB}500 − 20${NB}000`);
  check('on a phone on its side and a desktop, no statement is broken inside a number (5 over 000 was)',
    [[852, 342, { left: 59, right: 59, bottom: 21 }], [640, 300, {}], [812, 544, {}], [390, 700, {}]].every(([w, h, insets]) =>
      series.statements.every((statement, at) => {
        const layout = rules.layoutTrueFalse(w, h, series, at, insets);
        return layout && numbersWhole(statements[at], layout.lines.map((line) => line.text));
      })));

  const choice = rules.normalizeTextChoiceConfig({ id: 1 }, {
    question: 'Какое число больше 120 500?',
    answers: [{ text: '125 000', is_correct: true }, { text: '119 999', is_correct: false }, { text: '5 000', is_correct: false }],
  });
  check('text_choice: the question and every answer keep their numbers whole',
    choice.question === `Какое число больше 120${NB}500?` && choice.answers.every((answer) => !/\d \d/.test(answer.text))
      && choice.answers.some((answer) => answer.text === `5${NB}000`));

  const reading = rules.normalizeReadingTextConfig({ id: 2 }, {
    text: 'В городе живут 396 425 человек,\nа в селе — 2 974.',
    questions: [{ question: 'Сколько живут в городе: 396 425 или 369 425?', answers: [{ text: '396 425', correct: true }, { text: '369 425' }] }],
  });
  check('reading_text: the text, its question and its answers keep their numbers whole',
    reading.text === `В городе живут 396${NB}425 человек,\nа в селе — 2${NB}974.`
      && reading.questions[0].question.includes(`396${NB}425 или 369${NB}425`)
      && reading.questions[0].answers.every((answer) => answer.text.includes(NB)));

  check('word_problem: four digits written with a space are joined too, five or more grouped as before',
    rules.normalizeWordProblemConfig({ text: 'Было 5 000 листов и 120500 тетрадей.', answer: 3 }).text === `Было 5${NB}000 листов и 120${NB}500 тетрадей.`);

  const sort = rules.normalizeWordSortConfig({
    bins: ['больше 100 000', 'меньше 100 000'],
    words: [['120 500', 'больше 100 000'], ['99 999', 2], ['450 000', 1], ['5 000', 'меньше 100 000']].map(([word, bin]) => ({ word, bin })),
  });
  check('word_sort: a card and a basket keep their numbers whole, and a word still finds its basket by the name as written',
    sort.words.length === 4 && sort.words.every((word) => !/\d \d/.test(word.word))
      && sort.bins.every((bin) => bin.label.endsWith(`100${NB}000`))
      && sort.words.find((word) => word.word === `120${NB}500`)?.bin === sort.bins[0].id
      && sort.words.find((word) => word.word === `5${NB}000`)?.bin === sort.bins[1].id);
}

section('peek_reveal: a picture under tiles that open one by one');

{
  ['peek_reveal', 'Peek Reveal', 'who_is_hiding'].forEach((type) => {
    check(`${type} resolves to peek-reveal`, rules.resolveGameKind(type, {}) === 'peek-reveal');
  });
  check('a game of tiles is a game of picking, no hand comes', rules.GAME_GESTURES['peek-reveal'] === 'pick');
  check('its timings are registered', rules.GAME_TIMINGS_BY_KIND['peek-reveal'] === rules.GAME_TIMINGS.peekReveal
    && rules.GAME_TIMINGS.peekReveal.wrongFeedbackMs > 0);

  // The mole of the riddles' 4-5 course (lesson 7), as the server sends it.
  const card = (name, right) => ({ image: `https://x/${name}.webp`, is_correct: right ? 1 : 0 });
  const mole = rules.normalizePeekRevealConfig(game('peek_reveal', {}), {
    bg_image: 'https://x/bg-meadow.webp', pk_grid: 4, pk_image_width: 512, pk_image_height: 437,
    answers: [card('mole', true), card('mouse'), card('rat'), card('hedgehog')],
  });
  check('the picture under the tiles is the right card\'s, its proportions the server\'s',
    mole.picture === 'https://x/mole.webp' && Math.abs(mole.pictureAspect - 512 / 437) < 1e-9);
  check('one right card, found by its id after the shuffle',
    mole.answers.length === 4 && mole.answers.filter((a) => a.isCorrect).length === 1
      && mole.answers.find((a) => a.id === mole.correctOptionId).image === 'https://x/mole.webp');
  check('no order from the author: every tile once, shuffled',
    mole.authoredOrder === false && mole.order.length === 16 && new Set(mole.order).size === 16
      && mole.order.every((tile) => tile >= 0 && tile < 16));
  check('the background, the picture and every card are fetched before the clock runs, each once',
    ['bg-meadow', 'mole', 'mouse', 'rat', 'hedgehog'].every((name) => mole.imageUris.filter((uri) => uri.endsWith(`/${name}.webp`)).length === 1));
  check('three lives and a minute unless the author says', mole.lives === 3 && mole.time_limit === 60);

  const telescope = rules.normalizePeekRevealConfig(game('peek_reveal', {}), {
    pk_grid: '4', pk_order: '3 8 2 5 1 4 7 6 12 9 16 13 15 14 10 11', lives: 2,
    answers: [card('binoculars'), card('telescope', true), card('trumpet'), card('flashlight')],
  });
  check('the author\'s order, numbered from 1, opens the tiles numbered from 0',
    telescope.authoredOrder === true && telescope.order[0] === 2 && telescope.order[15] === 10 && telescope.lives === 2);
  check('an order that misses a tile or repeats one is no order',
    rules.peekRevealOrder(2, '1 2 3').authored === false && rules.peekRevealOrder(2, '1 1 2 3').authored === false
      && rules.peekRevealOrder(2, [4, 3, 2, 1]).order.join() === '3,2,1,0');
  check('a grid is 2, 3 or 4; anything else is 3',
    rules.normalizePeekRevealConfig(game('peek_reveal', {}), { pk_grid: 2, answers: [card('a', true), card('b')] }).grid === 2
      && rules.normalizePeekRevealConfig(game('peek_reveal', {}), { pk_grid: 7, answers: [card('a', true), card('b')] }).grid === 3);
  check('the author may hide a picture of its own; two right cards are one',
    rules.normalizePeekRevealConfig(game('peek_reveal', {}), { pk_image: 'https://x/doll-side.webp', answers: [card('doll', true), card('leaf', true)] }).picture === 'https://x/doll-side.webp'
      && rules.normalizePeekRevealConfig(game('peek_reveal', {}), { answers: [card('doll', true), card('leaf', true)] }).answers.filter((a) => a.isCorrect).length === 1);
  check('four cards at most', rules.normalizePeekRevealConfig(game('peek_reveal', {}), { answers: ['a', 'b', 'c', 'd', 'e'].map((n, i) => card(n, i === 0)) }).answers.length === 4);
  check('the pace by the grid: the whole picture in about 5, 14 and 29 seconds (owner, 2026-12-07)',
    rules.peekRevealTileMs(2) === 1200 && rules.peekRevealTileMs(3) === 1500 && rules.peekRevealTileMs(4) === 1800);

  const right = telescope.correctOptionId;
  const wrong = telescope.answers.find((a) => !a.isCorrect).id;
  check('the right card wins, a wrong one costs a life and opens a tile, a crossed one or a decided game is nothing',
    rules.resolvePeekRevealTap(telescope, [], right).type === 'right'
      && rules.resolvePeekRevealTap(telescope, [], wrong).type === 'wrong' && rules.resolvePeekRevealTap(telescope, [], wrong).openTile === true
      && rules.resolvePeekRevealTap(telescope, [wrong], wrong).type === 'ignored'
      && rules.resolvePeekRevealTap(telescope, [], right, true).type === 'ignored'
      && rules.resolvePeekRevealTap(telescope, [], 'nobody').type === 'ignored');

  const inside = (a, b) => a.left >= b.left - 0.01 && a.top >= b.top - 0.01 && a.left + a.width <= b.left + b.width + 0.01 && a.top + a.height <= b.top + b.height + 0.01;
  const apart = (a, b) => a.left + a.width <= b.left + 0.01 || b.left + b.width <= a.left + 0.01 || a.top + a.height <= b.top + 0.01 || b.top + b.height <= a.top + 0.01;
  const speaker = { left: 0, top: 323 - 61, width: 66, height: 61 };
  const phone = rules.layoutPeekReveal(667, 323, mole, {}, [speaker]);
  check('four cards stand as a square of two by two at the right, the board left of them',
    phone.columns === 2 && phone.cards.length === 4 && phone.cardSize > 120
      && phone.cards.every((c) => c.left > phone.board.left + phone.board.width));
  check('the picture lies whole on the board, its own proportions, the tiles over it row by row',
    inside(phone.picture, phone.board) && Math.abs(phone.picture.width / phone.picture.height - 512 / 437) < 1e-6
      && phone.tiles.length === 16 && phone.tiles.every((t) => inside(t, phone.picture))
      && phone.tiles[1].left > phone.tiles[0].left && phone.tiles[4].top > phone.tiles[0].top);
  check('the board keeps clear of the speaker\'s corner', apart(phone.board, speaker));
  const doll = rules.normalizePeekRevealConfig(game('peek_reveal', {}), { pk_grid: 2, pk_image_width: 420, pk_image_height: 512, answers: [card('doll', true), card('leaf'), card('kettle')] });
  const small = rules.layoutPeekReveal(568, 272, doll, { left: 30, right: 30 }, [{ left: 30, top: 272 - 54, width: 59, height: 54 }]);
  check('two or three cards stand in a column, inside the phone\'s edges',
    small.columns === 1 && small.cards.length === 3 && small.cards.every((c) => c.left + c.width <= 568 - 30 + 0.01 && c.top >= 0 && c.top + c.height <= 272)
      && small.tiles.length === 4 && small.board.left >= 30);
  check('no cards or no stage: no layout', rules.layoutPeekReveal(667, 323, { ...mole, answers: [] }) === null && rules.layoutPeekReveal(0, 323, mole) === null);
}

section('clue_guess: cards taken away clue by clue');

{
  ['clue_guess', 'Clue Guess', 'who_am_i_thinking_of'].forEach((type) => {
    check(`${type} resolves to clue-guess`, rules.resolveGameKind(type, {}) === 'clue-guess');
  });
  check('a game of taking cards away is a game of picking, no hand comes', rules.GAME_GESTURES['clue-guess'] === 'pick');
  check('its timings are registered', rules.GAME_TIMINGS_BY_KIND['clue-guess'] === rules.GAME_TIMINGS.clueGuess
    && rules.GAME_TIMINGS.clueGuess.wrongFeedbackMs > 0 && rules.GAME_TIMINGS.clueGuess.voiceWaitLimitMs > 0);

  // The boar of the riddles' 4-5 course (lesson 0), as the server sends it.
  const pic = (name, clue) => ({ image: `https://x/${name}.webp`, clue });
  const boar = rules.normalizeClueGuessConfig(game('clue_guess', {}), {
    bg_image: 'https://x/bg-forest.webp',
    cards: [pic('boar', 0), pic('hedgehog', 2), pic('deer', 2), pic('owl', 1), pic('woodpecker', 1), pic('magpie', 1)],
    clues: [{ text: 'У него четыре ноги.', voice: 'https://x/clue1.mp3' }, { text: 'Из пасти торчат большие клыки.', voice: 'https://x/clue2.mp3' }],
  });
  const id = (name) => boar.cards.find((c) => c.image === `https://x/${name}.webp`).id;
  check('six cards, two clues, the answer the card no clue takes away',
    boar.cards.length === 6 && boar.clues.length === 2 && boar.answerId === id('boar')
      && boar.cards.find((c) => c.id === id('owl')).clue === 0 && boar.cards.find((c) => c.id === id('deer')).clue === 1);
  check('each clue keeps its words and its clip; said only, unless the author writes it',
    boar.clues[1].text === 'Из пасти торчат большие клыки.' && boar.clues[0].voice === 'https://x/clue1.mp3' && boar.written === false && boar.numbers === false);
  check('the background and every picture are fetched before the clock runs, each once',
    ['bg-forest', 'boar', 'owl', 'magpie'].every((name) => boar.imageUris.filter((uri) => uri.endsWith(`/${name}.webp`)).length === 1) && boar.imageUris.length === 7);
  check('three lives unless the author says', boar.lives === 3);

  const owl = id('owl');
  const hedgehog = id('hedgehog');
  check('a card the clue rules out goes; one that still fits is a mistake; the answer always fits',
    rules.resolveClueGuessTap(boar, 0, [], owl).type === 'gone' && rules.resolveClueGuessTap(boar, 0, [], owl).clueDone === false
      && rules.resolveClueGuessTap(boar, 0, [], hedgehog).type === 'wrong' && rules.resolveClueGuessTap(boar, 0, [], id('boar')).type === 'wrong'
      && rules.resolveClueGuessTap(boar, 1, [], id('boar')).type === 'wrong');
  check('the clue\'s last card ends it; the last clue\'s last card wins',
    rules.resolveClueGuessTap(boar, 0, [owl, id('woodpecker')], id('magpie')).clueDone === true
      && rules.resolveClueGuessTap(boar, 0, [owl, id('woodpecker')], id('magpie')).won === false
      && rules.resolveClueGuessTap(boar, 1, [owl, id('woodpecker'), id('magpie'), hedgehog], id('deer')).won === true);
  check('a card gone, a tap past the clues, an unknown card or a decided game is nothing',
    rules.resolveClueGuessTap(boar, 0, [owl], owl).type === 'ignored' && rules.resolveClueGuessTap(boar, 2, [], owl).type === 'ignored'
      && rules.resolveClueGuessTap(boar, 0, [], 'nobody').type === 'ignored' && rules.resolveClueGuessTap(boar, 0, [], owl, true).type === 'ignored');

  // The lock's code of grade 4 (lesson 19): numbers, written, two lives.
  const code = rules.normalizeClueGuessConfig(game('clue_guess', {}), {
    cg_written: 1, lives: 2,
    cards: [['627080', 0], ['620 780', 3], ['607280', 2], ['672080', 2], ['726080', 1], ['762080', 1], ['627800', 3], ['625080', 4]].map(([number, clue]) => ({ number, clue })),
    clues: ['Оно меньше 700000.', 'В разряде десятков тысяч — цифра 2.', 'В разряде сотен — 0.', 'Если округлить до тысяч, получится 627000.'].map((text) => ({ text })),
  });
  const space = rules.MATH_NUMBER_SPACE;
  check('numbers are written as the players write them, the clue\'s too; written, two lives',
    code.numbers === true && code.written === true && code.lives === 2
      && code.cards.some((c) => c.number === `627${space}080`) && code.cards.some((c) => c.number === `620${space}780`)
      && code.clues[3].text === `Если округлить до тысяч, получится 627${space}000.` && code.imageUris.length === 0);
  check('a clue that takes no card away is left out, the cards\' clues counted again',
    (() => {
      const thinned = rules.normalizeClueGuessConfig(game('clue_guess', {}), {
        cards: [pic('bear', 0), pic('wolf', 3), pic('fox', 1)],
        clues: [{ text: 'one' }, { text: 'two — nobody goes' }, { text: 'three' }],
      });
      return thinned.clues.length === 2 && thinned.clues[1].text === 'three' && thinned.cards.find((c) => c.image.endsWith('/wolf.webp')).clue === 1;
    })());
  check('no answer, two answers, or no clue: the extra answer is left out, and without an answer there is no game',
    rules.normalizeClueGuessConfig(game('clue_guess', {}), { cards: [pic('a', 1), pic('b', 1)], clues: [{ text: 'x' }] }).cards.length === 0
      && rules.normalizeClueGuessConfig(game('clue_guess', {}), { cards: [pic('a', 0), pic('b', 0), pic('c', 1)], clues: [{ text: 'x' }] }).cards.length === 2
      && rules.normalizeClueGuessConfig(game('clue_guess', {}), { cards: [pic('a', 0), pic('b', 1)], clues: [] }).cards.length === 0);
  check('nine cards and five clues at most', rules.normalizeClueGuessConfig(game('clue_guess', {}), {
    cards: Array.from({ length: 12 }, (_v, i) => pic(`p${i}`, i === 0 ? 0 : 1)),
    clues: Array.from({ length: 7 }, (_v, i) => ({ text: `c${i}` })),
  }).cards.length === 9);

  const inside = (a, b) => a.left >= b.left - 0.01 && a.top >= b.top - 0.01 && a.left + a.width <= b.left + b.width + 0.01 && a.top + a.height <= b.top + b.height + 0.01;
  const apart = (a, b) => a.left + a.width <= b.left + 0.01 || b.left + b.width <= a.left + 0.01 || a.top + a.height <= b.top + 0.01 || b.top + b.height <= a.top + 0.01;
  const speaker = { left: 0, top: 323 - 61, width: 66, height: 61 };
  const phone = rules.layoutClueGuess(667, 323, boar, 0, {}, [speaker]);
  const stage = { left: 0, top: 0, width: 667, height: 323 };
  check('six pictures stand three by two, square, under the band of two rings, inside the stage',
    phone.columns === 3 && phone.rows === 2 && phone.cards.length === 6 && phone.cardWidth === phone.cardHeight && phone.cardHeight > 110
      && phone.cards.every((c) => inside(c, stage) && c.top >= phone.band.top + phone.band.height) && phone.clueBox === null && phone.clueFit === null);
  check('no card touches another, nor the speaker\'s corner',
    phone.cards.every((a, i) => phone.cards.every((b, j) => i === j || apart(a, b))) && phone.cards.every((c) => apart(c, speaker)));
  check('the answer ends in the middle, bigger than a card', phone.win.height > phone.cardHeight && Math.abs(phone.win.left + phone.win.width / 2 - 333.5) < 1 && inside(phone.win, stage));
  const small = rules.layoutClueGuess(568, 272, code, 3, { left: 30, right: 30 }, [{ left: 30, top: 272 - 54, width: 59, height: 54 }]);
  check('numbers\' cards are wider than tall, inside the phone\'s edges',
    small.cardWidth > small.cardHeight * 2 && small.cards.every((c) => c.left >= 30 && c.left + c.width <= 568 - 30 + 0.01 && c.top + c.height <= 272));
  check('the written clue is fitted into the band beside the rings, on two lines at most',
    small.clueBox !== null && small.clueFit.lines.length >= 1 && small.clueFit.lines.length <= 2 && small.clueFit.fontSize > 10
      && inside(small.clueBox, small.band) && small.clueBox.left > small.band.left + 4 * small.ringSize);
  check('no cards or no stage: no layout', rules.layoutClueGuess(667, 323, { ...boar, cards: [] }) === null && rules.layoutClueGuess(0, 323, boar) === null);
}

section('sound_guess: what is that sound');

{
  ['sound_guess', 'Sound Guess', 'what_sounds'].forEach((type) => {
    check(`${type} resolves to sound-guess`, rules.resolveGameKind(type, {}) === 'sound-guess');
  });
  check('a game of hearing and picking, no hand comes', rules.GAME_GESTURES['sound-guess'] === 'pick');
  check('its timings are registered', rules.GAME_TIMINGS_BY_KIND['sound-guess'] === rules.GAME_TIMINGS.soundGuess
    && rules.GAME_TIMINGS.soundGuess.soundWaitLimitMs > 0);

  // The cat of the riddles' 2-3 course (lesson 0), as the server sends it.
  const card = (name, right) => ({ image: `https://x/${name}.webp`, is_correct: right ? 1 : 0 });
  const cat = rules.normalizeSoundGuessConfig(game('sound_guess', {}), {
    bg_image: 'https://x/bg-living-room.webp',
    sounds: [{ src: 'https://x/sound-cat.mp3', volume: 100 }],
    answers: [card('cat', true), card('pot'), card('mushroom')],
  });
  check('one sound at full level, three cards, one right, found by its id after the shuffle',
    cat.sounds.length === 1 && cat.sounds[0].volume === 1 && cat.answers.length === 3
      && cat.answers.find((a) => a.id === cat.correctOptionId).image === 'https://x/cat.webp' && cat.places === false);
  check('the pictures before the clock, the sound with them, each once',
    cat.imageUris.length === 4 && cat.soundUris.length === 1 && cat.soundUris[0] === 'https://x/sound-cat.mp3');
  check('three lives unless the author says', cat.lives === 3);

  const forest = rules.normalizeSoundGuessConfig(game('sound_guess', {}), {
    sg_places: 1, lives: 2,
    sounds: [{ src: 'https://x/sound-birds.mp3' }, { src: 'https://x/sound-wind.mp3', volume: 45 }, { src: 'https://x/sound-third.mp3' }],
    answers: [card('bg-beach'), card('bg-forest', true), card('bg-city-street'), card('bg-snowy-forest')],
  });
  check('a scene: two sounds at most, the second quieter; the cards are places',
    forest.sounds.length === 2 && Math.abs(forest.sounds[1].volume - 0.45) < 1e-9 && forest.places === true && forest.lives === 2);
  check('no sound, or no right card: nothing to play',
    rules.normalizeSoundGuessConfig(game('sound_guess', {}), { answers: [card('a', true), card('b')] }).answers.length === 0
      && rules.normalizeSoundGuessConfig(game('sound_guess', {}), { sounds: ['https://x/s.mp3'], answers: [card('a'), card('b')] }).answers.length === 0);
  check('four cards at most', rules.normalizeSoundGuessConfig(game('sound_guess', {}), { sounds: ['https://x/s.mp3'], answers: ['a', 'b', 'c', 'd', 'e'].map((n, i) => card(n, i === 0)) }).answers.length === 4);

  const right = cat.correctOptionId;
  const wrong = cat.answers.find((a) => !a.isCorrect).id;
  check('the right card wins, a wrong one is crossed out and plays the sound again, a crossed one or a decided game is nothing',
    rules.resolveSoundGuessTap(cat, [], right).type === 'right'
      && rules.resolveSoundGuessTap(cat, [], wrong).type === 'wrong' && rules.resolveSoundGuessTap(cat, [], wrong).playAgain === true
      && rules.resolveSoundGuessTap(cat, [wrong], wrong).type === 'ignored'
      && rules.resolveSoundGuessTap(cat, [], right, true).type === 'ignored');

  const inside = (a, b) => a.left >= b.left - 0.01 && a.top >= b.top - 0.01 && a.left + a.width <= b.left + b.width + 0.01 && a.top + a.height <= b.top + b.height + 0.01;
  const apart = (a, b) => a.left + a.width <= b.left + 0.01 || b.left + b.width <= a.left + 0.01 || a.top + a.height <= b.top + 0.01 || b.top + b.height <= a.top + 0.01;
  const speaker = { left: 0, top: 323 - 61, width: 66, height: 61 };
  const stage = { left: 0, top: 0, width: 667, height: 323 };
  const phone = rules.layoutSoundGuess(667, 323, cat, {}, [speaker]);
  check('three cards in a column at the right, the sound\'s square card left of them, clear of the speaker\'s corner',
    phone.columns === 1 && phone.cards.length === 3 && phone.source.width === phone.source.height && phone.source.width > 150
      && phone.cards.every((c) => c.left > phone.source.left + phone.source.width && inside(c, stage)) && apart(phone.source, speaker));
  const places = rules.layoutSoundGuess(568, 272, forest, { left: 30, right: 30 }, [{ left: 30, top: 272 - 54, width: 59, height: 54 }]);
  check('four places stand two by two, wider than tall, inside the phone\'s edges',
    places.columns === 2 && places.cardWidth > places.cardHeight * 1.3 && places.cards.every((c) => c.left + c.width <= 568 - 30 + 0.01 && c.top + c.height <= 272));
  check('no cards or no stage: no layout', rules.layoutSoundGuess(667, 323, { ...cat, answers: [] }) === null && rules.layoutSoundGuess(0, 323, cat) === null);
}

section('spot_difference: the differences between two copies of one scene');

{
  ['spot_difference', 'Spot The Difference', 'find_differences'].forEach((type) => {
    check(`${type} resolves to spot-difference`, rules.resolveGameKind(type, {}) === 'spot-difference');
  });
  check('a spot-the-difference is a game of picking, no hand comes', rules.GAME_GESTURES['spot-difference'] === 'pick');

  // The farm of the riddles' 4-5 course (lesson 9), as the server sends it.
  const pic = (name, x, y, width, height, change) => ({ image: `https://x/${name}.webp`, x, y, width, height, ...(change ? { change } : {}) });
  const farm = rules.normalizeSpotDifferenceConfig({
    bg_image: 'https://x/bg-farm.webp', board_width: 1600, board_height: 1200,
    placements: [
      pic('cow', 19.8, 52, 22, 29.4, { kind: 'resized', x: 16.5, y: 43.2, width: 28.6, height: 38.2 }),
      pic('chicken', 41.8, 62, 9, 15.4, { kind: 'missing' }),
      pic('bucket', 50.5, 72, 9, 12.9, { kind: 'replaced', image: 'https://x/ball.webp', x: 50.6, y: 72.6, width: 8.8, height: 12.3 }),
      pic('tractor', 59, 49, 24, 27.1, { kind: 'moved', x: 61, y: 68, width: 24, height: 27.1 }),
      pic('duck', 36.9, 82, 8, 14),
    ],
  });
  check('a composed scene: four differences, each picture keyed alike in both copies',
    farm.source === 'composed' && farm.differences.length === 4
      && farm.copies[0].length === 5 && farm.copies[1].length === 4
      && farm.copies[1].every((picture) => farm.copies[0].some((other) => other.key === picture.key)));
  check('the second copy has the change: the ball in the bucket\'s place, the tractor lower',
    farm.copies[1].find((p) => p.key === 'picture_3').image === 'https://x/ball.webp'
      && farm.copies[1].find((p) => p.key === 'picture_4').y === 68
      && !farm.copies[1].some((p) => p.key === 'picture_2'));
  check('the pictures of both copies are fetched before the clock runs',
    ['bg-farm', 'cow', 'chicken', 'ball', 'bucket', 'duck', 'tractor'].every((name) => farm.imageUris.some((uri) => uri.includes(`/${name}.webp`))));
  check('three lives unless the author says, generous only when the server says', farm.lives === 3 && farm.generous === false
    && rules.normalizeSpotDifferenceConfig({ generous: true }).generous === true);
  const mirrored = rules.normalizeSpotDifferenceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [pic('can', 10, 10, 20, 20, { kind: 'mirrored' })] });
  check('a picture mirrored is drawn the other way in the second copy, in its own box', mirrored.copies[0][0].flip === false && mirrored.copies[1][0].flip === true && mirrored.copies[1][0].x === 10);
  check('no game: no difference, no background or no size',
    rules.normalizeSpotDifferenceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [pic('a', 1, 1, 5, 5)] }).differences.length === 0
      && rules.normalizeSpotDifferenceConfig({ board_width: 10, board_height: 10, placements: [pic('a', 1, 1, 5, 5, { kind: 'missing' })] }).differences.length === 0
      && rules.normalizeSpotDifferenceConfig({ bg_image: 'b', placements: [pic('a', 1, 1, 5, 5, { kind: 'missing' })] }).differences.length === 0);
  const twelve = rules.normalizeSpotDifferenceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: Array.from({ length: 12 }, (_v, i) => pic(`p${i}`, i * 8, 10, 6, 6, { kind: 'missing' })) });
  check('ten differences at most: the rest stand alike in both copies', twelve.differences.length === 10 && twelve.copies[1].length === 2);
  check('an unknown change is no change', rules.normalizeSpotDifferenceConfig({ bg_image: 'b', board_width: 10, board_height: 10, placements: [pic('a', 1, 1, 5, 5, { kind: 'recoloured' }), pic('b', 20, 1, 5, 5, { kind: 'missing' })] }).differences.length === 1);
  const drawn = rules.normalizeSpotDifferenceConfig({ source: 'drawn', bg_image: 'https://x/a.webp', bg_image_b: 'https://x/b.webp', board_width: 1600, board_height: 1200, regions: [{ x: 10, y: 10, width: 8, height: 8 }, { x: 60, y: 70, width: 5, height: 5 }] });
  check('a drawn pair: two pictures, the marked boxes its differences, no pictures standing on it',
    drawn.source === 'drawn' && drawn.backgrounds[0] !== drawn.backgrounds[1] && drawn.differences.length === 2
      && drawn.copies[0].length === 0 && drawn.imageUris.length === 2);

  const inside = (rect, area) => rect.left >= area.left - 0.5 && rect.top >= area.top - 0.5
    && rect.left + rect.width <= area.left + area.width + 0.5 && rect.top + rect.height <= area.top + area.height + 0.5;
  const overlap = (a, b) => Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left) > 0.5
    && Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > 0.5;
  const stages = [[667, 323, {}], [568, 272, {}], [852, 341, { left: 59, right: 59, bottom: 21 }], [1100, 576, {}], [1024, 700, {}]];
  let sound = true;
  let detail = '';
  for (const [w, h, insets] of stages) {
    const speaker = { left: (insets.left ?? 0) + 4, top: h - 58, width: 54, height: 54 };
    const layout = rules.layoutSpotDifference(w, h, farm, insets, [speaker]);
    const [left, right] = layout.copies;
    const ok = Math.abs(left.width - right.width) < 0.01 && left.left === 0 && Math.abs(right.left + right.width - w) < 0.01
      && Math.abs(layout.strip.left + layout.strip.width / 2 - w / 2) < 0.01
      // The background covers each copy.
      && layout.cover.left <= 0 && layout.cover.top <= 0 && layout.cover.left + layout.cover.width >= left.width - 0.5 && layout.cover.top + layout.cover.height >= h - 0.5
      // What did not change stands alike in both; nothing leaves the copy, the strip or the speaker's corner.
      && layout.pictures[0].every((rect, index) => {
        const key = farm.copies[0][index].key;
        const twin = farm.copies[1].findIndex((p) => p.key === key);
        const same = farm.differences.some((d) => d.key === key) || twin < 0
          || (Math.abs(rect.left - layout.pictures[1][twin].left) < 0.01 && Math.abs(rect.width - layout.pictures[1][twin].width) < 0.01);
        return same;
      })
      && [0, 1].every((copy) => layout.pictures[copy].every((rect) => {
        const stageRect = { ...rect, left: rect.left + layout.copies[copy].left };
        return inside(rect, { left: insets.left ?? 0, top: 0, width: left.width - (insets.left ?? 0) - (insets.right ?? 0), height: h - (insets.bottom ?? 0) })
          && !overlap(stageRect, layout.strip) && !overlap(stageRect, speaker);
      }));
    if (!ok && sound) { sound = false; detail = `${w}x${h}: ${JSON.stringify(layout)}`; }
  }
  check('two equal copies, the strip over the seam, each copy covered, the pictures alike and clear of the strip and the speaker', sound, detail);

  const phone = rules.layoutSpotDifference(667, 323, farm, {}, []);
  const plain = rules.layoutScene(331, 323, farm.board, farm.copies[0].map((p) => ({ x: p.x, y: p.y, width: p.width, height: p.height })));
  check('a scene as wide as the copy is shown at the background\'s cover', Math.abs(phone.cover.scale - plain.cover.scale) < 1e-6);
  const garden = rules.normalizeSpotDifferenceConfig({ bg_image: 'b', board_width: 1600, board_height: 1200, placements: [pic('a', 34, 50, 10, 13), pic('b', 50, 60, 12, 16, { kind: 'missing' }), pic('c', 40, 78, 9, 12)] });
  const near = rules.layoutSpotDifference(667, 323, garden, {}, []);
  const far = rules.layoutScene(331, 323, garden.board, garden.copies[0].map((p) => ({ x: p.x, y: p.y, width: p.width, height: p.height })));
  check('a scene in the middle of its picture is come nearer to, a half more at most', near.cover.scale > far.cover.scale * 1.05 && near.cover.scale <= far.cover.scale * 1.5 + 1e-6, `${near.cover.scale} vs ${far.cover.scale}`);
  const cow = phone.differences[0];
  check('a thing grown: one room round both sizes, the tick on the grown one in the second copy',
    cow.hits.length === 1 && cow.hits[0].width >= cow.boxes[1].width && cow.ticks[1].top < cow.ticks[0].top);
  const tractor = phone.differences[3];
  check('a thing moved: a room where it was and one where it is, alike in both copies', tractor.hits.length === 2 && tractor.boxes[0].top < tractor.boxes[1].top);
  const chicken = phone.differences[1];
  check('a thing gone: found where it stood in either copy; its tick there in both', chicken.boxes[1] === null && chicken.hits.length === 1
    && Math.abs(chicken.ticks[0].left - chicken.ticks[1].left) < 0.01);

  const tap = (layout, found, copy, x, y) => rules.resolveSpotDifferenceTap(layout, found, layout.copies[copy].left + x, y);
  const middle = (rect) => [rect.left + rect.width / 2, rect.top + rect.height / 2];
  check('a tap on a difference in the first copy finds it', tap(phone, [], 0, ...middle(chicken.boxes[0])).type === 'found');
  check('the same place in the second copy, where the chicken is gone, finds it too', tap(phone, [], 1, ...middle(chicken.boxes[0])).id === chicken.id);
  check('where the tractor stands now, in the first copy, finds it', tap(phone, [], 0, ...middle(tractor.boxes[1])).id === tractor.id);
  check('a difference found again costs nothing', tap(phone, [chicken.id], 0, ...middle(chicken.boxes[0])).type === 'ignored');
  const duck = phone.pictures[0][4];
  const onDuck = tap(phone, [], 0, ...middle(duck));
  check('a tap on a thing that did not change is a miss, with the copy and the point', onDuck.type === 'miss' && onDuck.copy === 0);
  check('a tap on the seam or the dots is nothing', rules.resolveSpotDifferenceTap(phone, [], phone.seam.left + 1, 200).type === 'ignored'
    && rules.resolveSpotDifferenceTap(phone, [], ...middle(phone.strip)).type === 'ignored');
  check('the last one completes the game', tap(phone, phone.differences.slice(0, 3).map((d) => d.id), 1, ...middle(tractor.boxes[1])).complete === true);
  const exact = phone.differences.map((d) => d.hits[0]);
  const roomy = rules.layoutSpotDifference(667, 323, { ...farm, generous: true }, {}, []).differences.map((d) => d.hits[0]);
  check('a finger\'s room at least, a third more for the youngest', exact.every((r) => r.width >= 44 && r.height >= 44)
    && roomy.every((r, i) => r.width >= 64 && r.width > exact[i].width));
  const many = rules.layoutSpotDifference(568, 272, twelve, {}, []);
  check('ten dots fit the smallest phone, within the middle of the stage', many.dots.length === 10 && many.strip.width <= 568 * 0.6 + 0.01 && many.dots[9].left + many.dots[9].width <= many.strip.left + many.strip.width);
  const pair = rules.layoutSpotDifference(667, 323, drawn, {}, []);
  check('a drawn pair is laid out by its marked boxes', pair.differences.length === 2 && pair.differences[0].boxes[0] && pair.differences[0].hits.length === 1
    && tap(pair, [], 1, ...middle(pair.differences[1].boxes[1])).id === 'difference_2');
  check('nothing to lay out with no difference', rules.layoutSpotDifference(667, 323, rules.normalizeSpotDifferenceConfig({}), {}, []) === null);
}

section('a journey street: the same point of the picture on the same point of the screen');
{
  const p = rules.panorama;
  // Abanotubani: all the way round, 8064 × 1152, the horizon at 660.
  const round = { W: 8064, H: 1152, span: 360, horizon: 660, view: { x: 4032, y: 600, zoom: 1.15 } };
  const part = { W: 4000, H: 1000, span: 120, horizon: 500 };
  const view = { width: 1000, height: 500 };
  const cam = { x: 4032, y: 600, zoom: 1.2, round: 1, depth: 0, dolly: 0, swing: 0, vx: 0, vy: 0 };
  const u = p.uniformsOf(round, cam, { x: 0, y: 0 }, view, 0);
  const middle = p.sceneToScreen([4032, 600], round, u, view);
  check('the point looked at is in the middle of the screen', Math.abs(middle[0] - 500) < 0.5 && Math.abs(middle[1] - 250) < 0.5);
  const back = p.screenToScene(700, 300, round, u, view);
  const again = p.sceneToScreen(back, round, u, view);
  check('a point of the screen read back lands where it was', Math.abs(again[0] - 700) < 0.5 && Math.abs(again[1] - 300) < 0.5);
  check('what is behind the viewer is not on the screen', p.sceneToScreen([8064, 600], round, u, view) === null);
  check('a full panorama goes round; a part stops at its edges',
    Math.abs(p.clampCam({ x: -100, y: 600, zoom: 1.2, round: 1 }, round, view).x - 7964) < 0.001
      && p.clampCam({ x: 0, y: 0, zoom: 1.2, round: 1 }, part, view).x > 0);
  check('the view never comes nearer than 2.6 times', p.clampCam({ x: 0, y: 0, zoom: 9, round: 1 }, part, view).zoom === 2.6);
  check('a turn goes the shortest way round', Math.abs(p.nearestX(100, 7900, round) - (100 - 264)) < 0.001 && p.nearestX(100, 3900, part) === 3900);
  check('a street opens on its own view', p.homeCam(round, view).x === 4032 && p.homeCam(round, view).zoom === 1.15);
  const depth = { width: 2, height: 1, pixels: new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 0, 255]) };
  check('the depth map is 16-bit: high byte red, low byte green, far is 1',
    p.depthAt(depth, part, 0, 0) === 0 && p.depthAt(depth, part, 4000, 0) === 1 && p.nearnessAt(depth, part, 0, 0) === 1);
}

section('gentle play: help instead of losing, for ages 2-5');
{
  check('the first mistake is the game\'s own "wrong"', rules.helpStepAfter(0) === 'none' && rules.helpStepAfter(1) === 'none');
  check('the second takes what was wrong away', rules.helpStepAfter(2) === 'narrow');
  check('the third shows the right answer, and so on', rules.helpStepAfter(3) === 'show' && rules.helpStepAfter(9) === 'show');
  check('nonsense asks no help', rules.helpStepAfter(NaN) === 'none' && rules.helpStepAfter(-1) === 'none');
  check('2-3, 3-4 and 4-5 play gently', [3, 4, 5].every((age) => rules.playsGently(age)));
  check('5-6, the grades and a group with no end do not',
    [6, 7, 10].every((age) => !rules.playsGently(age)) && !rules.playsGently(null) && !rules.playsGently(undefined));
  check('a catch falls a quarter slower a mistake, twice as slow at most',
    rules.gentleCatchFallFactor(0) === 1 && rules.gentleCatchFallFactor(2) === 1.5 && rules.gentleCatchFallFactor(9) === 2);
}

section('Tsitsina explains a mistake: a line, its lights, the ladder');
{
  const cake = rules.parseExplainLine('{a1}ეს ტორტია. {a1}ტორტი ტკბილია.');
  check('a mark lights its keys for the words after it',
    cake.length === 2 && cake[0].text === 'ეს ტორტია. ' && cake[0].show.join() === 'a1' && !cake[0].keep && cake[1].show.join() === 'a1');
  const count = rules.parseExplainLine('{}Давай посчитаем: {+p0}один, {+p3, p4}два.');
  check('{} lights nothing, {+…} adds, keys are trimmed',
    count[0].show.length === 0 && count[1].keep && count[1].show.join() === 'p0' && count[2].show.join() === 'p3,p4');
  check('words before the first mark light nothing', rules.parseExplainLine('Смотри: {c8}восемь')[0].show.length === 0);
  check('a mark with no words after it is no part', rules.parseExplainLine('{a1}Это торт.{a2}').length === 1);
  check('the voice reads the words alone', rules.explainSpokenText('{a1}Это торт. {+a2,a3} Торт  сладкий.') === 'Это торт. Торт сладкий.');
  check('every key once, in order', rules.explainLineKeys('{a2}x {a1,a2}y {+p0}z').join() === 'a2,a1,p0');
  check('a line with no marks is one part', rules.parseExplainLine('Просто так.').length === 1);
  check('the part said at a second, a little ahead',
    rules.explainPartAt([0.1, 1.46], 0) === -1 && rules.explainPartAt([0.1, 1.46], 0.06) === 0
      && rules.explainPartAt([0.1, 1.46], 1.42) === 1 && rules.explainPartAt([0.1, 1.46], 9) === 1);
  const gentle = (m, left) => rules.explainLadder({ gentle: true, mistakesOnStep: m, wrongLeft: left });
  check('2-5: the first mistake is its line alone', !gentle(1, 2).leave && !gentle(1, 2).show);
  check('2-5: the second takes the card away', gentle(2, 1).leave && !gentle(2, 1).show);
  check('2-5: the third shows the right one', gentle(3, 0).leave && gentle(3, 5).show);
  check('2-5: nothing left to choose shows it at once', gentle(2, 0).show && gentle(1, 0).show);
  const older = (m, left) => rules.explainLadder({ gentle: false, mistakesOnStep: m, wrongLeft: left });
  check('5+: nothing goes away', !older(1, 2).leave && !older(5, 0).leave);
  check('5+: the first mistake does not name the answer', !older(1, 2).show);
  check('5+: the second shows it, and so does nothing left', older(2, 3).show && older(1, 0).show);
  check('no mistake shows nothing', !gentle(0, 0).show && !older(0, 0).show);
}

section('a thing to tap is never smaller than a finger');
{
  check('48 for everybody, 64 for the youngest', rules.MIN_TAP_TARGET.all === 48 && rules.MIN_TAP_TARGET.young === 64);
  const box = rules.tapBoxAround({ left: 100, top: 50, width: 30, height: 20 }, 48);
  check('a small picture\'s box grows round its middle', box.width === 48 && box.height === 48 && box.left === 91 && box.top === 36);
  const big = rules.tapBoxAround({ left: 10, top: 10, width: 120, height: 90 }, 64);
  check('a big one keeps its own', big.left === 10 && big.top === 10 && big.width === 120 && big.height === 90);
  const wide = rules.tapBoxAround({ left: 0, top: 0, width: 100, height: 20 }, 48);
  check('each way apart: a wide thin one grows in height alone', wide.width === 100 && wide.height === 48 && wide.left === 0 && wide.top === -14);
}

section('a page drawn by steps');
{
  const across = Array.from({ length: 21 }, (_, i) => [100 + i * 10, 300]).flat();
  const ring = Array.from({ length: 41 }, (_, i) => [500 + Math.round(Math.cos((i / 20) * Math.PI) * 120), 300 + Math.round(Math.sin((i / 20) * Math.PI) * 120)]).flat();
  const steps = [[ring], [across, across]];
  const line = (n) => ({ t: 'l', n, p: steps.flat()[n].slice() });
  check('the first line comes first', rules.nextColoringLine(steps, []).n === 0);
  check('then the next step\'s', (({ step, line: at, n }) => step === 1 && at === 1 && n === 2)(rules.nextColoringLine(steps, [line(0), line(1)])));
  check('then none', rules.nextColoringLine(steps, [line(0), line(1), line(2)]) === null);
  check('a clean sheet begins again', rules.nextColoringLine(steps, [line(0), { t: 'x' }]).n === 0);
  check('"back" takes the last line alone', rules.coloringOwnLines(rules.undoColoringOp([line(0), line(1)])).length === 1);
  const short = { t: 'l', n: 0, p: [1, 2, 4, 6] };
  check('a line is saved as steps and comes back whole', rules.coloringSavedOps([short])[0].p.join() === '1,2,3,4' && rules.unpackColoringOps(rules.coloringSavedOps([short]))[0].p.join() === '1,2,4,6');

  // Drawn as the finger went, and done only when it is.
  const one = [[across]];
  const place = rules.nextColoringLine(one, []);
  const along = (from, to, y = 320) => Array.from({ length: Math.round((to - from) / 5) + 1 }, (_, i) => [from + i * 5, y + (i % 2) * 3]).flat();
  const half = rules.takeColoringStroke(place, [], along(100, 200));
  check('a stroke stays as the finger drew it', half.p.slice(0, 6).join() === along(100, 200).slice(0, 6).join());
  const rest = rules.nextColoringLine(one, [half]);
  check('half a line is not the line', rest.n === 0 && rest.begun && rest.left[0] > 180 && rest.left[rest.left.length - 2] === 300);
  check('the rest of it is', rules.nextColoringLine(one, [half, rules.takeColoringStroke(rest, [half], along(200, 300))]) === null);
  check('a finger lifted well before the end has not drawn it', rules.nextColoringLine(one, [rules.takeColoringStroke(place, [], along(100, 250))]) !== null);
  check('a touch, a scribble far away and one more time over it are no strokes',
    rules.takeColoringStroke(place, [], [150, 300]) === null
    && rules.takeColoringStroke(place, [], along(100, 300, 500)) === null
    && rules.takeColoringStroke(place, [half], along(110, 150)) === null);
  const wide = [...along(100, 300, 320), ...Array.from({ length: 40 }, (_, i) => [300 - i * 5, 420])].flat();
  check('a stroke that goes mostly far from its line is none', rules.takeColoringStroke(place, [], wide) === null && rules.takeColoringStroke(place, [], [...along(100, 300, 320), 300, 360]) !== null);
  const eye = Array.from({ length: 11 }, (_, i) => [200 + Math.cos(i / 10 * 2 * Math.PI) * 18, 200 + Math.sin(i / 10 * 2 * Math.PI) * 18]).flat();
  const dot = rules.takeColoringStroke({ n: 0, p: eye }, [], [195, 200, 205, 200]);
  check('an eye is drawn, not touched', rules.nextColoringLine([[eye]], [dot]) !== null && rules.nextColoringLine([[eye]], [{ t: 'l', n: 0, p: eye }]) === null);
  check('a line draws itself after 3 strokes that were none of it, from six years after 5',
    rules.coloringHelpAfter(4) === 3 && rules.coloringHelpAfter(null) === 3 && rules.coloringHelpAfter(6) === 5 && rules.coloringHelpAfter(9) === 5);
  check('the line drawn by itself is drawn', rules.nextColoringLine(one, [rules.coloringHelpStroke(place)]) === null
    && rules.nextColoringLine(one, [half, rules.coloringHelpStroke(rest)]) === null);
  const long = rules.ownColoringStroke(Array.from({ length: 3000 }, (_, i) => [i % 1000, Math.floor(i / 1000) * 100]).flat());
  check('a stroke is never longer than the server takes', long.length / 2 <= 400 && long[long.length - 2] === 999);

  // The bucket goes to the child's line.
  const area = 'M107 307l186 0 0 93 -186 0z';
  const sheet = [area];
  const room = [across, [300, 300, 300, 310, 300, 350, 300, 400]];
  const high = [{ t: 'l', n: 0, p: along(100, 300, 280) }, { t: 'l', n: 1, p: room[1].slice() }];
  check('the areas are the page\'s until all is drawn', rules.coloringOwnAreas(sheet, [room], high.slice(0, 1))[0] === area);
  const fitted = rules.coloringOwnAreas(sheet, [room], high);
  const box = rules.coloringContoursBox(fitted);
  check('then they reach the child\'s own line', box.y < 290 && box.y > 276 && box.y + box.height >= 398);
  check('and are worked out once', rules.coloringOwnAreas(sheet, [room], [...high, { t: 'f', a: 0, c: 1 }]) === fitted);
  check('a long line is shown longer', rules.coloringShowMs(ring) > rules.coloringShowMs(across) && rules.coloringShowMs([0, 0, 9, 9]) === 650);
  check('a path of a part of it', rules.coloringLinePath(across, 0.5).endsWith('L200 300') && rules.coloringLinePath([5, 6]) === 'M5 6l0.1 0');
  check('the movie draws it', rules.coloringMovie([line(0)]).steps.length === 1);
}

section('the mirror stands where the child draws, and the hero is touched');
{
  check('the glass stands under the finger', rules.coloringAxisAt(300.4, 1024) === 300);
  check('near the middle, in the middle', rules.coloringAxisAt(500, 1024) === 512 && rules.coloringAxisAt(490, 1024) === 490);
  const heart = { t: 's', c: 1, w: 12, p: [200, 200, 270, 160, 200, 290], m: 1, v: 200 };
  const glass = (ops, axis, held, x, y) => rules.coloringAxisFor(ops, axis, held, x, y, 1024);
  check('the first line sets the glass', glass([], null, false, 200, 200) === 200);
  check('every line has its glass under the finger, by a figure too', glass([heart], 200, false, 250, 220) === 250 && glass([heart], 200, false, 600, 210) === 600);
  check('a glass carried by its handle waits for the first line', glass([heart], 400, true, 600, 210) === 400);
  check('a line turns about its own glass', rules.mirrorColoringPoints([100, 50, 110, 60], 1024, 200).join() === '300,50,290,60');
  check('a saved stroke keeps its glass', rules.unpackColoringOps(rules.coloringSavedOps([{ t: 's', c: 1, w: 6, p: [1, 2, 5, 6], m: 1, v: 300 }]))[0].v === 300);

  const hold = rules.coloringContoursHold(['M100 200l100 0 0 60 -100 0z']);
  check('a point on the hero', hold(150, 230) && !hold(150, 270) && !hold(90, 230));
  const page = { w: 1024, areas: ['M0 0l50 0 0 50z', 'M100 200l100 0 0 60 -100 0z'], hero: [1] };
  const touched = (op) => rules.coloringHeroTouched(page, [op]);
  check('the hero filled or drawn on is touched', touched({ t: 'f', a: 1, c: 2 }) && touched({ t: 's', c: 1, w: 6, p: [10, 10, 150, 230] }));
  check('the scenery alone does not bring it', !touched({ t: 'f', a: 0, c: 2 }) && !touched({ t: 's', c: 1, w: 6, p: [10, 10, 30, 30] }));
  check('in the mirror it is touched too', touched({ t: 's', c: 1, w: 6, p: [300, 230], m: 1, v: 225 }));
  check('the eraser and what was cleaned do not count', !touched({ t: 's', c: -1, w: 6, p: [150, 230] }) && !rules.coloringHeroTouched(page, [{ t: 'f', a: 1, c: 2 }, { t: 'x' }]));
}

section('the worlds of the coloring collections');
{
  const scene = rules.COLORING_WORLDS.dinosaurs;
  const near = (a, b, by = 0.01) => Math.abs(a - b) <= by;
  check('ten live in the valley', Object.keys(scene.dwellers).length === 10);
  check('each goes about inside a 4:3 screen, its middle at least',
    Object.values(scene.dwellers).every((life) => life.from <= life.x && life.to >= life.x && life.from >= 200 && life.to <= 1400));
  const wide = rules.coloringWorldView(scene, 844, 390);
  check('a phone on its side is filled', near(wide.scale, 844 / 1600) && wide.left === 0 && wide.top < 0 && wide.top + 900 * wide.scale >= 390);
  check('and shows every dweller\'s feet', Object.values(scene.dwellers).every((life) => life.y * wide.scale + wide.top <= 390));
  const tall = rules.coloringWorldView(scene, 1024, 768);
  check('a tablet is filled, cut at its sides alike', near(tall.scale, 768 / 900) && tall.top === 0 && near(tall.left, (1024 - 1600 * tall.scale) / 2));

  // A body 100 × 60 with a hole in it; the second area is scenery.
  const areas = ['M100 200l100 0 0 60 -100 0zM120 210l10 0 0 10 -10 0z', 'M0 0l50 0 0 50z'];
  const contours = rules.coloringHeroContours(areas, [0]);
  check('each contour on its own, the hole too', contours.length === 2 && contours[1].startsWith('M120'));
  const box = rules.coloringContoursBox(contours);
  check('their box', box.x === 100 && box.y === 200 && box.width === 100 && box.height === 60);
  check('nothing marked has no box', rules.coloringContoursBox([]).width === 0);
  const bare = rules.coloringCut(contours);
  check('the hero is cut with its line', bare.x === 93 && bare.width === 114);
  const bodies = rules.coloringBodies(scene, [
    { key: 'trex', painted: true, cut: bare }, { key: 'longneck', painted: false, cut: bare }, { key: 'nobody', painted: true, cut: bare }, { key: 'plesiosaur', painted: true, cut: bare },
  ]);
  check('the shadows first, then the far ones, a stranger left out', bodies.map((body) => body.key).join() === 'longneck,plesiosaur,trex');
  const trex = bodies[2];
  let inside = true;
  let away = 0;
  for (let t = 0; t < 120; t += 0.05) {
    rules.coloringBodiesStep(bodies, t, 0.05);
    inside = inside && bodies.every((body) => body.x >= body.life.from && body.x <= body.life.to);
    away = Math.max(away, Math.abs(trex.x - trex.life.x));
  }
  check('a painted one walks, within its ground', inside && away > 60);
  check('a shadow waits at its place', bodies[0].x === bodies[0].life.x);
  const pose = rules.coloringBodyPose(bodies[0], 5);
  check('it stands on its feet, as wide as its life says', near(pose.picture.y + pose.picture.height, 0) && near(pose.width, 340) && pose.y === 636);
  check('a swimmer has water to its belly', rules.coloringBodyPose(bodies[1], 5).waterline === 0 && pose.waterline === null);
  check('a finger finds it', rules.coloringBodyAt(bodies, 5, 780, 560)?.key === 'longneck' && rules.coloringBodyAt(bodies, 5, 850, 60) === null);
  const held = trex.x;
  for (let t = 200; t < 210; t += 0.05) rules.coloringBodiesStep(bodies, t, 0.05, 'trex');
  check('one picked stands still', trex.x === held);

  rules.coloringArrive(trex, { x: 500, y: 400, w: 700 }, 300);
  const start = rules.coloringBodyPose(trex, 300);
  check('it comes from where it was on the sheet', near(start.middle.x, 500) && near(start.middle.y, 400) && near(start.width, 700));
  const end = rules.coloringBodyPose(trex, 300 + rules.COLORING_ARRIVAL_S);
  check('to its place', near(end.x, trex.life.x) && near(end.y, trex.life.y) && near(end.width, trex.life.w));
  rules.coloringBodiesStep(bodies, 303, 0.05);
  check('and jumps once there', trex.arrival === null && trex.hopAt === 303);
  check('smoke is never thicker than 1', rules.coloringSmoke(scene, 12).every((puff) => puff.alpha >= 0 && puff.alpha <= 1) && rules.coloringClouds(scene, 99).length === 3);

  const space = rules.COLORING_WORLDS.space;
  check('ten live in space, under stars and no clouds', Object.keys(space.dwellers).length === 10 && rules.coloringClouds(space, 5).length === 0
    && rules.coloringStars(space, 5).every((star) => star.alpha >= 0 && star.alpha <= 1) && rules.coloringStars(scene, 5).length === 0);
  check('each waits inside a 4:3 screen', Object.values(space.dwellers).every((life) => life.x - life.w / 2 >= 200 && life.x + life.w / 2 <= 1400));
  const sky = rules.coloringBodies(space, Object.keys(space.dwellers).map((key) => ({ key, painted: true, cut: bare })));
  const of = (key) => sky.find((body) => body.key === key);
  let crossed = 0;
  let turned = false;
  let leapt = 0;
  let before = of('rocket').x;
  for (let t = 0; t < 90; t += 0.05) {
    rules.coloringBodiesStep(sky, t, 0.05);
    if (of('rocket').x < before) crossed += 1;
    before = of('rocket').x;
    turned = turned || ['rocket', 'comet', 'satellite', 'alien'].some((key) => of(key).turn !== of(key).life.faces);
    leapt = Math.max(leapt, of('astronaut').life.y - rules.coloringBodyPose(of('astronaut'), t).y);
  }
  check('the rocket crosses the sky and comes from the other side', crossed >= 2);
  check('what floats never turns round', !turned);
  check('the astronaut leaps high', leapt > 50);
  const at = (x) => rules.coloringBodyPose({ ...of('rocket'), x, hopAt: -9 }, 0).y;
  check('the rocket climbs along its nose', at(1200) < at(400) - 100);

  Object.entries(rules.COLORING_WORLDS).forEach(([key, world]) => {
    const lives = Object.values(world.dwellers);
    check(`${key}: ten live there, each waits inside a 4:3 screen`, lives.length === 10 && (key === 'dinosaurs' || lives.every((life) => life.x - life.w / 2 >= 200 && life.x + life.w / 2 <= 1400)));
    check(`${key}: each starts on its own road`, lives.every((life) => life.x >= life.from && life.x <= life.to));
  });
  const truck = rules.COLORING_WORLDS.city.dwellers['fire-truck'];
  const sheet = rules.coloringHeroSheet({ areas: ['M0 0l1 0 0 1z'], hero: [0] }, truck);
  check('the ladder goes along with the fire engine', sheet.areas.length === 2 && sheet.hero[1] === 1 && rules.coloringContoursBox([sheet.areas[1]]).width > 600);
  const [mill] = rules.coloringBodies(rules.COLORING_WORLDS.farm, [{ key: 'windmill', painted: true, cut: { x: 70, y: 0, width: 640, height: 720 } }]);
  const sails = (t) => rules.coloringTurningAt(mill, rules.coloringBodyPose(mill, t), t);
  check('the sails turn about the hub', sails(2).angle > sails(1).angle && Math.abs(sails(1).x - (406 - 390) * (280 / 640)) < 0.01);
  check('who has no sails turns nothing', rules.coloringTurningAt(of('rocket'), rules.coloringBodyPose(of('rocket'), 1), 1) === null);
}

// ---------- the magic pencil ----------
{
  const line = [];
  for (let x = 100; x <= 700; x += 12) line.push(x, 300);
  const steps = [[line], [[400, 100, 401, 100]]];
  const strokes = rules.coloringTraceStrokes(steps);
  check('a page of the magic pencil is its strokes in order', strokes.length === 2);
  const start = { stroke: 0, point: 0 };
  check('a finger begins at the ink\'s end', rules.coloringTraceTouch(strokes, start, 110, 310) && !rules.coloringTraceTouch(strokes, start, 600, 300));
  let at = start;
  let done = false;
  let back = false;
  for (let x = 100; x <= 700 && !done; x += 25) {
    const next = rules.coloringTraceMove(strokes, at, x, 330);
    back = back || next.off || next.point < at.point;
    at = { stroke: 0, point: next.point };
    done = next.done;
  }
  check('gone along the band, the ink follows to the end and never back', done && !back);
  check('far off the band is a miss', rules.coloringTraceMove(strokes, { stroke: 0, point: 10 }, 220, 600).off);
  check('the far end is not reached by a jump', !rules.coloringTraceMove(strokes, start, 700, 300).done);
  // Down to a sharp corner and up again, as in a V: a finger right in the corner is on the band all the way.
  const vee = [];
  for (let i = 0; i <= 40; i++) vee.push(200 + i * 4, 100 + i * 12);
  for (let i = 1; i <= 40; i++) vee.push(360 + i * 4, 580 - i * 12);
  let corner = { stroke: 0, point: 0 };
  let slipped = false;
  for (let i = 0; i <= 80; i += 2) {
    const next = rules.coloringTraceMove([vee], corner, vee[i * 2] + 45 * Math.cos(i), vee[i * 2 + 1] + 45 * Math.sin(i));
    slipped = slipped || next.off;
    corner = { stroke: 0, point: next.point };
  }
  check('a sharp corner is gone round with no miss', !slipped && corner.point >= 77);
  check('a dot is done by a touch', rules.coloringTraceMove(strokes, { stroke: 1, point: 0 }, 400, 100).done);
  check('no ink before the finger, and all of it at the end', rules.coloringTraceInk(steps, start).length <= 1 && rules.coloringTraceInk(steps).length > 2);
  check('a plain colour is one piece a stroke', rules.coloringTraceInk(steps, undefined, 1).every((piece) => piece.color === rules.COLORING_COLORS[1]) && rules.coloringTraceInk(steps, undefined, 1).length === 2);
  check('a page is gone over three times', rules.COLORING_TRACE_ROUNDS === 3
    && [0, 1, 2, 3].map((stars) => rules.coloringTraceRoundAt(stars)).join() === '0,1,2,0');
  check('a thinner band is kept to nearer', rules.coloringTraceTouch(strokes, start, 100, 405) && !rules.coloringTraceTouch(strokes, start, 100, 405, 40));
  for (const tab of rules.COLORING_TRACE_TABS) for (let count = 0; count <= 9; count += 1) {
    const alive = rules.layoutColoringAlive(tab, count);
    const inside = alive.things.every(({ x, y, size }) => x - size / 2 >= 0 && x + size / 2 <= 1024 && y - size / 2 >= 0 && y + size / 2 <= 768);
    const apart = alive.things.every((a, i) => alive.things.every((b, j) => i === j || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= (a.size + b.size) / 2));
    // The sheet shrunk to its own size stays clear of a digit's things.
    const clear = tab !== 'digits' || alive.things.every(({ x, size }) => x - size / 2 >= 512 + alive.letter.x + 512 * alive.letter.scale * 0.6);
    if (!inside || !apart || !clear || alive.things.length !== (tab === 'digits' ? Math.max(1, count) : 1)) check(`what comes alive fits: ${tab} ${count}`, false);
  }
  {
    const kept = rules.layoutColoringKept('digits', 9, steps);
    const boxes = kept.slice(0, 2).flat();
    check('what came alive is kept in corners, on the sheet and off the strokes', kept.length === 3 && kept.every((one) => one.length === 9)
      && boxes.every(({ x, y, size }) => x - size / 2 >= 0 && x + size / 2 <= 1024 && y - size / 2 >= 0 && y + size / 2 <= 768
        && steps.flat().every((stroke) => stroke.every((v, i) => i % 2 || Math.max(Math.abs(v - x), Math.abs(stroke[i + 1] - y)) >= size / 2))));
    check('the left corners go first', rules.layoutColoringKept('ka', 1, [[[500, 380, 520, 390]]]).slice(0, 2).every(([box]) => box.x < 200 && box.size === 150));
    const last = rules.layoutColoringKept('ka', 1, [[[950, 60, 950, 700]]]);
    check('the last goes to a corner of its own, whole', last[2][0].size === 150 && last.slice(0, 2).every(([box]) => box.x !== last[2][0].x || box.y !== last[2][0].y));
  }
  const dotsAt = (from) => rules.coloringTraceDots(line, from).split('M').filter(Boolean);
  check('the dots ahead stand where they stood', dotsAt(11).length > 5 && dotsAt(11).every((dot) => dotsAt(0).includes(dot)));
  check('every crayon writes, the picture ones with their tone', Array.from({ length: rules.COLORING_CRAYON_COUNT }, (_, c) => rules.coloringTraceInk(steps, undefined, c))
    .every((ink, c) => (c === rules.COLORING_RAINBOW ? ink.length > 2 : ink.length === 2 && ink[0].color === rules.coloringCrayonTone(c))));
  const white = rules.COLORING_COLORS.indexOf('#ffffff');
  check('only white has an edge, and none is white on its card', rules.COLORING_COLORS.every((_, c) => (rules.coloringTraceEdge(c) !== null) === (c === white)) && rules.coloringTraceCardTone(white) !== '#ffffff');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
