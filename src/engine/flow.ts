/** Flow network stored as paired arcs: arc e and arc e^1 are each other's reverse. */
export class FlowNetwork {
  readonly head: number[];
  readonly to: number[] = [];
  readonly cap: number[] = [];
  readonly next: number[] = [];

  constructor(readonly size: number) {
    this.head = new Array<number>(size).fill(-1);
  }

  addEdge(u: number, v: number, capacity: number): void {
    this.to.push(v);
    this.cap.push(capacity);
    this.next.push(this.head[u]);
    this.head[u] = this.to.length - 1;
    this.to.push(u);
    this.cap.push(0);
    this.next.push(this.head[v]);
    this.head[v] = this.to.length - 1;
  }
}

/**
 * Ford-Fulkerson with breadth-first search for the augmenting path (Edmonds-Karp).
 * Mutates the residual capacities in `net`. `onAugment` receives each path as vertex ids.
 * `onSearch` receives the vertices each search discovered, in order, including the last search that finds no path.
 */
export function maxFlow(
  net: FlowNetwork,
  s: number,
  t: number,
  onAugment?: (path: number[]) => void,
  onSearch?: (discovered: number[]) => void,
): number {
  const via = new Int32Array(net.size);
  const queue = new Int32Array(net.size);
  let flow = 0;
  for (;;) {
    via.fill(-1);
    via[s] = -2;
    let qh = 0;
    let qt = 0;
    queue[qt++] = s;
    while (qh < qt && via[t] === -1) {
      const u = queue[qh++];
      for (let e = net.head[u]; e !== -1; e = net.next[e]) {
        const v = net.to[e];
        if (net.cap[e] > 0 && via[v] === -1) {
          via[v] = e;
          queue[qt++] = v;
        }
      }
    }
    if (onSearch) onSearch(Array.from(queue.subarray(0, qt)));
    if (via[t] === -1) return flow;

    let bottleneck = Infinity;
    for (let v = t; v !== s; v = net.to[via[v] ^ 1]) bottleneck = Math.min(bottleneck, net.cap[via[v]]);
    const path: number[] = [];
    for (let v = t; v !== s; v = net.to[via[v] ^ 1]) {
      net.cap[via[v]] -= bottleneck;
      net.cap[via[v] ^ 1] += bottleneck;
      if (onAugment) path.push(v);
    }
    flow += bottleneck;
    if (onAugment) onAugment([s, ...path.reverse()]);
  }
}
