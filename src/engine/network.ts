import { FlowNetwork, maxFlow } from "./flow";

export interface NetFrame {
  /** Residual capacity of every arc. Arc 2k is forward, 2k+1 is its reverse. */
  cap: number[];
  /** Vertices of the augmenting path just used, source first. Empty before the first one. */
  path: number[];
}

export interface NetTrace {
  /** 0 is the source, then payments, then records, then the sink. */
  nLeft: number;
  nRight: number;
  arcs: [number, number][];
  frames: NetFrame[];
  size: number;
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
  for (let u = 0; u < nLeft; u++) add(S, 1 + u);
  adj.forEach((list, u) => list.forEach((v) => add(1 + u, 1 + nLeft + v)));
  for (let v = 0; v < nRight; v++) add(1 + nLeft + v, T);

  const frames: NetFrame[] = [{ cap: [...net.cap], path: [] }];
  const size = maxFlow(net, S, T, (path) => frames.push({ cap: [...net.cap], path }));
  return { nLeft, nRight, arcs, frames, size };
}
