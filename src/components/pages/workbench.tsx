"use client";

import { useMemo, useRef, useState } from "react";
import { DEFAULT_RULES, DEFAULT_SIM, parseCsv, reconcile, resultCsv, score, simulate, toCsv, type Entry, type Status, type Strategy } from "@/engine";
import { Button } from "@/components/ui/button";
import { Range } from "@/components/ui/range";
import { Segmented } from "@/components/ui/segmented";
import { download } from "@/lib/download";
import { clock, money, pct } from "@/lib/format";
import { ATTENTION, ORDER, STATUS } from "@/lib/status";
import { PixelField } from "./pixel-field";

type Ref = { side: "i" | "e"; idx: number };

export function Workbench() {
  const [n, setN] = useState("2000");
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
  const input = useRef<Record<string, HTMLInputElement | null>>({});

  const info = (s: Status) =>
    s === "forced" && strategy === "greedy"
      ? { label: "Taken, unchecked", hex: "#8a9a93", why: "Greedy took the first free record and never checked for a better assignment." }
      : STATUS[s];

  const fromFiles = !!(files.internal && files.external);
  const sample = useMemo(
    () => simulate({ ...DEFAULT_SIM, seed, n: Number(n), repeatRate: repeat, noRefRate: noRef, missingRate: missing }),
    [seed, n, repeat, noRef, missing],
  );
  const internal = fromFiles ? files.internal! : sample.internal;
  const external = fromFiles ? files.external! : sample.external;
  const result = useMemo(() => reconcile(internal, external, DEFAULT_RULES, strategy), [internal, external, strategy]);
  const truth = useMemo(() => (fromFiles ? null : score(result, sample.truth)), [fromFiles, result, sample.truth]);

  const refs: Ref[] = useMemo(() => {
    const out: Ref[] = internal.map((_, idx) => ({ side: "i", idx }));
    result.external.forEach((r, idx) => r.status === "orphan" && out.push({ side: "e", idx }));
    return out;
  }, [internal, result]);

  const rowOf = (r: Ref) => (r.side === "i" ? result.internal[r.idx] : result.external[r.idx]);
  const entryOf = (r: Ref) => (r.side === "i" ? internal[r.idx] : external[r.idx]);
  const statusOf = (r: Ref) => rowOf(r).status;
  const active = filter.length ? filter : null;
  const cells = useMemo(
    () => refs.map((r) => ({ color: info(statusOf(r)).hex, dim: !!active && !active.includes(statusOf(r)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refs, result, filter, strategy],
  );
  const selIndex = sel ? refs.findIndex((r) => r.side === sel.side && r.idx === sel.idx) : -1;
  const listed = refs.filter((r) => (active ?? ATTENTION).includes(statusOf(r)));
  const counts = result.counts;
  const biggest = Math.max(...ORDER.map((s) => counts[s]), 1);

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

  const shown = hover ?? sel;
  const detail = sel ? entryOf(sel) : null;
  const detailRow = sel ? rowOf(sel) : null;
  const other = sel?.side === "i" ? external : internal;
  const jump = (idx: number) => setSel({ side: sel!.side === "i" ? "e" : "i", idx });

  return (
    <main className="pt-28">
      <section className="container grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
        <div>
          <h1 className="mb-4 text-[length:var(--text-title)] text-ink-2">Payments matched to a bank record</h1>
          <p className="numeral text-[length:var(--text-numeral)]" aria-live="polite">
            {result.matched.toLocaleString("en-IN")}
          </p>
          <p className="mt-6 text-[length:var(--text-title)] text-ink-2">
            of {internal.length.toLocaleString("en-IN")} payments matched in <span className="figure text-ink" suppressHydrationWarning>{result.ms.total.toFixed(0)} ms</span>
          </p>
          {truth && (
            <p className="mt-2 text-ink-2">
              <span className="figure text-ink">{pct(truth.precision)}</span> of those pairs are right and{" "}
              <span className="figure text-ink">{pct(truth.recall)}</span> of the true pairs were found.
            </p>
          )}
        </div>

        <aside className="slip space-y-6 px-7 pt-7 lg:-rotate-1">
          <Segmented
            label="Matching method"
            value={strategy}
            options={[{ id: "maximum", label: "Maximum" }, { id: "greedy", label: "Greedy" }, { id: "reference", label: "Reference" }]}
            onChange={setStrategy}
          />
          {fromFiles ? (
            <Button className="w-full" onClick={() => setFiles({})}>Back to the generated day</Button>
          ) : (
            <>
              <Segmented label="Payments in the day" value={n} options={[{ id: "500", label: "500" }, { id: "2000", label: "2,000" }, { id: "10000", label: "10,000" }]} onChange={setN} />
              <Range label="Payments that look alike" value={repeat} max={0.8} onChange={setRepeat} />
              <Range label="Payments missing a reference" value={noRef} max={1} onChange={setNoRef} />
              <Range label="Bank records that never arrived" value={missing} max={0.2} onChange={setMissing} />
              <Button className="w-full" onClick={() => setSeed((s) => s + 1)}>Generate another day</Button>
            </>
          )}
          <div className="grid grid-cols-2 gap-3 border-t-2 border-dashed border-rule pt-6">
            {(["internal", "external"] as const).map((side) => (
              <span key={side}>
                <input ref={(el) => void (input.current[side] = el)} type="file" accept=".csv,text/csv" hidden onChange={(e) => load(side, e.target.files?.[0])} />
                <Button variant="small" className="w-full justify-center text-center" onClick={() => input.current[side]?.click()}>
                  {side === "internal" ? "Upload payments CSV" : "Upload bank CSV"}
                </Button>
              </span>
            ))}
            <Button variant="small" className="justify-center" onClick={() => { download("payments.csv", toCsv(sample.internal)); download("bank.csv", toCsv(sample.external)); }}>Download sample CSVs</Button>
            <Button variant="small" className="justify-center" onClick={() => download("reconciliation.csv", resultCsv(internal, external, result.internal))}>Download results</Button>
          </div>
          {error && <p className="text-sm text-lost" role="alert">{error}</p>}
        </aside>
      </section>

      <section className="container mt-14">
        <div className="flex flex-wrap gap-x-2 gap-y-3" role="group" aria-label="Filter by outcome">
          {ORDER.map((s) => {
            const on = filter.includes(s);
            return (
              <button
                key={s}
                aria-pressed={on}
                onClick={() => setFilter((f) => (on ? f.filter((x) => x !== s) : [...f, s]))}
                className="group relative px-3 pb-3 pt-2 text-left transition-opacity aria-pressed:bg-paper-2"
                style={{ opacity: counts[s] || on ? 1 : 0.35 }}
              >
                <span className="block text-sm text-ink-2 group-hover:text-ink">{info(s).label}</span>
                <span className="figure block text-[length:var(--text-title)]">{counts[s].toLocaleString("en-IN")}</span>
                <span
                  className="absolute inset-x-0 bottom-0 h-[3px] origin-left transition-transform duration-[var(--dur-long)] ease-[var(--ease-out)]"
                  style={{ background: info(s).hex, transform: `scaleX(${Math.max(0.03, counts[s] / biggest)})` }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-6">
          <PixelField cells={cells} epoch={`${strategy}${seed}${n}${repeat}${noRef}${missing}${fromFiles}`} selected={selIndex >= 0 ? selIndex : null} onHover={(i) => setHover(i === null ? null : refs[i])} onPick={(i) => setSel(refs[i])} />
        </div>
        <p className="figure mt-3 h-6 text-sm text-ink-2">
          {shown && (
            <>
              <span className="text-ink">{entryOf(shown).id}</span>
              <span className="ml-4">{money(entryOf(shown).amount)}</span>
              <span className="ml-4">{info(statusOf(shown)).label}</span>
            </>
          )}
        </p>
      </section>

      <section className="container mt-10 grid gap-10 lg:grid-cols-[3fr_2fr] lg:gap-16">
        <div>
          <h2 className="mb-4 text-[length:var(--text-section)] font-extrabold uppercase leading-none">{active ? "Selected results" : "Check these by hand"}</h2>
          <div className="bands max-h-[30rem] overflow-y-auto border-y border-rule">
            {listed.slice(0, 200).map((r) => {
              const e = entryOf(r);
              const st = info(statusOf(r));
              const on = sel?.side === r.side && sel.idx === r.idx;
              return (
                <button key={`${r.side}${r.idx}`} onClick={() => setSel(r)} aria-pressed={on} className="grid w-full grid-cols-[6.5rem_7rem_6rem_1fr] items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-paper-3 aria-pressed:bg-paper-3">
                  <span className="figure">{e.id}</span>
                  <span className="figure text-right">{money(e.amount)}</span>
                  <span className="figure text-muted">{clock(e.at)}</span>
                  <span style={{ color: st.hex }}>{st.label}</span>
                </button>
              );
            })}
            {listed.length === 0 && <p className="px-3 py-8 text-matched">Nothing needs attention.</p>}
          </div>
          {listed.length > 200 && <p className="label mt-2">{(listed.length - 200).toLocaleString("en-IN")} more not shown</p>}
        </div>

        <div className="slip min-h-72 px-7 pt-8 lg:rotate-1" style={{ borderTop: `8px solid ${detailRow ? info(detailRow.status).hex : "var(--color-rule)"}` }}>
          {detail && detailRow ? (
            <div className="space-y-5">
              <p className="numeral text-7xl">{detail.id}</p>
              <dl className="figure space-y-2 text-sm">
                {[["Amount", money(detail.amount)], ["Time", clock(detail.at)], ["Shop", detail.merchant], ["Paid by", detail.method]].map(([k, v]) => (
                  <div key={k} className="flex items-baseline gap-3">
                    <dt className="text-muted">{k}</dt>
                    <span className="flex-1 translate-y-[-3px] border-b border-dotted border-rule" aria-hidden="true" />
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm" style={{ color: info(detailRow.status).hex }}>{info(detailRow.status).why}</p>
              {detailRow.partner !== -1 && (
                <p className="text-sm text-ink-2">
                  Matched with{" "}
                  <button className="figure text-ink underline decoration-accent underline-offset-4" onClick={() => jump(detailRow.partner)}>{other[detailRow.partner].id}</button>
                  {" "}at <span className="figure">{clock(other[detailRow.partner].at)}</span>
                </p>
              )}
              {detailRow.candidates.filter((c) => c !== detailRow.partner).length > 0 && (
                <div className="text-sm">
                  <p className="text-ink-2">{detailRow.partner === -1 ? "Could match" : "Also fits"}</p>
                  <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                    {detailRow.candidates.filter((c) => c !== detailRow.partner).slice(0, 6).map((c) => (
                      <li key={c}>
                        <button className="figure underline decoration-rule underline-offset-4 hover:decoration-ink" onClick={() => jump(c)}>{other[c].id}</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-ink-2">Click a square above or a row on the left to see why it was matched, or not.</p>
          )}
        </div>
      </section>
    </main>
  );
}
