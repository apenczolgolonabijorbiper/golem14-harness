# Optional CEP deterministic validators 1.0.0

CEP is a separately versioned extension. Base cognition/task/result/learning v1
and their default capabilities do not change. Read docs/COGNITIVE_EXECUTION.md,
all schemas/cep-*.schema.json, cognition/cep/transitions.json and the constitution.
No JSONL validation operation grants host assignment, mutation or scheduling.

Validate(bytes, schema) {
  Bound UTF8 bytes before parsing; reject BOM, malformed Unicode, duplicate keys
  (including escaped aliases), invalid/nonfinite/unsafe numbers, trailing tokens
  Bound nesting to 64; do not normalize bytes before hashing
  Check all strict schema fields, local references and finite limits
}
Inputs {
  Require explicit CEP choice; optional base fallback needs caller authorization
  Match task scope/mode/stable instance identity and descriptor/orientation hashes
  Require all protocol inputs pinned to supported exact contract bytes
  Compose exact explicitly selected application guidance; never silently replace it
  Unique slots require result/execution; learning optional only in propose_learning
  Resolve every typed reference in authenticated delivered instance inventory
  Distinguish required unavailable memory from available empty memory
}
Milestone(bytes, trustedHistory, trustedEnvironment) {
  Validate full scope, prior actual host receipt and legal transition table row
  Derive stage/current intent from trusted accepted payloads and receipt bytes
  Reject skipped stages, duplicate milestone IDs, malformed hashes, mixed bindings
  IntentFormation requires unique criteria, delivered original messages, next revision
  Supersession appends new ID/reason/current exact predecessor; invalidate old dependents
  Investigation requires actual opened base round; evidence kind is claim or source
  Execution requires a staged result and references real result findings
  Conservative host freezes its exact bytes until an authorized intent revision
  No action executor added
  Evaluation assesses every current criterion exactly once; fulfilled => all met
  Reflection resolves delivered lessons and follow-up message IDs
  ReadOnly follow-ups require positive host review of exact JSON bytes as operational
  Consolidation binds unique IDs to exact separate candidate bytes within aggregate cap
  ReadOnly => empty candidates + null learning hash; no learning slot or unknown keys
  Candidate origins are typed delivered episodes; reviews are evaluator records
  Experiment kind iff comparison/success/stop/budget metadata supplied
  Experiment budget_reference must be in host-delivered budgetReferences
  Supersedes resolves an earlier delivered candidate; adoption remains proposed
  Optional learning link resolves base proposal_id; base learning validator still applies
}
Report(bytes, trustedHistory, trustedEnvironment) {
  Name exactly all authentic receipts in accepted order, including invalidated history
  Completion requires seven current stages; repeated Investigation is allowed
  Interrupted prefixes may be empty; retain actual stop and map it to base result
  Preserve accepted criteria/verdicts, reflection/lessons/follow-ups and candidates
  Bind every output to actual issued slot/revision/hash/byte length; exclude self
  Reuse strict base result/learning validators and trusted delivered evidence
  Never treat an episode/report as a delivered v1 claim or semantic verdict
}
SubmissionDigest := SHA256(UTF8 netstrings specified in normative contract)
FinalReceipt {
  Resolve exact retained authenticated host receipt, never uploaded receipt shapes
  Bind scope/descriptor, actual last milestone/revision, digest and actual outputs
}
Retention {
  Accept only format_version 1 embedded artifact inventory; no new filesystem paths
  Unique typed IDs; exact UTF8 hashes; every required reference present
  Inspect nested CEP references and descriptor/orientation hashes for missing closure
  This is integrity only; caller authenticates inventory and includes full host dependencies
  Old inventories cannot implicitly claim CEP support; memory export excludes episodes
}

Reference JSONL operations: cep-parse, cep-shape, cep-negotiation, cep-milestone,
cep-candidate, cep-report, cep-retention, cep-submission-digest. Deterministic errors
use stable common-schema codes; successful validators return {valid:true}.
The independent volatile test host also tests request/rejection budgets, exact
retry identities, CAS, intent/round counters, current authority, persistence fault
before acknowledgment, interruption, output freezing and final receipt replay.
It does not certify production durable storage, actual inference or learning.
