"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_SIM, readTable, resultCsv, score, simulate, toCsv, type Decision, type Entry, type Status, type Strategy, type Table } from "@/engine";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Notice } from "@/components/ui/notice";
import { Range } from "@/components/ui/range";
import { Segmented } from "@/components/ui/segmented";
import { BRAND } from "@/lib/brand";
import { download } from "@/lib/download";
import { clock, money, pct } from "@/lib/format";
import { ATTENTION, ORDER, STATUS } from "@/lib/status";
import { useLocal } from "@/lib/use-local";
import { useReconcile } from "@/lib/use-reconcile";
import { ColumnMapper } from "./column-mapper";
import { PixelField, tileSize } from "./pixel-field";
import { PixelSkeleton } from "./pixel-skeleton";

type Ref = { side: "i" | "e"; idx: number };
type Loaded = { name: string; entries: Entry[] };
const MAX_FILE = 40 * 1024 * 1024;

const decisionsCsv = (ds: Decision[]) => ["payment,record,verdict", ...ds.map((d) => `${d.payment},${d.record},${d.verdict}`)].join("\n");

export function Workbench() {
  const [n, setN] = useState("2000");
  const [repeat, setRepeat] = useState(DEFAULT_SIM.repeatRate);
  const [noRef, setNoRef] = useState(DEFAULT_SIM.noRefRate);
  const [missing, setMissing] = useState(DEFAULT_SIM.missingRate);
  const [seed, setSeed] = useState(DEFAULT_SIM.seed);
  const [strategy, setStrategy] = useState<Strategy>("maximum");
  const [settings, saveSettings] = useLocal("ledgerlens:settings", { windowMin: 3, toleranceRupees: 0 });
  const [files, setFiles] = useState<{ payments?: Loaded; bank?: Loaded }>({});
  const [pending, setPending] = useState<{ side: "payments" | "bank"; name: string; table: Table } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [filter, setFilter] = useState<Status[]>([]);
  const [sel, setSel] = useState<Ref | null>(null);
  const [hover, setHover] = useState<Ref | null>(null);
  const [clearing, setClearing] = useState(false);
  const input = useRef<Record<string, HTMLInputElement | null>>({});

  const fromFiles = !!(files.payments && files.bank);
  const sample = useMemo(() => simulate({ ...DEFAULT_SIM, seed, n: Number(n), repeatRate: repeat, noRefRate: noRef, missingRate: missing }), [seed, n, repeat, noRef, missing]);
  const internal = fromFiles ? files.payments!.entries : sample.internal;
  const external = fromFiles ? files.bank!.entries : sample.external;
  const dataKey = fromFiles ? `files-${internal.length}-${external.length}-${internal[0]?.id}-${external[external.length - 1]?.id}` : `sample-${seed}-${n}-${repeat}-${noRef}-${missing}`;

  const [decisions, saveDecisions, blocked] = useLocal<Decision[]>(`ledgerlens:decisions:${dataKey}`, []);
  const rules = useMemo(() => ({ windowMs: settings.windowMin * 60_000, toleranceMinor: settings.toleranceRupees * 100 }), [settings]);
  const { result, error, busy, retry } = useReconcile({ dataKey, internal, external, rules, strategy, decisions });
  const first = busy && !result;
  const truth = useMemo(() => (fromFiles || !result ? null : score(result, sample.truth)), [fromFiles, result, sample.truth]);

  const info = (s: Status) =>
    s === "forced" && strategy === "greedy"
      ? { label: "Taken, unchecked", hex: BRAND.muted, why: "Greedy took the first free record and never checked for a better assignment." }
      : STATUS[s];

  const refs: Ref[] = useMemo(() => {
    if (!result) return [];
    const out: Ref[] = internal.map((_, idx) => ({ side: "i", idx }));
    result.external.forEach((r, idx) => r.status === "orphan" && out.push({ side: "e", idx }));
    return out;
  }, [internal, result]);
  const rowOf = (r: Ref) => (r.side === "i" ? result!.internal[r.idx] : result!.external[r.idx]);
  const entryOf = (r: Ref) => (r.side === "i" ? internal[r.idx] : external[r.idx]);
  const statusOf = (r: Ref) => rowOf(r).status;
  const active = filter.length ? filter : null;
  const cells = useMemo(
    () => (result ? refs.map((r) => {
        const st = statusOf(r);
        const dim = !!active && !active.includes(st);
        return { color: info(st).hex, dim, rank: (dim ? 0 : 10) + (ATTENTION.includes(st) ? 2 : st === "orphan" ? 1 : 0) };
      }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refs, result, filter, strategy],
  );
  const selIndex = sel ? refs.findIndex((r) => r.side === sel.side && r.idx === sel.idx) : -1;
  const listed = refs.filter((r) => (active ?? ATTENTION).includes(statusOf(r)));
  const counts = result?.counts;
  const biggest = counts ? Math.max(...ORDER.map((s) => counts[s]), 1) : 1;

  const decide = (payment: string, record: string, verdict: "confirm" | "reject") => {
    const rest = decisions.filter((d) => !(d.payment === payment && d.record === record) && !(verdict === "confirm" && d.verdict === "confirm" && (d.payment === payment || d.record === record)));
    saveDecisions([...rest, { payment, record, verdict }]);
  };
  const undo = (payment: string) => saveDecisions(decisions.filter((d) => d.payment !== payment));

  const choose = async (side: "payments" | "bank", f?: File) => {
    if (!f) return;
    setUploadError("");
    if (f.size > MAX_FILE) return setUploadError(`${f.name} is larger than 40 MB. Split it by month and load one month at a time.`);
    try {
      setPending({ side, name: f.name, table: readTable(await f.text()) });
    } catch (e) {
      setUploadError(`${f.name}: ${(e as Error).message}.`);
    }
  };
  const apply = (entries: Entry[]) => {
    if (!pending) return;
    setFiles((x) => ({ ...x, [pending.side]: { name: pending.name, entries } }));
    setSel(null);
    setFilter([]);
    setPending(null);
  };

  const shown = hover ?? sel;
  const detail = sel && result ? entryOf(sel) : null;
  const detailRow = sel && result ? rowOf(sel) : null;
  const other = sel?.side === "i" ? external : internal;
  const jump = (idx: number) => setSel({ side: sel!.side === "i" ? "e" : "i", idx });

  const canDecide = !!(sel && sel.side === "i" && detailRow && detailRow.partner !== -1 && detailRow.status !== "verified" && detailRow.status !== "confirmed");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, select, textarea, dialog, [role=application]")) return;
      const k = e.key.toLowerCase();
      if (k === "j" || k === "k") {
        if (!listed.length) return;
        const at = sel ? listed.findIndex((r) => r.side === sel.side && r.idx === sel.idx) : -1;
        const next = listed[Math.max(0, Math.min(listed.length - 1, at + (k === "j" ? 1 : -1)))];
        setSel(next);
        document.querySelector<HTMLElement>("[data-row][aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
      } else if (canDecide && detail && detailRow && (k === "c" || k === "x")) {
        decide(detail.id, other[detailRow.partner].id, k === "c" ? "confirm" : "reject");
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const pair = (candIdx: number) => (sel!.side === "i" ? [entryOf(sel!).id, other[candIdx].id] : [other[candIdx].id, entryOf(sel!).id]);
  const settingsReady = !blocked;

  return (
    <main id="main" className="pt-28">
      <section className="container grid gap-10 lg:grid-cols-[1fr_23rem] lg:gap-16">
        <div>
          <h1 className="mb-4 text-[length:var(--text-title)] text-ink-2">Payments matched to a bank record</h1>
          {first && !error ? (
            <div role="status" aria-label="Matching in progress">
              <div className="skeleton h-[clamp(7rem,17vw,17rem)] w-[min(100%,36rem)]" />
              <p className="pulse mt-6 text-[length:var(--text-title)] text-ink-2">Matching {internal.length.toLocaleString("en-US")} payments…</p>
            </div>
          ) : result ? (
            <div className={busy ? "opacity-50 transition-opacity" : "transition-opacity"}>
              <p className="numeral text-[length:var(--text-numeral)]" aria-live="polite">
                {result.matched.toLocaleString("en-US")}
              </p>
              <p className="mt-6 text-[length:var(--text-title)] text-ink-2">
                of {internal.length.toLocaleString("en-US")} payments matched in <span className="figure text-ink">{result.ms.total.toFixed(0)} ms</span>
                {busy && <span className="pulse ml-3 text-sm">updating…</span>}
              </p>
              {truth && (
                <p className="mt-2 text-ink-2">
                  <span className="figure text-ink">{pct(truth.precision)}</span> of those matches are right and <span className="figure text-ink">{pct(truth.recall)}</span> of the true pairs were found.
                </p>
              )}
            </div>
          ) : null}
          <p className="mt-5 max-w-[52ch] text-sm text-muted">
            {fromFiles ? `Reading ${files.payments!.name} and ${files.bank!.name}.` : "This is a simulated day, so the answers are known and scored. Upload your own two files to reconcile real records."}
          </p>
        </div>

        <aside className="slip space-y-7 px-7 pt-7 lg:-rotate-1" aria-label="Controls">
          <Segmented label="Matching method" value={strategy} options={[{ id: "maximum", label: "Maximum" }, { id: "greedy", label: "Greedy" }, { id: "reference", label: "Reference" }]} onChange={setStrategy} />

          {!fromFiles && (
            <div className="space-y-5">
              <Segmented label="Payments in the day" value={n} options={[{ id: "500", label: "500" }, { id: "2000", label: "2k" }, { id: "10000", label: "10k" }, { id: "50000", label: "50k" }, { id: "100000", label: "100k" }, { id: "250000", label: "250k" }, { id: "500000", label: "500k" }]} onChange={setN} />
              <Range label="Payments that look alike" value={repeat} max={0.8} onChange={setRepeat} />
              <Range label="Payments missing a reference" value={noRef} max={1} onChange={setNoRef} />
              <Range label="Bank records that never arrived" value={missing} max={0.2} onChange={setMissing} />
              <Button className="w-full justify-center" onClick={() => setSeed((s) => s + 1)}>Generate another day</Button>
            </div>
          )}

          <div className="space-y-5 border-t-2 border-dashed border-rule pt-6">
            <p className="font-semibold">Matching rules</p>
            <Range label="Bank record may arrive up to" min={1} max={30} step={1} value={settings.windowMin} format={(v) => `${v} min later`} onChange={(v) => saveSettings({ ...settings, windowMin: v })} />
            <Range label="Amounts may differ by up to" min={0} max={50} step={1} value={settings.toleranceRupees} format={(v) => `₹${v}`} onChange={(v) => saveSettings({ ...settings, toleranceRupees: v })} />
          </div>

          <div className="space-y-4 border-t-2 border-dashed border-rule pt-6">
            <p className="font-semibold">Your files</p>
            <div className="grid grid-cols-2 gap-3">
              {(["payments", "bank"] as const).map((side) => (
                <span key={side}>
                  <input
                    ref={(el) => void (input.current[side] = el)}
                    type="file"
                    accept=".csv,text/csv,text/plain"
                    hidden
                    onChange={(e) => {
                      void choose(side, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <Button variant="small" className="w-full justify-center whitespace-nowrap text-center" onClick={() => input.current[side]?.click()}>
                    {files[side] ? `Replace ${side} file` : `Upload ${side} CSV`}
                  </Button>
                </span>
              ))}
            </div>
            {(["payments", "bank"] as const).map(
              (side) =>
                files[side] && (
                  <p key={side} className="flex items-baseline justify-between gap-3 text-sm text-ink-2">
                    <span className="truncate">
                      {files[side]!.name}, <span className="figure">{files[side]!.entries.length.toLocaleString("en-US")}</span> rows
                    </span>
                    <button className="shrink-0 underline decoration-rule underline-offset-4 hover:decoration-ink" onClick={() => setFiles((x) => ({ ...x, [side]: undefined }))}>
                      Remove
                    </button>
                  </p>
                ),
            )}
            {files.payments && !files.bank && <Notice tone="info">Payments are ready. Upload the bank file to match them.</Notice>}
            {files.bank && !files.payments && <Notice tone="info">The bank file is ready. Upload the payments file to match them.</Notice>}
            {uploadError && <Notice tone="error">{uploadError}</Notice>}
            <div className="grid gap-3 min-[420px]:grid-cols-2">
              <Button variant="small" className="justify-center whitespace-nowrap text-center" onClick={() => { download("payments.csv", toCsv(sample.internal)); download("bank.csv", toCsv(sample.external)); }}>
                Download sample CSVs
              </Button>
              <Button variant="small" className="justify-center whitespace-nowrap text-center" disabled={!result || busy} onClick={() => result && download("reconciliation.csv", resultCsv(internal, external, result.internal))}>
                Download results
              </Button>
            </div>
          </div>
        </aside>
      </section>

      {error && (
        <section className="container mt-12">
          <Notice tone="error" action={<Button variant="small" onClick={retry}>Try again</Button>}>
            Matching failed: {error}. Your files were not changed.
          </Notice>
        </section>
      )}

      <section className="container mt-14">
        {first && !error ? (
          <PixelSkeleton />
        ) : result && counts ? (
          <>
            <div className="flex flex-wrap gap-x-2 gap-y-3" role="group" aria-label="Filter by outcome">
              {ORDER.map((s) => {
                const on = filter.includes(s);
                return (
                  <button
                    key={s}
                    aria-pressed={on}
                    disabled={!counts[s] && !on}
                    onClick={() => setFilter((f) => (on ? f.filter((x) => x !== s) : [...f, s]))}
                    className="group relative px-3 pb-3 pt-2 text-left transition-opacity aria-pressed:bg-paper-2 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <span className="block text-sm text-ink-2 group-hover:text-ink">{info(s).label}</span>
                    <span className="figure block text-[length:var(--text-title)]">{counts[s].toLocaleString("en-US")}</span>
                    <span className="absolute inset-x-0 bottom-0 h-[3px] origin-left transition-transform duration-[var(--dur-long)] ease-[var(--ease-out)]" style={{ background: info(s).hex, transform: `scaleX(${Math.max(0.03, counts[s] / biggest)})` }} />
                  </button>
                );
              })}
            </div>
            {result.matched === 0 && internal.length > 0 && (
              <div className="mt-6">
                <Notice tone="warning">
                  {strategy === "reference" ? "Nothing matched because Reference mode only pairs records that share a reference id, and none of these do. Try Maximum." : "Nothing matched. Check that amounts, shop names and payment methods are written the same way in both files, or widen the time window and amount tolerance."}
                </Notice>
              </div>
            )}
            <div className={`mt-6 ${busy ? "opacity-50 transition-opacity" : "transition-opacity"}`}>
              <PixelField cells={cells} epoch={`${dataKey}${strategy}${settings.windowMin}${settings.toleranceRupees}${decisions.length}`} selected={selIndex >= 0 ? selIndex : null} onHover={(i) => setHover(i === null ? null : refs[i])} onPick={(i) => setSel(refs[i])} />
            </div>
            {tileSize(refs.length) > 1 && <p className="mt-3 text-sm text-muted">Each square stands for {tileSize(refs.length).toLocaleString("en-US")} payments and is coloured by most of them, with a dot for the one that needs the most attention.</p>}
            <p className="figure mt-3 h-6 text-sm text-ink-2" aria-live="polite">
              {shown && (
                <>
                  <span className="text-ink">{entryOf(shown).id}</span>
                  <span className="ml-4">{money(entryOf(shown).amount)}</span>
                  <span className="ml-4">{info(statusOf(shown)).label}</span>
                </>
              )}
            </p>
          </>
        ) : null}
      </section>

      {result && (
        <section className="container mt-10 grid gap-10 lg:grid-cols-[3fr_2fr] lg:gap-16">
          <div>
            <h2 className="mb-4 text-[length:var(--text-section)] font-extrabold uppercase leading-none">{active ? "Selected results" : "Check these by hand"}</h2>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-2">
              {decisions.length === 0 ? (
                <span>Confirm or reject a match in the slip on the right. Your decisions are saved on this device.</span>
              ) : (
                <>
                  <span>
                    You have made <span className="figure text-ink">{decisions.length}</span> {decisions.length === 1 ? "decision" : "decisions"}.
                  </span>
                  <button className="underline decoration-accent underline-offset-4" onClick={() => download("decisions.csv", decisionsCsv(decisions))}>Download decisions</button>
                  <button className="underline decoration-rule underline-offset-4 hover:decoration-ink" onClick={() => (clearing ? (saveDecisions([]), setClearing(false)) : setClearing(true))} onBlur={() => setClearing(false)}>
                    {clearing ? "Really clear all?" : "Clear all"}
                  </button>
                </>
              )}
            </div>
            {!settingsReady && <div className="mb-4"><Notice tone="warning">This browser won’t save anything. Your decisions work until you close the tab.</Notice></div>}
            <p className="mb-3 text-sm text-muted"><kbd>J</kbd> <kbd>K</kbd> move through the list</p>
            {listed.length > 200 && <p className="label mb-2">{(listed.length - 200).toLocaleString("en-US")} more not shown. Narrow the list with the outcome buttons.</p>}
            <div className="bands max-h-[30rem] overflow-y-auto border-y border-rule">
              {listed.slice(0, 200).map((r) => {
                const e = entryOf(r);
                const st = info(statusOf(r));
                const on = sel?.side === r.side && sel.idx === r.idx;
                return (
                  <button key={`${r.side}${r.idx}`} data-row onClick={() => setSel(r)} aria-pressed={on} className="grid w-full grid-cols-[auto_1fr] items-center gap-x-3 px-3 sm:grid-cols-[6.5rem_7rem_6rem_1fr] py-2.5 text-left text-sm transition-colors hover:bg-paper-3 aria-pressed:bg-paper-3">
                    <span className="figure">{e.id}</span>
                    <span className="figure text-right">{money(e.amount)}</span>
                    <span className="figure text-muted max-sm:hidden">{clock(e.at)}</span>
                    <span className="max-sm:col-span-2" style={{ color: st.hex }}>{st.label}</span>
                  </button>
                );
              })}
              {listed.length === 0 && !active && (
                <Empty title="Nothing needs a check.">Every payment is either matched with certainty or has been decided by you.</Empty>
              )}
              {listed.length === 0 && active && (
                <Empty tone="circle" title="No records in these outcomes.">Pick a different outcome above, or clear the filter by selecting it again.</Empty>
              )}
            </div>
          </div>

          <div key={detailRow?.status === "confirmed" ? `${detail?.id}-hit` : "calm"} className={`slip relative min-h-72 px-7 pt-8 lg:rotate-1 ${detailRow?.status === "confirmed" ? "slip--hit" : ""}`} style={{ borderTop: `8px solid ${detailRow ? info(detailRow.status).hex : "var(--color-rule)"}` }}>
            {detailRow?.status === "confirmed" && <p className="stamp" aria-hidden="true">CONFIRMED</p>}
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
                <p className="text-sm" style={{ color: info(detailRow.status).hex === BRAND.paper ? "var(--color-ink)" : undefined }}>
                  <span className="font-semibold">{info(detailRow.status).label}.</span> {info(detailRow.status).why}
                </p>
                {detailRow.partner !== -1 && (
                  <p className="text-sm text-ink-2">
                    Matched with{" "}
                    <button className="figure text-ink underline decoration-accent underline-offset-4" onClick={() => jump(detailRow.partner)}>{other[detailRow.partner].id}</button> at <span className="figure">{clock(other[detailRow.partner].at)}</span>
                  </p>
                )}
                {sel!.side === "i" && detailRow.partner !== -1 && detailRow.status !== "verified" && (
                  <div className="flex flex-wrap gap-4 pt-1">
                    {detailRow.status === "confirmed" ? (
                      <Button variant="small" onClick={() => undo(detail.id)}>Undo my decision</Button>
                    ) : (
                      <>
                        <Button variant="solid" className="btn--small" onClick={() => decide(detail.id, other[detailRow.partner].id, "confirm")}>Confirm this match <kbd>C</kbd></Button>
                        <Button variant="small" onClick={() => decide(detail.id, other[detailRow.partner].id, "reject")}>This match is wrong <kbd>X</kbd></Button>
                      </>
                    )}
                  </div>
                )}
                {detailRow.status === "verified" && <p className="text-sm text-muted">Both files carry the same reference id, so there is nothing to decide.</p>}
                {detailRow.candidates.filter((c) => c !== detailRow.partner).length > 0 && (
                  <div className="text-sm">
                    <p className="text-ink-2">{detailRow.partner === -1 ? "Could match" : "Also fits"}</p>
                    <ul className="mt-2 space-y-2">
                      {detailRow.candidates.filter((c) => c !== detailRow.partner).slice(0, 5).map((c) => (
                        <li key={c} className="flex flex-wrap items-center gap-3">
                          <button className="figure underline decoration-rule underline-offset-4 hover:decoration-ink" onClick={() => jump(c)}>{other[c].id}</button>
                          <span className="figure text-muted">{clock(other[c].at)}</span>
                          {detailRow.partner === -1 && (
                            <Button variant="small" onClick={() => { const [p, r] = pair(c); decide(p, r, "confirm"); }}>Match these</Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <Empty tone="circle" title="Nothing selected.">Click a square above or a row on the left to see why it was matched, or not.</Empty>
            )}
          </div>
        </section>
      )}

      {pending && <ColumnMapper side={pending.side} fileName={pending.name} table={pending.table} onApply={apply} onCancel={() => setPending(null)} />}
    </main>
  );
}
