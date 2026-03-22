# Escalation And Temporary Waivers

## Escalate When

- The report verdict is `ESCALATE`.
- A fix would cross file boundaries or change behavior.
- High-severity YAML checks are not evaluable by the current helper but the task requires approval.
- The cleanest fix implies architecture, ADR, or framework-policy changes.

## Default Routing

- `mais_tech_worker_one`
  For single-file, behavior-preserving reductions in CCN, LOC, `any`, or `@ts-ignore`.
- `mais_tech_one`
  For multi-file audits, structured evidence, or remediation plans.
- `mais_tech_excell`
  For policy decisions, waivers, threshold disputes, or cross-domain quality gates.

## Temporary Waiver Format

Use a temporary waiver only when delivery pressure is real and the risk is understood.

Minimum fields:

```json
{
  "rule_id": "TS-ANY-001",
  "scope": "webos/src/server/example.ts",
  "reason": "blocking migration in phased refactor",
  "owner": "mais_tech_excell",
  "expires_at": "2026-04-15",
  "compensating_controls": [
    "targeted tests pass",
    "follow-up issue linked",
    "no new any added outside waived file"
  ]
}
```

## Rules For Waivers

- Never waive silently.
- Never waive critical security-style findings like unsafe DOM sinks without explicit owner approval.
- Expired waiver means the next decision is `BLOCK`.
- The waiver must point to a backlog or epic item for the real fix.
