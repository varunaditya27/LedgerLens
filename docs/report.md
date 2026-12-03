<div align="center">

# LedgerLens report

Automated payment reconciliation with maximum bipartite matching.

</div>

## 1. The problem in plain words

A shop takes payments through a payment platform, which keeps its own list of what it charged. Later the bank sends a second list of what actually moved. The two lists describe the same money but come from different systems, so they disagree: times differ by a minute or two, some records are missing, and often there is no shared id.

Checking that the lists agree is called reconciliation. For every payment: which bank record is this, and if none, where did the money go?

The simple method walks down the payments and gives each one the first unused bank record that fits (same amount, shop and payment method, bank record within three minutes after the payment). This is greedy matching. It fails on a small, ordinary case.

| Payment | Amount | Time |   | Bank record | Amount | Time |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | ₹500 | 10:00 |   | S1 | ₹500 | 10:03 |
| T2 | ₹500 | 10:02 |   | S2 | ₹500 | 10:01 |
| T3 | ₹850 | 10:05 |   | S3 | ₹850 | 10:06 |

T1 fits S1 and S2, and greedy gives it S1. T2 fits only S1 (S2 is stamped before T2 happened), so T2 gets nothing and ₹500 is reported as unreconciled. The money is fine. The method lost it.

## 2. The idea

Draw each payment as a dot on the left, each bank record as a dot on the right, and a line between every pair the rules allow. A matching is a set of lines that share no dot. A maximum matching is the largest such set.

Greedy never changes its mind. Maximum matching does, by following an augmenting path: start at an unmatched payment, step to a bank record, and if that record is taken, step back to the payment holding it and on to a different record. Flipping every line on the path adds exactly one match. When no such path exists, the matching is the largest possible (Berge, 1957). In the example, T2 takes S1 and T1 moves to S2: three of three.

## 3. The algorithm

Build a flow network: a source, one node per payment, one per bank record, and a sink, with a capacity of 1 on every arc. The largest flow equals the largest matching, and because capacities are whole numbers the flow splits into whole paths (the integrality theorem).

Edmonds-Karp finds the flow by choosing each augmenting path with a breadth-first search. Reverse arcs in the residual graph let a path step back along an existing match. See `src/engine/flow.ts` and `src/engine/matching.ts`.

Each augmentation costs one search, O(V + E), and there are at most min(n, m) of them. The graph is first cut into connected components that are solved separately, so the cost follows the largest tangle of look-alike payments, not the file size.

Finding candidate pairs by comparing everything with everything is O(n·m). The engine instead groups records by amount, shop and method, sorts each group by time, and binary-searches the window. Both versions are tested to give identical results.

## 4. What maximum does not guarantee

Two ₹500 payments at one shop and two ₹500 records that fit both can be paired two ways with the same size. The count is right, but the pairs may not be.

For a maximum matching M, a matched pair is in every maximum matching unless:

1. its record can be reached from an unmatched payment along an alternating path,
2. its payment can be reached from an unmatched record along an alternating path, or
3. it lies on an alternating cycle.

One linear pass finds all three (`src/engine/ambiguity.ts`). The pairs that survive are certain; the rest are ambiguous and go to a person. Tests compare this with exhaustive enumeration of every maximum matching on 300 random small graphs, and the flagged set is exactly right.

## 5. The pipeline

1. Records sharing a unique reference id are paired first, with no graph. If the amounts differ, it is a wrong-amount case.
2. The rest go through candidate search, maximum matching and the ambiguity check.
3. Leftovers that agree on shop, method, currency and time but differ in amount are paired as wrong-amount cases.

Every record ends with one verdict: verified, certain, ambiguous, wrong amount, outbid (records fit but others claimed them), no record, or no payment (a bank record with nothing behind it).

## 6. The person in the loop

Confirming a pair fixes it before matching starts and everything else works around it, which usually turns its twin from ambiguous to certain. Rejecting a pair removes it from the graph, so the matcher must find another answer. Decisions are saved in the browser by payment and record id and can be downloaded. The matching window and amount tolerance are settings, because real banks have their own delays and fees.

Real exports do not use our column names. The workbench reads any CSV, guesses the amount, time, shop and reference columns, shows what it will read, and says which rows it cannot. A time with no zone is read as India time. Files over 40 MB are refused. Files never leave the browser.

## 7. Scale

Hopcroft-Karp finds a whole layer of shortest paths per pass, in about the square root of the vertex count passes, so large days use it. It matches Edmonds-Karp on 300 random graphs and on a 3,000-payment simulated day. Matching runs in a background worker so the page stays responsive, with the main thread as a fallback.

