import { DEFAULT_RULES, DEFAULT_SIM, isPaired, reconcile, simulate } from "@/engine";

const TICK = "M2 11 L8 17 L20 2";

/** A moving strip of real statement lines from a simulated day, ticked or circled by the engine. */
export function Ribbon() {
  const d = simulate({ ...DEFAULT_SIM, seed: 21, n: 48, repeatRate: 0.3, noRefRate: 1, missingRate: 0.12 });
  const r = reconcile(d.internal, d.external, DEFAULT_RULES, "maximum");
  const items = d.internal.map((e, i) => ({ e, ok: isPaired(r.internal[i].status) }));
  const row = items.map(({ e, ok }, i) => (
    <li key={e.id + i} data-id={e.id} className="ribbon-id relative flex shrink-0 items-center gap-4 bg-slip px-5 py-3 text-slip-ink">
      <svg width={24} height={20} viewBox="0 0 24 20" fill="none" aria-label={ok ? "Matched" : "No bank record"} role="img">
        {ok ? <path d={TICK} stroke="var(--color-pen)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /> : <circle cx={12} cy={10} r={8} stroke="var(--color-lost)" strokeWidth={3} />}
      </svg>
    </li>
  ));
  return (
    <div className="mt-8 overflow-hidden border-y border-rule py-5" aria-label="A day of payments, ticked or circled by LedgerLens">
      <ul className="ribbon flex w-max gap-3" aria-hidden="true">
        {row}
        {row}
      </ul>
    </div>
  );
}
