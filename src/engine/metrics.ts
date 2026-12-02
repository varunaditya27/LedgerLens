import { isPaired, type Result } from "./reconcile";

export interface Score {
  predicted: number;
  correct: number;
  truePairs: number;
  precision: number;
  recall: number;
  /** Pairs flagged for human review (ambiguous). */
  flagged: number;
  /** Precision over the pairs the engine did NOT flag. */
  confidentPrecision: number;
}

/** Score a result against the hidden truth. The matcher never sees `truth`. */
export function score(result: Result, truth: number[]): Score {
  let predicted = 0;
  let correct = 0;
  let flagged = 0;
  let confident = 0;
  let confidentCorrect = 0;
  result.internal.forEach((row, i) => {
    if (!isPaired(row.status)) return;
    predicted++;
    const ok = row.partner === truth[i];
    if (ok) correct++;
    if (row.status === "ambiguous") flagged++;
    else {
      confident++;
      if (ok) confidentCorrect++;
    }
  });
  const truePairs = truth.filter((j) => j !== -1).length;
  return {
    predicted,
    correct,
    truePairs,
    precision: predicted ? correct / predicted : 1,
    recall: truePairs ? correct / truePairs : 1,
    flagged,
    confidentPrecision: confident ? confidentCorrect / confident : 1,
  };
}
