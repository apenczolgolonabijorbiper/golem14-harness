# ADR 0001 — Extend cognitive tasks with negotiated retained CEP episodes

Status: accepted design for CEP-01, contract 1.0.0; runtime implementation and
qualification pending. Date: 2026-12-01. Decision owner: Harness contract.
Sources: issues #101 (R01–R23) and #102 acceptance; existing code reviewed below.
This ADR records a technical design decision, not a claim of independent reviewer
approval, released interoperability or semantic qualification.

## Context and decision

Extend cognitive task v1 using a separately negotiated descriptor/orientation,
`cep-status`/`cep-milestone`, immutable intent commitments, seven accepted stages
and required execution.json. Keep strict task/context/result/learning v1 intact.
Harness owns protocol semantics; host owns all authority/durability; cognizer or
base agent supplies summaries and proposals. Implement the shared contract before
coupled consumers. [Normative contract](../COGNITIVE_EXECUTION.md) resolves fields,
transitions, finite limits, authority, exact hashes, slots and retention.

Retain episodes in the existing assignment record; initially expose selected
final reports to semantic memory through ordinary authorized intake/processing.
Use existing stable runtime/instance identity across model switches/restores.
Separate lesson metadata from learning v1. Initial semantic writes remain only
add_hypothesis/correct_hypothesis; actions, new source-read APIs, generic graph
mutation, automatic guidance adoption and experiment scheduling are deferred.
Read-only episodes keep operational reflection but no mutation candidates.

Rejected alternatives: a competing CogitationRequest/task store; seven final
headings as proof of staged execution; overloading upload `stage` or runtime
checkpoint; weakening v1 with unknown keys; using episode IDs as claim premises;
universal ontology/SQLite migration; another model-bound cognitive-system ID.
These would duplicate authority, break strict consumers or forge evidence.

## Review against current repository contracts

The exact source revisions and file hashes are retained in
[contract.json](../../cognition/cep/contract.json). This is a source contract audit,
not a fresh release/package qualification. Latest source is distinct from the
2026-11-29 published-artifact audit in #101.

| Repository reviewed | Existing representation and concrete extension boundary |
|---|---|
| Harness `0c9d855d3e7682fb3ce7d6270f57fb28f3cf3f8c` | server/cognitive-task.mjs has strict task/context/result/learning validation, immutable binding, rounds/context/source/receipt/finish. cognitive-reference.mjs supplies exact snapshot/source delivery. No CEP advertised; preserve all base schema bytes. Add standalone specifications/schemas only here. |
| Chelm `d72d71e0b73af885e11171bb52f9e9445885878b` | lib/cognitive.mjs uses runtime_id as instance identity; work/task_revision/attempt fencing, existing result/learning slots, status-first retries, sealed results and atomic assignment completion. stage output is upload. lib/work-artifacts.mjs binds exact output revisions/hashes; CEP adds required slot plus explicitly negotiated stronger digest. lib/checkpoint-format.mjs has a strict host path allowlist; embed CEP record closure or explicitly version allowed files. |
| Shem `71ecc43ee7345ca1b8033d781354e33603b3ecc7` | src/driver.mjs and schemas/step.schema.json have read/final/stop plus MCP-delegation-related steps, no CEP milestones. Whole-runtime local checkpoint recovery is now implemented separately; it is not a CEP milestone. compatibility.json pins the 1.5.0/0.16.0 candidate pair and retains independent release gates. Future typed stage driver must retain status-first recovery, not infer support from source/version. No consuming runtime changed in this issue. |

Chelm source has since merged #76; this does not rewrite the historical published
release audit or claim every latest package is qualified. Node 24 is the intended
CEP development baseline; no Python runtime dependency is introduced. Maintainer
Python tools remain supported. No qualification below Harness 0.11.0 is requested.

## Requirement traceability and named gaps

Every source-plan requirement has an explicit reuse/extension/deferred owner.
“Specified” means resolved by this contract, not implemented enforcement.

