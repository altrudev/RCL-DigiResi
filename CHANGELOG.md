# Changelog

## 0.3.0 — 2026-08-23

- Added versioned, digest-bound scenario catalogs with preconditions, injected failures, stop conditions, recovery criteria, and safety bounds.
- Separated authority grants from capability records into a root authority registry.
- Added content-addressed authority grants with optional Ed25519 signature verification and validity windows.
- Added a distinct community projection between protected and public views.
- Added self-verifying portable evidence bundle export/import for disconnected operators.
- Added drill replay comparison with explicit prohibition on promoting historical success to current truth or authority.
- Added safety-stop semantics that preserve unknown capability state while retaining verified evidence.
- Added v0.3 schemas, CLI commands, examples, tests, DDC mappings, and release-manifest format.

## 0.2.0 — 2026-08-23

- Added evidence-verification gating before result admissibility.
- Added capability-level public-summary authorization to prevent protected-service existence leakage.
- Added realpath containment to reject symlink evidence escape.
- Added evidence size bounds.
- Added deterministic content-addressed result bundles.
- Added deterministic release manifests and manifest verification.
- Added explicit upstream affiliation and political-position claim boundaries.
- Adopted MIT licensing for contribution compatibility.
- Expanded local test gate to 21 tests and DDC compatibility audit to 19 checks.
- DDC audit refreshes the release manifest after writing timestamped reports, leaving the post-audit tree verifiable.

## 0.1.0 — 2026-08-23

- Initial offline-first ledger, drill evaluator, evidence hashing, public projection, audit chain, and evidence-only adapters.
