import type { ReactNode } from "react";

/** The calm state: nothing here, said plainly, with a pen-drawn mark instead of a stock illustration. */
export function Empty({ tone = "tick", title, children, action }: { tone?: "tick" | "circle"; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 px-3 py-10">
      <svg width={56} height={44} viewBox="0 0 56 44" fill="none" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
        {tone === "tick" ? (
          <path d="M6 24 L21 38 L50 6" stroke="var(--color-pen)" strokeWidth={6} pathLength={1} className="pen-draw" />
        ) : (
          <ellipse cx={28} cy={22} rx={22} ry={16} stroke="var(--color-orphan)" strokeWidth={4} pathLength={1} className="pen-draw" />
        )}
      </svg>
      <p className="text-[length:var(--text-lg)] font-semibold text-ink">{title}</p>
      {children && <div className="max-w-[48ch] text-ink-2">{children}</div>}
      {action}
    </div>
  );
}
