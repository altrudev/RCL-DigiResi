# Contributing

Contributions should preserve RCL's assurance boundaries.

1. Run `npm run gate` and `npm run ddc:audit` locally.
2. Do not add runtime network dependencies to the core evaluator/export path without an explicit architecture review.
3. New adapters must be evidence-only unless a separately governed authority contract exists.
4. Do not add sensitive real-world topology or operator data to examples.
5. New public fields require a disclosure review and leak test.
6. Do not describe an external project as affiliated, endorsing, adopting, or holding a political position without an authoritative source.
7. Prefer deterministic, content-addressed outputs.
