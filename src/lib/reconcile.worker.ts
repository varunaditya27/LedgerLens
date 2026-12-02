import { reconcile, type Decision, type Entry, type Rules, type Strategy } from "@/engine";

export interface Job {
  id: number;
  internal: Entry[];
  external: Entry[];
  rules: Rules;
  strategy: Strategy;
  decisions: Decision[];
}

self.postMessage({ ready: true });

self.onmessage = (e: MessageEvent<Job>) => {
  const { id, internal, external, rules, strategy, decisions } = e.data;
  try {
    // Hopcroft-Karp above 20,000 payments: same answer, built for size.
    const result = reconcile(internal, external, rules, strategy, { decisions, engine: internal.length > 20_000 ? "hk" : "flow" });
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: (err as Error).message });
  }
};
