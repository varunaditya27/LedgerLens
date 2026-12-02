import { forcedPairs } from "./ambiguity";
import { candidates } from "./candidates";
import { greedyMatching, maxMatching, type Matching } from "./matching";
import { hopcroftKarp } from "./hopcroft";
import type { Decision, Entry, Row, Rules, Status } from "./types";

export type Strategy = "maximum" | "greedy" | "reference";

export interface Result {
  strategy: Strategy;
  internal: Row[];
  external: Row[];
  counts: Record<Status, number>;
  /** Pairs reported as matched, whatever their status. */
  matched: number;
  ms: { candidates: number; matching: number; total: number };
}

const PAIRED: Status[] = ["confirmed", "verified", "forced", "ambiguous", "discrepancy"];
export const isPaired = (s: Status) => PAIRED.includes(s);

const blank = (n: number): Row[] =>
  Array.from({ length: n }, () => ({ status: "missing", partner: -1, candidates: [] }));

/**
 * Three passes:
 *  1. Shared reference ids pair up first, no graph needed.
 *  2. Rule-compatible pairs go through the chosen matcher.
 *  3. Leftovers that agree on everything but the amount are paired as discrepancies.
 * "reference" stops after pass 1; "greedy" swaps the matcher in pass 2 for first-come-first-served.
 */
export interface ReconcileOptions {
  /** Rulings a person has made. Confirmed pairs are fixed first; rejected pairs are removed from the graph. */
  decisions?: Decision[];
  /** Hopcroft-Karp finds the same maximum faster on very large files. Edmonds-Karp is the traceable default. */
  engine?: "flow" | "hk";
}

export function reconcile(
  internal: Entry[],
  external: Entry[],
  rules: Rules,
  strategy: Strategy = "maximum",
  opts: ReconcileOptions = {},
): Result {
  const t0 = performance.now();
  const L = blank(internal.length);
  const R = blank(external.length).map((r) => ({ ...r, status: "orphan" as Status }));

  const refs = new Map<string, number>();
  const dup = new Set<string>();
  external.forEach((e, j) => {
    if (!e.ref) return;
    if (refs.has(e.ref)) dup.add(e.ref);
    else refs.set(e.ref, j);
  });
  internal.forEach((a, i) => {
    const j = a.ref && !dup.has(a.ref) ? refs.get(a.ref) : undefined;
    if (j === undefined || R[j].partner !== -1) return;
    const b = external[j];
    const status: Status = a.amount === b.amount && a.currency === b.currency ? "verified" : "discrepancy";
    L[i] = { status, partner: j, candidates: [j] };
    R[j] = { status, partner: i, candidates: [i] };
  });

  const at = new Map(internal.map((e, i) => [e.id, i]));
  const bt = new Map(external.map((e, j) => [e.id, j]));
  const rejected = new Set<string>();
  for (const d of opts.decisions ?? []) {
    const i = at.get(d.payment);
    const j = bt.get(d.record);
    if (i === undefined || j === undefined) continue;
    if (d.verdict === "reject") rejected.add(`${i}:${j}`);
    else if (L[i].partner === -1 && R[j].partner === -1) {
      L[i] = { status: "confirmed", partner: j, candidates: [j] };
      R[j] = { status: "confirmed", partner: i, candidates: [i] };
    }
  }

  let candMs = 0;
  let matchMs = 0;
  if (strategy !== "reference") {
    const li = internal.map((_, i) => i).filter((i) => L[i].partner === -1);
    const ri = external.map((_, j) => j).filter((j) => R[j].partner === -1);
    const ls = li.map((i) => internal[i]);
    const rs = ri.map((j) => external[j]);

    let t = performance.now();
    const adj = candidates(ls, rs, rules).map((c, a) => c.filter((x) => !rejected.has(`${li[a]}:${ri[x]}`)));
    candMs = performance.now() - t;

    t = performance.now();
    const m: Matching = strategy === "greedy" ? greedyMatching(adj, rs.length) : opts.engine === "hk" ? hopcroftKarp(adj, rs.length) : maxMatching(adj, rs.length);
    const forced = strategy === "greedy" ? null : forcedPairs(adj, rs.length, m);
    matchMs = performance.now() - t;

    adj.forEach((c, a) => {
      const i = li[a];
      const cand = c.map((x) => ri[x]);
      const v = m.matchL[a];
      if (v === -1) {
        L[i] = { status: cand.length ? "conflict" : "missing", partner: -1, candidates: cand };
        return;
      }
      const status: Status = forced === null || forced[a] ? "forced" : "ambiguous";
      L[i] = { status, partner: ri[v], candidates: cand };
      R[ri[v]] = { status, partner: i, candidates: [] };
    });
    adj.forEach((c, a) => c.forEach((x) => R[ri[x]].candidates.push(li[a])));

    // Pass 3 only follows the maximum matcher: it is the one claiming to have found everything it can.
    if (strategy === "maximum") {
      const lm = li.filter((i) => L[i].partner === -1 && L[i].status === "missing");
      const rm = ri.filter((j) => R[j].partner === -1);
      const loose = candidates(lm.map((i) => internal[i]), rm.map((j) => external[j]), rules, { ignoreAmount: true }).map((c, a) => c.filter((x) => !rejected.has(`${lm[a]}:${rm[x]}`)));
      const m2 = maxMatching(loose, rm.length);
      loose.forEach((_, a) => {
        const v = m2.matchL[a];
        if (v === -1) return;
        L[lm[a]] = { status: "discrepancy", partner: rm[v], candidates: loose[a].map((x) => rm[x]) };
        R[rm[v]] = { status: "discrepancy", partner: lm[a], candidates: [lm[a]] };
      });
    }
  }

  const counts = Object.fromEntries(
    ["confirmed", "verified", "forced", "ambiguous", "discrepancy", "conflict", "missing", "orphan"].map((s) => [s, 0]),
  ) as Record<Status, number>;
  let matched = 0;
  for (const r of L) {
    counts[r.status]++;
    if (isPaired(r.status)) matched++;
  }
  for (const r of R) if (r.status === "orphan") counts.orphan++;

  return {
    strategy,
    internal: L,
    external: R,
    counts,
    matched,
    ms: { candidates: candMs, matching: matchMs, total: performance.now() - t0 },
  };
}
