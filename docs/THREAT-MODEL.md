# Threat model

## Protected assets

- exact infrastructure topology;
- existence of sensitive capabilities;
- sensitive operator identities/contact routes;
- internal node locations and addressing;
- credentials and keys;
- detailed exploit/failure instructions;
- canonical policy and authority bindings;
- evidence integrity and audit history.

## Primary threats

1. **Reconnaissance amplification** — a public resilience database becomes an attacker index.
2. **Existence leakage** — protected services are revealed even when their fields are redacted.
3. **Authority laundering** — imported content is treated as permission or canonical truth.
4. **Evidence substitution** — drill evidence is replaced after result recording.
5. **Evidence path escape** — a relative path or symlink causes verification outside the approved evidence root.
6. **Unknown-to-pass collapse** — absence of evidence becomes resilience.
7. **Scanner-to-verdict collapse** — a dependency observation becomes an unsupported failure/survival claim.
8. **Audit-history rewriting** — previous states are silently changed.
9. **Directive influence** — source content attempts to alter policy, disclosure, authority, or execution scope.
10. **Affiliation/stance hallucination** — technical collaboration is misrepresented as political endorsement or organizational adoption.

## Controls

- explicit public-summary eligibility plus field allowlisting;
- per-capability authority scopes;
- evidence SHA-256 binding;
- realpath containment and evidence size ceilings;
- explicit `unknown` verdict;
- evidence-only adapter contracts;
- append-only hash-chain verification;
- no execution of imported source material;
- no network use in core validation/evaluation/export;
- explicit upstream claim-boundary documentation.
