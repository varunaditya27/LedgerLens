"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_RULES, DEFAULT_SIM, networkTrace, reconcile, simulate } from "@/engine";
import { NetworkView, pathCaption } from "@/components/network-view";
import { Strands } from "@/components/strands";
import { Button, ButtonLink } from "@/components/ui/button";
import { Back, Forward, Pause, Play, Replay } from "@/components/ui/icons";
import { LOOKALIKES, sweepPoint, type Point } from "@/lib/experiments";
import { pct } from "@/lib/format";
import { STATUS } from "@/lib/status";
import { greedyFrames, pitchCase } from "@/lib/stage";
import { Chart, ChartSkeleton } from "./chart";
import { PixelField } from "./pixel-field";

const SCENES = [
  { title: "Two records of the same money", seconds: 28, notes: "A shop keeps one list of what it charged. The bank keeps another list of what it paid out. They have no shared id, and the times differ by a minute or two. The question is which bank record belongs to which payment." },
  { title: "The obvious method", seconds: 32, notes: "The obvious method gives each payment the first free record that fits. Watch T2. T1 took the record T2 needed, so T2 ends up with nothing, and five hundred rupees looks unpaid. The money is fine. The method lost it." },
  { title: "The fix", seconds: 40, notes: "Treat it as a flow network. Payments on one side, records on the other, one unit of flow per match. The algorithm keeps finding paths that add one match. A backwards step undoes an earlier choice, and that is how T1 gives up its record so T2 can have it. When no path is left, the answer is the maximum." },
  { title: "A whole day, reconciled", seconds: 40, notes: "Here is a whole simulated day of two thousand payments. Each square is one payment. Lime is certain. Violet means another equally good answer exists, so a person should decide. In the workbench you can confirm or reject those, change the matching rules, or upload your own two files." },
  { title: "Tested against a hidden answer key", seconds: 40, notes: "Because the data is simulated, the true pairing is known and hidden from the matcher. Maximum matching finds more of the true pairs than greedy, and the gap widens as more payments look alike. Pairs marked certain were right in all but a handful of cases." },
  { title: "What it does not do", seconds: 30, notes: "It matches one payment to one bank record. Banks usually pay many payments in one deposit, and refunds, fees and currency conversion are not modelled. The rules are assumptions you can change. The evidence is simulated, so the next step is real data." },
] as const;
const TOTAL = SCENES.reduce((s, x) => s + x.seconds, 0);
const starts = SCENES.map((_, i) => SCENES.slice(0, i).reduce((s, x) => s + x.seconds, 0));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const at = (lt: number, dur: number, n: number) => Math.min(n - 1, Math.floor((lt / dur) * n));

