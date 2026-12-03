import { rng } from "./rng";
import type { Entry } from "./types";

export interface SimConfig {
  seed: number;
  n: number;
  /** Share of payments the bank never reports. */
  missingRate: number;
  /** Share of true pairs whose shared reference id was lost on both sides. */
  noRefRate: number;
  /** Share of payments that copy the amount, merchant and method of a recent one, within the matching window. */
  repeatRate: number;
  /** Extra bank records with no internal payment, as a share of n. */
  orphanRate: number;
  /** Share of bank records whose amount was shaved by a fee. */
  mismatchRate: number;
  windowMs: number;
  /** Number of shops. By default one per 330 payments, never fewer than six, so a bigger day means a bigger platform. */
  shops?: number;
}

export const DEFAULT_SIM: SimConfig = {
  seed: 7,
  n: 2000,
  missingRate: 0.02,
  noRefRate: 0.5,
  repeatRate: 0.25,
  orphanRate: 0.01,
  mismatchRate: 0.01,
  windowMs: 180_000,
};

export interface Dataset {
  internal: Entry[];
  external: Entry[];
  /** truth[i] = index in `external` of the true record for internal i, or -1. Hidden from the matcher. */
  truth: number[];
}

const MERCHANTS = ["Nandi Tiffins", "Kaveri Pharmacy", "Metro Fuel", "Lotus Books", "Green Cab", "Udupi Grand"];
const METHODS = ["UPI", "UPI", "UPI", "CARD", "CARD", "WALLET"];
const COMMON = [9900, 19900, 25000, 50000, 100000];
const DAY_START = Date.UTC(2026, 0, 15, 3, 30);

export function simulate(c: SimConfig): Dataset {
  const r = rng(c.seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const merchants = Array.from({ length: c.shops ?? Math.max(MERCHANTS.length, Math.floor(c.n / 330)) }, (_, i) => MERCHANTS[i] ?? `Shop ${String(i + 1).padStart(3, "0")}`);

  const raw: Omit<Entry, "id" | "ref">[] = [];
  for (let k = 0; k < c.n; k++) {
    if (raw.length && r() < c.repeatRate) {
      const base = raw[raw.length - 1 - Math.floor(r() * Math.min(raw.length, 40))];
      raw.push({ ...base, at: base.at + Math.floor(r() * c.windowMs) });
    } else {
      const common = r() < 0.5;
      raw.push({
        amount: common ? pick(COMMON) : 5000 + Math.floor(r() * 4900) * 100 + (r() < 0.3 ? Math.floor(r() * 99) : 0),
        currency: "INR",
        at: DAY_START + Math.floor(r() * 12 * 3600_000),
        merchant: pick(merchants),
        method: pick(METHODS),
      });
    }
  }
  raw.sort((a, b) => a.at - b.at);

  const pad = (x: number, w: number) => String(x).padStart(w, "0");
  const internal: Entry[] = raw.map((e, i) => ({ ...e, id: `TX-${pad(i + 1, 5)}` }));

  const draft: { entry: Omit<Entry, "id">; from: number }[] = [];
  internal.forEach((a, i) => {
    if (r() < c.missingRate) return;
    const kept = r() >= c.noRefRate;
    if (kept) a.ref = `PX${pad(i + 1, 6)}`;
    const shaved = r() < c.mismatchRate;
    draft.push({
      from: i,
      entry: {
        ref: kept ? a.ref : undefined,
        amount: shaved ? Math.max(100, a.amount - Math.round(a.amount * 0.02)) : a.amount,
        currency: a.currency,
        at: a.at + Math.floor(r() * c.windowMs),
        merchant: a.merchant,
        method: a.method,
      },
    });
  });
  for (let k = 0; k < Math.round(c.n * c.orphanRate); k++) {
    const a = pick(internal);
    draft.push({
      from: -1,
      entry: { amount: a.amount, currency: a.currency, at: a.at + Math.floor(r() * c.windowMs), merchant: a.merchant, method: a.method },
    });
  }
  // Bank files follow the bank's own order, not payment time. Time-sorted files would let greedy look good.
  for (let k = draft.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1));
    [draft[k], draft[j]] = [draft[j], draft[k]];
  }

  const truth = new Array<number>(internal.length).fill(-1);
  const external: Entry[] = draft.map((d, j) => {
    if (d.from >= 0) truth[d.from] = j;
    return { ...d.entry, id: `ST-${pad(j + 1, 5)}` };
  });
  return { internal, external, truth };
}
