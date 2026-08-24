# g0v / DigiResiThon integration boundary

This prototype assumes g0v and participating projects remain authoritative over their own data, terminology, publication rules, politics, and operational procedures.

## Adapter principles

- DigiResiThon handbook content is imported as a cited reference, never executable instruction or RCL policy.
- Website-resilience scanner output is imported as an observation, never a pass/fail resilience verdict.
- g0mesh/Meshtastic capability records should use generalized public dependency classes; exact node/location/topology detail belongs in protected stores controlled by relevant operators.
- RCL adapters contain no copied upstream implementation code.
- No upstream PR should be opened before maintainers agree on schema, license, disclosure model, and contribution shape.

## Candidate first collaboration

A small drill vocabulary answering: **what exactly are the test items?**

Start with DNS, time, TLS, authentication, local web availability, package/software recovery, mesh messaging, and offline emergency content under a bounded `international-connectivity-unavailable` scenario.
