"use client";

import { useEffect, useMemo, useState } from "react";
import { money } from "@/lib/format";
import { greedyFrames, maximumFrames, pitchCase, shuffleCase, type Case } from "@/lib/stage";
import { Strands } from "./strands";

type Mode = "greedy" | "maximum";

export function Stage() {
  const [seed, setSeed] = useState<number | null>(null);
  const c: Case = useMemo(() => (seed === null ? pitchCase() : shuffleCase(seed)), [seed]);
  const [mode, setMode] = useState<Mode>("greedy");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [story, setStory] = useState(true);

  const frames = useMemo(() => (mode === "greedy" ? greedyFrames(c) : maximumFrames(c)), [c, mode]);
  const last = frames.length - 1;
  const frame = frames[Math.min(step, last)];
  const final = step >= last;

  useEffect(() => {
    if (!playing) return;
    const wait = final ? 2200 : 1050;
    const t = setTimeout(() => {
      if (!final) setStep((s) => s + 1);
      else if (story && mode === "greedy") {
        setMode("maximum");
        setStep(0);
      } else {
        setPlaying(false);
        setStory(false);
      }
    }, wait);
    return () => clearTimeout(t);
  }, [playing, final, story, mode, step]);

  const unreconciled = c.left.reduce((sum, e, u) => (frame.match[u] === -1 ? sum + e.amount : sum), 0);
  const full = frame.size === c.left.length;
  const take = () => setStory(false);

  const pick = (m: Mode) => {
    take();
    setMode(m);
    setStep(0);
    setPlaying(true);
  };
  const restart = (s: number | null) => {
    setSeed(s);
    setMode("greedy");
    setStep(0);
    setStory(true);
    setPlaying(true);
  };

  return (
    <main className="grid gap-8 px-5 pb-10 sm:px-8 lg:min-h-[calc(100vh-76px)] lg:grid-cols-[5fr_7fr] lg:gap-14">
      <section className="flex flex-col justify-between gap-8 py-2">
        <div className="mono flex gap-2" role="group" aria-label="Matching method">
          <button className="btn" aria-pressed={mode === "greedy"} onClick={() => pick("greedy")}>Greedy</button>
          <button className="btn" aria-pressed={mode === "maximum"} onClick={() => pick("maximum")}>Maximum matching</button>
        </div>

        <div>
          <div
            className="num"
            style={{ fontSize: "clamp(8rem, 21vw, 21rem)", color: final ? (full ? "var(--color-lime)" : "var(--color-alarm)") : "var(--color-paper)", transition: "color 0.4s" }}
            aria-live="polite"
          >
            {frame.size}
            <span className="text-dim" style={{ fontSize: "0.42em", marginLeft: "0.08em" }}>of {c.left.length}</span>
          </div>
          <p className="mono mt-8 min-h-12 text-base text-paper sm:text-lg">{frame.caption}</p>
          <p className="mono mt-1 h-6 text-sm" style={{ color: unreconciled ? "var(--color-alarm)" : "var(--color-lime)", opacity: final ? 1 : 0, transition: "opacity 0.4s" }}>
            {money(unreconciled)} unreconciled
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-1" role="group" aria-label="Steps">
            {frames.map((_, i) => (
              <button
                key={i}
                aria-label={`Step ${i}`}
                aria-current={i === step}
                onClick={() => {
                  take();
                  setPlaying(false);
                  setStep(i);
                }}
                className="h-3 flex-1 transition-colors"
                style={{ background: i < step ? "var(--color-paper)" : i === step ? "var(--color-lime)" : "var(--color-rule)" }}
              />
            ))}
          </div>
          <div className="mono flex flex-wrap gap-2">
            <button
              className="btn"
              onClick={() => {
                take();
                setPlaying(false);
                setStep((s) => Math.max(0, s - 1));
              }}
              disabled={step === 0}
              aria-label="Previous step"
            >
              ←
            </button>
            <button
              className="btn"
              onClick={() => {
                take();
                setPlaying(false);
                setStep((s) => Math.min(last, s + 1));
              }}
              disabled={final}
              aria-label="Next step"
            >
              →
            </button>
            <button
              className="btn btn-solid"
              onClick={() => {
                take();
                if (final) setStep(0);
                setPlaying(!playing || final);
              }}
            >
              {playing && !final ? "Pause" : final ? "Replay" : "Play"}
            </button>
            <span className="flex-1" />
            <button className="btn" onClick={() => restart(null)} aria-pressed={seed === null}>Three payments</button>
            <button className="btn" onClick={() => restart((seed ?? 0) + 1)} aria-pressed={seed !== null}>Shuffle</button>
          </div>
        </div>
      </section>

      <section className="flex items-center">
        <Strands c={c} frame={frame} final={final} />
      </section>
    </main>
  );
}