export function Present() {
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "done">("ready");
  const [t, setT] = useState(0);
  const [notes, setNotes] = useState(true);
  const [sweep, setSweep] = useState<Point[]>([]);

  const c = useMemo(() => pitchCase(), []);
  const greedy = useMemo(() => greedyFrames(c), [c]);
  const trace = useMemo(() => networkTrace(c.adj, c.right.length), [c]);
  const day = useMemo(() => {
    const d = simulate({ ...DEFAULT_SIM, n: 2000 });
    const r = reconcile(d.internal, d.external, DEFAULT_RULES, "maximum");
    const cells = [...r.internal.map((x) => ({ color: STATUS[x.status].hex })), ...r.external.filter((x) => x.status === "orphan").map(() => ({ color: STATUS.orphan.hex }))];
    return { r, cells };
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setSweep(LOOKALIKES.map((x) => sweepPoint(x))), 400);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => {
      setT((x) => {
        if (x + 0.1 >= TOTAL) {
          setPhase("done");
          return TOTAL;
        }
        return x + 0.1;
      });
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  const scene = Math.max(0, starts.findLastIndex((s) => t >= s));
  const lt = t - starts[scene];
  const go = useCallback((i: number) => {
    setT(starts[Math.max(0, Math.min(SCENES.length - 1, i))]);
    setPhase((p) => (p === "ready" || p === "done" ? "playing" : p));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (phase === "playing") setPhase("paused");
        else if (phase === "paused") setPhase("playing");
        else go(0);
      } else if (e.key === "ArrowRight") go(scene + 1);
      else if (e.key === "ArrowLeft") go(scene - 1);
      else if (e.key.toLowerCase() === "n") setNotes((v) => !v);
      else if (e.key.toLowerCase() === "f") void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, go, phase]);

  const info = SCENES[scene];
  const hasStarted = phase !== "ready";
  const recall = sweep.length
    ? [
        { name: "Maximum", color: "var(--color-matched)", points: sweep.map((r) => [r.x, r.maximum] as [number, number]) },
        { name: "Greedy", color: "var(--color-lost)", points: sweep.map((r) => [r.x, r.greedy] as [number, number]) },
      ]
    : null;
  const count = Math.round(day.r.matched * (1 - (1 - Math.min(1, lt / 10)) ** 3));

  return (
    <main id="main" className="container flex min-h-[100svh] flex-col pb-8 pt-28">
      <div className="flex items-baseline justify-between gap-6">
        <h1 key={scene} className="max-w-[24ch] animate-[rise_600ms_var(--ease-out)_both] text-[length:var(--text-section)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]">
          {hasStarted ? info.title : "Presenter mode"}
        </h1>
        <p className="figure text-sm text-ink-2" aria-live="off">
          {mmss(t)} / {mmss(TOTAL)}
        </p>
      </div>

      <div className="relative mt-8 flex flex-1 items-center">
        {phase === "ready" && (
          <div className="slip mx-auto max-w-[34rem] px-9 pt-9 tilt-l">
            <p className="numeral text-8xl">3:30</p>
            <p className="mt-5 text-[length:var(--text-lead)]">A walkthrough that plays itself: the problem, why the obvious method fails, the fix, a whole day, and the test results. Speaker notes show underneath.</p>
            <p className="mt-4 text-sm text-ink-2">Space pauses, the arrow keys change scene, N hides the notes, F goes full screen.</p>
            <div className="mt-8">
              <Button variant="solid" onClick={() => go(0)}>Start the walkthrough</Button>
            </div>
          </div>
        )}

        {hasStarted && phase !== "done" && (
          <div key={scene} className="grid w-full items-center gap-10 lg:grid-cols-[7fr_5fr]">
            <div>
              {scene === 0 && <Strands c={c} frame={{ match: c.left.map(() => -1), fresh: [], dropped: [], size: 0, caption: "" }} final={false} />}
              {scene === 1 && <Strands c={c} frame={greedy[at(lt, info.seconds - 4, greedy.length)]} final={at(lt, info.seconds - 4, greedy.length) === greedy.length - 1} />}
              {scene === 2 && <NetworkView c={c} trace={trace} frame={trace.frames[at(lt, info.seconds - 4, trace.frames.length)]} />}
              {scene === 3 && (
                <div>
                  <PixelField cells={day.cells} epoch="present" selected={null} onHover={() => {}} onPick={() => {}} />
                </div>
              )}
              {scene === 4 && (recall ? <Chart series={recall} gap={["Maximum", "Greedy"]} xLabel="Share of payments that look alike" xFormat={(v) => pct(v, 0)} yFormat={(v) => pct(v, 0)} /> : <ChartSkeleton />)}
              {scene === 5 && (
                <ul className="slip tilt-r max-w-[36rem] space-y-5 px-9 pt-9 text-[length:var(--text-lead)]">
                  <li>One payment to one bank record. Batched payouts are not modelled.</li>
                  <li>The matching rules are assumptions you can change.</li>
                  <li>The evidence is simulated. Real bank data is the next step.</li>
                  <li>A person confirms the matches the engine cannot decide.</li>
                </ul>
              )}
            </div>
            <div>
              {scene === 1 && <p className="hand text-[length:var(--text-3xl)] leading-tight text-accent">{greedy[at(lt, info.seconds - 4, greedy.length)].caption}</p>}
              {scene === 2 && <p className="hand text-[length:var(--text-3xl)] leading-tight text-accent">{pathCaption(c, trace, trace.frames[at(lt, info.seconds - 4, trace.frames.length)], at(lt, info.seconds - 4, trace.frames.length))}</p>}
              {scene === 0 && <p className="hand text-[length:var(--text-3xl)] leading-tight text-accent">Same payments. No shared id. Which record is which?</p>}
              {scene === 3 && (
                <div>
                  <p className="numeral text-[clamp(6rem,11vw,11rem)]">{count.toLocaleString("en-US")}</p>
                  <p className="mt-4 text-[length:var(--text-title)] text-ink-2">of 2,000 payments matched, and {day.r.counts.ambiguous} sent to a person.</p>
                </div>
              )}
              {scene === 4 && sweep.length > 0 && (
                <div>
                  <p className="numeral text-[clamp(6rem,11vw,11rem)] text-matched">+{((sweep[sweep.length - 1].maximum - sweep[sweep.length - 1].greedy) * 100).toFixed(1)}</p>
                  <p className="mt-4 text-[length:var(--text-title)] text-ink-2">points more true pairs found than greedy, when 70% of payments look alike.</p>
                </div>
              )}
              {scene === 5 && (
                <div className="flex flex-wrap gap-x-6 gap-y-5">
                  <ButtonLink href="/workbench" variant="solid">Try the workbench</ButtonLink>
                  <ButtonLink href="/report">Read the report</ButtonLink>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="slip tilt-l mx-auto max-w-[34rem] px-9 pt-9">
            <p className="hand text-[length:var(--text-3xl)] text-pen">That’s the walkthrough.</p>
            <p className="mt-4 text-[length:var(--text-lead)]">Run it again, or try the real thing.</p>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-5">
              <Button variant="solid" onClick={() => go(0)}><Replay />Run again</Button>
              <ButtonLink href="/workbench">Open the workbench</ButtonLink>
            </div>
          </div>
        )}
      </div>

      {hasStarted && notes && (
        <div className="slip mt-8 max-w-[56rem] px-7 pt-6 text-[length:var(--text-lg)]" aria-label="Speaker notes">
          <p className="mb-1 text-sm text-muted">Say this</p>
          <p>{phase === "done" ? "Thank them, and invite questions." : info.notes}</p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="flex flex-1 gap-1.5" role="group" aria-label="Scenes">
          {SCENES.map((s, i) => (
            <button key={s.title} aria-label={`Go to: ${s.title}`} aria-current={hasStarted && i === scene} onClick={() => go(i)} className="group relative h-3 min-w-6 flex-1 bg-paper-3 transition-colors hover:bg-rule" style={{ flexGrow: s.seconds }}>
              <span className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${hasStarted ? Math.max(0, Math.min(1, (t - starts[i]) / s.seconds)) * 100 : 0}%` }} />
            </button>
          ))}
        </div>
        <Button variant="small" aria-label="Previous scene" disabled={!hasStarted || scene === 0} onClick={() => go(scene - 1)}><Back /></Button>
        <Button variant="small" aria-label={phase === "playing" ? "Pause" : "Play"} onClick={() => (phase === "playing" ? setPhase("paused") : phase === "paused" ? setPhase("playing") : go(0))}>
          {phase === "playing" ? <Pause /> : <Play />}
        </Button>
        <Button variant="small" aria-label="Next scene" disabled={!hasStarted || scene === SCENES.length - 1} onClick={() => go(scene + 1)}><Forward /></Button>
        <Button variant="small" aria-pressed={notes} onClick={() => setNotes((v) => !v)}>Notes</Button>
      </div>
    </main>
  );
}
