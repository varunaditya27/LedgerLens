"use client";

import { useMemo, useRef, useState } from "react";
import {
  DEFAULT_RULES,
  DEFAULT_SIM,
  parseCsv,
  reconcile,
  resultCsv,
  score,
  simulate,
  toCsv,
  type Entry,
  type Status,
  type Strategy,
} from "@/engine";
import { download } from "@/lib/download";
import { clock, money, pct } from "@/lib/format";
import { ATTENTION, ORDER, STATUS } from "@/lib/status";
import { PixelField } from "./pixel-field";

type Ref = { side: "i" | "e"; idx: number };
const STRATEGIES: { id: Strategy; label: string }[] = [
  { id: "maximum", label: "Maximum matching" },
  { id: "greedy", label: "Greedy" },
  { id: "reference", label: "Reference only" },
];

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="mono block text-xs text-dim">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="text-paper">{Math.round(value * 100)}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={0.01}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[#c8f23d]"
      />
    </label>
  );
}

export function Workbench() {
  const [n, setN] = useState(2000);
  const [repeat, setRepeat] = useState(DEFAULT_SIM.repeatRate);
  const [noRef, setNoRef] = useState(DEFAULT_SIM.noRefRate);
  const [missing, setMissing] = useState(DEFAULT_SIM.missingRate);
  const [seed, setSeed] = useState(DEFAULT_SIM.seed);
  const [strategy, setStrategy] = useState<Strategy>("maximum");
  const [files, setFiles] = useState<{ internal?: Entry[]; external?: Entry[] }>({});
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Status[]>([]);
  const [sel, setSel] = useState<Ref | null>(null);
  const [hover, setHover] = useState<Ref | null>(null);

  const info = (s: Status) =>
    s === "forced" && strategy === "greedy"
      ? { label: "Taken", hex: "#8a9a93", why: "First free record wins. Never checked for alternatives." }
      : STATUS[s];
  const fromFiles = !!(files.internal && files.external);
  const sample = useMemo(
    () => simulate({ ...DEFAULT_SIM, seed, n, repeatRate: repeat, noRefRate: noRef, missingRate: missing }),
    [seed, n, repeat, noRef, missing],
  );
  const internal = fromFiles ? files.internal! : sample.internal;
  const external = fromFiles ? files.external! : sample.external;
  const result = useMemo(() => reconcile(internal, external, DEFAULT_RULES, strategy), [internal, external, strategy]);
  const truthScore = useMemo(() => (fromFiles ? null : score(result, sample.truth)), [fromFiles, result, sample.truth]);

  const refs: Ref[] = useMemo(() => {
    const out: Ref[] = internal.map((_, idx) => ({ side: "i", idx }));
    result.external.forEach((r, idx) => r.status === "orphan" && out.push({ side: "e", idx }));
    return out;
  }, [internal, result]);

  const statusOf = (r: Ref) => (r.side === "i" ? result.internal[r.idx] : result.external[r.idx]).status;
  const entryOf = (r: Ref) => (r.side === "i" ? internal[r.idx] : external[r.idx]);
  const active = filter.length ? filter : null;
  const cells = useMemo(
    () => refs.map((r) => ({ color: info(statusOf(r)).hex, dim: !!active && !active.includes(statusOf(r)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refs, result, filter, strategy],
  );
  const selIndex = sel ? refs.findIndex((r) => r.side === sel.side && r.idx === sel.idx) : -1;

  const listed = refs.filter((r) => (active ?? ATTENTION).includes(statusOf(r)));
  const counts = result.counts;

  const load = async (side: "internal" | "external", f?: File) => {
    if (!f) return;
    try {
      const rows = parseCsv(await f.text());
      setFiles((x) => ({ ...x, [side]: rows }));
      setError("");
      setSel(null);
    } catch (e) {
      setError(`${f.name}: ${(e as Error).message}`);
    }
  };
  const input = useRef<Record<string, HTMLInputElement | null>>({});

  const shown = hover ?? sel;
  const detail = sel ? entryOf(sel) : null;
  const detailRow = sel ? (sel.side === "i" ? result.internal[sel.idx] : result.external[sel.idx]) : null;
  const otherSide = sel?.side === "i" ? external : internal;

  return (
    <main className="px-5 pb-16 sm:px-8">
      <section className="grid gap-8 pt-4 lg:grid-cols-[1fr_20rem]">
        <div>
          <div className="num" style={{ fontSize: "clamp(6rem, 14vw, 14rem)" }} aria-live="polite">
            {result.matched.toLocaleString("en-IN")}
            <span className="text-dim" style={{ fontSize: "0.34em", marginLeft: "0.12em" }}>
              of {internal.length.toLocaleString("en-IN")} paired
            </span>
          </div>
          <p className="mono mt-8 text-sm text-dim">
            <span suppressHydrationWarning>{result.ms.total.toFixed(0)} ms</span>
            {truthScore && (
              <>
                {" · "}
                <span className="text-paper">{pct(truthScore.precision)}</span> of pairs right,{" "}
                <span className="text-paper">{pct(truthScore.recall)}</span> of true pairs found
              </>
            )}
          </p>
        </div>

        <aside className="space-y-4 lg:pt-4">
          <div className="mono flex flex-wrap gap-1.5" role="group" aria-label="Matching method">
            {STRATEGIES.map((s) => (
              <button key={s.id} className="btn" aria-pressed={strategy === s.id} onClick={() => setStrategy(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          {fromFiles ? (
            <button className="btn w-full" onClick={() => setFiles({})}>
              Back to generated day
            </button>
          ) : (
            <div className="space-y-3 border border-rule bg-panel p-4">
              <div className="mono flex gap-1.5">
                {[500, 2000, 10000].map((v) => (
                  <button key={v} className="btn flex-1" aria-pressed={n === v} onClick={() => setN(v)}>
                    {v.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
              <Slider label="Lookalike payments" value={repeat} max={0.8} onChange={setRepeat} />
              <Slider label="References lost" value={noRef} max={1} onChange={setNoRef} />
              <Slider label="Bank records missing" value={missing} max={0.2} onChange={setMissing} />
              <button className="btn w-full" onClick={() => setSeed((s) => s + 1)}>
                New day
              </button>
            </div>
          )}
          <div className="mono grid grid-cols-2 gap-1.5">
            {(["internal", "external"] as const).map((side) => (
              <span key={side}>
                <input
                  ref={(el) => void (input.current[side] = el)}
                  type="file"
                  accept=".csv,text/csv"
                  hidden
                  onChange={(e) => load(side, e.target.files?.[0])}
                />
                <button className="btn w-full" onClick={() => input.current[side]?.click()}>
                  {side === "internal" ? "Payments CSV" : "Bank CSV"}
                  {files[side] ? ` · ${files[side]!.length}` : ""}
                </button>
              </span>
            ))}
            <button
              className="btn"
              onClick={() => {
                download("payments.csv", toCsv(sample.internal));
                download("bank.csv", toCsv(sample.external));
              }}
            >
              Sample files
            </button>
            <button className="btn" onClick={() => download("reconciliation.csv", resultCsv(internal, external, result.internal))}>
              Export result
            </button>
          </div>
          {error && <p className="mono text-xs text-alarm" role="alert">{error}</p>}
        </aside>
      </section>

      <section className="mt-8">
        <div className="mono mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by outcome">
          {ORDER.map((s) => {
            const on = filter.includes(s);
            return (
              <button
                key={s}
                aria-pressed={on}
                onClick={() => setFilter((f) => (on ? f.filter((x) => x !== s) : [...f, s]))}
                className="flex items-center gap-2 border border-rule px-3 py-1.5 text-sm transition-colors hover:border-paper aria-pressed:border-paper aria-pressed:bg-panel"
                style={{ opacity: counts[s] || on ? 1 : 0.4 }}
              >
                <span className="inline-block h-3 w-3" style={{ background: info(s).hex }} />
                {info(s).label}
                <span className="text-dim">{counts[s].toLocaleString("en-IN")}</span>
              </button>
            );
          })}
        </div>
        <PixelField
          cells={cells}
          selected={selIndex >= 0 ? selIndex : null}
          onHover={(i) => setHover(i === null ? null : refs[i])}
          onPick={(i) => setSel(refs[i])}
        />
        <p className="mono mt-3 h-5 text-sm text-dim">
          {shown && (
            <>
              <span className="text-paper">{entryOf(shown).id}</span> · {money(entryOf(shown).amount)} · {clock(entryOf(shown).at)} ·{" "}
              {info(statusOf(shown)).label}
            </>
          )}
        </p>
      </section>

      <section className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="bands max-h-[28rem] overflow-y-auto border-y border-rule">
            {listed.slice(0, 200).map((r) => {
              const e = entryOf(r);
              const st = statusOf(r);
              const on = sel?.side === r.side && sel.idx === r.idx;
              return (
                <button
                  key={`${r.side}${r.idx}`}
                  onClick={() => setSel(r)}
                  aria-pressed={on}
                  className="mono grid w-full grid-cols-[6.5rem_6.5rem_5rem_1fr] items-center gap-3 px-3 py-2 text-left text-sm hover:bg-rule aria-pressed:outline aria-pressed:outline-1 aria-pressed:outline-paper"
                >
                  <span>{e.id}</span>
                  <span className="text-right">{money(e.amount)}</span>
                  <span className="text-dim">{clock(e.at)}</span>
                  <span className="flex items-center gap-2" style={{ color: info(st).hex }}>
                    <span className="inline-block h-2.5 w-2.5" style={{ background: info(st).hex }} />
                    {info(st).label}
                  </span>
                </button>
              );
            })}
            {listed.length === 0 && <p className="mono px-3 py-6 text-sm text-lime">Nothing needs attention.</p>}
          </div>
          {listed.length > 200 && <p className="mono mt-2 text-xs text-dim">+{(listed.length - 200).toLocaleString("en-IN")} more</p>}
        </div>

        <div className="min-h-48 border border-rule bg-panel p-5">
          {detail && detailRow ? (
            <div className="space-y-4">
              <div>
                <div className="num text-6xl">{detail.id}</div>
                <p className="mono mt-2 text-sm text-dim">
                  {money(detail.amount)} · {clock(detail.at)} · {detail.merchant} · {detail.method}
                </p>
              </div>
              <p className="flex items-start gap-2 text-sm" style={{ color: info(detailRow.status).hex }}>
                <span className="mt-1 inline-block h-3 w-3 shrink-0" style={{ background: info(detailRow.status).hex }} />
                {info(detailRow.status).why}
              </p>
              {detailRow.partner !== -1 && (
                <p className="mono text-sm">
                  <span className="text-dim">Paired with </span>
                  <button className="underline decoration-lime underline-offset-4" onClick={() => setSel({ side: sel!.side === "i" ? "e" : "i", idx: detailRow.partner })}>
                    {otherSide[detailRow.partner].id}
                  </button>
                  <span className="text-dim"> at {clock(otherSide[detailRow.partner].at)}</span>
                </p>
              )}
              {detailRow.candidates.filter((c) => c !== detailRow.partner).length > 0 && (
                <div className="mono text-sm">
                  <p className="text-dim">{detailRow.partner === -1 ? "Could pair with" : "Also fits"}</p>
                  <ul className="mt-1 space-y-1">
                    {detailRow.candidates
                      .filter((c) => c !== detailRow.partner)
                      .slice(0, 6)
                      .map((c) => (
                        <li key={c}>
                          <button className="underline decoration-rule underline-offset-4 hover:decoration-paper" onClick={() => setSel({ side: sel!.side === "i" ? "e" : "i", idx: c })}>
                            {otherSide[c].id}
                          </button>{" "}
                          <span className="text-dim">{clock(otherSide[c].at)}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="mono text-sm text-dim">Pick a square or a row.</p>
          )}
        </div>
      </section>
    </main>
  );
}

