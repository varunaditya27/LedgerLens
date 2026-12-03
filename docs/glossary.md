<div align="center">

# Glossary

Every term used in LedgerLens, once, in plain words.

</div>

**Reconciliation.** Checking that two independent lists of the same money agree, and explaining every difference.

**Payment platform.** The company between a shop and its customers. It records each charge in its own list. Here, the left side.

**Bank record.** The bank's own entry for money that moved. Here, the right side.

**Reference id.** A code both lists carry for the same payment. When it exists and is unique, matching is trivial. Often it is missing.

**Paise.** One hundredth of a rupee. Money is stored as whole paise (₹500.75 is 50075) because decimals in computers drift.

**Candidate pair.** A payment and a bank record that satisfy the rules: same amount, shop, method and currency, record within the time window after the payment.

**Bipartite graph.** Dots in two groups with lines only between the groups. Payments on one side, records on the other.

**Matching.** A set of lines in which no dot is used twice. In this app, one payment to one record.

**Maximum matching.** A matching with as many lines as possible.

**Greedy matching.** Give each payment the first free record that fits, and never revisit. Fast, and wrong on lookalike payments.

**Augmenting path.** A route from an unmatched payment to an unmatched record that alternates between unused lines and current matches. Flipping every line on it grows the matching by one.

**Flow network.** A graph with a source and a sink where each line carries a limited amount. Used here with a limit of one per line.

**Residual graph.** The flow network after some flow is placed, showing what room is left, including reverse arcs that allow undoing a choice.

**Ford-Fulkerson.** Find a path with room left, push flow along it, repeat until none exists. **Edmonds-Karp** is the version that always takes the shortest such path, found by breadth-first search.

**Breadth-first search.** Looks at everything one step away first, then everything two steps away, and so on, so the first path it finds to a place has the fewest steps.

**Search trace.** The record of each search the algorithm makes: where it started, what it looked at in order, and the path it found. Shown on the How it works page in plain words, with the order of looking behind a Show the search button.

**Component.** A group of dots joined by lines, separate from every other group. Lookalike payments form components; each is solved alone.

**Certain pair.** A match that appears in every maximum matching. Safe to trust under the rules.

**Ambiguous pair.** A match for which another equally large matching exists. Needs a person.

**Outbid.** Records fit a payment, but better-placed payments took them all.

**Orphan.** A bank record with no payment behind it. Shown as "No payment".

**Precision and recall.** Of the pairs the engine reported, the share that are right (precision). Of the true pairs, the share the engine found (recall).

**Lookalike payments.** Payments with the same amount, shop and method, close enough in time that one bank record could belong to either. The cause of ambiguity.

**Decision.** A ruling a person makes on one pair: confirm it or reject it. Confirmed pairs are fixed first and everything else works around them; rejected pairs are never used. Saved in the browser, by id.

**Amount tolerance.** How far two amounts may differ and still count as the same payment, for fees or rounding. Default zero.

**Matching window.** How long after a payment its bank record may arrive. Default three minutes.

**Source and sink.** The two special points of a flow network. Flow starts at the source, passes through a payment and a record, and ends at the sink.

**Reverse arc.** An arc that lets flow be taken back. In matching it is how an earlier choice gets undone.

**Hopcroft-Karp.** A faster way to find the same maximum matching. It finds a whole layer of shortest augmenting paths at a time, which pays off on very large files.

**Column mapper.** The step that asks which column of an uploaded file is the amount, the time and so on, and shows what will be read before loading it.
