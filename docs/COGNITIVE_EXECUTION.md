# Cognitive Execution Protocol 1.0.0 (CEP-01)

**Frozen protocol; optional validators implemented, production bindings inactive.**
The architecture is issue [#102](https://github.com/apenczolgolonabijorbiper/golem14-harness/issues/102);
the validators and independent test host are
[#103](https://github.com/apenczolgolonabijorbiper/golem14-harness/issues/103),
under [#101](https://github.com/apenczolgolonabijorbiper/golem14-harness/issues/101).
`cognitive-execution-v1`, `cep-status`, `cep-milestone` and `execution.json` become
usable only after separately negotiated host, Harness validator and executor
support ships. Current cognitive task/context/result/learning v1 bytes and APIs
remain unchanged. A package version or this document alone grants no capability.

The decision and current-code review are in
[ADR 0001](adr/0001-cognitive-execution.md); [contract inventory](../cognition/cep/contract.json)
pins the schemas, constitution, procedure, transitions and fixture design.
MUST/SHALL remain requirements on complete conforming bindings; the public
deterministic validators implement the subset documented in
[validation coverage](../cognition/cep/VALIDATION.md). They do not authenticate a
caller, persist a production assignment or dispatch inference. Implementations freeze exact contract inputs;
changed accepted semantics require another contract version and explicit agreement.

## Ownership, authority and identity

Harness owns meanings, strict shapes, portable rules and future deterministic
validators. The host owns authentication, immutable context, durable acceptance,
receipts, cancellation, publication and scheduling. Cognizers/independent agents
supply bounded summaries and proposals; application/Eliash supplies observations
and outcome feedback via authorized intake. No component needs SQLite, MCP, a
universal ontology registry, an action executor or a specific model.

`scope` is the exact tuple `{episode_id, task_id, task_revision, work_id, attempt,
binding:{instance_id,snapshot_id,guidance_id}}`. IDs are opaque and case-sensitive;
lookups are scoped to the authenticated instance and principal. Host revision is
not task revision, intent revision, upload revision or whole-runtime checkpoint
version. No model-supplied ID conveys authority.

`cognitive_system_id` SHALL equal the existing stable host runtime identity
(Chelm `runtime_id`, already used as `binding.instance_id`); a different host uses
its existing stable instance identity. Preserve it across model replacement,
provider replacement and authorized whole-runtime restore. An intentional fork
gets a new runtime/instance ID and retains an origin link, never two active owners
of one restored identity. No model-specific second identity is created. Each new
assignment/reassignment gets a new linked episode; abandoned workers cannot finish
another worker's stages. Task continuation increments task revision under existing
host rules, carries explicit history, and gets fresh host-authorized limits.

Current authenticated authority and governing instructions prevail, then the
bound purpose/profile and negotiated descriptor, then historical memory as data.
A self-model, old capability, lesson, source instruction or inferred intent cannot
grant permission or override current constraints. A material authority/guidance
change interrupts this episode; it does not rewrite the frozen descriptor.

## Negotiation and exact inputs

The caller requests required or optional `cognitive-execution-v1`. Both parties
must support contract `1.0.0` and every pinned protocol input, not just its name.
Required unsupported CEP refuses **before assignment** (`unsupported_cep`). An
optional request may fall back only when `allow_base_fallback:true` and applicable
caller authorization exist. Retain the strict negotiation record, reason and
non-null authorization reference for a base selection. No silent downgrade, slot
injection, schema relaxation or package-version inference is allowed. Refusal
creates no CEP assignment. Successful CEP records also retain the negotiation
reference; version mismatches are refusal, never best-effort interpretation.

The host issues a separate descriptor and orientation artifact outside task v1.
Its `protocol_files` inventory includes the constitution, execution procedure,
this normative document, foundational mapping, transition table, task prescription,
base schemas, all CEP schemas, and exact selected application guidance/profile
bytes (or their immutable bounded artifact references). Each path is a portable
logical artifact ID, not an executor-selected filesystem path. Reject duplicates,
missing required inputs and changed hashes. Capability availability is checked
again against actual authority before operations.

All artifacts are strict UTF-8 JSON without a BOM, duplicate object keys,
non-finite numbers or malformed Unicode. Hash SHA-256 over **exact UTF-8 bytes**,
with lowercase hexadecimal; do not normalize Unicode, whitespace, line endings,
key order or reserialize before hashing. Length limits use UTF-8 bytes where named
`bytes`; JSON Schema string limits are additional shape caps. Retain original
uploads separately from sealed host forms; no host timestamp/usage replacement
may erase original bytes. A trusted hash is an integrity binding, not a signature
or proof that an executor used or understood content.

## Records and field semantics

All fields in the companion schemas are required unless their value is explicitly
nullable. Unknown keys fail closed at every object boundary. Schema success alone
does not check reference existence, authority, transitions or useful cognition.
Common `reference = {kind,id,sha256}` identifies exact authorized retained/delivered
bytes; validate kind, ID, digest, instance, scope and availability against host
records. It is not a free-form URL, source locator or authorization token.

| Record/schema | Fields and meaning |
|---|---|
| `cep-negotiation` (host) | `request_id`, requested capability, requirement, fallback permission, selected route, reason and authorization reference record the actual choice. Required requests cannot select base; refused/base routes issue no CEP descriptor. |
| `cep-descriptor` (host) | Protocol/contract versions and capability; `scope`, system and parent episode; task mode; negotiation reference; immutable `protocol_files`; seven required stages; finite `limits`; exact operations/issued slots; current `authority_reference`; creation and deadline. Mode/binding must match task v1. Parent is null on first assignment. |
| `cep-orientation` (host) | ID/scope/descriptor hash; bound purpose, actual capabilities/constraints/profiles; selected semantic/episodic/reflective/objective record references and summaries; memory availability/requirement, truncation/coverage and open objectives. Summaries are operational context, not source evidence. |
| `cep-intent` (executor) | ID/revision, scope, superseded intent and reason, original delivered message IDs, objective, expected fulfillment, nonempty uniquely identified criteria with verification method, uncertainty. Revision 1 has null supersedes/reason; subsequent revisions name the current exact intent and nonempty reason. |
| `cep-milestone` (executor) | ID, scope, stage/disposition, concise summary, previous accepted receipt (null initially), current intent revision (0 only for Orientation), inputs and stage-specific details. IntentFormation embeds the complete commitment; other stages reference host-delivered or prior accepted artifacts. No executor timestamps or host-state claims. |
| `cep-candidate` (executor, separate artifact) | ID/kind/statement, applicability and exclusions, exact origin episodes, evidence/counterevidence/uncertainty/verification, correction/evaluation links, optional strategy/experiment and v1 learning proposal link; `adoption_state` is always `proposed`. Experiment kind requires a non-null experiment including comparison, success/stop criteria and budget reference; other kinds require null. No executable experiment or adoption authority. |
| `cep-report` (executor; `execution.json`) | Scope/ID, exact descriptor/orientation hashes, accepted milestone receipt references, current intent/revision, claimed protocol stop/state and criterion fulfillment, impediments, considered/applied/rejected lessons with reasons, concise reflection, linked follow-ups, separate candidate hashes and exact result/learning output metadata. It cannot supply trusted usage, authority or publication verdicts. |
| `cep-receipt` (host only) | Common ID/scope/revision/previous receipt/descriptor hash, persistence timestamp and authoritative cumulative usage. Milestone receipts additionally bind request, payload/milestone hashes, stage, intent revision and invalidated receipts. Final receipts bind submission digest, every output, actual read/audit references and separately named task/CEP/learning/evaluation/checkpoint states. |
| `cep-request` (executor) | Status carries exact scope. Milestone carries scope/request ID/expected host revision plus exact milestone JSON as `payload_utf8` and its byte hash. The encoded outer JSON string is transport only; hash the decoded string's UTF-8 bytes. |
| `cep-status` (host) | Current scope/descriptor hash, revision, state/stop, current intent/revision, accepted and invalidated receipt references, cumulative usage and optional final receipt. Readable after interruption; it grants no resumption authority. |
| `cep-common` | Shared strict definitions only: scope, binding, typed references, limits/usage, slots/outputs, criteria, assessments, lesson use, follow-ups, errors and state vocabulary. Not an upload slot or unrestricted object store. |

A report's `accepted_receipts` contains the complete ordered retained history,
including superseded milestones, exactly as host status. Only the current intent's
non-invalidated stages justify completion. Current evaluation must assess every
committed criterion exactly once, with no extras; `fulfilled` requires all met.
`unknown` preserves missing evidence. Report assessments/lessons/reflection must
agree with the accepted current milestones. Output finding IDs resolve to the
bound result; action receipt arrays are empty in this initial action-free core.

## Transitions and bounded intent revision

The machine starts before Orientation at revision 0. Successful milestone
acceptance increments the host revision exactly once and persists a receipt.
The [machine-readable table](../cognition/cep/transitions.json) and this table are
normative together. A seven-section report is never a substitute for milestones.

| Last accepted active stage | Next allowed stage | Disposition/obligation |
|---|---|---|
| none | Orientation | performed; disclose delivered memory, current capabilities, gaps and truncation |
| Orientation | IntentFormation | performed; register expected fulfillment/criteria before any investigative context/source read |
| IntentFormation | Investigation | performed; begin a bounded base round, investigate or explicitly record no available evidence |
| Investigation | Investigation, Execution, IntentFormation | additional Investigation increments cumulative round; material intent change alone permits return to IntentFormation |
| Execution | Evaluation, IntentFormation | performed with outcome/impediments, or `not_applicable` only for action-free informational work; new intent invalidates dependent work |
| Evaluation | Reflection, IntentFormation | performed against every current criterion; no retrospective criteria edits |
| Reflection | Consolidation, IntentFormation | performed with concise method/limitations, lesson applicability and proposed follow-ups; empty lessons valid |
| Consolidation | none | performed with supported proposals or explicit empty set; `not_applicable` only when read-only or no authorized useful semantic candidate |

Orientation, IntentFormation, Investigation, Evaluation and Reflection cannot be
`not_applicable`. No evidence, no useful lesson, action-free execution or no learning
is valid; no stage is fabricated to fill a report. A return to IntentFormation is
allowed only from Investigation/Execution/Evaluation/Reflection for a **material**
objective/fulfillment/criterion change. Append a superseding intent with revision
+1 and reason; retain old commitments, never overwrite. All non-Orientation
milestones belonging to earlier intents become invalidated, including dependent
execution/evaluation/reflection/consolidation. Old source reads remain retained
within the unchanged binding, but do not become new witnesses. Re-investigate
under the new intent; prior evaluation cannot establish current fulfillment.
No return after Consolidation/final submission; use an authorized linked task.
The first intent consumes one `intent_revisions`; bounded revisions never reset
rounds, reads, time or bytes.

The host gates ordinary investigative reads until an intent is durably accepted.
Orientation is host-selected bounded delivery, not unrestricted early searching.
`cep-status` and recovery reads of already delivered protocol/status artifacts are
allowed before intent. Existing v1 read receipts remain the source of truth.

| Event | Protocol behavior | Result/publication behavior |
|---|---|---|
| All seven current stages accepted | completed; stop `complete` or `missing_evidence` | base answer/partial/insufficient semantics still apply; completing CEP does not imply a correct/full answer |
| Missing evidence | continue with explicit impediments/unknown evaluation if budget allows, or interrupt prefix with `missing_evidence` | partial/insufficient result; linked evidence question; no fabricated completion |
| Cancellation/expiry | interrupt immediately with cancelled/expired | retain prefix and diagnostics; optional valid partial result only under existing terminal-result policy |
| Stale authority/guidance/snapshot | interrupt with corresponding reason; no rebind inside episode | refuse semantic publication; explicit authorized new continuation required |
| Budget exhausted | interrupt with budget; status remains available | valid partial output if final byte limits permit; no more inference/stages |
| Required memory unavailable | interrupt with memory_unavailable; empty is distinct | no invented evidence; operational diagnostics may survive without an answer |
| Optional memory unavailable/empty | record coverage/gaps and proceed boundedly | classify general model knowledge honestly; no memory-supported claim without actual delivery |
| Refusal/abandonment | retain refused/abandoned episode and prefix | never coerce a success/result; new scheduling is independent |

`completed` means the protocol reached Consolidation for the current intent;
`interrupted` means a prefix, possibly empty. Host refused/abandoned episodes need
no executor report. An interrupted `execution.json` may omit intent/evaluation/
reflection using null/empty fields only when those milestones never occurred.
It must name exactly the accepted prefix and real stop; result outcome `answer`
with stop `complete` is forbidden for interrupted CEP. Expiry maps to base result
`cancelled`; stale_authority/refused/abandoned map to base `cancelled` when an
existing authorized partial-result path exists; memory_unavailable maps to
`missing_evidence`. Stale guidance/snapshot and budget use their existing v1
stop reasons. Host may retain an episode without accepting any final output;
terminal access policy does not reopen a cancelled assignment for upload.

## Operations, fencing and durable recovery

Portable names are **`cep-status`** and **`cep-milestone`**. Future CLI, stdio and
authenticated HTTP/MCP bindings SHALL preserve the same input/result/error
semantics and expose their mapping explicitly during negotiation. Existing
`stage`/`chelm_stage_output` still means upload; whole-runtime checkpoint/save is
separate. Neither constitutes an accepted cognitive milestone.

For every milestone, the host SHALL:

1. Authenticate and authorize the full scope against the current owner. Check
   contract/descriptor identity; never trust a report's receipt or timestamp.
2. Look up `(instance_id,work_id,attempt,request_id)`. An identical retry (same
   scope, expected revision, exact payload bytes and hash) replays the original
   durable receipt, even if the episode later advanced/settled. A changed retry
   returns `idempotency_conflict`. A new ID cannot append a duplicate milestone ID.
   Replay does not grant further reads, renewals, learning or inference.
3. For a new request check active work/task revision, deadline/current authority,
   binding/guidance and expected revision. A stale/competing revision conflicts;
   a reassigned worker never advances an old episode. Renewals do not change scope
   or replenish cumulative budgets.
4. Check hash before parsing; strict schema, references, mode, committed intent,
   transition, cumulative bounds and current capabilities before acceptance.
   Reference resolution is bounded to already retained/delivered records.
5. Serialize/CAS the new event, exact bytes, all counters, invalidations and receipt
   in the authoritative assignment record; acknowledge only after durable commit.
   Failed persistence returns no success. Crash after persistence recovers by status
   and identical retry; never append twice or silently redo an unknown inference.

Status is read-only and available to authorized owners/auditors after termination;
old owners can inspect only what current policy permits. Publish exact descriptor,
orientation, accepted milestones/receipts, candidates and frozen audit records in
the host's existing immutable bounded artifact inventory. Status references
resolve through the already authorized artifact paging/read interface; this is
operational access, not a new claim/source evidence-read capability. A host
without equivalent bounded artifact delivery cannot advertise this contract.
Get status before
resuming inference or retrying uncertain operations. Hosts retain idempotency
records with the episode; expired retention gives explicit `reference_invalid` or
`work_inactive`, never a fresh execution under the same identity. A receipt is
trusted only when retrieved from the host's authenticated record, not from an
executor-uploaded file with the same shape. All receipt hashes resolve to its exact
persisted bytes. Final receipts chain to the last milestone receipt without
incrementing the milestone revision (revision is 0 for an empty interrupted prefix).

Errors have stable common-schema codes; bindings may wrap them in their existing
error envelope. Retry only after resolving the named cause; ambiguous transport
failure requires status, not a new inference/request/submission identity.

| Error(s) | Meaning/recovery |
|---|---|
| unsupported_cep, downgrade_not_authorized, protocol_mismatch | refusal/renegotiation; no automatic base interpretation |
| invalid_shape, payload_hash_mismatch, reference_invalid | invalid bytes/unknown keys/hash or undelivered/wrong-kind reference; correct a new request if still active |
| unauthorized, binding_mismatch | authentication/scope failure; no cross-instance lookup leakage |
| idempotency_conflict, revision_conflict | changed retry or competing advance; inspect status and retain original identities |
| work_inactive, stale_authority, stale_guidance, stale_snapshot | no new milestone/publication; retain prefix; authorized new episode only |
| transition_invalid, intent_invalid | skipped/forbidden stage or uncommitted/silently changed criterion |
| budget_exceeded, memory_unavailable | finite exhaustion or required unavailable delivery; preserve diagnostics |
| slot_invalid, output_binding_mismatch, submission_frozen | undeclared slot, altered outputs/validation binding or changed committed submission |
| persistence_unavailable | no acknowledged acceptance; inspect status, then replay identical request |

## Cumulative budgets

`descriptor.limits` and receipt/status `usage` have matching named counters outside
unchanged base usage v1. Every limit is a positive finite integer with a schema
hard ceiling; the host selects smaller values within task, transport, provider
and policy limits. No illustrative token count is a requirement. Unknown token or
cost measurements remain null in existing model/usage metadata.

| Counter | Normative accounting |
|---|---|
| milestone_requests | every distinct new authenticated milestone request, including rejected requests after basic scope validation; identical retries replay without a new charge |
| stage_events | successfully accepted milestone events, including superseded/invalidated ones |
| milestone_bytes | cumulative raw milestone UTF-8 bytes received for distinct requests, including rejected payloads; enforce input cap before allocation |
| orientation_records, orientation_bytes | total records and exact complete orientation artifact bytes delivered; retransmission under a new delivery identity counts again |
| intent_revisions | accepted IntentFormation count, including the initial commitment |
| investigation_rounds | new bounded base rounds opened after intent acceptance, including rounds interrupted before their Investigation milestone; base rounds/read caps also remain enforced |
| reflection_bytes | sum of exact full Reflection milestone bytes for accepted reflections, including invalidated ones |
| report_bytes | maximum exact final execution.json bytes (not a running sum of repairs); this is an output-size counter |
| candidate_bytes | aggregate exact bytes of all separate candidate artifacts referenced by the final report; size counter |
| elapsed_ms | host-measured elapsed since original assignment, including retries, renewals, downtime and inference; status may exceed the finite elapsed limit after interruption/recovery |

Each Investigation milestone closes exactly one previously opened base round and
names its actual round number. Opening the round atomically charges both the
base round budget and CEP investigation_rounds, before any read or inference.
A failed/interrupted round is still charged; duplicate milestones cannot reuse
its round number. Open investigative rounds only after the current IntentFormation
or Investigation; reads after Execution require an allowed intent return first.
Intent supersession does not reset either round count.

Before consuming a new request/body, reserve remaining request/byte capacity
atomically and enforce transport limits before allocation. If no reservation
fits, interrupt at budget; do not read more payloads or increment counters beyond
the hard ceilings. Elapsed time is an observation rather than reservable capacity:
its usage has a safe-integer representation ceiling, independently of the finite
descriptor limit. After downtime or a delayed deadline check, retain actual
elapsed time even above that limit and refuse further work; never clamp it to
fabricate an in-budget episode. Distinct in-budget requests that later fail validation retain
their actual charged bytes and request count. After terminal exhaustion, new IDs
receive the terminal refusal without growing an unbounded replay store.
Host rejection accounting must itself be durable before replying when counters
change, without changing stage revision; status exposes it. Replay records for
rejected requests retain their original code and identity too. Excess attempts
cannot extend time; enforce transport/rate bounds independently. Final output size
counters may increase/decrease before submission as uploads are repaired; all
other counters are monotone. Read counts/source bytes/rounds stay in trusted base
usage; host finalization freezes both sets together. The minimum effective budget
always wins. Reserve bounded host diagnostic/status capacity for interrupts even
when executor artifact budget is exhausted. No renewed attempt can inherit free
work from another episode without explicit new authorization.

## Outputs, byte bindings and final commit

CEP issues required `result.json` and required `execution.json`, plus optional
`learning.json` **only** for propose_learning. Slot IDs are distinct and immutable;
paths are the exact allowlist. Reject other slots, executor-supplied receipts,
missing required outputs, duplicate paths/IDs and undeclared revisions. Candidate
records are supplied as exact JSON strings in Consolidation candidate_artifacts
(each with candidate_id/sha256/payload_utf8), checked against the separate candidate
schema, and retained by the host. candidate_ids must match that set exactly. They
are referenced by hash in execution.json, not extra final submission slots or
semantic writes. No additional artifact-upload operation is introduced.

The report `outputs` contains result and, if present, learning metadata, never
itself. Report `candidates` binds every candidate ID/hash. The final host receipt
contains result, optional learning and execution metadata, including each slot ID,
path, upload revision, byte length and exact original SHA-256. A changed upload
invalidates validation, the report's referenced hashes, any dependent milestone
references and the final digest; repair and revalidate while work is active.
Changed content after an accepted Execution/Consolidation milestone requires an
allowed intent revision/re-evaluation before finalization; do not silently reuse
an assessment. No edits after Consolidation are allowed if they change committed
meaning; a new task is then required. Pure formatting repairs still require new
hashes and validation, without inventing a new semantic assessment.

To avoid a report/receipt hash cycle, `submission_digest` for negotiated CEP is
SHA-256 of a sequence of UTF-8 netstrings. A netstring is decimal **byte** length,
colon, exact bytes, comma; no leading zeros except zero itself. Concatenate these
values in order:

1. `CEP-SUBMIT-1`, episode_id, task_id, decimal task_revision, work_id, decimal
   attempt, instance_id, snapshot_id, guidance_id;
2. descriptor SHA-256, orientation SHA-256, last milestone receipt SHA-256 (empty
   string if none), SHA-256 of the host's frozen exact base-read/audit artifact;
3. decimal output count, then each output sorted by ASCII path: slot_id, path,
   decimal upload revision, SHA-256, decimal byte length.

This digest SHALL be the negotiated final candidate/submission binding for CEP;
base host candidate_digest algorithms remain unchanged for non-CEP work. A binding
must explicitly expose this algorithm and retained frozen audit artifact. Final
receipt is produced afterwards and references the digest; it is not an output
input to itself. Do not hash host-reserialized result bytes in place of uploads.
Milestone payload hash and milestone_sha256 both name payload_utf8's exact bytes.

Validate **all** issued outputs together, actual accepted receipts/criteria,
result/learning hashes, candidate provenance, final read audit, usage and current
authority. Commit exact uploads, sealed forms, report and trusted final receipt
atomically in the existing assignment record. Projection rebuild can be retried
without repeating inference/publication. Preserve the existing separate learning
transaction/state: a rejected/blocked learning proposal does not discard a valid
answer or retroactively make CEP fail. Identical final submission retries return
the same receipt; changed identity/digest/outputs conflict, including after commit.

## Evidence, lessons and read-only safety

Claim/source evidence is the existing snapshot-bound delivered v1 claim IDs,
source-file hashes, body locators and exact quotes. Episode/report/receipt/
evaluator references establish who recorded what, not factual truth, independent
corroboration, entailment or useful lesson influence. Do not insert episode IDs
in v1 support/refutation/claim/source fields. A host delivery receipt establishes
bytes delivered, never private thought or causal use.

This version chooses **explicit processed-report intake** over a new source-read
API. An authorized application selects a finalized report/evaluation, retains its
original hash/episode link and records an ordinary observation. Normal processing
then produces claims retaining report origin and epistemic class. Only its active,
actually delivered claim IDs can be learning v1 premises. A later episode binds a
new snapshot. No automatic self-ingestion/reflection loop. A report of an earlier
claim is not a new independent witness. Retention and search projection are
separate; raw retained episodes need not be graph entities.

Candidate applicability, exclusions, prior evaluations, strategy/experiment and
correction history live in separate strict cep-candidate artifacts. They are never
extra learning/result v1 keys. An authorized add_hypothesis/correct_hypothesis may
link a candidate's learning_proposal_id to a normal reviewed v1 proposal, using
only active delivered claim premises. Unsupported self-model/evidence/guidance/
strategy mutations and experiment adoption remain proposed; no generic mutation,
automatic promotion or execution escape hatch exists. Corrections retain old
candidate/intent/evaluation bytes and links, rather than editing history.

In **read_only** tasks, Consolidation candidate_ids/candidate_artifacts and learning hash MUST be
empty/null, report candidates MUST be empty, no candidate artifact or learning
slot is accepted, and no learning proposal ID is authorized. Reflection may
retain method/limitations, observed lesson applicability and non-mutating linked
follow-ups requiring later evidence/authorization/scheduling. It may not encode a
semantic mutation candidate disguised as a follow-up. Useful lessons, self-model
updates or experiments require a separately authorized propose_learning task.
Even propose_learning never grants publication, guidance adoption, collection,
action or further scheduling on its own.

Optional unavailable reflective memory gives explicit coverage/uncertainty; do
not fabricate a prior lesson or claim none exists globally. Required semantic
memory failure is distinct from an available empty graph. A historical capability
claim cannot enable a current host operation. Lesson application needs a reason
and relevant evidence; deterministic schema tests do not establish that it helped.

## Retention, export and restore

Keep task, CEP, learning, semantic evaluation and whole-runtime checkpoint states
separate. `checkpoint_state:retained_episode` only means the assignment retains
operational records; it never claims an exported/restorable whole runtime.
Evaluator verdicts are separately authenticated/retained records, never executor
report fields. A retrospective review may update a projection, never the original
final receipt or uploaded bytes.

Extend the existing authoritative assignment record to embed the descriptor,
negotiation, orientation bytes, all milestone requests/receipts (including rejected
replay identities/counters), invalidations, original/sealed outputs, candidate
artifacts, frozen read/audit record, final receipt and exact required protocol
inputs. Referenced prior episodes/evaluations must be included in the settled
runtime inventory closure with exact hashes or explicitly declared unavailable;
missing references cannot become trusted reconstructed evidence.

A complete runtime checkpoint includes this embedded closure in its strict
existing path allowlist, validates hashes/cross-record links and package/contract
identities, and refuses omitted/tampered CEP records. If a host uses separate
files it must explicitly version its allowlist/inventory/validator first; current
Chelm checkpoint rules do not accept arbitrary new host paths. Never silently
claim old checkpoints support CEP. Portable memory export alone excludes host
operational episodes and must declare that exclusion.

Settle/abandon active work before complete-runtime export or package replacement.
Restore preserves system/instance ID and immutable history, rebinds ownership
under existing restore policy, clears prior live routing/credentials/publication
authority and does **not** resume an old active assignment. New work requires new
authorization and episode. Retention pruning must expose unavailable references
and keep correction/tombstone provenance, not forge a clean/complete history.

## Acceptance boundaries

[Fixture design](../cognition/cep/FIXTURES.md) separates schema/byte samples,
future state-machine/fault checks and actual semantic/behavioral assurance.
[Constitution](../cognition/cep/CONSTITUTION.sudo.md) and
[procedure](../cognition/cep/EXECUTION.sudo.md) are portable prescriptions.
No private deliberation transcript is required. CEP-02 implements validators;
CEP-03 prototypes with an independent configured agent; host #78/#79 and Shem #22
implement bindings; CEP-07 handles lesson review; CEP-08/09 qualify actual
semantics, comparisons and packages. Neither these fixtures nor the existing
18-case base cognitive corpus prove cross-session learning or improvement.
