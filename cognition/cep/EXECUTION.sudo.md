# Portable CEP procedure 1.0.0 (specified, not a runnable binding)

CEP(task, host, executor) {
  Require explicitly negotiated cognitive-execution-v1 + contract 1.0.0
  Else required => Refuse before assignment
  Else optional && callerAuthorizedBaseFallback => Record choice; Run base v1
  Else Refuse  // no silent downgrade

  Load exact descriptor, orientation, constitution, procedure, taskPrescription
  Verify exact scope, protocol hashes, selected profile, authority, issued slots
  State := host.cepStatus(scope)  // before inference and after uncertain transport
  Resume only if current host authority, binding, task revision and deadline allow
  If an inference outcome is unknown: retain uncertainty; do not silently repeat
  Reuse frozen request IDs, expected revisions, payload bytes and submission IDs

  Accept(stage, details) {
    Build strict milestone with concise summary + prior host receipt
    Freeze exact UTF8 payload; hash bytes without normalization
    Call cep-milestone(scope, requestId, expectedRevision, payloadHash, payloadUtf8)
    On uncertain acknowledgement: Get status; replay exact same request
    Require durable authenticated host receipt before next dependent stage
  }

  Accept Orientation(deliveredPurposeCapabilitiesMemoryGapsCoverage)
  Accept IntentFormation(originalMessages, objective, expectedFulfillment, criteria)
  While host.authorized && within cumulative limits {
    Atomically charge/open bounded base round before any read or inference
    Use existing context/source/receipt operations
    Inspect support, contradictions, temporal scope, actual coverage and uncertainty
    Accept Investigation(actualRoundNumber, conciseFindings, realEvidenceReferences, coverage)
    // Interrupted rounds remain charged; an accepted milestone closes this round
    If materialIntentChange && intentRevisionBudgetRemaining {
      Accept superseding IntentFormation(reason, replacementCommitment)
      Require host invalidates old dependent assessments; Continue
    }
    If enough evidence || no useful bounded read remains: Break
  }
  If interrupted: StopWithActualPrefixAndOptionalValidPartialResult()
  Accept Execution(cognitiveOutcomeOrImpediments)  // no action tool added
  Accept Evaluation(eachCurrentCriterionExactlyOnce, fulfillment, uncertainty)
  Accept Reflection(method, limitations, authenticLessonApplicability, followUps)
  If propose_learning && usefulAuthorizedCandidate {
    Retain strict separate candidate bytes
    Only if delivered active claim premises: Propose separate learning v1 add/correct
    Unsupported semantic changes remain proposals, never canonical mutation
  }
  Accept Consolidation(validCandidatesOrExplicitEmptySet)
  // Read-only: zero candidates, no learning hash/slot; operational follow-ups only

  Freeze result.json + optional authorized learning.json
  Build execution.json from actual accepted receipts + exact output/candidate hashes
  Stage only issued slots; validate all outputs + authoritative reads/limits
  Freeze negotiated submissionDigest; Submit identical identity on retry
  Host atomically retains uploads, sealed forms, execution report, trusted receipt
  Learning failure preserves valid answer; scheduling/adoption are separate
}

HostAcceptance {
  Authenticate current authority; resolve exact work/attempt/instance scope
  Replay identical accepted/rejected request; changed retry => idempotency_conflict
  Check expected revision CAS, active binding, transitions, references, limits
  Count distinct requests/bytes, including rejects; retries/renewals never reset
  Persist event/counters/invalidation/receipt before acknowledging
  Preserve originals separately from sealed host metadata and projections
}
