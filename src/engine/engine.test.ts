import { describe, expect, it } from "vitest";
import {
  DEFAULT_RULES,
  candidates,
  candidatesNaive,
  forcedPairs,
  greedyMatching,
  maxMatching,
  parseCsv,
  reconcile,
  score,
  simulate,
  toCsv,
  toMinor,
  type Entry,
} from "./index";
import { rng } from "./rng";

/** Every maximum matching of a tiny graph, by exhaustive search. */
function allMaximum(adj: number[][], nRight: number): number[][] {
  const all: number[][] = [];
  const used = new Array(nRight).fill(false);
  const cur: number[] = [];
  const go = (u: number) => {
    if (u === adj.length) return void all.push([...cur]);
    cur[u] = -1;
    go(u + 1);
    for (const v of adj[u]) {
      if (used[v]) continue;
      used[v] = true;
      cur[u] = v;
      go(u + 1);
      used[v] = false;
    }
    cur[u] = -1;
  };
  go(0);
  const best = Math.max(...all.map((m) => m.filter((v) => v !== -1).length));
  return all.filter((m) => m.filter((v) => v !== -1).length === best);
}

function randomGraph(seed: number) {
  const r = rng(seed);
  const nL = 1 + Math.floor(r() * 6);
  const nR = 1 + Math.floor(r() * 6);
  const adj = Array.from({ length: nL }, () =>
    Array.from({ length: nR }, (_, v) => v).filter(() => r() < 0.4),
  );
  return { adj, nR };
}

describe("matching", () => {
  it("greedy gets stuck where the maximum matching does not", () => {
    const adj = [[0, 1], [0], [2]];
    expect(greedyMatching(adj, 3).size).toBe(2);
    expect(maxMatching(adj, 3).size).toBe(3);
  });

  it("matches the exhaustive optimum on random graphs", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { adj, nR } = randomGraph(seed);
      const best = allMaximum(adj, nR)[0].filter((v) => v !== -1).length;
      const m = maxMatching(adj, nR);
      expect(m.size).toBe(best);
      m.matchL.forEach((v, u) => v !== -1 && expect(adj[u]).toContain(v));
      m.matchL.forEach((v, u) => v !== -1 && expect(m.matchR[v]).toBe(u));
    }
  });

  it("flags exactly the pairs that differ between maximum matchings", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { adj, nR } = randomGraph(seed);
      const m = maxMatching(adj, nR);
      const forced = forcedPairs(adj, nR, m);
      const everyTime = allMaximum(adj, nR);
      adj.forEach((_, u) => {
        const expected = m.matchL[u] !== -1 && everyTime.every((x) => x[u] === m.matchL[u]);
        expect(forced[u] === 1).toBe(expected);
      });
    }
  });
});

const e = (id: string, amount: number, minute: number, extra: Partial<Entry> = {}): Entry => ({
  id,
  amount,
  currency: "INR",
  at: minute * 60_000,
  merchant: "M",
  method: "UPI",
  ...extra,
});

describe("candidates", () => {
  it("indexed search equals comparing every pair", () => {
    const d = simulate({ ...{ seed: 3, n: 400, missingRate: 0.05, noRefRate: 1, repeatRate: 0.5, orphanRate: 0.05, mismatchRate: 0, windowMs: 180_000 } });
    expect(candidates(d.internal, d.external, DEFAULT_RULES)).toEqual(candidatesNaive(d.internal, d.external, DEFAULT_RULES));
  });
});

describe("reconcile", () => {
  it("the pitch example: T1 and T2 both want S1", () => {
    const internal = [e("T1", 50000, 0), e("T2", 50000, 2), e("T3", 85000, 5)];
    const external = [e("S1", 50000, 3), e("S2", 50000, 1), e("S3", 85000, 6)];
    expect(reconcile(internal, external, DEFAULT_RULES, "greedy").matched).toBe(2);
    const r = reconcile(internal, external, DEFAULT_RULES, "maximum");
    expect(r.matched).toBe(3);
    expect(r.internal.map((x) => x.partner)).toEqual([1, 0, 2]);
    expect(r.internal.every((x) => x.status === "forced")).toBe(true);
  });

  it("twins with no reference are ambiguous, not silently resolved", () => {
    const r = reconcile([e("A", 500, 0), e("B", 500, 0)], [e("X", 500, 1), e("Y", 500, 2)], DEFAULT_RULES);
    expect(r.counts.ambiguous).toBe(2);
  });

  it("references verify first; amount mismatch on a reference is a discrepancy", () => {
    const r = reconcile(
      [e("A", 500, 0, { ref: "r1" }), e("B", 700, 0, { ref: "r2" })],
      [e("X", 500, 1, { ref: "r1" }), e("Y", 650, 1, { ref: "r2" })],
      DEFAULT_RULES,
    );
    expect(r.internal.map((x) => x.status)).toEqual(["verified", "discrepancy"]);
  });

  it("separates missing, conflict and orphan", () => {
    const r = reconcile(
      [e("A", 500, 0), e("B", 500, 0), e("C", 999, 0)],
      [e("X", 500, 1), e("Z", 123, 40)],
      DEFAULT_RULES,
    );
    expect(r.internal.map((x) => x.status).sort()).toEqual(["ambiguous", "conflict", "missing"]);
    expect(r.counts.orphan).toBe(1);
  });

  it("pairs leftovers that differ only in amount", () => {
    const r = reconcile([e("A", 1000, 0)], [e("X", 980, 1)], DEFAULT_RULES);
    expect(r.internal[0].status).toBe("discrepancy");
  });

  it("beats greedy on a hard simulated day, against hidden truth", () => {
    const d = simulate({ seed: 11, n: 3000, missingRate: 0.02, noRefRate: 1, repeatRate: 0.5, orphanRate: 0.01, mismatchRate: 0, windowMs: 180_000 });
    const g = score(reconcile(d.internal, d.external, DEFAULT_RULES, "greedy"), d.truth);
    const m = score(reconcile(d.internal, d.external, DEFAULT_RULES, "maximum"), d.truth);
    expect(m.predicted).toBeGreaterThan(g.predicted);
    expect(m.recall).toBeGreaterThan(g.recall);
  });
});

describe("simulate and csv", () => {
  it("is repeatable and keeps truth consistent", () => {
    const cfg = { seed: 5, n: 300, missingRate: 0.1, noRefRate: 0.5, repeatRate: 0.2, orphanRate: 0.02, mismatchRate: 0, windowMs: 180_000 };
    const a = simulate(cfg);
    expect(simulate(cfg)).toEqual(a);
    a.truth.forEach((j, i) => j !== -1 && expect(a.external[j].merchant).toBe(a.internal[i].merchant));
  });

  it("round-trips CSV and never uses floats for money", () => {
    const d = simulate({ seed: 2, n: 50, missingRate: 0, noRefRate: 0.5, repeatRate: 0.2, orphanRate: 0, mismatchRate: 0, windowMs: 180_000 });
    expect(parseCsv(toCsv(d.internal))).toEqual(d.internal);
    expect(toMinor("500.7")).toBe(50070);
    expect(() => toMinor("5e2")).toThrow();
  });
});
