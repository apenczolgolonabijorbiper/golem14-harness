# CEP-02 validation scope — 2026-12-02

Contract 1.0.0 remains separate from the Harness release. Base task, context,
result and learning schemas and the retained 18-case cognition corpus are
unchanged. Base capability enumeration does not advertise CEP. No consuming
runtime or application instance is modified.

## Public interfaces and trust boundary

`server/cognitive-execution.mjs` exposes `validateCepInputs`, `validateCepNegotiation`,
`validateCepMilestone`, `inspectCepHistory`, `validateCepCandidate`,
`validateCepReport`, `validateCepFinalReceipt`, `validateCepRetention`,
`resolveCepReference`, `cepOutput`, `cepReference` and `cepSubmissionDigest`.
Validators throw errors with common-schema `code`. Pure validation returns the
validated record. `checkCepShape`/`readCepArtifact` support the bounded schemas.

The host supplies authoritative task, descriptor/orientation bytes, delivered
inventory, accepted payload/receipt history, base delivery audit, actual outputs,
opened round and terminal state. These are never copied from executor reports.
The host authenticates the principal/current scope, pins selected application
guidance, authenticates the inventory and persists acceptance before acknowledgment.
No validator or matching hash authenticates an arbitrary uploaded inventory.
Embedded intents are retained as the exact `JSON.stringify` form of the accepted
intent object for the separate intent reference; the original milestone bytes
are independently retained and hashed unchanged.

Read-only prose is never interpreted as an instruction to mutate memory. Exact
follow-up objects additionally require host positive operational classification
(`operationalFollowUps`: SHA-256 of their JSON UTF-8). This review is a host
responsibility; schema validation cannot establish the meaning of arbitrary prose.
Only existing reviewed hypothesis publication is possible outside these validators.

## Observed deterministic coverage

`runtime.test.mjs` uses a standalone volatile record host, with existing public
base session/result/learning contracts. It requires actual accepted receipt
sequence and exact output hashes. Its tests are synthetic and dispatch no model.

| Requirement | Executed coverage |
|---|---|
| R01–R05; CEP-D01–D08 | Explicit protocol identity, preserved application guidance, seven stages, skipped stage rejection, actual acknowledgments, criteria commitment, intent supersession and invalidation |
| R07–R09; CEP-D09–D14, D18–D25, D35, D37–D38 | Revision/round/request budgets, retry identity, competing revisions, scope fencing, interrupted prefixes, required/optional memory, forged receipts/lessons, read-only candidates, elapsed downtime |
| R11–R15; CEP-D06, D23–D26, D30–D31 | Strict relationships, candidate experiment metadata, separate candidate bytes, report/current-assessment parity, immutable accepted output binding, exact final receipt/submission replay |
| R17, R19; CEP-D33 (inventory integrity subset) | Inactive hash-pinned profile, schemas/specification/fixture alignment, embedded versioned retained-artifact closure, missing/tampered reference rejection |
| Existing cognition | Strict base result/learning validators reused; retained 18-case corpus and prior evidence preserved by repository regression checks |

Additional portable input/output goldens are named `cep-*` in
`portability/fixtures/cases.json`; the JSONL adapter exposes eight explicitly
optional deterministic validator operations. They grant no execution capability.
The original `fixtures.json` case designs remain marked designed_not_run: those
entries describe complete future host/agent scenarios, not claims that the test
host qualified production durability or semantic behavior.

`acceptance.json` retains one deterministic episode: original milestone and
receipt bytes, exact staged output bytes, final receipt and trusted test-host
environment. Tests verify all original byte lengths/digests and the final chain.
It is a synthetic software trace, without any model invocation or semantic verdict.

## Deliberate remaining integration work

The independent test host models idempotent atomic acceptance with a synchronous
injected persistence boundary. It has no production authentication, durable disk
backend, scheduler, remote transport or runtime restore. Its successful receipt
is authentic only within that host's retained test inventory. The persistence
failure test verifies no acknowledgment before its callback succeeds; it does not
simulate an operating-system crash or qualify Chelm storage. Production loss of
acknowledgment/restore/reassignment/concurrent-worker testing remains in host
#78/#79 and the later package-combination qualification work.

`cep-retention.schema.json` versions an embedded artifact inventory, without any
new host filesystem paths. Its validator checks exact hashes and typed reference
closure (including references nested in CEP records). Complete host checkpoints
must also embed exact protocol files, base audit, original/sealed uploads and
current ownership fencing under their own versioned checkpoint contracts. Old
checkpoint formats gain no CEP support. Memory-only export excludes episodes.

The test host conservatively freezes result bytes after Execution; changed
results require an allowed intent revision. It does not implement a separate
formatting-only repair route. It returns a valid missing-evidence episode; it
does not determine semantic fulfillment or independently publish learning.
Actual agent instruction following, lesson influence, semantic learning and
behavioral improvement remain unmeasured, as do the original semantic studies
MC-01–MC-15. No deterministic test is evidence of those outcomes.

Subsequent CEP-03 evidence is separately retained in
`cognition/conformance/cep-prototype-2026-12-02/`; see `PROTOTYPE.md`. That manual
five-case inference screen does not change the deterministic acceptance trace
above or qualify production durability, canonical lesson retrieval or improvement.
