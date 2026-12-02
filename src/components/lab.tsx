"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_RULES, DEFAULT_SIM, candidates, candidatesNaive, reconcile, score, simulate } from "@/engine";
import { pct } from "@/lib/format";
import { LineChart, type Series } from "./line-chart";

const LOOKALIKES = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
const SIZES = [1000, 2000, 5000, 10000];
const SEEDS = [1, 2, 3];
const tick = () => new Promise((r) => setTimeout(r, 0));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

interface Sweep {
  x: number;
  greedy: number;
  maximum: number;
  precision: number;
  certain: number;
  flagged: number;
}
interface Scale {
  n: number;
  naive: number;
  indexed: number;
  matching: number;
}

const time = <T,>(f: () => T) => {
  const t = performance.now();
  f();
  return performance.now() - t;
};

export function Lab() {
  const [sweep, setSweep] = useState<Sweep[]>([]);
  const [scale, setScale] = useState<Scale[]>([]);
  const [running, setRunning] = useState(false);
  const token = useRef(0);

  const run = async () => {
    const me = ++token.current;
    const live = () => token.current === me;
    setRunning(true);
    setSweep([]);
    setScale([]);
    for (const x of LOOKALIKES) {
      const rows = SEEDS.map((seed) => {
        const d = simulate({ ...DEFAULT_SIM, seed, n: 2000, repeatRate: x, noRefRate: 1, missingRate: 0.02, orphanRate: 0.01, mismatchRate: 0 });
        return {
          g: score(reconcile(d.internal, d.external, DEFAULT_RULES, "greedy"), d.truth),
          m: score(reconcile(d.internal, d.external, DEFAULT_RULES, "maximum"), d.truth),
        };
      });
      if (!live()) return;
      setSweep((s) => [
        ...s,
        {
          x,
          greedy: mean(rows.map((r) => r.g.recall)),
          maximum: mean(rows.map((r) => r.m.recall)),
          precision: mean(rows.map((r) => r.m.precision)),
          certain: mean(rows.map((r) => r.m.confidentPrecision)),
          flagged: mean(rows.map((r) => r.m.flagged / r.m.predicted)),
        },
      ]);
      await tick();
    }
    for (const n of SIZES) {
      const d = simulate({ ...DEFAULT_SIM, n, noRefRate: 1, repeatRate: 0.25 });
      const naive = time(() => candidatesNaive(d.internal, d.external, DEFAULT_RULES));
      const indexed = time(() => candidates(d.internal, d.external, DEFAULT_RULES));
      const matching = reconcile(d.internal, d.external, DEFAULT_RULES, "maximum").ms.matching;
      if (!live()) return;
      setScale((s) => [...s, { n, naive, indexed, matching }]);
      await tick();
    }
    if (live()) setRunning(false);
  };

  useEffect(() => {
    // The experiments take about two seconds; starting them on arrival is the point of the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void run();
  }, []);

  const recall: Series[] = [
    { name: "Maximum", color: "var(--color-lime)", points: sweep.map((r) => [r.x, r.maximum]) },
    { name: "Greedy", color: "var(--color-alarm)", points: sweep.map((r) => [r.x, r.greedy]) },
  ];
  const trust: Series[] = [
    { name: "Certain only", color: "var(--color-paper)", points: sweep.map((r) => [r.x, r.certain]) },
    { name: "All pairs", color: "var(--color-violet)", points: sweep.map((r) => [r.x, r.precision]) },
  ];
  const cost: Series[] = [
    { name: "Compare all", color: "var(--color-alarm)", points: scale.map((r) => [r.n, Math.max(r.naive, 0.1)]) },
    { name: "Indexed", color: "var(--color-lime)", points: scale.map((r) => [r.n, Math.max(r.indexed, 0.1)]) },
    { name: "Matching", color: "var(--color-flame)", points: scale.map((r) => [r.n, Math.max(r.matching, 0.1)]) },
  ];
  const hardest = sweep[sweep.length - 1];
  const gain = hardest ? hardest.maximum - hardest.greedy : 0;

  return (
    <main className="px-5 pb-16 sm:px-8">
      <section className="grid items-end gap-6 pt-4 lg:grid-cols-[1fr_auto]">
        <div className="num" style={{ fontSize: "clamp(6rem, 14vw, 14rem)", color: "var(--color-lime)" }} aria-live="polite">
          {hardest ? `+${(gain * 100).toFixed(1)}` : "…"}
          <span className="text-dim" style={{ fontSize: "0.34em", marginLeft: "0.12em" }}>
            points
          </span>
        </div>
        <button className="btn btn-solid mono" onClick={run} disabled={running}>
          {running ? "Running" : "Run again"}
        </button>
      </section>
      <p className="mono mt-6 text-sm text-dim">
        {hardest ? `More true pairs found than greedy, at ${pct(hardest.x, 0)} lookalike payments. 2,000 payments, every reference lost, average of ${SEEDS.length} days, measured in this browser.` : "Measuring in this browser"}
      </p>

      <section className="mt-12 grid gap-x-10 gap-y-14 lg:grid-cols-2">
        <figure>
          <figcaption className="mono mb-3 text-sm">True pairs found</figcaption>
          <LineChart series={recall} xLabel="Lookalike payments" yLabel="True pairs found" xFormat={(v) => pct(v, 0)} yFormat={(v) => pct(v, 0)} />
        </figure>
        <figure>
          <figcaption className="mono mb-3 text-sm">Pairs that are right</figcaption>
          <LineChart series={trust} xLabel="Lookalike payments" yLabel="Pairs that are right" xFormat={(v) => pct(v, 0)} yFormat={(v) => pct(v, 0)} />
        </figure>
        <figure>
          <figcaption className="mono mb-3 text-sm">Time to find candidate pairs, and to match them</figcaption>
          <LineChart
            series={cost}
            xLabel="Payments"
            yLabel="Milliseconds"
            xFormat={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))}
            yFormat={(v) => (v >= 1 ? `${v} ms` : `${v} ms`)}
            logX
            logY
          />
        </figure>
        {hardest && (
          <dl className="grid content-center gap-10">
            <div>
              <dt className="mono text-sm text-dim">Lowest accuracy among certain pairs, any difficulty</dt>
              <dd className="num mt-3 text-7xl" style={{ color: "var(--color-paper)" }}>{pct(Math.min(...sweep.map((r) => r.certain)), 1)}</dd>
            </div>
            <div>
              <dt className="mono text-sm text-dim">Pairs sent to a person at {pct(hardest.x, 0)} lookalikes</dt>
              <dd className="num mt-3 text-7xl" style={{ color: "var(--color-violet)" }}>{pct(hardest.flagged, 0)}</dd>
            </div>
          </dl>
        )}
      </section>
    </main>
  );
}
