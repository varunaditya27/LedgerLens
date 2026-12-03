"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { applyMapping, guessMapping, type Entry, type Mapping, type Table } from "@/engine";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { clock, money } from "@/lib/format";

const FIELDS: { key: keyof Mapping; label: string; required?: boolean }[] = [
  { key: "amount", label: "Amount", required: true },
  { key: "at", label: "Date and time", required: true },
  { key: "id", label: "Payment id" },
  { key: "ref", label: "Reference id" },
  { key: "merchant", label: "Shop name" },
  { key: "method", label: "Paid by (UPI, card…)" },
  { key: "currency", label: "Currency" },
];

/** Lets a person say which column is which, and shows exactly what will be read before anything is loaded. */
export function ColumnMapper({ side, fileName, table, onApply, onCancel }: { side: "payments" | "bank"; fileName: string; table: Table; onApply: (entries: Entry[]) => void; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mapping, setMapping] = useState<Mapping>(() => guessMapping(table.headers));

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  const missing = FIELDS.filter((f) => f.required && mapping[f.key] === undefined);
  const parsed = useMemo(() => (missing.length ? null : applyMapping(table, mapping, side === "payments" ? "PAY" : "BANK")), [table, mapping, side, missing.length]);
  const skipped = parsed ? table.rows.length - parsed.entries.length : 0;
  const unreadable = parsed !== null && parsed.entries.length === 0;
  const set = (key: keyof Mapping, v: string) => setMapping((m) => ({ ...m, [key]: v === "" ? undefined : Number(v) }));

  return (
    <dialog ref={dialog} className="sheet slip" onClose={onCancel} aria-labelledby="mapper-title">
      <div className="space-y-6 p-7 pb-12">
        <div>
          <h2 id="mapper-title" className="text-[length:var(--text-section)] font-extrabold uppercase leading-none">
            Read the {side} file
          </h2>
          <p className="figure mt-3 text-sm text-muted">
            {fileName}, {table.rows.length.toLocaleString("en-US")} rows
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className="block text-sm text-ink-2">
              {f.label}
              {f.required ? " (required)" : ""}
              <select className="field mt-1" value={mapping[f.key] ?? ""} aria-invalid={f.required && mapping[f.key] === undefined} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">Not in this file</option>
                {table.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        {missing.length > 0 && <Notice tone="warning">Choose which column holds the {missing.map((m) => m.label.toLowerCase()).join(" and the ")}.</Notice>}
        {unreadable && (
          <Notice tone="error">
            No row could be read with these columns. {parsed.errors[0] ? <span className="figure text-sm">{parsed.errors[0]}.</span> : null} Check the amount and date columns.
          </Notice>
        )}
        {parsed && !unreadable && skipped > 0 && (
          <Notice tone="warning">
            {skipped.toLocaleString("en-US")} of {table.rows.length.toLocaleString("en-US")} rows can’t be read and will be skipped. <span className="figure text-sm">{parsed.errors[0]}.</span>
          </Notice>
        )}
        {parsed && !unreadable && skipped === 0 && <Notice tone="success">All {table.rows.length.toLocaleString("en-US")} rows can be read.</Notice>}
        {mapping.merchant === undefined && <Notice tone="info">With no shop column, every record counts as the same shop. If both files have one, pick it in both, and make sure the names are written the same way.</Notice>}

        {parsed && parsed.entries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="pb-2 text-left text-ink-2">What will be read, first rows</caption>
              <tbody className="figure">
                {parsed.entries.slice(0, 4).map((e) => (
                  <tr key={e.id} className="border-t border-rule">
                    <td className="py-2 pr-4">{e.id}</td>
                    <td className="py-2 pr-4 text-right">{money(e.amount)}</td>
                    <td className="py-2 pr-4">{clock(e.at)}</td>
                    <td className="py-2">{e.merchant}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-4 border-t-2 border-dashed border-rule pt-6">
          <Button variant="small" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button variant="solid" disabled={!parsed || unreadable} onClick={() => parsed && onApply(parsed.entries)}>
            Use these {parsed ? parsed.entries.length.toLocaleString("en-US") : ""} rows
          </Button>
        </div>
      </div>
    </dialog>
  );
}
