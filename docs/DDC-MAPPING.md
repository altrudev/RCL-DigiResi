# DDC mapping

RCL is designed to be stageable as an external product under DDC rather than embedding or impersonating DDC.

| DDC concern | RCL v0.3 implementation |
|---|---|
| Need | `ddc/work-order.json` defines bounded objective, exclusions, and success criteria |
| Authority | root authority registry; capability-scoped, content-addressed grants; optional Ed25519 signatures |
| Success criteria | deterministic local gate and DDC audit assertions |
| Observed vs inferred vs unknown | evidence-only imports; unknown preserved; safety stops remain unknown |
| Transition assurance | immutable scenario digest + injected-failure IDs + expected/observed states |
| Safety | catalog stop conditions/recovery criteria/safety bounds; triggered stop must terminate execution |
| Evidence | SHA-256 references verified before verdict admissibility |
| Disconnected provenance | self-verifying portable evidence bundles |
| Provenance | adapters preserve source type/revision/time without granting authority |
| Fracture containment | protected capability existence withheld by default in public and community projections |
| Directive influence defense | imported policy/authority fields are discarded |
| Path boundary | evidence realpaths must stay inside approved evidence root; bundle imports refuse traversal/overwrite |
| Audit integrity | SHA-256 chained event log |
| Temporal truth | replay comparison reports change but explicitly refuses to derive present truth/authority from history |
| Output QA | deterministic public/community projections, result bundles, replay comparisons, and release manifests |
| Claim boundary | upstream affiliation/political stance remain unresolved unless explicitly evidenced |

RCL does **not** claim that DDC Platform, HTP, Calibration Studio, or NERVE executed merely because the local compatibility audit passes. Canonical DDC execution is a separate event requiring its own staged authority and evidence.
