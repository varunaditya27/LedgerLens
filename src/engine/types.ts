export interface Entry {
  id: string;
  ref?: string;
  /** Integer minor units (paise). Never a float. */
  amount: number;
  currency: string;
  /** Epoch milliseconds. */
  at: number;
  merchant: string;
  method: string;
}

export interface Rules {
  /** An external record may trail its internal transaction by 0..windowMs. */
  windowMs: number;
}

export const DEFAULT_RULES: Rules = { windowMs: 180_000 };

export type Status =
  | "verified"
  | "forced"
  | "ambiguous"
  | "discrepancy"
  | "conflict"
  | "missing"
  | "orphan";

export interface Row {
  status: Status;
  /** Index of the paired entry on the other side, or -1. */
  partner: number;
  /** Indices on the other side that satisfy the rules. */
  candidates: number[];
}
