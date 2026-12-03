<div align="center">

# LedgerLens report

Automated payment reconciliation with maximum bipartite matching.

</div>

## 1. The problem in plain words

A shop takes payments through a payment platform. The platform keeps its own list of what it charged. Later the bank sends a second list of what actually moved. Both lists describe the same money, but they were written by different systems, so they disagree in small ways: times differ by a minute or two, some records are missing, and often there is no shared id to line them up.

Checking that the two lists agree is called reconciliation. Someone has to answer, for every payment: which bank record is this? If none, where did the money go?

The simplest approach walks down the first list and gives each payment the first unused bank record that fits (same amount, same shop, same payment method, bank record within three minutes after the payment). This is called greedy matching. It fails on a small, ordinary case.

| Payment | Amount | Time |   | Bank record | Amount | Time |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | ₹500 | 10:00 |   | S1 | ₹500 | 10:03 |
| T2 | ₹500 | 10:02 |   | S2 | ₹500 | 10:01 |
| T3 | ₹850 | 10:05 |   | S3 | ₹850 | 10:06 |

T1 fits S1 and S2, and greedy gives it S1, which is first in the bank's file. T2 fits only S1 (S2 is stamped before T2 happened), so T2 now has nothing. Greedy reports ₹500 as unreconciled. Nothing is wrong with the money. The method lost it.

## 2. The idea

Treat the two lists as two sides of a graph. Each payment is a dot on the left, each bank record a dot on the right, and a line joins every pair the rules allow. A matching is a set of lines where no dot is used twice. A maximum matching is the largest such set.

Greedy never changes its mind. Maximum matching does, using an augmenting path: start at an unmatched payment, step along a line to a bank record, and if that record is taken, step back along its current match to the payment that holds it, then on to a different record. Flip every line along the way. Each flip adds exactly one match. When no such path exists, the matching is the largest possible (Berge, 1957).

In the example: T2 takes S1, T1 gives it up and moves to S2. Three of three.

## 3. The algorithm

Build a flow network: a source, one node per payment, one node per bank record, a sink. Source to every payment, every allowed pair, every record to sink, all with capacity 1. The largest flow equals the largest matching, and because capacities are whole numbers, the flow splits into whole paths (the integrality theorem).

The flow is found with Ford-Fulkerson using breadth-first search to choose each augmenting path, which is Edmonds-Karp. Reverse arcs in the residual graph are what let a path "step back" along an existing match. The code is in `src/engine/flow.ts` and `src/engine/matching.ts`.

Cost: every augmentation is one breadth-first search, O(V + E). There are at most min(n, m) augmentations. Before searching, the graph is cut into connected components and each is solved on its own network, so the cost follows the largest tangle of lookalike payments, not the size of the file.

Finding the candidate pairs naively compares every payment with every record, O(n·m). The engine instead groups records by amount, shop and method, sorts each group by time, and binary-searches the three-minute window. Both versions are tested to give identical results.

## 4. What maximum does not guarantee

Two payments of ₹500 at the same shop, and two records of ₹500 that fit both: swapping them gives another matching of the same size. The maximum matching cannot tell which is true.

For a maximum matching M, a matched pair is in every maximum matching unless one of these holds:

1. its record can be reached from an unmatched payment along an alternating path,
2. its payment can be reached from an unmatched record along an alternating path,
3. it lies on an alternating cycle.

Those three cases are found in one linear pass (`src/engine/ambiguity.ts`). Pairs that survive are called certain. The rest are called ambiguous and sent to a person. Tests check this against exhaustive enumeration of every maximum matching on 300 random small graphs: the flagged set is exactly right.

## 5. The pipeline

1. Records that share a unique reference id are paired first, with no graph. If the amounts differ, the pair is a wrong-amount case.
2. The remaining records go through candidate generation and maximum matching, then the ambiguity check.
3. Leftovers that agree on shop, method, currency and time, and differ only in amount, are paired as wrong-amount cases.

Every record ends with one verdict: verified, certain, ambiguous, wrong amount, outbid (records fit but others claimed them), no record, or no payment (bank record with nothing behind it).

## 6. The person in the loop

A flagged pair needs a decision, so the workbench lets you make one. Confirming a pair fixes it before matching starts and everything else works around it, which usually turns its twin from ambiguous to certain. Rejecting a pair removes it from the graph, so the matcher must find another answer. Decisions are keyed by payment and record id, saved in the browser, and can be downloaded. The matching window and the amount tolerance are also settings, because real banks have their own delays and fees.

## 7. Real files

Real bank exports do not use our column names. The workbench reads any CSV, guesses the amount, time, shop and reference columns from common header names, shows what it will read, and tells you which rows it cannot read. A time with no zone is read as India time. If the shop column is missing, every record counts as the same shop; if it is present in both files, the names must be written the same way.

## 8. Scale

Edmonds-Karp finds one augmenting path per search. Hopcroft-Karp finds a whole layer of shortest paths per pass and needs about the square root of the vertex count in passes, so large days use it. Both are tested to find the same maximum size on 300 random graphs and on a 3,000-payment simulated day. Matching runs in a background worker so the page stays responsive, and the worker steps aside for the main thread if the browser cannot run it.

