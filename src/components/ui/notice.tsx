import type { ReactNode } from "react";

type Tone = "info" | "success" | "warning" | "error";

const MARK: Record<Tone, ReactNode> = {
  success: <path d="M3 12 L9 18 L21 4" />,
  info: <path d="M12 8v.01M12 12v6" />,
  warning: <path d="M12 3 L22 20 H2 Z M12 10v4M12 17v.01" />,
  error: <path d="M5 5 L19 19 M19 5 L5 19" />,
};
const COLOR: Record<Tone, string> = { success: "var(--color-pen)", info: "var(--color-orphan)", warning: "var(--color-rerouted)", error: "var(--color-lost)" };

/** A message with a tone, a drawn mark, and an optional action. Errors are announced to screen readers as they appear. */
export function Notice({ tone = "info", children, action }: { tone?: Tone; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={COLOR[tone]} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5">
        {MARK[tone]}
      </svg>
      <div>{children}</div>
      {action}
    </div>
  );
}
