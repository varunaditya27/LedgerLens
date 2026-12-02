import type { Status } from "@/engine";

export const STATUS: Record<Status, { label: string; hex: string; why: string }> = {
  verified: { label: "Verified", hex: "#e8efe9", why: "Shared reference matched." },
  forced: { label: "Certain", hex: "#c8f23d", why: "Only one assignment works, so this pair is certain." },
  ambiguous: { label: "Ambiguous", hex: "#b49cff", why: "Another equally good assignment exists. A person must confirm." },
  discrepancy: { label: "Wrong amount", hex: "#ff6a2b", why: "Same merchant and time, different amount." },
  conflict: { label: "Outbid", hex: "#ff4565", why: "Records fit, but other payments already claimed them." },
  missing: { label: "No record", hex: "#ff4565", why: "No bank record fits." },
  orphan: { label: "No payment", hex: "#5ccbff", why: "Bank record with no payment behind it." },
};

export const ORDER: Status[] = ["verified", "forced", "ambiguous", "discrepancy", "conflict", "missing", "orphan"];
export const ATTENTION: Status[] = ["ambiguous", "discrepancy", "conflict", "missing", "orphan"];
