"use client";

import { useState } from "react";

export interface TraceEntry {
  head: string;
  plain?: string;
  detail?: string;
}

/** Every step so far as one line, with the latest step spelled out and, on request, what the search looked at. */
export function TraceLog({ entries, step, closing }: { entries: TraceEntry[]; step: number; closing?: TraceEntry }) {
  const [deep, setDeep] = useState(false);
  const shown = entries.slice(0, step);
  const now = shown.at(-1);

  return (
    <div className="w-full space-y-3 border-t border-rule pt-4 text-base text-ink-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="figure text-sm uppercase tracking-wide text-muted">Steps so far</h2>
        {(closing?.detail ?? now?.detail) && (
          <button type="button" className="figure text-sm text-accent underline underline-offset-4" aria-expanded={deep} onClick={() => setDeep(!deep)}>
            {deep ? "Hide the search" : "Show the search"}
          </button>
        )}
      </div>
      {!now ? (
        <p className="text-muted">None yet. Press next.</p>
      ) : (
        <ol className="space-y-1.5">
          {shown.slice(0, -1).map((e) => (
            <li key={e.head} className="figure text-muted">{e.head}</li>
          ))}
          {[now, closing].flatMap((e) => (e ? [e] : [])).map((e) => (
            <li key={e.head} className="space-y-1">
              <p className="figure text-ink">{e.head}</p>
              {e.plain && <p>{e.plain}</p>}
              {deep && e.detail && <p className="figure text-sm text-muted">{e.detail}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
