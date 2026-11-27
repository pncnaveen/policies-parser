# PRD Quality Review — Policies Parser

## Overall verdict

The upload and search contract is concrete enough to build against: exact reply bodies, stable FR IDs, a `1198` oracle on `data-sheet.csv`, and Non-Goals that actually cut scope. It is not safe to treat as closed. Policy lookup, a Message nobody can read back, and a 70% CPU self-restart sit in one MVP with no shared thesis; UJ-1 contradicts the worker-thread rule; a zero-policy User is required and unreachable; and both Open Questions and the Assumptions Index say "None" while timezone, CPU measurement, and bad-row handling are still open.

## Decision-readiness — adequate

A builder can act on the API choices that are written as choices. Duplicate policy numbers are skipped and excluded from `{count}` (§4.1 FR-2, §5). v1 has no sign-in (§6, §9.2). The first row for a Username creates the User, and a later row "does not change the stored User fields" (§4.1). The CPU rule names a real cost: an upload interrupted by restart may leave stored Policies and "no upload response" (FR-9), and SM-C2 says not to raise the threshold to save that upload.

The pushback that does not land is the lookup key. Username is "the User's first name" (Glossary), search is "exact and case-sensitive" (§4.2), and two different people with the same first name become one User, with the second person's date of birth, address, phone, email, and gender discarded. That consequence is only a storage rule. It is not named as a trade-off, and §2.2's Non-Users list does not cover the person who is merged away. The sample file cannot expose it: the addendum states "`firstname` is unique on every row," so SM-1 can pass while the merge rule is wrong. §11 then says "None," so the objection has nowhere to sit.

### Findings

- **high** First-name identity silently merges people (§4.1, Glossary, §11) — "A later row with the same Username does not create a second User and does not change the stored User fields" means a second person who shares a first name loses their contact fields and their Policies attach to the first row's User. Search then returns that mix for `GET /policies/search?username={Username}`. The sample cannot catch it, and Open Questions are "None." *Fix:* State the trade-off in §4.1: same first name is the same User, later contact fields are dropped, and say so in UJ-2's edge case. If that is not acceptable, reopen it in §11.

- **low** Empty Message reuses the date error (FR-7) — "A missing or empty Message returns HTTP 400 and the exact body `Invalid date and time`." The body is testable, and it names the wrong failure, so a caller who forgot the text is told the clock was bad. *Fix:* Give that case its own plain-text body, or state in FR-7 that one error string covers every rejected `POST /message` on purpose.

## Substance over theater — strong

Dana is the only persona, and each journey is one of her API sessions (§2.3). There is no differentiation chapter and no novelty claim. §6 is product-specific: worker-thread parsing, a 60-second CPU read, a 70% restart, no token, Schedule Time as UTC, policy dates as calendar dates. The Vision cannot be dropped into a generic insurance PRD; it names the file types, first-name lookup, the Message reply, and the 70% restart. The Message and CPU features are specified with the same concrete bodies as upload. They are extra mechanisms, not copied furniture. That problem is scored under strategic coherence.

### Findings

None.

## Strategic coherence — thin

