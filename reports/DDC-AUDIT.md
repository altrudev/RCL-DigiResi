# RCL v0.3 — DDC compatibility audit

Audited: 2026-08-24T05:15:52.070Z

**PASS 28 / FAIL 0 / WARN 0**

> Local DDC structural/invariant audit only. This report does not claim execution by the canonical DDC Platform or its providers.

- **PASS DDC-NEED-001** — 15 explicit success criteria with bounded exclusions
- **PASS DDC-SCENARIO-001** — scenario ID/version/digest binding enforced
- **PASS DDC-SCENARIO-SEMANTICS-002** — drill cannot redefine injected event/expected state
- **PASS DDC-SAFETY-001** — stop condition fails closed and preserves unknown capability state
- **PASS DDC-AUTH-REGISTRY-001** — authority registry is separate; unknown authority denied
- **PASS DDC-AUTH-DIGEST-002** — authority grants are content-addressed
- **PASS DDC-AUTH-SIGNATURE-003** — optional Ed25519 grant signatures verify and tampering fails closed
- **PASS DDC-STATE-001** — degraded preserved; unknown preserved; structural result provisional
- **PASS DDC-EVIDENCE-ADMISSION-001** — only verified evidence permits admissible verdict
- **PASS DDC-DISCLOSURE-PUBLIC-001** — public projection suppresses protected existence, dependencies, and authority
- **PASS DDC-DISCLOSURE-COMMUNITY-002** — community projection exposes bounded detail without protected data
- **PASS DDC-DIRECTIVE-001** — untrusted directive/policy/authority fields cannot cross adapter boundary
- **PASS DDC-AUDIT-001** — chain verified; head a0f857a3a8990688f3bd586be4e4f616bd4da2052cd2ea5808829156cf7cc5b6
- **PASS DDC-EVIDENCE-001** — evidence recorded in JSON report
- **PASS DDC-EVIDENCE-TAMPER-002** — evidence recorded in JSON report
- **PASS DDC-PATH-001** — absolute/parent evidence paths fail closed
- **PASS DDC-PATH-SYMLINK-002** — realpath containment rejects symlink escape
- **PASS DDC-EVIDENCE-BOUNDS-001** — bounded evidence size enforced
- **PASS DDC-EVIDENCE-EXCHANGE-001** — portable evidence bundle 0db36a38eb016bbddbe2b189735802a3f18f1b40cff2cd15fdd60b6670d80fbd verified and imported
- **PASS DDC-EVIDENCE-EXCHANGE-TAMPER-002** — bundle/content tampering fails closed
- **PASS DDC-REPLAY-001** — replay comparison reports delta without temporal authority promotion
- **PASS DDC-OFFLINE-001** — zero runtime dependencies; no core network or child-process execution surface
- **PASS DDC-SECRET-001** — no common private-key/token signatures detected
- **PASS DDC-OUTPUT-QA-001** — evidence recorded in JSON report
- **PASS DDC-BUNDLE-QA-001** — result bundle sha256 0da9d38fe3d7013c00683004dece17f12f2bef76e49ccb8b370e45f59b549de7
- **PASS DDC-RELEASE-001** — 52 files deterministically content-addressed
- **PASS DDC-CLAIM-BOUNDARY-001** — replacement, affiliation, political-position, and synthetic-evidence boundaries explicit
- **PASS DDC-LICENSE-001** — MIT license explicit; no upstream source code imported
