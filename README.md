# Resilience Capability Ledger (RCL) v0.2

An offline-first, governed ledger for describing resilience capabilities, dependencies, bounded failure drills, evidence, authority, provenance, and safe disclosure.

> **Independent project:** `altrudev/RCL-DigiResi` is not an official g0v or DigiResiThon repository and does not claim endorsement, adoption, or a political position on their behalf.

RCL is not a replacement for g0v DigiResiThon, g0mesh, emergency handbooks, OCF resilience measurement, or operational networks. It is an independent assurance layer that records what a capability claims, what was actually tested, who had authority to assert the result, what evidence supports it, and what may safely leave the protected ledger.

## Core rules

1. **Observation is not truth.** Imported measurements remain evidence until an authorized result interprets them.
2. **Detection is not demonstrated resilience.** A dependency observation alone cannot prove failure or survivability.
3. **Authority is explicit and local.** Imported content cannot acquire policy, disclosure, or result authority.
4. **Unknown stays unknown.** Missing or unverifiable evidence cannot become pass/fail.
5. **Evidence gates verdict admissibility.** A structural result is provisional until referenced evidence hashes verify inside the declared evidence root.
6. **Public export is allowlisted twice.** A capability must be explicitly eligible for a public summary, and only approved fields are emitted.
7. **Protected existence can itself be sensitive.** Protected capabilities are absent from public output unless a maintainer explicitly marks a safe public summary.
8. **Evidence is content-addressed and root-contained.** SHA-256 hashes bind results to artifacts; parent traversal and symlink escape fail closed.
9. **Audit history is append-only and hash chained.** Rewriting prior events is detectable.
10. **Offline operation is first-class.** Validation, evaluation, bundling, manifest generation, and export require no network service.

## Quick start

```bash
npm run gate
npm run demo
npm run ddc:audit
npm run manifest
```

Useful commands:

```bash
node src/cli.mjs validate examples/ledger.json
node src/cli.mjs validate-drill examples/ledger.json examples/drill-international-loss.json
node src/cli.mjs evaluate examples/ledger.json examples/drill-international-loss.json .
node src/cli.mjs bundle-result examples/ledger.json examples/drill-international-loss.json dist/result.json .
node src/cli.mjs export-public examples/ledger.json dist/public-ledger.json
node src/cli.mjs verify-chain examples/audit-chain.jsonl
```

## Collaboration boundary

The DigiResiThon adapter and integration notes are exploratory. RCL does not claim that g0v or DigiResiThon endorses this project, nor does it infer any political position from technical resilience work. See `docs/UPSTREAM-STATUS.md`.

## License

MIT. This matches the current license of the DigiResiThon website repository and is intended to keep contribution paths straightforward. No DigiResiThon or OCF source code is copied into RCL.
