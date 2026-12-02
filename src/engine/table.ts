import { splitLine } from "./csv";
import type { Entry } from "./types";

export interface Table {
  headers: string[];
  rows: string[][];
}

/** Which column of a file holds each field. `undefined` means the file does not have it. */
export interface Mapping {
  id?: number;
  ref?: number;
  amount?: number;
  at?: number;
  merchant?: number;
  method?: number;
  currency?: number;
}

export function readTable(text: string): Table {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error("the file needs a header row and at least one record");
  return { headers: splitLine(lines[0]).map((h) => h.trim()), rows: lines.slice(1).map(splitLine) };
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const SYNONYMS: Record<keyof Mapping, string[]> = {
  id: ["id", "txn id", "transaction id", "payment id", "order id", "tx id", "transaction no"],
  ref: ["ref", "reference", "reference id", "reference no", "reference number", "utr", "rrn", "bank ref", "bank reference"],
  amount: ["amount", "amt", "value", "txn amount", "transaction amount", "debit", "credit", "gross"],
  at: ["at", "time", "date", "timestamp", "datetime", "date time", "created", "created at", "settled at", "transaction date", "value date", "txn date"],
  merchant: ["merchant", "shop", "store", "payee", "vendor", "counterparty", "merchant name", "description", "narration"],
  method: ["method", "mode", "payment method", "payment mode", "channel", "type"],
  currency: ["currency", "ccy"],
};

/** Picks the most likely column for each field from the header names. Each column is used once. */
export function guessMapping(headers: string[]): Mapping {
  const used = new Set<number>();
  const out: Mapping = {};
  for (const field of ["id", "ref", "amount", "at", "merchant", "method", "currency"] as (keyof Mapping)[]) {
    const idx = headers.findIndex((h, i) => !used.has(i) && SYNONYMS[field].includes(norm(h)));
    if (idx !== -1) {
      out[field] = idx;
      used.add(idx);
    }
  }
  return out;
}

/** "₹1,234.50", "1234.5" and "-500" all become whole paise. Debits are negative in many exports, so the sign is dropped. */
export function parseAmount(text: string): number {
  const t = text.replace(/[₹$€£\s]|INR|Rs\.?/gi, "").replace(/,/g, "").replace(/^-/, "");
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(t);
  if (!m) throw new Error(`cannot read amount "${text}"`);
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

const IST = "+05:30";

/** ISO times, "2026-01-15 09:30:05" and "15/01/2026 09:30" all work. A time with no zone is read as India time. */
export function parseTime(text: string): number {
  const t = text.trim();
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  const iso = dmy
    ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}T${(dmy[4] ?? "00").padStart(2, "0")}:${dmy[5] ?? "00"}:${dmy[6] ?? "00"}`
    : t.replace(" ", "T");
  const zoned = /(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}${IST}`;
  const ms = Date.parse(zoned);
  if (Number.isNaN(ms)) throw new Error(`cannot read time "${text}"`);
  return ms;
}

export function applyMapping(table: Table, m: Mapping, prefix: string): { entries: Entry[]; errors: string[] } {
  const entries: Entry[] = [];
  const errors: string[] = [];
  table.rows.forEach((row, k) => {
    const get = (i?: number) => (i === undefined ? "" : (row[i] ?? "").trim());
    try {
      if (m.amount === undefined || m.at === undefined) throw new Error("amount and time columns are required");
      entries.push({
        id: get(m.id) || `${prefix}-${String(k + 1).padStart(5, "0")}`,
        ref: get(m.ref) || undefined,
        amount: parseAmount(get(m.amount)),
        currency: get(m.currency) || "INR",
        at: parseTime(get(m.at)),
        merchant: get(m.merchant) || "-",
        method: get(m.method) || "ANY",
      });
    } catch (e) {
      if (errors.length < 5) errors.push(`row ${k + 2}: ${(e as Error).message}`);
      else if (errors.length === 5) errors.push("more rows have problems");
    }
  });
  return { entries, errors };
}
