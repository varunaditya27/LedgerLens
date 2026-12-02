"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_RULES, DEFAULT_SIM, candidates, candidatesNaive, reconcile, simulate } from "@/engine";
import { Button } from "@/components/ui/button";
import { LOOKALIKES, sweepPoint, type Point } from "@/lib/experiments";
import { pct } from "@/lib/format";
import { Chart, type Series } from "./chart";

const SIZES = [1000, 2000, 5000, 10000];
const tick = () => new Promise((r) => setTimeout(r, 0));
const time = (f: () => unknown) => {
  const t = performance.now();
  f();
  return performance.now() - t;
};

interface Scale {
  n: number;
  naive: number;
  indexed: number;
  matching: number;
}

export function Lab() {
  const [sweep, setSweep] = useState<Point[]>([]);
  const [scale, setScale] = useState<Scale[]>([]);
  const [running, setRunning] = useState(true);
  const token = useRef(0);

  const run = async () => {
    const me = ++token.current;
    setRunning(true);
    setSweep([]);
    setScale([]);
    await tick();
    const pts: Point[] = [];
    for (const x of LOOKALIKES) {
      pts.push(sweepPoint(x));
      await tick();
      if (token.current !== me) return;
    }
    const sc: Scale[] = [];
    for (const n of SIZES) {
      const d = simulate({ ...DEFAULT_SIM, n, noRefRate: 1, repeatRate: 0.25 });
      sc.push({
        n,
        naive: time(() => candidatesNaive(d.internal, d.external, DEFAULT_RULES)),
        indexed: time(() => candidates(d.internal, d.external, DEFAULT_RULES)),
        matching: reconcile(d.internal, d.external, DEFAULT_RULES, "maximum").ms.matching,
      });
      await tick();
      if (token.current !== me) return;
    }
    setSweep(pts);
    setScale(sc);
    setRunning(false);
  };

  useEffect(() => {
    // The experiments take about two seconds; starting them on arrival is the point of the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void run();
  }, []);

  const hardest = sweep[sweep.length - 1];
  const recall: Series[] = [
    { name: "Maximum", color: "var(--color-matched)", points: sweep.map((r) => [r.x, r.maximum]) },
    { name: "Greedy", color: "var(--color-lost)", points: sweep.map((r) => [r.x, r.greedy]) },
  ];
  const trust: Series[] = [
    { name: "Certain only", color: "var(--color-ink)", points: sweep.map((r) => [r.x, r.certain]) },
    { name: "All pairs", color: "var(--color-unsure)", points: sweep.map((r) => [r.x, r.precision]) },
  ];
  const cost: Series[] = [
    { name: "Every pair", color: "var(--color-lost)", points: scale.map((r) => [r.n, Math.max(r.naive, 0.1)]) },
    { name: "Matching", color: "var(--color-rerouted)", points: scale.map((r) => [r.n, Math.max(r.matching, 0.1)]) },
    { name: "Indexed", color: "var(--color-matched)", points: scale.map((r) => [r.n, Math.max(r.indexed, 0.1)]) },
  ];
  const headingCls = "max-w-[22ch] text-[length:var(--text-section)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]";

  return (
    <main className="pt-28">
      <section className="container flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="numeral text-[length:var(--text-numeral)] text-matched transition-opacity duration-[var(--dur-long)]" style={{ opacity: hardest ? 1 : 0.25 }} aria-live="polite">
            {hardest ? `+${((hardest.maximum - hardest.greedy) * 100).toFixed(1)}` : "+0.0"}
            <span className="text-muted" style={{ fontSize: "0.34em", marginLeft: "0.12em" }}>points</span>
          </p>
          <p className="mt-6 max-w-[46ch] text-[length:var(--text-title)] text-ink-2">
            {hardest
              ? `more true pairs found than greedy matching, when ${pct(hardest.x, 0)} of payments look alike. Averaged over three simulated days with every reference id removed, measured in this browser.`
              : "Running the experiments in your browser."}
          </p>
        </div>
        <Button variant="solid" onClick={run} disabled={running}>{running ? "Running" : "Run again"}</Button>
      </section>

      <section className="container mt-20">
        <h2 className={headingCls}>How many true pairs each method finds</h2>
        <div className="mt-8">
          <Chart series={recall} gap={["Maximum", "Greedy"]} xLabel="Share of payments that look alike" xFormat={(v) => pct(v, 0)} yFormat={(v) => pct(v, 0)} />
        </div>
      </section>

      <section className="container mt-[var(--section-gap-s)] grid gap-14 lg:grid-cols-[7fr_5fr] lg:gap-20">
        <div>
          <h2 className={headingCls}>How often a pair is right</h2>
          <div className="mt-8">
            <Chart series={trust} xLabel="Share of payments that look alike" xFormat={(v) => pct(v, 0)} yFormat={(v) => pct(v, 0)} w={760} h={380} />
          </div>
        </div>
        {hardest && (
          <dl className="grid content-center gap-12">
            <div>
              <dd className="numeral text-[clamp(5rem,9vw,9rem)]">{pct(Math.min(...sweep.map((r) => r.certain)), 1)}</dd>
              <dt className="mt-3 max-w-[26ch] text-ink-2">of the pairs marked certain were right, in the worst case</dt>
            </div>
            <div>
              <dd className="numeral text-[clamp(5rem,9vw,9rem)] text-unsure">{pct(hardest.flagged, 0)}</dd>
              <dt className="mt-3 max-w-[26ch] text-ink-2">of pairs handed to a person for a check, when {pct(hardest.x, 0)} of payments look alike</dt>
            </div>
          </dl>
        )}
      </section>

      <section className="container mt-[var(--section-gap-s)] lg:ml-auto lg:max-w-[calc(var(--container)*0.62)]">
        <h2 className={headingCls}>How long matching takes</h2>
        <div className="mt-8">
          <Chart series={cost} xLabel="Payments" xFormat={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} yFormat={(v) => `${v} ms`} logX logY w={800} h={400} />
        </div>
      </section>
    </main>
  );
}
