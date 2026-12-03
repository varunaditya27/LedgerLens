import { FlowNetwork, maxFlow } from "./flow";

export interface NetFrame {
  /** Residual capacity of every arc. Arc 2k is forward, 2k+1 is its reverse. */
  cap: number[];
  /** Vertices of the augmenting path just used, source first. Empty before the first one. */
  path: number[];
  /** Vertices the search that found this path discovered, in order. Empty before the first one. */
  search: number[];
}

export interface NetTrace {
  /** 0 is the source, then payments, then records, then the sink. */
  nLeft: number;
  nRight: number;
  arcs: [number, number][];
  frames: NetFrame[];
  size: number;
  /** What the final search discovered before it gave up, so the sink is not in it. */
  endSearch: number[];
}

/** Runs Ford-Fulkerson on the whole network at once and records the residual graph after every augmenting path. */
export function networkTrace(adj: number[][], nRight: number): NetTrace {
  const nLeft = adj.length;
  const S = 0;
  const T = nLeft + nRight + 1;
  const net = new FlowNetwork(T + 1);
  const arcs: [number, number][] = [];
  const add = (u: number, v: number) => {
    net.addEdge(u, v, 1);
    arcs.push([u, v]);
  };
  // The search reads each vertex's newest arc first, so arcs go in last-first to make it meet payments in file order.
  for (let u = nLeft - 1; u >= 0; u--) add(S, 1 + u);
  for (let u = nLeft - 1; u >= 0; u--) for (let k = adj[u].length - 1; k >= 0; k--) add(1 + u, 1 + nLeft + adj[u][k]);
  for (let v = nRight - 1; v >= 0; v--) add(1 + nLeft + v, T);

  const frames: NetFrame[] = [{ cap: [...net.cap], path: [], search: [] }];
  let latest: number[] = [];
  const size = maxFlow(net, S, T, (path) => frames.push({ cap: [...net.cap], path, search: latest }), (found) => (latest = found));
  return { nLeft, nRight, arcs, frames, size, endSearch: latest };
}
