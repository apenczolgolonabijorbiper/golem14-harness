# Foundational CEP mapping (inactive profile)

This mapping supplies protocol meanings, not a selected application vocabulary or
migration. Existing profiles, graph entity/predicate/claim mechanisms and provider
interfaces remain authoritative. Mandatory CEP relationship checks are specified
here for CEP-02; they are not enforced by an advisory vocabulary warning today.
All relationships below resolve within the authorized retained record closure.

| Concept | Existing representation / explicit CEP gap | Required relationship and epistemic meaning |
|---|---|---|
| Actant | existing message author/executor/principal | author identifies speaker; authenticated principal establishes authority; never equate text author to authenticated principal |
| CognitiveSystem | existing runtime_id / binding.instance_id | stable across model changes/restore; episode scope belongs to that system; fork gets new identity |
| Cogitation | cognitive task + new retained episode | exactly one task revision/work/attempt/binding per episode; linked reassignments stay distinct |
| Enunciation | existing message/result/finding | message reply links and source/derived/hypothesis classes remain; generated text is not an independent witness |
| Phenomenon | existing observation/source and delivered claim | source provenance/recording and valid time preserved; host report of an event is a distinct source class |
| Intent | message intent + new committed cep-intent | original delivered message IDs, objective, expected fulfillment, criteria; inference grants no permission |
| Fulfillment | existing answer/partial/insufficient + new Evaluation | each current criterion assessed once; fulfilled requires all met; protocol completion differs from answer completion |
| Impediment | existing uncertainty/questions/stop + Execution impediments | missing evidence/action permission is explicit, never fabricated success or a write request in read-only mode |
| Reflection | new retained Reflection milestone/report | belongs to authentic episode/current intent; concise method/limitations, no private deliberation transcript |
| Lesson | existing hypothesis publication + separate cep-candidate | scoped applicability/exclusions/origin/evaluation/correction; proposed is not adopted; evidence uses delivered active claims after explicit intake |
| Strategy | selected guidance or candidate.strategy | historical strategy never overrides current guidance/capabilities; adoption is independently authorized/versioned |
| Capability | existing negotiated capability/host authorization | orientation current capabilities/descriptor are host-owned; a memory assertion cannot enable an operation |
| Limitation | existing constraints/uncertainty + orientation/reflection | bind actual availability and budgets; unknown measurement remains unknown |
| SelfModel | no canonical v1 self-model API | operational orientation/reflection + unsupported candidate proposals; no direct self-model mutation or new registry |
| KnowledgeGap | existing coverage/truncation/uncertainty/follow-up | lack of delivery/zero search hits does not prove absence; bind scope/time and source coverage |
| OpenQuestion | existing linked cognitive_question / durable queue | execution follow-ups require explicit later scheduling; reading/reflection never closes durable memory questions |
| ImprovementHypothesis | reviewed hypothesis + cep-candidate kind | uncertainty/verification/counterevidence and origin retained; semantic writes remain add/correct_hypothesis only |
| Experiment | no action/scheduler API; candidate.experiment | predeclared comparison/success/stop/budget; proposed experiment is not execution/adoption evidence |

Before accepting a milestone/report, a conforming validator must check reference
kinds/existence, authenticated scope/hash, current-intent links, no cycles in
supersession, every criterion and result finding reference, valid candidate kinds,
and read-only restrictions. Neither a generic kind string nor schema conformance
alone establishes those relationships or semantic truth. Existing source/claim
validation continues unchanged. No SQLite dependency or universal-registry rewrite.
