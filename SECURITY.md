# Security

RCL should never be used as a public inventory of exploitable infrastructure.

- Keep exact topology, node locations, credentials, private operator routes, and detailed failure mechanisms protected.
- Public export is opt-in at capability level and allowlisted at field level.
- Evidence verification refuses path traversal, symlink escape, non-files, and oversized artifacts.
- Imported records are data only and cannot grant authority or alter policy.
- Do not place secrets in example data, tests, issues, or public evidence bundles.
- Treat a successful RCL drill result as evidence about the tested conditions only, not a guarantee about future incidents.