| Requirement | Existing foundation / named gap | Decision, artifact and implementation owner |
|---|---|---|
| R01 constitution/layers | task SudoLang exists; CEP constitution absent | constitution + EXECUTION.sudo.md; compact bound delivery; CEP-02 |
| R02 descriptor/version/slot | strict v1 + host slots; CEP descriptor absent | descriptor/negotiation/report schemas; normative negotiation/output sections; CEP-02/04/06 |
| R03 state machine | upload stage/session rounds; no milestone CAS | transitions.json + milestone/request/status/receipt schemas; distinct cep-milestone; CEP-02/04 |
| R04 committed intent | message.intent exists; no fulfillment/criteria | intent schema + bounded supersession/invalidation rules; CEP-02/04/06 |
| R05 evidence reads | immutable delivery, locators, budgets implemented | reuse unchanged base, gate reads after intent; CEP-02/04/06/08 |
| R06 execution/actions | answer/proposals only; no action authority | action-free Execution with impediments; empty action_receipts; independent action interface deferred |
| R07 fulfillment evaluation | result/stop integrity only | strict criterion assessments, current-intent exact coverage; CEP-02/04/06/08 |
| R08 reflection | concise findings exist; no retained reflection | Reflection milestone/report; empty lessons valid; CEP-02/05/06/08 |
| R09 lessons/consolidation | reviewed add/correct hypotheses exists | separate candidate schema; applicability/exclusions/experiments not learning v1 keys; CEP-07 |
| R10 stable identity | runtime_id/instance binding exists | reuse runtime identity and restore/fork rules; no second registry; CEP-05 |
| R11 orientation | purpose/profile/context exists | host orientation schema; bounded availability/truncation/current authority; CEP-02/05/06 |
| R12 ontology | graph entity/predicate/profile reusable | FOUNDATIONS.md maps every concept; inactive foundational mapping; mandatory relationship validation CEP-02/07 |
| R13 episodes | assignment/results/read audit durable | embed episode closure in existing assignment, independent search projection; CEP-04/05 |
| R14 typed provenance | v1 premises require delivered active claims | operational typed refs separate; explicit processed-report intake only; new typed source-read API deferred; CEP-05/07 |
| R15 read-only | learning schema/host authorization strict | no candidates/learning in read-only report, non-mutating follow-ups only; CEP-02/04/06/07 |
| R16 recovery/publication | idempotent reads/submission, CAS/fencing | request byte hashes, expected revision, durable replay/status, atomic outputs, independent learning; CEP-04/06/08 |
| R17 cumulative limits | base usage/elapsed/read/round caps strict | separate limits/usage definitions; counted rejections/invalidations and unrenewable time; CEP-02/04/06 |
| R18 replaceable executor | base agent/API/process/delegation adapters | same procedure/contract for any executor; no Shem authority; CEP-03/06/08 |
| R19 portability/parity | pinned local-core contract exists | new contract inventory, SudoLang, schema samples/fixture design; no advertised executable operation; CEP-02/04/06/09 |
| R20 semantic conformance | retained 18-case base corpus exists | preserve base regression; predeclare MC-01–MC-15 semantic cases; CEP-03/08 |
| R21 measured improvement | no qualified transfer result | held-out paired fresh-session comparison; deterministic success proves no improvement; CEP-08/09 |
| R22 released combinations | exact release catalogs/gates exist | negotiate features/hashes separately; no package pin promotion here; CEP-04/06/09 |
| R23 runtime checkpoints | settled inventory/allowlist/restore exists | embedded CEP closure + explicit hash/tamper/link checks, no active resumption; CEP-04/05/08/09 |

The complete field-to-meaning mapping is the normative record table and companion
schemas in COGNITIVE_EXECUTION.md. Common fields map to existing binding/work
identities; all additional records are explicit gaps in that table. Foundational
concepts map individually in FOUNDATIONS.md. No field implies an unsupported v1
extension. Fixtures label deterministic versus semantic obligations and retain
interrupted prefixes rather than fabricating completion.

## Consequences and acceptance

The contract can be reviewed and implemented independently of host/provider/model.
It adds finite metadata and host acceptance work; it does not prove learning or
self-awareness. Deterministic assurance checks bytes/shapes/state/fencing; separate
semantic evaluation checks grounded usefulness and behavioral transfer. Retain
observations, evaluator independence and unknown measurements honestly.

CEP-01 is complete when this ADR, strict schemas, normative transitions, portable
prescription, fixture design, exact audit/inventory and base regression/package
checks agree. Runtime implementation, pilot and actual-learning claims belong to
the linked follow-up workstreams, not this design acceptance.
