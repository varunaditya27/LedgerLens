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

import { applyMapping, guessMapping, hopcroftKarp, networkTrace, parseAmount, parseTime, readTable } from "./index";

describe("decisions", () => {
  const twins = () => [[e("A", 500, 0), e("B", 500, 0)], [e("X", 500, 1), e("Y", 500, 2)]] as const;

  it("a confirmed pair is fixed and the rest work around it", () => {
    const [i, x] = twins();
    const r = reconcile([...i], [...x], DEFAULT_RULES, "maximum", { decisions: [{ payment: "A", record: "Y", verdict: "confirm" }] });
    expect(r.internal[0]).toMatchObject({ status: "confirmed", partner: 1 });
    expect(r.internal[1]).toMatchObject({ status: "forced", partner: 0 });
  });

  it("a rejected pair is never used", () => {
    const [i, x] = twins();
    const r = reconcile([...i], [...x], DEFAULT_RULES, "maximum", { decisions: [{ payment: "A", record: "X", verdict: "reject" }] });
    expect(r.internal[0].partner).toBe(1);
    expect(r.internal[1].partner).toBe(0);
    expect(r.counts.ambiguous).toBe(0);
  });

  it("ignores decisions about records that are not in the files", () => {
    const [i, x] = twins();
    const r = reconcile([...i], [...x], DEFAULT_RULES, "maximum", { decisions: [{ payment: "nope", record: "X", verdict: "confirm" }] });
    expect(r.counts.ambiguous).toBe(2);
  });
});

describe("tolerance", () => {
  it("lets amounts differ by up to the tolerance, and no more", () => {
    const rules = { ...DEFAULT_RULES, toleranceMinor: 200 };
    expect(reconcile([e("A", 1000, 0)], [e("X", 900, 1)], rules).internal[0].status).toBe("forced");
    expect(reconcile([e("A", 1000, 0)], [e("X", 700, 1)], rules).internal[0].status).not.toBe("forced");
  });

  it("indexed search still equals comparing every pair with a tolerance", () => {
    const d = simulate({ seed: 4, n: 300, missingRate: 0.05, noRefRate: 1, repeatRate: 0.4, orphanRate: 0.05, mismatchRate: 0.3, windowMs: 180_000 });
    const rules = { ...DEFAULT_RULES, toleranceMinor: 5000 };
    expect(candidates(d.internal, d.external, rules)).toEqual(candidatesNaive(d.internal, d.external, rules));
  });
});

describe("scale", () => {
  it("Hopcroft-Karp finds the same maximum size as Edmonds-Karp", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { adj, nR } = randomGraph(seed);
      expect(hopcroftKarp(adj, nR).size).toBe(maxMatching(adj, nR).size);
    }
    const d = simulate({ seed: 9, n: 3000, missingRate: 0.02, noRefRate: 1, repeatRate: 0.7, orphanRate: 0.01, mismatchRate: 0, windowMs: 180_000 });
    const adj = candidates(d.internal, d.external, DEFAULT_RULES);
    expect(hopcroftKarp(adj, d.external.length).size).toBe(maxMatching(adj, d.external.length).size);
  });

  it("the network trace ends at the same flow and has one frame per augmenting path", () => {
    const adj = [[0, 1], [0], [2]];
    const t = networkTrace(adj, 3);
    expect(t.size).toBe(3);
    expect(t.frames).toHaveLength(4);
  });

  it("meets payments in file order, so the last path steps back through a record to reroute T1", () => {
    const t = networkTrace([[0, 1], [0], [2]], 3);
    // Vertices: 0 source, 1-3 payments T1-T3, 4-6 records S1-S3, 7 sink.
    expect(t.frames.map((f) => f.path)).toEqual([[], [0, 1, 4, 7], [0, 3, 6, 7], [0, 2, 4, 1, 5, 7]]);
  });
});

describe("search trace", () => {
  it("records what each search looked at, in order, and why the last one stopped", () => {
    const t = networkTrace([[0, 1], [0], [2]], 3);
    // Vertices: 0 source, 1-3 payments, 4-6 records, 7 sink.
    expect(t.frames[0].search).toEqual([]);
    for (const f of t.frames.slice(1)) {
      expect(f.search[0]).toBe(0);
      expect(f.search.at(-1)).toBe(7);
    }
    expect(t.frames[3].search).toEqual([0, 2, 4, 1, 5, 7]);
    expect(t.endSearch).not.toContain(7);
  });
});

describe("importing real exports", () => {
  it("guesses columns from common bank header names", () => {
    const m = guessMapping(["Txn ID", "UTR", "Txn Amount", "Value Date", "Narration", "Mode"]);
    expect(m).toMatchObject({ id: 0, ref: 1, amount: 2, at: 3, merchant: 4, method: 5 });
  });

  it("reads rupee formats and both date styles, and treats a bare time as India time", () => {
    expect(parseAmount("₹1,234.5")).toBe(123450);
    expect(parseAmount("-500")).toBe(50000);
    expect(() => parseAmount("five")).toThrow();
    expect(parseTime("15/01/2026 09:30")).toBe(Date.parse("2026-01-15T09:30:00+05:30"));
    expect(parseTime("2026-01-15 09:30:05")).toBe(Date.parse("2026-01-15T09:30:05+05:30"));
    expect(parseTime("2026-01-15T04:00:00Z")).toBe(Date.parse("2026-01-15T04:00:00Z"));
  });

  it("reports unreadable rows without dropping the good ones", () => {
    const t = readTable("id,amount,at\nA,500,2026-01-15 10:00\nB,oops,2026-01-15 10:01\nC,700,2026-01-15 10:02");
    const { entries, errors } = applyMapping(t, guessMapping(t.headers), "P");
    expect(entries.map((x) => x.id)).toEqual(["A", "C"]);
    expect(errors[0]).toMatch(/row 3/);
  });

  it("rejects a file with no records", () => {
    expect(() => readTable("id,amount,at")).toThrow(/at least one record/);
  });
});
