# CEP contract and optional validators

Contract **1.0.0** has public deterministic validators; capability
**cognitive-execution-v1** remains inactive in base cognition. No consuming
host/cognizer or application instance is changed.

Start with [the normative contract](../../docs/COGNITIVE_EXECUTION.md) and
[ADR 0001](../../docs/adr/0001-cognitive-execution.md). `contract.json` pins exact
inputs and inspected source identities; `transitions.json` captures the portable
stage table. Constitution/procedure and FOUNDATIONS.md define cognition/ontology
semantics. JSON schemas under `schemas/cep-*.schema.json` remain separate from v1.
`fixtures.json` contains synthetic schema/byte examples; portable CEP goldens are
in `portability/fixtures/cases.json`. `runtime.test.mjs` exercises the independent
volatile `test-host.mjs` through public interfaces. `VALIDATION.md` maps observed
coverage and the remaining production/semantic work. These are not live inference
results or proof of production host durability or learning.

Maintainer check: `node --test cognition/cep/*.test.mjs`. Contract checks test
inventory, schema samples, byte bindings and preservation of strict base v1.
`server/cognitive-execution.mjs` exports opt-in validators; `server/cep-json.mjs`
parses bounded exact bytes. See `portability/specs/CEP.sudo.md` for language-neutral
behavior and JSONL operation mappings. None registers production operations.

`profile.json`, `PROFILE.md` and `vocabulary.json` form an inactive foundational
profile. Select and hash it explicitly alongside the application's own guidance.
The strict validators enforce relationships independently of advisory vocabulary.

The [CEP-03 prototype](PROTOTYPE.md) retains five fresh configured-agent cases,
frozen intent/source delivery and a separate semantic review. These are manual
experimental reports, without production stage enforcement or a claim of learned
improvement. Authentic prior failure provenance and canonical lesson intake remain
open acceptance items.
