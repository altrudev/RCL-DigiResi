# DDC mapping

RCL is designed to be stageable as an external product under DDC rather than embedding or impersonating DDC.

| DDC concern | RCL v0.2 implementation |
|---|---|
| Need | `ddc/work-order.json` defines bounded objective and exclusions |
| Authority | per-capability authority scopes validated before drill evaluation |
| Success criteria | deterministic local gate and DDC audit assertions |
| Observed vs inferred vs unknown | evidence-only imports; unknown preserved |
| Transition assurance | explicit `from`, `event`, `expectedState`, `observedState` |
| Evidence | SHA-256 references verified before verdict admissibility |
| Provenance | adapters preserve source type/revision/time without granting authority |
| Fracture containment | protected capability existence withheld by default |
| Directive influence defense | imported policy/authority fields are discarded |
| Path boundary | evidence realpaths must stay inside approved evidence root |
| Audit integrity | SHA-256 chained event log |
| Output QA | deterministic public projection and leak tests |
| Claim boundary | upstream affiliation/political stance remain unresolved unless explicitly evidenced |

RCL does **not** claim that DDC Platform, HTP, Calibration Studio, or NERVE executed merely because the local compatibility audit passes. Canonical DDC execution is a separate event requiring its own staged authority and evidence.
