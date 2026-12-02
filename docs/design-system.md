<div align="center">

# Design system

How LedgerLens looks and moves, and the rules each piece follows.

</div>

## Principle

Every colour is a state of the money, and every motion shows something happening to it. Nothing is added to fill space. If a screen reads without a line of text, that line is removed.

## Tokens

All values live in `src/app/tokens.css`. Components use tokens only; a raw colour or font name in a component is a bug.

| Group | Tokens | Rule |
| --- | --- | --- |
| Ground | `paper`, `paper-2`, `paper-3` | Ledger-green black, then two raised steps |
| Text | `ink`, `ink-2`, `muted` | Bright, body, secondary |
| Lines | `rule`, `ghost` | Hairlines; `ghost` only for outlined giant type |
| States | `matched`, `rerouted`, `unsure`, `lost`, `orphan` | Lime: matched. Orange: moved by an augmenting path. Violet: needs a person. Red: no record found. Blue: bank record with no payment |
| Accent | `accent` | Same lime as `matched`; the one action colour |
| Space | `--space-*`, 4px base | Nothing off the scale |
| Motion | `--ease-out`, `--ease-in-out`, `--dur-micro/short/long` | Only transform and opacity animate |
| Layers | `--z-*` | Named, never numeric |

## Type

| Role | Face | Use |
| --- | --- | --- |
| Display | Big Shoulders, 800 | Headlines, set uppercase and tight |
| Numeral | Big Shoulders, 900 | The one huge number on a screen |
| Body | IBM Plex Sans | Sentences, labels, buttons |
| Figure | IBM Plex Mono | Money, times, ids, captions that quote data |

Labels are body face, sentence case, untracked. Monospace is only for figures.

## Scale

`text-hero` for the landing headline, `text-numeral` for the one big number on a page, `text-display` and `text-section` for headings, `text-lead` and `text-title` for the sentence under them.

## Components

| Component | File | Behaviour |
| --- | --- | --- |
| Button | `ui/button.tsx` | Outline by default; lime fill wipes up on hover. `solid` is the one primary action per screen. Disabled uses fill, ink and cursor, not opacity |
| Segmented | `ui/segmented.tsx` | A lime block slides under the active label |
| Range | `ui/range.tsx` | A ruler with tick marks and a square stop; the filled part is lime |
| Timeline | `ui/timeline.tsx` | One notch per step, tall and coloured by what happened; a marker slides along it |
| Strands | `strands.tsx` | The two ledgers. Matched strands draw in; the strand that just moved flows in orange |
| Pixel field | `pages/pixel-field.tsx` | One square per record; a wave sweeps across on every data change; hover enlarges one square |
| Chart | `pages/chart.tsx` | Lines draw in; a crosshair reads exact values; shaded gap marks the difference between two lines |
| Ticket | `.ticket` in `globals.css` | The inspector, with a coloured top edge and a notch on each side |
| Cursor ring | `motion/cursor.tsx` | Trails the pointer, swells over anything pressable; off on touch and for reduced motion |

## Motion

- Entrance: words rise out of a mask, blocks lift 28px and fade, 900ms on `--ease-out`, staggered 55 to 70ms.
- Scroll: the landing story is scrubbed by scroll position through eight frames; Lenis smooths the wheel.
- Counters count up once, on arrival.
- Hover: fills wipe from the bottom; nothing bounces.
- Reduced motion: smooth scrolling, the cursor ring, count-ups and strand loops are off. Content never depends on motion to be visible.

## Layout

One container, `--container` wide with `--gutter` sides, for every page. The landing uses no card grid: the hero is a headline against drawn ledgers, the proof is three figures stepping down a diagonal, and the exits are full-width rows.

## Checks

`node ~/.claude/skills/hallmark/scripts/sloplint.mjs src --genre atmospheric --url http://localhost:3000/ --render` reports no failures. Its four warnings are hover-only lime wipes, kept on purpose.
