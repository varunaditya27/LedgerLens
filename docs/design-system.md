<div align="center">

# Design system

How LedgerLens looks and moves, and the rule each piece follows.

</div>

## Idea

Reconciling accounts is done with a pen: tick what matches, circle what does not, highlight what matters. LedgerLens is a dark desk with paper statement slips on it, and the app does the marking. Every colour is a state of the money. Every motion shows something happening to it.

## Surfaces

| Surface | Class | Use |
| --- | --- | --- |
| Desk | page background, `paper` tokens | Everything that is not a record |
| Slip | `.slip` | Anything that holds data: ledger rows, the control console, the inspector, result cards. Light paper with a torn bottom edge. Colour tokens flip inside it, so children need no overrides |
| Tilt and lift | `.tilt-l`, `.tilt-r`, `.lift` | Slips sit at a slight angle and straighten as they rise on hover |

## Marks

| Mark | Meaning | Where |
| --- | --- | --- |
| Green pen tick | A match | On every matched slip |
| Red circle | A payment with no bank record | Drawn around the slip |
| Blue circle | A bank record with no payment | Drawn around the slip |
| Lime highlighter | The words that matter in a heading | `{words}` in `Split` |
| Hand note | What just happened, in plain words | Caption under the demo, in the handwriting face |

## Tokens

All values live in `src/app/tokens.css`. Components use tokens only.

| Group | Tokens | Rule |
| --- | --- | --- |
| Desk | `paper`, `paper-2`, `paper-3` | Ledger-green black, then two raised steps |
| Paper | `slip`, `slip-ink`, `slip-muted`, `slip-rule` | The statement slip and its ink |
| Text | `ink`, `ink-2`, `muted` | Bright, body, secondary |
| States | `matched`, `rerouted`, `unsure`, `lost`, `orphan`, `pen` | Lime: matched. Orange: moved by a swap. Violet: needs a check. Red: no record. Blue: no payment. Dark green: pen ink on paper |
| Accent | `accent` | The same lime as `matched`; the action colour |
| Space | `--space-*`, 4px base | Nothing off the scale |
| Motion | `--ease-out`, `--ease-in-out`, `--dur-*` | Only transform, opacity and paint properties animate |

## Type

| Role | Face | Use |
| --- | --- | --- |
| Display | Big Shoulders 800 | Headlines, uppercase and tight |
| Numeral | Big Shoulders 900 | The one huge number on a screen |
| Body | IBM Plex Sans | Sentences, labels, buttons |
| Figure | IBM Plex Mono | Money, times and ids |
| Hand | Caveat | Pen notes only, never for interface labels |

## Components

| Component | File | Behaviour |
| --- | --- | --- |
| Button | `ui/button.tsx` | A stamp: flat block with a hard shadow it presses into. Lime solid is the one primary action per screen |
| Segmented | `ui/segmented.tsx` | A lime block slides under the active choice |
| Range | `ui/range.tsx` | A ruler with tick marks and a square stop |
| Timeline | `ui/timeline.tsx` | One notch per step, tall and coloured by what happened; a marker slides along it |
| Navigation | `nav.tsx` | Ledger tabs hang from the top edge; the current page's tab is pulled all the way down |
| Trace log | `trace-log.tsx` | Every step so far as one line, the latest written out in words, and the order of looking behind a text button |
| Strands | `strands.tsx` | The two ledgers as slips, strands between them, pen ticks and circles drawn on top |
| Pixel field | `pages/pixel-field.tsx` | One square per record; a wave sweeps across whenever the data changes |
| Chart | `pages/chart.tsx` | Lines draw in; a crosshair reads exact values; a shaded gap marks the difference between two lines |
| Ribbon | `landing/ribbon.tsx` | A moving strip of real statement lines, ticked or circled by the engine |

## States

Every component is designed in every state it can be in. A state is never colour alone: it has a drawn mark or a word as well.

| State | How it looks | Where |
| --- | --- | --- |
| Rest, hover, focus, pressed, disabled | Buttons lift toward and press into their shadow; focus is a lime outline that appears instantly; disabled loses its shadow, dims its ink and shows a not-allowed cursor, so it is never opacity alone | Every control |
| Loading, first time | A shimmering block shaped like what is coming, plus a sentence saying what is happening | Workbench numeral and pixel field, Lab charts |
| Loading, update | The old result stays visible at half strength with "updating" beside it, never blanked | Workbench |
| Busy button | Label stays, a small spinner appears, repeat clicks are ignored | `Button loading` |
| Progress | A thin lime bar and "Step 3 of 14" | Lab |
| Empty, calm | A pen-drawn tick and one sentence: "Nothing needs a check." | Workbench list |
| Empty, none selected or filtered out | A pen-drawn circle and what to do next | Inspector, filtered list |
| Success | Green-ticked notice | Column mapper |
| Warning | Orange notice with a triangle: rows skipped, nothing matched, storage blocked | Mapper, Workbench |
| Error | Red notice, read aloud immediately, with the action that fixes it | Upload, matching, Lab |
| Partial | Only one of two files loaded: a blue notice says which one is missing | Workbench |
| No results | A warning that names the likely cause: names written differently, window too narrow, Reference mode | Workbench |
| Not found, crashed | Full-page designed screens with a hand note and a way out | `not-found.tsx`, `error.tsx` |
| Reduced motion | No smooth scroll, loops, tilt, lift, shimmer or spin; content never waits for motion | Everywhere |
| Keyboard | Skip link, tab order, arrow keys move through the pixel field, Enter opens a record | Everywhere, pixel field |
| Storage blocked | Decisions still work for the session, and a notice says they will not be saved | Workbench |
| Worker failed | The same job runs on the main thread, silently | Workbench |

## Motion

- Headlines: words rise out of a mask, then the highlighter swipes across.
- The landing story is scrubbed by scroll position through the frames of one example; smooth scrolling is on.
- The hero demo plays on its own and loops. Counters count up once.
- Buttons press into their shadow; slips straighten and lift.
- Reduced motion: smooth scrolling, count-ups, loops and the demo timer are off, and content never depends on motion to be visible.

## Copy

Plain sentences that say what a thing is or does. No slogans, no labels that need decoding, no repeated explanations. Headings name the idea ("Why the obvious method loses money"); captions say what just happened ("T2 takes S1, and T1 moves to S2").

## Checks

`node ~/.claude/skills/hallmark/scripts/sloplint.mjs src --genre atmospheric --url http://localhost:3000/ --render` reports no failures. Its warnings are the lime selector block, the weight count and a button colour pairing, all intended.
