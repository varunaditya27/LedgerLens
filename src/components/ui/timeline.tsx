"use client";

export type Beat = "start" | "match" | "reroute" | "stuck";
const COLOR: Record<Beat, string> = {
  start: "var(--color-muted)",
  match: "var(--color-matched)",
  reroute: "var(--color-rerouted)",
  stuck: "var(--color-lost)",
};
const HEIGHT: Record<Beat, number> = { start: 14, match: 26, reroute: 42, stuck: 34 };

/** A transport strip: one notch per frame, tall and coloured by what happened there. Click to seek. */
export function Timeline({ beats, step, onSeek }: { beats: Beat[]; step: number; onSeek: (i: number) => void }) {
  return (
    <div className="relative" role="group" aria-label="Steps">
      <div
        aria-hidden="true"
        className="absolute -top-3 left-0 h-2 transition-transform duration-[var(--dur-long)] ease-[var(--ease-out)]"
        style={{ width: `${100 / beats.length}%`, transform: `translateX(${step * 100}%)` }}
      >
        <span className="mx-auto block h-2 w-3 bg-accent" style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
      </div>
      <div className="flex h-12 items-end gap-[3px]">
        {beats.map((b, i) => (
          <button
            key={i}
            aria-label={`Step ${i}`}
            aria-current={i === step}
            onClick={() => onSeek(i)}
            className="group relative flex h-full flex-1 items-end"
          >
            <span
              className="block w-full origin-bottom transition-[transform,opacity] duration-[var(--dur-long)] ease-[var(--ease-out)] group-hover:scale-y-110"
              style={{ height: HEIGHT[b], background: COLOR[b], opacity: i <= step ? 1 : 0.28, transform: i === step ? "scaleY(1.2)" : undefined }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
