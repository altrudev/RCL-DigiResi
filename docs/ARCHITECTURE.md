# Architecture

RCL v0.3 separates resilience assurance into independently governed layers rather than allowing a scanner result or prior drill to become operational truth.

1. **Capability declaration** — intended function and known dependencies.
2. **Scenario catalog** — versioned preconditions, injected failures, stop conditions, recovery criteria, and safety bounds.
3. **Authority registry** — capability-scoped grants independent from capability records; grants are content-addressed and may be Ed25519-signed.
4. **Observation** — scanner/operator/source evidence without decision authority.
5. **Drill record** — binds capability + immutable scenario digest + authority grant + safety acknowledgement + observed transitions.
6. **Evidence verification** — content-addressed artifacts verified inside an approved root.
7. **Result** — provisional until evidence verifies; safety-stop results remain unknown rather than being manufactured into success/failure.
8. **Replay comparison** — compares previous/current result bundles without promoting historical success into current state or authority.
9. **Disclosure projection** — separate public, community, and protected boundaries.
10. **Disconnected exchange** — self-verifying evidence bundles can move between operators without network services.

```text
versioned scenario catalog -----------+
                                      |
authority registry/grant -------------+----> bounded drill
                                      |          |
capability + dependencies ------------+          v
                                            provisional result
external source/scanner                          |
        |                                        v
        v                               evidence verification
 evidence-only adapter                    /             \
        |                              valid           invalid
        v                                |               |
    observation                          v               v
                                 admissible result     unknown
                                         |
                            +------------+-------------+
                            |                          |
                            v                          v
                    replay comparison        content-addressed bundle
                   (history != truth)                 |
                                                      +--> public projection
                                                      +--> community projection
                                                      +--> offline evidence bundle
```

## Scenario immutability

A drill stores `scenarioId`, semantic version, and the SHA-256 digest of the exact scenario definition. A drill cannot silently change expected states, injected failure events, or safety semantics while retaining the same scenario identity.

## Authority gradient

Authority is no longer embedded inside each capability. The root `authorityRegistry` issues capability-scoped grants with explicit scopes, validity windows, constraints, and a deterministic `grantDigest`. A grant may optionally carry an Ed25519 signature anchored to the authority's public key.

External adapters cannot create grants, modify registry policy, or assert capability state.

## Disclosure gradient

RCL has three distinct visibility layers:

- **protected** — canonical/operator view;
- **community** — a separate allowlisted projection that may reveal community-safe dependencies and operating modes but never protected dependencies or authority registry details;
- **public** — the narrowest summary projection.

Protected capability existence is itself treated as potentially sensitive and is omitted unless explicitly authorized for the target projection.

## Evidence exchange

Portable evidence bundles embed evidence bytes, original hashes, disclosure classification, and a bundle digest. Import verifies the whole bundle and each artifact before writing into a new destination root; traversal, overwrite, size overflow, and hash mismatch fail closed.

## Offline-first core

The CLI uses only Node.js standard library APIs. No remote database, telemetry, package registry, SaaS account, cloud control plane, or network request is required for core operations.
