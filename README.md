<p align="center"><img src="assets/brand/banner.png" alt="LedgerLens: match every payment to its bank record. Two columns of records with one pair of strands swapping places." width="100%"></p>

<div align="center">

# LedgerLens

Match every payment to its bank record, and see exactly where the simple method loses money.

![CI](https://github.com/varunaditya27/LedgerLens/actions/workflows/ci.yml/badge.svg) ![status: working demo](https://img.shields.io/badge/status-working%20demo-c8f23d?labelColor=0b100f) ![licence: MIT](https://img.shields.io/badge/licence-MIT-e8efe9?labelColor=0b100f)

</div>

## Why

A shop's payment records and the bank's records describe the same money, in two files with no shared id. Matching them by taking the first record that fits goes wrong as soon as two payments look alike: the first one steals the record the second one needed, and a perfectly good payment is reported as lost.

LedgerLens treats the whole file as one puzzle. It finds the largest set of one-to-one matches by repeatedly rerouting earlier choices, then says which of its answers are certain and which a person must confirm.

## Principles

- The algorithm is written from scratch and tested against exhaustive search. No matching library.
- A person has the last word: confirm or reject any match and the rest re-solves around it. On a laptop the whole review runs from the keyboard: J and K move, C confirms, X rejects, Ctrl+K jumps to any page.
- Money is whole paise, never a float.
- A maximum number of matches is not the same as correct matches, so ambiguous pairs are flagged, not hidden.
- Every number comes from the engine, computed live in the browser or when the site is built. Nothing is typed in by hand.

## Architecture

<p align="center"><img src="docs/diagrams/pipeline.svg" alt="Pipeline from two CSV files through shared references, candidate pairs, a flow network, augmenting paths and an ambiguity check to a verdict per record" width="100%"></p>

- `src/engine`: flow network, Edmonds-Karp, Hopcroft-Karp, matching, ambiguity detection, review decisions, file importer, simulator, metrics. No UI imports.
- `src/components`, `src/app`: a scroll-driven landing page and the working pages. How it works replays the algorithm as matches or as the real flow network, with every search written out in words. The workbench reconciles a day of payments or your own two files. Experiments runs the tests live. Presenter mode is a scripted three and a half minute walkthrough. The report is the full write-up.

## Run it

```
pnpm install
pnpm dev
pnpm test        # engine and component tests
pnpm build && pnpm test:e2e   # real browsers: Chromium, Firefox, a phone; WebKit in CI
```

## Status

Everything above works. Matching is one-to-one only; batched payouts, refunds and fees are out of scope. The evidence is simulated, because real bank data is private; the workbench takes your own files so you can test on real ones.

## Documentation

- [Report](docs/report.md), also at `/report` in the app: the problem in plain words, the algorithm and its proof, the experiments, the limits.
- Project report, formatted for submission: [PDF](reports/LedgerLens_Report.pdf) and [Word](reports/LedgerLens_Report.docx).
- [Demonstration video](demo/LedgerLens_Demo.mp4), about three minutes, with [captions](demo/LedgerLens_Demo.srt).
- [Design system](docs/design-system.md): tokens, type, components, every state, and motion rules.
- [Glossary](docs/glossary.md): every term used, defined once.
- [Brand palette](assets/brand/palette.md): what each colour means.

## Contributing

Open an issue before a large change. Run `pnpm test` and `pnpm lint` first.

## Licence

[MIT](LICENSE)

<p align="center"><img src="assets/brand/mark.svg" alt="LedgerLens mark" width="40"><br>Match every payment to its bank record.</p>
