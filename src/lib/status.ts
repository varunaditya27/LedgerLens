import type { Status } from "@/engine";

export const STATUS: Record<Status, { label: string; hex: string; why: string }> = {
  confirmed: { label: "Confirmed by you", hex: "#e8efe9", why: "You confirmed this pair, so it is fixed and every other pair works around it." },
  verified: { label: "Matched by reference", hex: "#e8efe9", why: "Both files carry the same reference id." },
  forced: { label: "Matched, certain", hex: "#c8f23d", why: "Only one assignment works, so this match is certain." },
  ambiguous: { label: "Matched, check needed", hex: "#b49cff", why: "Another equally good assignment exists, so a person should confirm this one." },
  discrepancy: { label: "Amount differs", hex: "#ff6a2b", why: "Same shop and time, but the amount is different." },
  conflict: { label: "Lost to another payment", hex: "#ff4565", why: "Bank records fit, but other payments already claimed them." },
  missing: { label: "Not in the bank file", hex: "#ff4565", why: "No bank record fits this payment." },
  orphan: { label: "Not in your payments", hex: "#5ccbff", why: "A bank record with no payment behind it." },
};

export const ORDER: Status[] = ["confirmed", "verified", "forced", "ambiguous", "discrepancy", "conflict", "missing", "orphan"];
export const ATTENTION: Status[] = ["ambiguous", "discrepancy", "conflict", "missing", "orphan"];
