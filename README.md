# Resilience Capability Ledger (RCL) v0.3

An offline-first, governed ledger for describing resilience capabilities, immutable failure scenarios, authority, evidence, bounded drills, disconnected exchange, replay comparison, and safe disclosure.

> **Independent project:** `altrudev/RCL-DigiResi` is not an official g0v or DigiResiThon repository and does not claim endorsement, adoption, or a political position on their behalf.

RCL is not a replacement for g0v DigiResiThon, g0mesh, emergency handbooks, OCF resilience measurement, or operational networks. It is an independent assurance layer that records what a capability claims, what exact scenario was tested, who had authority to assert the result, what evidence supports it, what history actually says, and what may safely leave the protected ledger.

## v0.3 core rules

1. **Observation is not truth.** Imported measurements remain evidence until an authorized result interprets them.
2. **Detection is not demonstrated resilience.** A dependency observation alone cannot prove failure or survivability.
3. **Scenario meaning is immutable.** Every drill binds to a scenario ID, semantic version, and SHA-256 scenario digest.
4. **Authority is separate and portable.** Capability-scoped grants live in an authority registry, are content-addressed, and may be Ed25519-signed.
5. **Safety overrides completion.** Triggered stop conditions require execution to stop; capability outcome remains unknown rather than being manufactured.
6. **Unknown stays unknown.** Missing or unverifiable evidence cannot become pass/fail.
7. **Evidence gates verdict admissibility.** Structural results remain provisional until referenced evidence hashes verify inside the declared evidence root.
8. **Public and community are different boundaries.** Both projections use capability-level eligibility plus field/dependency allowlists.
9. **Protected existence can itself be sensitive.** Protected capabilities are absent from public/community output unless explicitly authorized for that projection.
10. **Evidence exchange is self-verifying.** Portable offline bundles bind artifact bytes, metadata, disclosure level, and bundle digest.
11. **History is not present truth.** Replay comparison can say improved/regressed/unchanged but cannot derive current authority or capability state from an earlier drill.
12. **Offline operation is first-class.** Validation, evaluation, bundling, comparison, manifest generation, and export require no network service.

## Quick start

```bash
npm run gate
npm run demo
npm run ddc:audit
npm run manifest
node src/cli.mjs verify-manifest RELEASE-MANIFEST.json .
```

Key commands:

```bash
node src/cli.mjs validate examples/ledger.json
node src/cli.mjs validate-scenarios examples/scenarios.json
node src/cli.mjs validate-drill examples/ledger.json examples/scenarios.json examples/drill-international-loss.json
node src/cli.mjs bundle-result examples/ledger.json examples/scenarios.json examples/drill-international-loss.json dist/demo-result-bundle.json .
node src/cli.mjs export-public examples/ledger.json dist/public-ledger.json
node src/cli.mjs export-community examples/ledger.json dist/community-ledger.json
node src/cli.mjs export-evidence examples/drill-international-loss.json . dist/evidence-bundle.json
node src/cli.mjs import-evidence dist/evidence-bundle.json /path/to/disconnected/root
node src/cli.mjs compare-replay dist/previous-result-bundle.json dist/demo-result-bundle.json dist/replay-comparison.json
```

## Collaboration boundary

The DigiResiThon adapter and integration notes remain exploratory. RCL does not claim that g0v or DigiResiThon endorses this project, nor does it infer any political position from technical resilience work. See `docs/UPSTREAM-STATUS.md`.

## License

MIT. No DigiResiThon or OCF source code is copied into RCL.
