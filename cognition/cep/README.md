# CEP-01 contract package

Contract **1.0.0** is specified; capability **cognitive-execution-v1** is inactive.
No runtime operation, consuming host/cognizer or application instance is changed.

Start with [the normative contract](../../docs/COGNITIVE_EXECUTION.md) and
[ADR 0001](../../docs/adr/0001-cognitive-execution.md). `contract.json` pins exact
inputs and inspected source identities; `transitions.json` captures the portable
stage table. Constitution/procedure and FOUNDATIONS.md define cognition/ontology
semantics. JSON schemas under `schemas/cep-*.schema.json` remain separate from v1.
`fixtures.json` contains synthetic schema/byte examples; FIXTURES.md defines the
later deterministic/semantic/behavioral acceptance work. These are not retained
live inference results or proof of host enforcement/learning.

Maintainer check: `node --test cognition/cep/contract.test.mjs`. It tests contract
inventory, schema samples, byte bindings and preservation of strict base v1. It
uses the existing bounded schema checker through a local-only schema bundle for
offline samples; it does not register CEP runtime validators or capabilities.
