import {
  DEFAULT_RULES,
  applyAugmentation,
  candidates,
  greedyMatching,
  maxMatching,
  rng,
  type Augmentation,
  type Entry,
} from "@/engine";

export interface Case {
  name: string;
  left: Entry[];
  right: Entry[];
  adj: number[][];
}

export interface Frame {
  match: number[];
  fresh: [number, number][];
  dropped: [number, number][];
  size: number;
  caption: string;
}

const MIN = 60_000;
const entry = (id: string, amount: number, minute: number): Entry => ({
  id,
  amount,
  currency: "INR",
  at: Date.UTC(2026, 0, 15, 4, 30) + minute * MIN,
  merchant: "Nandi Tiffins",
  method: "UPI",
});

function build(name: string, left: Entry[], right: Entry[]): Case {
  return { name, left, right, adj: candidates(left, right, DEFAULT_RULES) };
}

export const pitchCase = () =>
  build(
    "Three payments",
    [entry("T1", 50000, 0), entry("T2", 50000, 2), entry("T3", 85000, 5)],
    [entry("S1", 50000, 3), entry("S2", 50000, 1), entry("S3", 85000, 6)],
  );

/** Six identical payments and six bank records in the bank's order; seeds are searched until greedy loses at least one. */
export function shuffleCase(seed: number): Case {
  for (let s = seed; ; s++) {
    const r = rng(s * 7919 + 13);
    const left = Array.from({ length: 6 }, (_, i) => entry(`T${i + 1}`, 50000, i * 0.9 + r() * 0.6));
    const bank = left.map((t) => ({ at: t.at + Math.floor(r() * DEFAULT_RULES.windowMs) }));
    for (let k = bank.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [bank[k], bank[j]] = [bank[j], bank[k]];
    }
    const right = bank.map((b, j) => ({ ...entry(`S${j + 1}`, 50000, 0), at: b.at }));
    const c = build("Six identical payments", left, right);
    if (maxMatching(c.adj, 6).size - greedyMatching(c.adj, 6).size >= 2) return c;
  }
}

const pairs = (match: number[]) => match.flatMap((v, u): [number, number][] => (v === -1 ? [] : [[u, v]]));

export function greedyFrames(c: Case): Frame[] {
  const match = new Array<number>(c.left.length).fill(-1);
  const taken = new Set<number>();
  const frames: Frame[] = [{ match: [...match], fresh: [], dropped: [], size: 0, caption: "Greedy gives each payment the first free record that fits." }];
  c.adj.forEach((list, u) => {
    const v = list.find((x) => !taken.has(x));
    if (v !== undefined) {
      match[u] = v;
      taken.add(v);
    }
    frames.push({
      match: [...match],
      fresh: v === undefined ? [] : [[u, v]],
      dropped: [],
      size: pairs(match).length,
      caption:
        v !== undefined
          ? `${c.left[u].id} takes ${c.right[v].id}.`
          : list.length
            ? `${c.left[u].id} fits records that are already taken, so it gets none.`
            : `${c.left[u].id} has no record that fits.`,
    });
  });
  return frames;
}

export function maximumFrames(c: Case): Frame[] {
  const steps: Augmentation[] = [];
  maxMatching(c.adj, c.right.length, (a) => steps.push(a));
  const matchL = new Int32Array(c.left.length).fill(-1);
  const matchR = new Int32Array(c.right.length).fill(-1);
  const frames: Frame[] = [
    { match: Array.from(matchL), fresh: [], dropped: [], size: 0, caption: "Maximum matching looks for a way to give every payment a record." },
  ];
  for (const a of steps) {
    applyAugmentation(matchL, matchR, a);
    const rerouted = a.left.length > 1;
    frames.push({
      match: Array.from(matchL),
      fresh: a.left.map((u, k) => [u, a.right[k]]),
      dropped: a.left.slice(1).map((u, k) => [u, a.right[k]]),
      size: frames[frames.length - 1].size + 1,
      caption: rerouted
        ? a.left.map((u, k) => `${c.left[u].id} ${k === 0 ? "takes" : "moves to"} ${c.right[a.right[k]].id}`).join(", and ") + "."
        : `${c.left[a.left[0]].id} takes ${c.right[a.right[0]].id}.`,
    });
  }
  return frames;
}