How far does it go? One simulated day was matched at each size below. The time covers the whole matching call: finding candidate pairs, matching, and checking which pairs are certain. It was measured in a test script on one laptop, not on a server, and the data is simulated.

| Payments in the day | Time, maximum | Time, greedy | True pairs found, maximum | True pairs found, greedy | Certain pairs that were right | Sent to a person |
| --- | --- | --- | --- | --- | --- | --- |
| 2,000 | 22 ms | 7 ms | 96.0% | 94.6% | 99.94% | 137 |
| 50,000 | 0.25 s | 0.12 s | 96.8% | 95.2% | 99.95% | 2,942 |
| 100,000 | 0.38 s | 0.24 s | 96.7% | 95.1% | 99.94% | 6,047 |
| 250,000 | 1.1 s | 1.0 s | 96.6% | 95.0% | 99.95% | 15,101 |
| 500,000 | 3.0 s | 1.9 s | 96.7% | 95.1% | 99.95% | 30,098 |

What the table shows:

- Time grows a little faster than the size, from 22 ms to 3 seconds as the day grows 250 times. Half a million payments is well inside what a browser tab can do: the workbench matched 500,000 in about 2.5 seconds in Chromium.
- Greedy is faster because it does less, but it finds fewer true pairs at every size, about 1.6 points fewer at 500,000. That is roughly 8,000 more true pairs found by maximum matching in one day.
- Accuracy does not fall as the day grows, because the simulated platform gets more shops as it grows (one for every 330 payments, never fewer than six). Each shop sees about the same amount of traffic at every size.

What happens when that is not true? The last test holds the shops at six while the day grows to 500,000, so about twelve payments a second land on six shops and many look alike.

| 500,000 payments, six shops | Time | True pairs found, maximum | True pairs found, greedy | Certain pairs that were right | Sent to a person |
| --- | --- | --- | --- | --- | --- |
| Crowded | 3.2 s | 78.1% | 76.6% | 99.1% | 133,852 |

Accuracy drops because there is less to tell payments apart, not because the algorithm struggles with size. The engine reacts correctly: it sends 134,000 pairs to a person instead of guessing, and the pairs it still calls certain are right 99.1% of the time. Crowding, not volume, is what makes reconciliation hard, and the matching never hides it.

Experiments times both algorithms up to 500,000 payments. Comparing every pair stops at 10,000 and Edmonds-Karp at 50,000, because beyond that they would freeze the tab.

## 9. Experiments

Real payment data is private, so the experiments use a seeded simulator (`src/engine/simulate.ts`). It writes the true pairing first, then damages the bank file: some records dropped, references lost, fees shaved off amounts, stray records added, and the file shuffled into the bank's own order. The matcher never sees the true pairing; it is used only to score the result.

The Lab screen reruns these in the visitor's browser. Setup: 2,000 payments, every reference lost, 2% of records missing, 1% strays, averaged over three seeded days, lookalike payments from 0% to 70%.

- At 70% lookalikes, maximum matching finds 6.7 percentage points more of the true pairs than greedy.
- Pairs the engine calls certain were right at least 99.9% of the time at every difficulty. Across all pairs, accuracy falls to about 56% at 70% lookalikes, which is why 63% of pairs are sent to a person there.
- Comparing every pair took a few milliseconds at 1,000 payments and a few hundred at 10,000 in one browser run. Indexed candidate search and the matching itself each stayed under about fifteen milliseconds at 10,000.

Timings depend on the machine. The accuracy numbers are repeatable because the simulator is seeded.

## 10. Limits

- One payment to one bank record. Banks usually pay out many payments in one deposit, and refunds, fees, chargebacks and currency conversion change amounts. None of that is modelled.
- The matching rules (same amount, shop, method, three-minute window) are assumptions. A real bank has its own delays. The window is a setting.
- Certain means certain under the rules. If a rule is wrong, a certain pair can be wrong; the 99.9% above comes from strays that look like real records.
- The simulator is not real data. Its numbers show the shape of the effect, not what any real company would see.
- Maximum matching is the right count, not proof of who paid whom. Ambiguous pairs need a human, and now the app lets one decide.
- Decisions and settings live in this browser only. There is no account and no sync between devices.
- Uploaded files are read in the browser and never sent anywhere. Files over 40 MB are refused; split them by month.

## 11. Where to look in the code

| Idea | File |
| --- | --- |
| Flow network, Edmonds-Karp | `src/engine/flow.ts` |
| Matching and greedy baseline | `src/engine/matching.ts` |
| Certain versus ambiguous | `src/engine/ambiguity.ts` |
| The three-pass pipeline | `src/engine/reconcile.ts` |
| Candidate search | `src/engine/candidates.ts` |
| Simulator and scoring | `src/engine/simulate.ts`, `src/engine/metrics.ts` |
| Review decisions | `src/engine/reconcile.ts`, `src/components/pages/workbench.tsx` |
| File importer | `src/engine/table.ts`, `src/components/pages/column-mapper.tsx` |
| Hopcroft-Karp | `src/engine/hopcroft.ts` |
| The flow network as drawn | `src/engine/network.ts`, `src/components/network-view.tsx` |
| Tests: engine, components, browsers | `src/engine/engine.test.ts`, `src/components/components.test.tsx`, `e2e/app.spec.ts` |
