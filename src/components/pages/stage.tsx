"use client";

import { useEffect, useMemo, useState } from "react";
import { networkTrace } from "@/engine";
import { NetworkView, hasBackStep, pathCaption } from "@/components/network-view";
import { Strands } from "@/components/strands";
import { Button } from "@/components/ui/button";
import { Back, Forward, Pause, Play, Replay, Shuffle } from "@/components/ui/icons";
import { Segmented } from "@/components/ui/segmented";
import { Timeline, type Beat } from "@/components/ui/timeline";
import { money } from "@/lib/format";
import { greedyFrames, maximumFrames, pitchCase, shuffleCase, type Frame } from "@/lib/stage";

type Mode = "greedy" | "maximum";
type View = "matches" | "network";

const beatOf = (f: Frame, i: number): Beat => (i === 0 ? "start" : f.dropped.length ? "reroute" : f.fresh.length ? "match" : "stuck");

export function Stage() {
  const [seed, setSeed] = useState<number | null>(null);
  const c = useMemo(() => (seed === null ? pitchCase() : shuffleCase(seed)), [seed]);
  const [mode, setMode] = useState<Mode>("greedy");
  const [view, setView] = useState<View>("matches");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [story, setStory] = useState(true);

  const trace = useMemo(() => networkTrace(c.adj, c.right.length), [c]);
  const matchFrames = useMemo(() => (mode === "greedy" ? greedyFrames(c) : maximumFrames(c)), [c, mode]);
  const netFrames = useMemo(() => trace.frames.map((f, i) => ({ size: i, caption: pathCaption(c, trace, f, i) })), [c, trace]);
  const network = view === "network";
  const count = network ? netFrames.length : matchFrames.length;
  const last = count - 1;
  const at = Math.min(step, last);
  const final = at >= last;
  const caption = network ? netFrames[at].caption : matchFrames[at].caption;
  const size = network ? netFrames[at].size : matchFrames[at].size;
  const beats = useMemo<Beat[]>(
    () => (network ? trace.frames.map((f, i) => (i === 0 ? "start" : hasBackStep(trace, f) ? "reroute" : "match")) : matchFrames.map(beatOf)),
    [network, trace, matchFrames],
  );
  const full = size === c.left.length;
  const showStory = story && !network;

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(
      () => {
        if (!final) setStep((s) => s + 1);
        else if (showStory && mode === "greedy") {
          setMode("maximum");
          setStep(0);
        } else {
          setPlaying(false);
          setStory(false);
        }
      },
      final ? 2400 : 1200,
    );
    return () => clearTimeout(t);
  }, [playing, final, showStory, mode, step]);

  const frame = matchFrames[Math.min(step, matchFrames.length - 1)];
  const unreconciled = !network ? c.left.reduce((sum, e, u) => (frame.match[u] === -1 ? sum + e.amount : sum), 0) : 0;
  const manual = () => {
    setStory(false);
    setPlaying(false);
  };
  const restart = (s: number | null) => {
    setSeed(s);
    setMode("greedy");
    setStep(0);
    setStory(true);
    setPlaying(true);
  };

  return (
    <main id="main" className="relative isolate min-h-[100svh] overflow-hidden pt-24">
      <div className="container grid min-h-[calc(100svh-6rem)] gap-10 pb-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <section className="flex flex-col justify-between gap-10">
          <div className="space-y-6">
            <h1 className="max-w-[14ch] text-[length:var(--text-section)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]">
              Same payments, <span className="hl in">two methods</span>
            </h1>
            <div className="flex flex-wrap gap-4">
              <Segmented
                label="View"
                value={view}
                options={[{ id: "matches", label: "Matches" }, { id: "network", label: "Flow network" }]}
                onChange={(v) => {
                  setView(v);
                  setStory(false);
                  if (v === "network") setMode("maximum");
                  setStep(0);
                  setPlaying(true);
                }}
              />
              {!network && (
                <Segmented
                  label="Matching method"
                  value={mode}
                  options={[{ id: "greedy", label: "Greedy" }, { id: "maximum", label: "Maximum matching" }]}
                  onChange={(m) => {
                    setStory(false);
                    setMode(m);
                    setStep(0);
                    setPlaying(true);
                  }}
                />
              )}
            </div>
          </div>

          <div>
            <p className="numeral text-[length:var(--text-numeral)] transition-colors duration-[var(--dur-long)]" style={{ color: final && !network ? (full ? "var(--color-matched)" : "var(--color-lost)") : "var(--color-ink)" }} aria-live="polite">
              {size}
              <span className="whitespace-nowrap text-muted" style={{ fontSize: "0.26em", marginLeft: "0.14em" }}>
                {network ? `of ${c.left.length} units of flow` : `of ${c.left.length} matched`}
              </span>
            </p>
            <p key={`${view}${mode}${step}${seed}`} className="hand mt-6 min-h-[3.2em] max-w-[24ch] animate-[rise_500ms_var(--ease-out)_both] text-[length:var(--text-2xl)] leading-tight text-accent">
              {caption}
            </p>
            {!network && (
              <p className="figure mt-1 h-6 text-sm transition-opacity duration-[var(--dur-long)]" style={{ color: unreconciled ? "var(--color-lost)" : "var(--color-matched)", opacity: final ? 1 : 0 }}>
                {unreconciled ? `${money(unreconciled)} looks unpaid, but it is not` : "Every payment accounted for"}
              </p>
            )}
            {network && final && <p className="figure mt-1 text-sm text-matched">No path from source to sink is left, so this is the maximum.</p>}
          </div>

          <div className="space-y-6">
            <Timeline beats={beats} step={at} onSeek={(i) => { manual(); setStep(i); }} />
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="small" aria-label="Previous step" disabled={at === 0} onClick={() => { manual(); setStep((s) => Math.max(0, s - 1)); }}><Back /></Button>
              <Button variant="solid" onClick={() => { setStory(false); if (final) setStep(0); setPlaying(!playing || final); }}>
                {playing && !final ? <Pause /> : final ? <Replay /> : <Play />}
                {playing && !final ? "Pause" : final ? "Replay" : "Play"}
              </Button>
              <Button variant="small" aria-label="Next step" disabled={final} onClick={() => { manual(); setStep((s) => Math.min(last, s + 1)); }}><Forward /></Button>
              <span className="flex-1" />
              <Segmented label="Example" value={seed === null ? "pitch" : "shuffle"} options={[{ id: "pitch", label: "Three payments" }, { id: "shuffle", label: "Six payments" }]} onChange={(v) => restart(v === "pitch" ? null : 1)} />
              {seed !== null && <Button variant="small" aria-label="Generate another six-payment puzzle" onClick={() => restart(seed + 1)}><Shuffle /></Button>}
            </div>
          </div>
        </section>

        <section className="flex items-center">
          {network ? <NetworkView c={c} trace={trace} frame={trace.frames[at]} /> : <Strands c={c} frame={frame} final={final} />}
        </section>
      </div>
    </main>
  );
}
