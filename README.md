# @moswavle/game-rules

How authored Moswavle game data becomes something playable: which fields are read, what the
defaults are, how lives, timers and correctness are decided.

Shared by the web player (`iswavle-wp/frontend`) and the mobile app (`moswavle-app`) on purpose.
Renderers stay platform-specific — Phaser and the DOM on one side, `react-native-svg` on the
other — but both must interpret an authored game **identically**, or the same game scores
differently depending on the device a child happens to use.

## Install

There is no registry. Both consumers depend on a tag of this repository:

```json
"@moswavle/game-rules": "github:davitlaperishvili/moswavle-game-rules#v1.0.0"
```

`dist/` is committed, so nothing is built at install time.

## Changing a rule

1. Edit `src/`, add a test, then `npm run build && npm test`.
2. Commit, tag, push:

```bash
npm run build && npm test && git commit -am "..." && git tag v1.1.0 && git push --follow-tags
```

3. Bump the tag in `iswavle-wp/frontend/package.json` and `moswavle-app/package.json`, run
   `npm install` in each, and commit the lockfile change.

Three commits instead of one — that is the price of two deployable repositories sharing code.
It buys one implementation of every rule instead of two silently drifting apart, which pays for
itself from about the second game type onward.

**The repositories are briefly inconsistent between steps 2 and 3.** A rule change that also
needs a change in a player cannot land atomically. If that starts to hurt, the answer is a
monorepo, not more tooling here.

## What belongs here

Yes: reading authored config, defaults and fallbacks, correctness, lives, timers, shuffling,
resolving a game type to a renderer kind, and scene geometry in stage pixels. Every game drawn
as a scene goes through `layoutScene`: the background covers the stage, and two safe areas —
the content (pictures, zones, slots) and the answers — never touch and never leave the stage;
a picture the crop cuts is shrunk until it is whole (`fitSceneRect`), and two pictures that
stood apart still do on the smallest stage (`keepSceneRectsApart`). A card that shows one
picture several times — three apples on a memory card, two cats on an answer card, a pattern of counts — places the
copies with `layoutPictureCopies`, so a count looks the same on every device.

Also here, though it is not a game rule: the colour themes of both clients (`src/theme.ts` —
`THEME_PALETTES`, `THEME_NAMES`, `DEFAULT_THEME`, `normalizeThemeName`). The site and the app must
show the same colours, and this package is the one thing they both install, so a theme colour is
written here and nowhere else: the site turns a palette into CSS variables, the app into style
objects. There are four themes — dark (the default), light, calm (muted, for a child whom bright colour
tires) and high contrast — and the tests hold
every text colour to WCAG AA against what it lies on (AAA in the high-contrast theme). The lesson
player is outside of them: a game looks the same in every theme.

And the letters (`src/letters.ts`, `src/letterOutlines.ts`). A letter is not a picture to fetch
and not the device's own type: its outline is here — the three alphabets with the capitals and small
letters of Russian and English, the digits and the marks of a sentence, taken once — the Georgian
letters from Noto Sans Georgian Bold (owner, 2026-11-29: FiraGO's looked crooked to him), the rest
from FiraGO ExtraBold, both under the SIL Open Font License (`licenses/`) — by
`scripts/build-letters.cjs` — and
both players paint it the same way. `letterArt` is a letter on a card, at its true size on its
alphabet's line; `letterPictureUri` the same letter as the address of a picture, for wherever a
picture is drawn by its address; `layoutTextLine` a line of writing, a character at a time, which
makes `textLineAdvance` exact. To change the face or add a character, run the script again with
the font files and commit what it writes. A new Georgian face moves letter_trace's pen paths too:
route them again (`asset-sourcing/letter-strokes/`) and set `LETTER_TRACE_LAYOUT`'s lines by it.

No: anything that draws, animates, plays audio, or touches the DOM or React Native. Those differ
per platform by design, and dragging them in here would force one platform's idea of rendering
onto the other.

## Tests

`npm test` — plain Node, no framework. They pin the decisions both players have to agree on, so
a change that would make the two behave differently fails here first.

## Adding a game

The registry at the bottom of `src/index.ts` is deliberately strict: a new kind cannot be
built until every piece is in place. In order:

1. Add the kind to `RuntimeGameKind` and teach `resolveGameKind` its authored `game_type`.
2. Add `<Name>Config` + `normalize<Name>Config(config)` — every field the renderers read, with
   its default. Nothing else may read raw `game.data`.
3. Add `GAME_TIMINGS.<name>` (every feedback delay) and its entry in `GAME_KIND_KEYS` and
   `GAME_TIMINGS_BY_KIND`.
4. Add `<Name>Metrics = BaseGameMetrics & {...}` and its entry in `GameMetricsByKind`.
   `hadMistake` is mandatory and means "the game gave wrong feedback before the pass".
5. Add tests in `tests/run.cjs`, build, tag, bump both consumers.

The compiler enforces 1, 3 and 4. The full cross-repo checklist (backend choices, ACF fields,
web and app renderers, the generator that scaffolds them) is
`moswavle-platform/docs/new-game-checklist.md`; run `node tools/new-game.cjs` from the platform
folder to scaffold both renderers.
