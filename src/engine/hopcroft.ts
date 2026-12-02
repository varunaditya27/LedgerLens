import type { Matching } from "./matching";

const INF = 1 << 30;

/**
 * Hopcroft-Karp: find a whole layer of shortest augmenting paths per pass, so it needs O(sqrt(V)) passes
 * instead of one search per match. Used for very large files; Edmonds-Karp stays the version that can be
 * traced step by step. Iterative, so a long path cannot overflow the call stack.
 */
export function hopcroftKarp(adj: number[][], nRight: number): Matching {
  const n = adj.length;
  const matchL = new Int32Array(n).fill(-1);
  const matchR = new Int32Array(nRight).fill(-1);
  const dist = new Int32Array(n);
  const ptr = new Int32Array(n);
  const via = new Int32Array(n);
  const queue = new Int32Array(n);
  let size = 0;

  const layers = () => {
    let qh = 0;
    let qt = 0;
    for (let u = 0; u < n; u++) {
      if (matchL[u] === -1) {
        dist[u] = 0;
        queue[qt++] = u;
      } else dist[u] = INF;
    }
    let found = false;
    while (qh < qt) {
      const u = queue[qh++];
      for (const v of adj[u]) {
        const w = matchR[v];
        if (w === -1) found = true;
        else if (dist[w] === INF) {
          dist[w] = dist[u] + 1;
          queue[qt++] = w;
        }
      }
    }
    return found;
  };

  while (layers()) {
    ptr.fill(0);
    for (let root = 0; root < n; root++) {
      if (matchL[root] !== -1) continue;
      const stack = [root];
      while (stack.length) {
        const u = stack[stack.length - 1];
        if (ptr[u] < adj[u].length) {
          const v = adj[u][ptr[u]++];
          const w = matchR[v];
          if (w === -1) {
            let end = v;
            for (let k = stack.length - 1; k >= 0; k--) {
              const x = stack[k];
              const prev = k === stack.length - 1 ? end : via[x];
              matchL[x] = prev;
              matchR[prev] = x;
              end = prev;
            }
            size++;
            break;
          }
          if (dist[w] === dist[u] + 1) {
            via[u] = v;
            stack.push(w);
          }
        } else {
          dist[u] = INF;
          stack.pop();
        }
      }
    }
  }
  return { matchL, matchR, size };
}
