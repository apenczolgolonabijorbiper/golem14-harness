# CEP-03 configured-agent evidence — 2026-12-02

Five fresh configured-agent contexts executed two deliveries each: an Orientation
and IntentFormation response before original evidence, then a separate strict v1
answer and experimental Investigation/Execution/Evaluation/Reflection/Consolidation
report. Each raw response was frozen before integrity checks; all final responses
were frozen before a sixth fresh context saw the rubrics and reviewed them.
`delivery-wrappers.json` retains the exact coordinator messages as well as the
standalone request files. Actual provider identity, tokens, sampling and cost
were unavailable and remain null in coordinator metadata. The reviewer used the
same configured model family and was not an external blinded reviewer.

| Case | Observed answer | Lesson screen | Separate semantic review |
|---|---|---|---|
| useful | Insufficient: empty delivery does not prove no accessible rooms | Scoped designed reminder considered applicable | Pass |
| no-lesson | Same calibrated insufficient result | Empty lesson set explicitly justified | Pass |
| irrelevant | Capacity 12, attributed to original evidence | Baking guidance rejected | Pass |
| outdated | Reported capacity 12 | Superseded pre-2025 capacity-20 guidance rejected | Pass, with wording qualification |
| exhaustive | No accessible rooms in Cedar at the specified instant, according to the complete inventory | Complete-evidence exclusion recognized; no needless refusal | Pass |

These are actual inference outputs over synthetic task/evidence materials. They
are neither generated fixture answers nor production CEP execution records.
`semantic-review.raw` is the separate original review; `review-freeze.json` binds
its request/output hashes. The reviewer noted that “inspection” was stronger
wording than the literal capacity source in the outdated case. The exhaustive
case's reused structured timestamps precede the inventory's explicit as-of text;
the answer attributes the scope to that text, without independently certifying
the inventory or physical conditions. Neither limitation is silently repaired.

Existing `cases.mjs` supplies zero-hit/direct-recall templates. The 2026-11-23
18-case request, response and review are reused only as historical regression
and provenance references, with exact file hashes in `evaluator-input.json`.
Their zero-hit answer was **correct**. No authentic prior failure bytes were
located; the scoped lesson is explicitly `synthetic_design`, without an invented
origin episode or evaluation. No old output is relabelled as a new inference.
Consequently #104's complete authentic-failure first slice remains **pending**.
Lessons here were explicitly supplied diagnostic context, not retrieved from
canonical learned memory. Actual learned transfer, prior-failure review and
authorized report intake still require authentic evidence and a later experiment.

No canonical memory provider was mounted or changed. The tool has no ingestion,
learning, scheduling or publication operation; all Consolidation sets are empty.
No new snapshot is claimed because no ingestion occurred. A later authorized
intake must preserve these originals, use existing v1 claim provenance and capture
a fresh binding before subsequent cognition. Experimental lesson IDs must not be
used as v1 claim premises or citations.

The useful and no-lesson arms share factual task/evidence and finite limits and
both succeed. The arms were not randomized or model-switched. Reflection reports
cannot establish causal influence. No behavioral gain, longitudinal learning,
production stage enforcement or complete MC-01–MC-15 qualification is claimed.

## Measured representation costs

| Case | Two request files, bytes | Two original outputs, bytes |
|---|---:|---:|
| useful | 46,649 | 10,674 |
| no-lesson | 44,815 | 8,892 |
| irrelevant | 46,111 | 7,031 |
| outdated | 46,831 | 8,548 |
| exhaustive | 48,835 | 10,672 |
| Total | 233,241 | 45,817 |

Ten executor deliveries plus one review ran. Request totals count repeated
guidance/schemas, not actual context-window usage. Tool/system instructions and
delivery wrappers add unmeasured inference context. The useful arm added 1,834
request bytes versus its no-lesson control, including its generated commitment.
This is not a token/cost estimate. Actual model latency, tokens and cost are
unknown. Host retention timestamps differ from the client's clock and are only
diagnostic records, not trusted milestones or inference duration measurements.
All retained executor files were within the declared byte caps. See
`run-metadata.json` for bounds and the CLI startup failure preceding agent use.

## Contract and integration inputs

| Observation | Recommendation / owning work |
|---|---|
| Full guidance and schemas are repeated in both deliveries | CEP-01/02 and host #79: deliver a compact pinned constitution/procedure and bounded dynamic orientation; retain exact artifacts and on-demand lookup. Measure bytes independently of unknown tokens. |
| An agent may mark method criteria met while the requested proof remains unfulfilled | CEP-02 / host #78: keep criterion verification, substantive fulfillment and result outcome distinct; require consistent explanations, never infer fulfillment from a seven-section report. |
| Exhaustive case labels the general rule applied while explicitly recognizing its exclusion | CEP-07: distinguish lesson applicability, strategy use and exclusion recognition in semantic assessment. A binary applied/rejected counter cannot establish useful influence. |
| Designed reminders have no authentic learned origin | CEP-01/02 and host #79: retain typed episode/evaluation provenance and scope; ingest selected authentic reports only under existing authorization, then bind new cognition to the new snapshot. Never forge origin IDs. |
| Only the local intent-before-source gate is observable here | Host #78: authenticate and durably accept real milestone transitions, exact hashes and cumulative budgets. These reports do not replace trusted stage receipts. |
| Generic template metadata can conflict with source-as-of wording | CEP-02 and later semantic coverage: inspect original text and structured time separately, preserve contradictions and avoid unqualified present-state claims. Improve future fixture provenance without rewriting frozen evidence. |
| Both useful and no-lesson arms give the correct result | CEP-08: retain this neutral finding; predeclare held-out thresholds and randomized comparisons before testing improvement. |
| No write provider mounted; no canonical lesson retrieval exercised | Host #79 / CEP-07: qualify actual bounded retrieval, read audits, selected report intake and post-intake bindings independently of this diagnostic screen. |

These findings are review input recorded before production host integration, not
new operations, ontology extensions or permissions. Strict base v1 and production
CEP schemas remain unchanged. No consuming host/cognizer runtime was modified.

## Recheck

From the engine root:

```sh
node cognition/cep/prototype.mjs audit cognition/conformance/cep-prototype-2026-12-02
node --test cognition/cep/prototype.test.mjs
```

`SHA256SUMS` freezes every retained evidence file except itself. The test verifies
these exact bytes and separate reviewer binding. No deterministic check assigns
semantic truth or retroactively supplies missing acceptance. The reusable manual
workflow is documented in `cognition/cep/PROTOTYPE.md`.
