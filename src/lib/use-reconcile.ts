"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { reconcile, type Decision, type Entry, type Result, type Rules, type Strategy } from "@/engine";
import type { Job } from "./reconcile.worker";

interface Args {
  /** Changes whenever the entries change, so the hook need not compare thousands of rows. */
  dataKey: string;
  internal: Entry[];
  external: Entry[];
  rules: Rules;
  strategy: Strategy;
  decisions: Decision[];
}

interface Done {
  key: string;
  /** Which data the result belongs to. A result is never shown against different data. */
  dataKey: string;
  result: Result | null;
  error: string | null;
}

/** Set when the worker proves unusable, so every later job skips it. */
let workerBroken = false;

const run = (j: Omit<Job, "id">) =>
  reconcile(j.internal, j.external, j.rules, j.strategy, { decisions: j.decisions, engine: j.internal.length > 20_000 ? "hk" : "flow" });

/**
 * Runs reconciliation in a background worker so large files never freeze the page. `busy` is derived rather than stored:
 * the work is busy exactly while the newest request has no answer. If the worker cannot start, never answers, or crashes,
 * the same job runs on the main thread instead.
 */
export function useReconcile(a: Args) {
  const key = [a.dataKey, a.strategy, a.rules.windowMs, a.rules.toleranceMinor ?? 0, a.decisions.map((d) => `${d.verdict[0]}${d.payment}${d.record}`).join(",")].join("|");
  const [done, setDone] = useState<Done>({ key: "", dataKey: "", result: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const worker = useRef<Worker | null>(null);
  const hello = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ id: 0, key: "", args: a });

  useEffect(() => {
    const id = latest.current.id + 1;
    latest.current = { id, key, args: a };
    const cur = () => latest.current;
    const settle = (forId: number, d: Pick<Done, "result" | "error">) => {
      if (forId === cur().id) setDone({ key: cur().key, dataKey: cur().args.dataKey, ...d });
    };
    // Always reads the newest request, so it is safe to call from a timer that outlived its effect.
    const onMain = () =>
      setTimeout(() => {
        const { id: now, args } = cur();
        try {
          settle(now, { result: run(args), error: null });
        } catch (e) {
          settle(now, { result: null, error: (e as Error).message });
        }
      }, 0);
    const abandon = () => {
      workerBroken = true;
      clearTimeout(hello.current);
      worker.current?.terminate();
      worker.current = null;
      onMain();
    };

    try {
      if (workerBroken) throw new Error("worker unavailable");
      if (!worker.current) {
        worker.current = new Worker(new URL("./reconcile.worker.ts", import.meta.url));
        // A worker that never says hello (some dev servers, locked-down browsers) is abandoned for good.
        hello.current = setTimeout(abandon, 2000);
      }
      const w = worker.current;
      w.onmessage = (e: MessageEvent<{ id: number; result?: Result; error?: string; ready?: boolean }>) => {
        clearTimeout(hello.current);
        if (e.data.ready) return;
        if (e.data.error) settle(e.data.id, { result: null, error: e.data.error });
        else settle(e.data.id, { result: e.data.result ?? null, error: null });
      };
      w.onerror = abandon;
      const { dataKey: _unused, ...job } = a;
      void _unused;
      w.postMessage({ id, ...job } satisfies Job);
    } catch {
      worker.current = null;
      onMain();
    }
    // The timers are left running on purpose: they act on the newest request, not this one.
  }, [key, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => worker.current?.terminate(), []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const sameData = done.dataKey === a.dataKey;
  return { result: sameData ? done.result : null, error: done.key === key ? done.error : null, busy: done.key !== key, retry };
}
