# RCL v0.2 — DDC compatibility audit

Audited: 2026-08-24T04:43:48.818Z

**PASS 19 / FAIL 0 / WARN 0**

> Local DDC structural/invariant audit only. This report does not claim execution by the canonical DDC Platform or its providers.

- **PASS DDC-NEED-001** — 11 explicit success criteria with bounded exclusions
- **PASS DDC-AUTH-001** — authorized scope accepted; untrusted authority denied
- **PASS DDC-STATE-001** — degraded preserved; unknown preserved; structural result remains provisional
- **PASS DDC-EVIDENCE-ADMISSION-001** — only verified evidence permits admissible verdict; invalid evidence collapses to unknown
- **PASS DDC-DISCLOSURE-001** — capability-level eligibility and field allowlist both enforced
- **PASS DDC-DIRECTIVE-001** — untrusted directive/policy/authority fields cannot cross adapter boundary
- **PASS DDC-AUDIT-001** — chain verified; head a0f857a3a8990688f3bd586be4e4f616bd4da2052cd2ea5808829156cf7cc5b6
- **PASS DDC-EVIDENCE-001** — evidence recorded in JSON report
- **PASS DDC-EVIDENCE-TAMPER-002** — evidence recorded in JSON report
- **PASS DDC-PATH-001** — absolute/parent evidence paths fail closed
- **PASS DDC-PATH-SYMLINK-002** — realpath containment rejects symlink escape
- **PASS DDC-EVIDENCE-BOUNDS-001** — bounded evidence size enforced
- **PASS DDC-OFFLINE-001** — zero runtime dependencies; no core network or child-process execution surface
- **PASS DDC-SECRET-001** — no common private-key/token signatures detected
- **PASS DDC-OUTPUT-QA-001** — public export sha256 9bbff56cfdb778f860e18884456652919fb8c08edcc7c9d4c1f62bf0b5f1e32b
- **PASS DDC-BUNDLE-QA-001** — result bundle sha256 98e07099453717d03209232cc4f67ad604eccc4a4f47f8e6884e305dbd9d8648
- **PASS DDC-RELEASE-001** — 40 files deterministically content-addressed
- **PASS DDC-CLAIM-BOUNDARY-001** — replacement, affiliation, political-position, and synthetic-evidence boundaries explicit
- **PASS DDC-LICENSE-001** — MIT license explicit; no upstream source code imported
