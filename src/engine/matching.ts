import { FlowNetwork, maxFlow } from "./flow";

export interface Matching {
  /** matchL[i] = right vertex matched to left i, or -1. */
  matchL: Int32Array;
  matchR: Int32Array;
  size: number;
}

/** One augmenting path: alternating left/right vertices in global indices, starting at a left vertex. */
export interface Augmentation {
  left: number[];
  right: number[];
}

/**
 * Maximum bipartite matching through a unit-capacity flow network:
 * source -> every left, left -> right for each candidate pair, every right -> sink.
 * The graph is split into connected components first; each is solved on its own network,
 * so the cost depends on the size of the largest tangle rather than on the whole file.
 */
export function maxMatching(
  adj: number[][],
  nRight: number,
  onAugment?: (a: Augmentation) => void,
): Matching {
  const nLeft = adj.length;
  const parent = Array.from({ length: nLeft + nRight }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  adj.forEach((list, u) => list.forEach((v) => (parent[find(u)] = find(nLeft + v))));

  const groupsL = new Map<number, number[]>();
  const groupsR = new Map<number, number[]>();
  for (let u = 0; u < nLeft; u++) {
    if (!adj[u].length) continue;
    const r = find(u);
    (groupsL.get(r) ?? groupsL.set(r, []).get(r)!).push(u);
  }
  const hasEdge = new Uint8Array(nRight);
  adj.forEach((l) => l.forEach((v) => (hasEdge[v] = 1)));
  for (let v = 0; v < nRight; v++) {
    if (!hasEdge[v]) continue;
    const r = find(nLeft + v);
    (groupsR.get(r) ?? groupsR.set(r, []).get(r)!).push(v);
  }

  const matchL = new Int32Array(nLeft).fill(-1);
  const matchR = new Int32Array(nRight).fill(-1);
  let size = 0;

  for (const [root, lefts] of groupsL) {
    const rights = groupsR.get(root)!;
    const localR = new Map(rights.map((v, k) => [v, k]));
    const S = 0;
    const T = 1 + lefts.length + rights.length;
    const net = new FlowNetwork(T + 1);
    lefts.forEach((u, a) => {
      net.addEdge(S, 1 + a, 1);
      for (const v of adj[u]) net.addEdge(1 + a, 1 + lefts.length + localR.get(v)!, 1);
    });
    rights.forEach((_, b) => net.addEdge(1 + lefts.length + b, T, 1));

    size += maxFlow(
      net,
      S,
      T,
      onAugment &&
        ((path) => {
          const left: number[] = [];
          const right: number[] = [];
          for (const x of path.slice(1, -1)) {
            if (x <= lefts.length) left.push(lefts[x - 1]);
            else right.push(rights[x - 1 - lefts.length]);
          }
          onAugment({ left, right });
        }),
    );

    lefts.forEach((u, a) => {
      for (let e = net.head[1 + a]; e !== -1; e = net.next[e]) {
        const to = net.to[e];
        if (to > lefts.length && to < T && e % 2 === 0 && net.cap[e] === 0) {
          const v = rights[to - 1 - lefts.length];
          matchL[u] = v;
          matchR[v] = u;
        }
      }
    });
  }
  return { matchL, matchR, size };
}

/** Apply one augmentation to a matching: every left vertex takes the right vertex that follows it on the path. */
export function applyAugmentation(matchL: Int32Array, matchR: Int32Array, a: Augmentation): void {
  a.left.forEach((u, k) => {
    const v = a.right[k];
    matchL[u] = v;
    matchR[v] = u;
  });
}

/** First-come-first-served baseline: each left vertex takes its first free candidate. */
export function greedyMatching(adj: number[][], nRight: number): Matching {
  const matchL = new Int32Array(adj.length).fill(-1);
  const matchR = new Int32Array(nRight).fill(-1);
  let size = 0;
  adj.forEach((list, u) => {
    const v = list.find((x) => matchR[x] === -1);
    if (v !== undefined) {
      matchL[u] = v;
      matchR[v] = u;
      size++;
    }
  });
  return { matchL, matchR, size };
}
