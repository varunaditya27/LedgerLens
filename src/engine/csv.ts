import type { Entry, Row } from "./types";

export const HEADER = "id,ref,amount,currency,at,merchant,method";

/** "500.75" -> 50075. Parsed as text so no float ever touches money. */
export function toMinor(text: string): number {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!m) throw new Error(`bad amount "${text}"`);
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

export const fromMinor = (n: number) => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, "0")}`;

export function splitLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseCsv(text: string): Entry[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const head = splitLine(lines[0] ?? "").map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  for (const need of ["id", "amount", "at", "merchant"]) {
    if (col(need) === -1) throw new Error(`missing column "${need}"`);
  }
  return lines.slice(1).map((line, k) => {
    const f = splitLine(line);
    const get = (n: string) => (col(n) === -1 ? "" : (f[col(n)] ?? "").trim());
    try {
      const at = Date.parse(get("at"));
      if (Number.isNaN(at)) throw new Error(`bad time "${get("at")}"`);
      return {
        id: get("id"),
        ref: get("ref") || undefined,
        amount: toMinor(get("amount")),
        currency: get("currency") || "INR",
        at,
        merchant: get("merchant"),
        method: get("method") || "ANY",
      };
    } catch (e) {
      throw new Error(`row ${k + 2}: ${(e as Error).message}`);
    }
  });
}

const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function toCsv(entries: Entry[]): string {
  const rows = entries.map((e) =>
    [e.id, e.ref ?? "", fromMinor(e.amount), e.currency, new Date(e.at).toISOString(), e.merchant, e.method].map(q).join(","),
  );
  return [HEADER, ...rows].join("\n");
}

export function resultCsv(internal: Entry[], external: Entry[], rows: Row[]): string {
  const lines = rows.map((r, i) =>
    [internal[i].id, r.status, r.partner === -1 ? "" : external[r.partner].id, fromMinor(internal[i].amount)].map(q).join(","),
  );
  return ["internal_id,status,external_id,amount", ...lines].join("\n");
}
