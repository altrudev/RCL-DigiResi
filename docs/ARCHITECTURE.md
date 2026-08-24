# Architecture

RCL separates seven concepts that are frequently collapsed into a single resilience claim:

1. **Capability declaration** — intended function.
2. **Dependency declaration** — known or claimed prerequisites.
3. **Observation** — scanner/operator/source evidence without decision authority.
4. **Drill specification** — bounded transition being tested.
5. **Evidence verification** — content-addressed artifacts verified inside an approved root.
6. **Result** — observed state under the drill, initially provisional and only admissible after evidence verification.
7. **Disclosure decision** — explicit authority to expose a safe summary.

```text
external source / scanner / handbook
          |
          v
   evidence-only adapter
          |
          v
      observation
          |
          +----------------------+
                                 v
capability + authority -> drill spec -> provisional evaluation
                                      |
                                      v
                           evidence root verification
                                      |
                               valid / invalid
                                |         |
                                v         v
                         admissible      unknown
                            result       result
                                |
                                v
                    content-addressed result bundle
                                |
                                v
                 disclosure-gated public projection
```

## Authority gradient

External sources can contribute observations and citations. They cannot modify canonical policy, grant scopes, classify protected data as public, or assert a capability state.

## Disclosure gradient

A field allowlist alone is insufficient because the existence of a protected capability can be sensitive. RCL therefore requires both:

- capability-level public-summary eligibility; and
- field-level public export allowlisting.

## Offline-first core

The CLI uses only Node.js standard library APIs. No remote database, telemetry, package registry, SaaS account, cloud control plane, or network request is required for core operations.
