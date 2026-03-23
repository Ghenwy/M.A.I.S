# ADR-003 - Source Of Truth Hierarchy

## Status

Accepted - 2026-03-23

## Decision

Authoritative order is:

1. enforced code and CI
2. fresh evidence generated during the current audit/run
3. historical reports and inventories
4. README and narrative claims

## Consequences

- old reports are useful but cannot overrule current evidence
- stale reports must be marked non-authoritative if not regenerated
- release decisions must cite live or freshly generated proof, not only historical markdown