One simulated day per size, timed in a test script on one laptop. Time covers the whole call: candidates, matching and the certain-or-ambiguous check.

| Payments | Time, maximum | Time, greedy | True pairs found, maximum | True pairs found, greedy | Certain pairs right | Sent to a person |
| --- | --- | --- | --- | --- | --- | --- |
| 2,000 | 22 ms | 7 ms | 96.0% | 94.6% | 99.94% | 137 |
| 50,000 | 0.25 s | 0.12 s | 96.8% | 95.2% | 99.95% | 2,942 |
| 100,000 | 0.38 s | 0.24 s | 96.7% | 95.1% | 99.94% | 6,047 |
| 250,000 | 1.1 s | 1.0 s | 96.6% | 95.0% | 99.95% | 15,101 |
| 500,000 | 3.0 s | 1.9 s | 96.7% | 95.1% | 99.95% | 30,098 |

- Time grows from 22 ms to 3 s while the day grows 250 times. In the browser a 500,000-payment day takes a few seconds.
- Greedy is faster but finds about 1.6 points fewer true pairs at 500,000, roughly 8,000 pairs a day.
- Accuracy holds because the simulated platform gains a shop for every 330 payments (never fewer than six), so each shop sees similar traffic at every size.

When the shops stay at six, about twelve payments a second land on six shops and many payments look alike:

| 500,000 payments, six shops | Time | True pairs found, maximum | True pairs found, greedy | Certain pairs right | Sent to a person |
| --- | --- | --- | --- | --- | --- |
| Crowded | 3.2 s | 78.1% | 76.6% | 99.1% | 133,852 |

Accuracy falls because there is less to tell payments apart, not because size hurts the algorithm. The engine sends 134,000 pairs to a person instead of guessing, and the pairs it still calls certain are right 99.1% of the time. Crowding, not volume, makes reconciliation hard.

Experiments times both algorithms up to 500,000 payments. Comparing every pair stops at 10,000 and Edmonds-Karp at 50,000, where they would freeze the tab.

## 8. Experiments

Real payment data is private, so the experiments use a seeded simulator (`src/engine/simulate.ts`). It writes the true pairing first, then damages the bank file: records dropped, references lost, fees shaved off amounts, stray records added, order shuffled. The matcher never sees the truth; it is used only for scoring.

Experiments reruns these in your browser: 2,000 payments, every reference lost, 2% of records missing, 1% strays, three seeded days averaged, look-alike payments from 0% to 70%.

- At 70% look-alikes, maximum matching finds 6.7 percentage points more true pairs than greedy.
- Certain pairs were right at least 99.9% of the time at every difficulty. Across all pairs accuracy falls to about 56% at 70% look-alikes, so 63% of pairs go to a person.
- Comparing every pair took a few milliseconds at 1,000 payments and a few hundred at 10,000 in one browser run. Indexed search and the matching each stayed under about fifteen milliseconds at 10,000.

Timings depend on the machine. Accuracy is repeatable because the simulator is seeded.

## 9. Limits

- One payment to one bank record. Banks usually pay many payments in one deposit, and refunds, fees, chargebacks and currency conversion change amounts. None of that is modelled.
- The rules (same amount, shop, method, three-minute window) are assumptions. The window is a setting.
- Certain means certain under the rules. If a rule is wrong, a certain pair can be wrong; the 99.9% above comes from strays that look like real records.
- The simulator is not real data. Its numbers show the shape of the effect, not what a real company would see.
- Maximum matching gives the right count, not proof of who paid whom. Ambiguous pairs need a person.
- Decisions and settings live in this browser. No account, no sync.

## 10. Where to look in the code

| Idea | File |
| --- | --- |
| Flow network, Edmonds-Karp | `src/engine/flow.ts` |
| Matching and greedy baseline | `src/engine/matching.ts` |
| Hopcroft-Karp | `src/engine/hopcroft.ts` |
| Certain versus ambiguous | `src/engine/ambiguity.ts` |
| Pipeline and decisions | `src/engine/reconcile.ts` |
| Candidate search | `src/engine/candidates.ts` |
| Simulator and scoring | `src/engine/simulate.ts`, `src/engine/metrics.ts` |
| File importer | `src/engine/table.ts`, `src/components/pages/column-mapper.tsx` |
| The flow network as drawn | `src/engine/network.ts`, `src/components/network-view.tsx` |
| Tests | `src/engine/engine.test.ts`, `src/components/components.test.tsx`, `e2e/app.spec.ts` |
