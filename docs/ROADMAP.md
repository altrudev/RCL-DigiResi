# Roadmap

## v0.3 implemented

1. Versioned scenario catalog with preconditions, injected failures, stop conditions, recovery criteria, and safety bounds.
2. Authority registry separated from capability records, with content-addressed grants and optional Ed25519 signatures.
3. Community export profile between protected and public projections.
4. Evidence bundle import/export for disconnected exchange between operators.
5. Drill replay comparison: expected vs previous vs current result without converting historical success into present truth.

## v0.4 candidates

1. Adapter contract tests against representative DigiResiThon/OCF sample data without copying upstream implementation code.
2. Optional SQLite projection for local browsing while keeping canonical JSON portable.
3. Translation-ready labels, with Traditional Chinese as the first non-English presentation layer if upstream collaboration proceeds.
4. Multi-capability drill plans with dependency-aware stop propagation.
5. Recovery-time objectives and bounded time-series evidence without turning telemetry into authority.
6. Signed scenario catalogs and portable operator trust roots for disconnected multi-party drills.

## Upstream gate

Do not submit integration work merely because RCL is technically ready. First obtain maintainer feedback on contribution fit, disclosure policy, terminology, and the unresolved project-position question documented in `UPSTREAM-STATUS.md`.
