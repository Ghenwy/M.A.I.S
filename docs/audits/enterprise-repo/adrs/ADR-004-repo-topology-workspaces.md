# ADR-004 - Move Toward Workspace-Aware Repo Topology

## Status

Accepted - 2026-03-23

## Context

The repository currently behaves like a monorepo operationally but not structurally. Root, `webos`, and `agent-lab` have separate lockfiles and scripts, and CI must install each project explicitly.

## Decision

- adopt npm workspaces or an equivalent monorepo orchestration layer
- normalize common project scripts across packages
- centralize CI entry points without hiding per-project truth

## Consequences

- reduced install duplication
- clearer dependency governance
- easier enforcement of shared quality/security policies
- migration must be staged to avoid destabilizing current package behavior
