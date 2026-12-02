import { DEFAULT_RULES, DEFAULT_SIM, reconcile, score, simulate } from "@/engine";

export const LOOKALIKES = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
export const SEEDS = [1, 2, 3];

export interface Point {
  x: number;
  greedy: number;
  maximum: number;
  precision: number;
  certain: number;
  flagged: number;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** One difficulty setting, averaged over seeded days. Every reference lost, so matching has to do the work. */
export function sweepPoint(x: number, seeds = SEEDS, n = 2000): Point {
  const rows = seeds.map((seed) => {
    const d = simulate({ ...DEFAULT_SIM, seed, n, repeatRate: x, noRefRate: 1, missingRate: 0.02, orphanRate: 0.01, mismatchRate: 0 });
    return {
      g: score(reconcile(d.internal, d.external, DEFAULT_RULES, "greedy"), d.truth),
      m: score(reconcile(d.internal, d.external, DEFAULT_RULES, "maximum"), d.truth),
    };
  });
  return {
    x,
    greedy: mean(rows.map((r) => r.g.recall)),
    maximum: mean(rows.map((r) => r.m.recall)),
    precision: mean(rows.map((r) => r.m.precision)),
    certain: mean(rows.map((r) => r.m.confidentPrecision)),
    flagged: mean(rows.map((r) => r.m.flagged / r.m.predicted)),
  };
}

/** The three numbers the landing page leads with. Computed from the engine when the site is built. */
export function headline() {
  const sweep = LOOKALIKES.map((x) => sweepPoint(x));
  const hardest = sweep[sweep.length - 1];
  return {
    gain: (hardest.maximum - hardest.greedy) * 100,
    certainWorst: Math.min(...sweep.map((p) => p.certain)) * 100,
    flagged: hardest.flagged * 100,
    at: hardest.x,
  };
}