The policy half has a through-line. The jobs in §2.1 (load a file and see the inserted count, find one person's Policies by first name, see every User with a count and the Policies) match FR-1–FR-5, and SM-1 / SM-2 / SM-C1 test the bet that a repeat upload must not inflate the count.

The document never says why the other two mechanisms belong in that bet. The Vision adds them as peers: "A separate call accepts a Message and a future date and time," and "The service also watches CPU Utilization and restarts the Server when utilization rises above 70%." §8 correctly refuses a list, search, or cancel API for Messages, so the scheduled write has no product reader. §9.1 puts upload, search, aggregate, `POST /message`, and the CPU restart in one MVP with no ordering. SM-3 and SM-4 then certify the side mechanisms. The primary metrics never mention `GET /policies/aggregate`, which is a named job in §2.1 and the whole of UJ-2's second call. The PRD can "succeed" on SM-1–SM-4 while the book-wide read is wrong and while the support job and the restart rule fight each other.

### Findings

- **high** Three mechanisms, no thesis (§1, §4.4, §4.5, §9.1, §10) — Policy load and first-name lookup, an unreadable scheduled Message, and a self-restart at 70% CPU are co-equal MVP scope. Nothing in the Vision or §9 says which outcome the others are allowed to damage. SM-1 and SM-2 validate the policy book; SM-3 and SM-4 validate the other two mechanisms; FR-5 is in the jobs and absent from the metrics. *Fix:* Name one thesis (the book is loaded, counted, and readable by first name). Mark Message and CPU restart as separate constraints that must not redefine that thesis, and add a primary metric for FR-5.

- **medium** Counter-metric guards a threshold, and the book-wide job is unmeasured (§2.1, §10) — SM-C1 is a real counter to SM-2 ("Do not increase the uploaded count by inserting a policy number that is already stored"). SM-C2 does not counter a success metric. It says "Do not raise the CPU restart threshold above 70%" and then "The restart rule stays above 70%," which fights the previous sentence. FR-3 (skipped rows) and FR-5 (every User, with `count`) have no metric at all. *Fix:* Point SM-C2 at a product outcome, such as stored Policies and pending Messages still readable after a restart, with the threshold held at 70%. Add an SM for aggregate on `data-sheet.csv` and one for a file that skips a blank policy number.

## Done-ness clarity — thin

Happy-path replies are unusually testable. FR-1 names multipart upload, extension checks, HTTP 400 bodies `invalid file type` and `missing required column`, HTTP 200 `{count} policies uploaded`, and the oracle "`1198 policies uploaded`" for `data-sheet.csv` on an empty store. FR-4 and FR-5 name JSON fields. FR-6 and FR-7 name the Message bodies. An engineer can implement those strings.

Done is not knowable on the paths that will actually break a build. UJ-1 and FR-1 disagree about which thread parses the file. FR-5 requires a User with no Policies, and the write path cannot create one. FR-9's 70% line is not a defined measurement. FR-3 only defines empty policy number and empty Username; any other bad cell has no consequence. Those are the tests story work will have to invent.

### Findings

- **high** Upload journey contradicts the worker-thread rule (§2.3 UJ-1, FR-1, §6, addendum) — UJ-1 says "The service reads the file off the request thread and inserts each new Policy." FR-1 says "Parsing runs on worker threads." §6 repeats the worker-thread rule, and the addendum says ingest "must run on worker threads." A story taken from the journey will violate the requirement. *Fix:* Change the UJ-1 path so Dana's request waits, parsing runs on worker threads, and the HTTP reply is sent after insertion, matching FR-1.

- **high** Zero-policy User is required and unreachable (UJ-2, FR-5, FR-3, §8) — UJ-2 and FR-5 both require "A User with no Policies" to appear with "`count` 0 and an empty `policies` list." FR-3 says a row with an empty policy number or an empty Username "stores nothing for that row." §8 forbids deleting a Policy or a User. No other API creates a User. The consequence cannot be produced through the product. *Fix:* Delete the zero-policy consequence, or add an explicit write path that creates a User without a Policy. Do not leave a test that only passes by editing the database outside the API.

- **high** CPU Utilization has no measurement definition (Glossary, FR-9) — The glossary calls it "the percentage of CPU in use by the Server, read every 60 seconds." FR-9 says "One reading above 70% stops the Server process" and "at or below 70% does not restart." It does not say process versus whole machine, one core versus all cores, or an instantaneous sample versus an average over the minute. Two implementations can both match the words and restart on different loads. SM-4 ("a CPU Utilization reading above 70%") is not reproducible until that is fixed. *Fix:* Define the probe in FR-9: which OS counter, which normalization, the sample window, and that a single sample strictly greater than 70 starts shutdown.

- **medium** Bad cells and stored value types have no consequence (FR-1, FR-3, FR-4, FR-5, addendum sample profile) — FR-3 skips only an empty policy number or an empty Username. A mapped header that is present with a garbage date, a shifted column, or a non-date `dob` has no stated result: skip the row, reject the file, or store the raw text. FR-4 says policy dates are `YYYY-MM-DD`, and the sample happens to use that form (`2018-11-02`, `1960-02-11`), but the PRD never says input must already be that form, including Excel date cells on `.xlsx`. FR-5 lists `zipCode` and `phoneNumber` with no types. The sample zip `27101-3843` is not a number, and a numeric `zipCode` fails that row. Header match case is also unset, while extension case is explicitly ignored ("Letter case is ignored"). *Fix:* Add FR consequences for an unreadable date (skip versus HTTP 400), for header comparison (exact, case-sensitive match to the addendum names), and for JSON types (`zipCode` and `phoneNumber` as strings, `dob` as `YYYY-MM-DD` or null when blank).

- **medium** Message write is only partly testable (FR-6, FR-7, FR-8) — FR-6 says the record appears "At the Schedule Time" and contains "the text and that Schedule Time," with no field names and no tick (every second, or the minute of `HH:mm`). FR-7 says a past Schedule Time returns `mentioned date is already past` and does not say whether the current minute is past. FR-8 says a down Server writes the Message "once the Server is up," with no bound on how soon. The six collections in the addendum do not include a Message record. *Fix:* Name the stored fields, the comparison rule for "now" at minute resolution in UTC, the scheduler tick, and the maximum delay after restart before a due Message is written.

## Scope honesty — thin

§8 and §9.2 do real cutting work: no UI, no sign-in, no edit or delete, no email or phone as the Username, no Message list or cancel, no premium, no unmapped columns. Those are omissions a reader would otherwise invent, and they are written down.

The closure apparatus does not match that care. §11 is "None." §12 is "None." There are no `[ASSUMPTION]` tags and no `[NOTE FOR PM]` callouts. §0 promises inferred items are tagged and indexed. Several behaviors that change an implementation are stated as settled facts and are not in the addendum's user-stated constraints. The dangerous gaps are not the density of open items. They are hidden by the empty lists. On a PRD this specific, empty lists read as "build it."

### Findings

- **high** Open items are declared absent while load-bearing behavior is still open (§11, §12, §4.2, §4.4, FR-1, FR-9) — "The Schedule Time is UTC" (§4.4) is not in the addendum, which only says a caller-supplied date and time, and it is not tagged `[ASSUMPTION]`. The same is true of "exact and case-sensitive" search (§4.2) and of extension letter-case being ignored (FR-1). CPU measurement (FR-9) and the fate of a bad date cell (FR-3) are unspecified, not decided. Writing "None" under Open Questions and the Assumptions Index tells a downstream reader those calls are closed. *Fix:* Tag the inferences that were not confirmed, and put the undecided ones in §11: UTC versus the caller's zone, search case, extension case, the CPU probe, and bad-cell handling. Index every inline tag in §12.

- **medium** Redis is mandatory and assigned no behavior (addendum, §8, §9) — The addendum says "Redis is a required dependency; the PRD assigns it no product behavior" and that "where that pending state lives is an implementation choice." Redis is not an FR, not a Non-Goal, and not an open question. Scope neither includes a Redis job nor allows dropping Redis. *Fix:* Either name the product behavior Redis is there for (for example the pending Message that is not yet a Message record), or move Redis out of the non-negotiable stack and into an implementation option beside the pending-state choice.

## Downstream usability — adequate

This PRD is meant for the people who will design and build (§0), so extraction matters. The glossary is real and the IDs line up (see Mechanical notes). Each UJ names Dana and carries her context in the journey, not in a distant persona sheet. FR-4 and FR-5 can be pulled out as story seeds. The API table in §5 repeats the success and failure bodies without requiring the reader to reconstruct them.

Extraction breaks where the PRD and the addendum disagree, and where FR-5's zero-policy case and UJ-1's request thread cannot be implemented as written. Those two are scored under done-ness. The remaining extract gap is the stack behavior the addendum requires and the PRD never specifies.

### Findings

- **medium** Message path and Redis job cannot be sourced cleanly (addendum, §5, FR-6) — The addendum's mechanism is "A worker scheduler" at "`POST message/`". §5 and FR-6 specify `POST /message` and do not say the writer is a worker. The addendum's six collections (Agent, User, User's Account, Policy Category, Policy Carrier, Policy Info) have no Message fields, while FR-6 requires a stored Message. Redis is required and given no behavior. Architecture has to invent the route, the worker boundary, the collection, and the Redis role. *Fix:* Make the path identical in both files, state whether the scheduler is a worker, add the Message fields to the collection list, and point Redis at one job or drop it from the required stack.

## Shape fit — strong

The product is an internal, single-operator service, and the PRD says so: "Journeys are the API sessions a Support Specialist actually runs" (§2.3). Three short journeys for three sessions is the right weight, not a consumer-style journey map. Success metrics are operational (inserted count, a Message present only after its time, a restart that still serves search), which fits this shape. Stack, sample profile, and column mapping sit in the addendum, which §0 points to, instead of being mixed into the narrative. The document is a capability spec with light journeys. That matches the product. It is not over-formalized, and it is not a consumer product missing journeys.

### Findings

None.

## Mechanical notes

- **IDs.** FR-1–FR-9, UJ-1–UJ-3, SM-1–SM-4, SM-C1, and SM-C2 are contiguous and unique. FR-9's references to FR-4, FR-5, and FR-8 resolve. SM-1–SM-4 name the FRs they claim to validate. No dangling FR id.
- **Assumptions roundtrip.** No inline `[ASSUMPTION]` tags. §12 is "None." The index matches the body and is empty of the inferences noted under scope honesty.
- **Protagonists.** UJ-1, UJ-2, and UJ-3 each name Dana and restate her context in the journey.
- **Thread contradiction.** UJ-1 "request thread" versus FR-1, §6, and the addendum "worker threads." Scored above.
- **Paths.** PRD §5 uses `POST /policies/upload` and `POST /message`. The addendum uses `POST policies/upload` and `POST message/` (trailing slash, no leading slash on the message path).
- **Collection names.** Glossary and FRs say Account, Policy Category, Policy Carrier, and Policy. The addendum's table says "User's Account," "Policy Category (LOB)," "Policy Carrier," and "Policy Info." Message is in the glossary and missing from that table.
- **Search versus stored personal details.** §7 says fields are stored "so search and aggregation can return them." FR-4 search elements are `policyNumber`, `policyStartDate`, `policyEndDate`, `categoryName`, `companyName`, and `username`. Date of birth, address, phone, email, and gender are aggregation fields (FR-5), not search fields.
- **Title versus §11.** The subtitle is "Working title — confirm." §11 is "None."
- **SM-C2 wording.** "Do not raise the CPU restart threshold above 70%" and "The restart rule stays above 70%" do not say the same thing.
- **Sample versus rules the sample cannot exercise.** Addendum: 1,198 data rows, every `policy_number` unique, `firstname` unique on every row, `gender` blank on 463 rows, zip values such as `27101-3843`, dates such as `2018-11-02`. SM-1's `1198 policies uploaded` matches that profile if every row has a policy number and a first name. The sample does not contain a repeated Username, a second sheet, a non-ISO date, or a User with zero Policies.
