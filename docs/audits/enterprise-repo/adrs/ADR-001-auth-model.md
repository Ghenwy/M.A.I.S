# ADR-001 - Hybrid Auth Model For Local Control Planes

## Status

Accepted - 2026-03-23

## Context

Both `webos` and `agent-lab` expose privileged local capabilities. A pure fail-open local model is unacceptable, but a full production auth service is not yet implemented for every flow.

## Decision

- Production posture:
  - JWT or equivalent explicit auth is mandatory for privileged remote access
- Local/dev posture:
  - privileged access is allowed only for trusted-loopback requests
- Mutating operations:
  - CSRF remains mandatory where browser state-changing flows exist

## Consequences

- Local ergonomics are preserved without keeping the repo fail-open
- Remote or multiuser deployment is still blocked until the full production auth boundary exists
- Trusted-local is a transitional boundary, not the final enterprise identity model
