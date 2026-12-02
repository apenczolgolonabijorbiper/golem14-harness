# CEP-03 manual configured-agent prototype

This is a read-only, two-delivery inference experiment, separate from the strict
base result v1 and the negotiated production CEP records. The manual report has
seven conceptual stages; only the intent is frozen before source delivery. There
are no authenticated CEP milestones, host receipts, durable transition service,
canonical lesson adoption or consuming runtime changes.

`prototype.mjs` prepares task requests, preserves exact outputs before checking
them, gates evidence delivery on a structurally valid frozen intent, and audits
retained hashes, typed lesson references, criterion coverage and strict base v1.
It deliberately provides no model, automatic semantic verdict or publication
operation. Use an independent configured agent/API for inference, not a scripted
answer generator. Development tooling is outside the portable core contract.

```sh
node cognition/cep/prototype.mjs prepare /absolute/new-experiment
# Deliver CASE/intent-request.json to a fresh independent executor only.
# Executor saves original JSON in /absolute/intent.json.
node cognition/cep/prototype.mjs freeze /absolute/new-experiment CASE intent /absolute/intent.json /absolute/executor-metadata.json
# Only after freeze: deliver CASE/investigation-request.json to that executor.
node cognition/cep/prototype.mjs freeze /absolute/new-experiment CASE final /absolute/final.json /absolute/executor-metadata.json
node cognition/cep/prototype.mjs audit /absolute/new-experiment
```

Metadata requires `context_id`, `executor`, `model` and `usage`; unknown values
are JSON null. Retain the delivery wrapper and disclose inherited instructions
and inaccessible provider configuration. Supply only the two allowlisted case
requests to each executor. The evaluator input and other cases stay with the
coordinator. A separate reviewer receives rubrics only after all raw outputs are
frozen. Invalid outputs remain original evidence; a corrected run needs a new
experiment directory. The local exclusive-create files prevent accidental
overwrite; they are not an authenticated or tamper-proof host store.

The declared budget is two executor deliveries per case, ten in total, at most
65,536 bytes per request, 8,192 intent-output bytes and 49,152 final-output bytes,
with a ten-minute per-case coordinator stop limit. The tool enforces byte limits
and single output retention; the coordinator controls inference/time. Unknown
inference outcomes must be retained without silently retrying. Model tokens and
provider charges remain unknown unless actually exposed. No task budget is
replenished by a retry, and no elapsed-time enforcement service is claimed.

The five designed cases cover useful scoped guidance, a matched no-lesson arm,
irrelevant and outdated guidance, and explicit exhaustive evidence. Task and
source templates reuse existing `zero-hits` and `direct-recall` conformance cases;
the exhaustive Cedar inventory is new synthetic factual evidence. Lessons are
explicitly selected diagnostic context, not production memory retrieval. No
canonical provider is mounted. A record's presence or a self-report of applying
it does not establish a behavioral effect.

See [retained run](../conformance/cep-prototype-2026-12-02/README.md) for observed
results, provenance, independent-context review and remaining acceptance. In
particular, the reused 18-case corpus contains a **correct** zero-hit response.
It supplies regression evidence, not the authentic prior failure requested by
#104. Do not relabel a designed lesson as a learned lesson or invent an origin
episode. Authentic failure retention/review and explicit authorized intake remain
open before claiming the complete first slice. No ingestion is performed here;
any later ingestion must preserve originals and capture a fresh snapshot binding
for subsequent cognition.
