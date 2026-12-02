import type { Entry, Rules } from "./types";

export interface CandidateOptions {
  /** Used by the second pass that hunts for amount discrepancies. */
  ignoreAmount?: boolean;
}

function fits(a: Entry, b: Entry, rules: Rules, o: CandidateOptions): boolean {
  const delay = b.at - a.at;
  return (
    (o.ignoreAmount || a.amount === b.amount) &&
    a.currency === b.currency &&
    a.merchant === b.merchant &&
    a.method === b.method &&
    delay >= 0 &&
    delay <= rules.windowMs
  );
}

/** Compare every pair: O(n*m). Kept as the baseline for the benchmark and as a test oracle. */
export function candidatesNaive(
  left: Entry[],
  right: Entry[],
  rules: Rules,
  o: CandidateOptions = {},
): number[][] {
  return left.map((a) => {
    const out: number[] = [];
    right.forEach((b, j) => fits(a, b, rules, o) && out.push(j));
    return out;
  });
}

const key = (e: Entry, o: CandidateOptions) =>
  `${o.ignoreAmount ? "" : e.amount}|${e.currency}|${e.merchant}|${e.method}`;

/**
 * Bucket the right side by (amount, currency, merchant, method), sort each bucket by time,
 * then binary-search the time window. Cost is roughly O((n+m) log m + k).
 * Each list is returned in ascending right-side index, i.e. file order.
 */
export function candidates(
  left: Entry[],
  right: Entry[],
  rules: Rules,
  o: CandidateOptions = {},
): number[][] {
  const buckets = new Map<string, number[]>();
  right.forEach((b, j) => {
    const k = key(b, o);
    const list = buckets.get(k);
    if (list) list.push(j);
    else buckets.set(k, [j]);
  });
  for (const list of buckets.values()) list.sort((x, y) => right[x].at - right[y].at);

  return left.map((a) => {
    const list = buckets.get(key(a, o));
    if (!list) return [];
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (right[list[mid]].at < a.at) lo = mid + 1;
      else hi = mid;
    }
    const out: number[] = [];
    for (let p = lo; p < list.length && right[list[p]].at - a.at <= rules.windowMs; p++) {
      out.push(list[p]);
    }
    return out.sort((x, y) => x - y);
  });
}
