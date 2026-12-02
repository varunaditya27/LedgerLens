import type { Matching } from "./matching";

/**
 * For a maximum matching M, decide which matched pairs appear in EVERY maximum matching.
 * A matched pair (u,v) can be swapped out without losing size exactly when one of these holds:
 *  1. v is reachable from a free left vertex by an alternating path,
 *  2. u is reachable from a free right vertex by an alternating path,
 *  3. u lies on an alternating cycle.
 * Everything else is forced. Linear in the number of candidate pairs.
 */
export function forcedPairs(adj: number[][], nRight: number, m: Matching): Uint8Array {
  const nLeft = adj.length;
  const radj: number[][] = Array.from({ length: nRight }, () => []);
  adj.forEach((l, u) => l.forEach((v) => radj[v].push(u)));

  const swappable = new Uint8Array(nLeft);

  const seenR = new Uint8Array(nRight);
  const stackL: number[] = [];
  for (let u = 0; u < nLeft; u++) if (m.matchL[u] === -1) stackL.push(u);
  while (stackL.length) {
    const u = stackL.pop()!;
    for (const v of adj[u]) {
      if (v === m.matchL[u] || seenR[v]) continue;
      seenR[v] = 1;
      const w = m.matchR[v];
      if (w !== -1) {
        swappable[w] = 1;
        stackL.push(w);
      }
    }
  }

  const seenL = new Uint8Array(nLeft);
  const stackR: number[] = [];
  for (let v = 0; v < nRight; v++) if (m.matchR[v] === -1) stackR.push(v);
  while (stackR.length) {
    const v = stackR.pop()!;
    for (const u of radj[v]) {
      if (u === m.matchR[v] || seenL[u]) continue;
      seenL[u] = 1;
      swappable[u] = 1;
      const w = m.matchL[u];
      if (w !== -1) stackR.push(w);
    }
  }

  // Alternating cycles: strongly connected components of u -> matchR[v] over unmatched pairs (u,v).
  const out = (u: number) => adj[u].filter((v) => v !== m.matchL[u] && m.matchR[v] !== -1).map((v) => m.matchR[v]);
  const index = new Int32Array(nLeft).fill(-1);
  const low = new Int32Array(nLeft);
  const onStack = new Uint8Array(nLeft);
  const tarjan: number[] = [];
  let counter = 0;
  for (let root = 0; root < nLeft; root++) {
    if (index[root] !== -1 || m.matchL[root] === -1) continue;
    const frames: { u: number; nbrs: number[]; i: number }[] = [];
    const open = (u: number) => {
      index[u] = low[u] = counter++;
      tarjan.push(u);
      onStack[u] = 1;
      frames.push({ u, nbrs: out(u), i: 0 });
    };
    open(root);
    while (frames.length) {
      const f = frames[frames.length - 1];
      if (f.i < f.nbrs.length) {
        const w = f.nbrs[f.i++];
        if (index[w] === -1) open(w);
        else if (onStack[w]) low[f.u] = Math.min(low[f.u], index[w]);
      } else {
        frames.pop();
        if (frames.length) {
          const p = frames[frames.length - 1].u;
          low[p] = Math.min(low[p], low[f.u]);
        }
        if (low[f.u] === index[f.u]) {
          const comp: number[] = [];
          let w: number;
          do {
            w = tarjan.pop()!;
            onStack[w] = 0;
            comp.push(w);
          } while (w !== f.u);
          if (comp.length > 1) for (const x of comp) swappable[x] = 1;
        }
      }
    }
  }

  const forced = new Uint8Array(nLeft);
  for (let u = 0; u < nLeft; u++) forced[u] = m.matchL[u] !== -1 && !swappable[u] ? 1 : 0;
  return forced;
}
