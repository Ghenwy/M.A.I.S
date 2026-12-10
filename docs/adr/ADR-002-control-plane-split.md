# ADR-002 - Separate Privileged Control Plane From Vite

## Status

Accepted - 2026-03-23

## Context

`webos` currently hosts filesystem, shell, GitHub, system, and planning capabilities inside Vite plugin composition roots. This is convenient locally but couples privileged backend behavior to frontend tooling.

## Decision

- keep Vite plugins only as transitional/local adapters
- move privileged capabilities into a dedicated backend service
- keep frontend-to-backend contracts stable during the migration

## Consequences

- clearer blast-radius boundaries
- better production hardening, auth, observability, and lifecycle control
- migration cost is real and belongs to Wave 3
