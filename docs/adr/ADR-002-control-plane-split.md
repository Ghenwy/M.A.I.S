# ADR-002 - Separate Privileged Control Plane From Vite

## Status

Accepted - 2026-03-23. Implemented - 2026-12-27: the WebOS server (`webos/server/`) owns the port, the Host check, the `/api` guard, the routes and the WebSockets; Vite only serves the UI under `pnpm dev`, and `pnpm start` runs without it.

## Context

At the time of the decision, `webos` hosted filesystem, shell, GitHub, system, and planning capabilities inside Vite plugin composition roots. This was convenient locally but coupled privileged backend behavior to frontend tooling.

## Decision

- keep Vite plugins only as transitional/local adapters
- move privileged capabilities into a dedicated backend service
- keep frontend-to-backend contracts stable during the migration

## Consequences

- clearer blast-radius boundaries
- better production hardening, auth, observability, and lifecycle control
- migration cost is real and belongs to Wave 3
