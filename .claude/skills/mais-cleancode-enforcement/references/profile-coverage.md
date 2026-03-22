# Profile Coverage

This skill is intentionally explicit about coverage. The helper reports both enforced checks and gaps.

## Strongest Coverage Today

### JS / TS family

Implemented detectors in the helper:

- module non-blank LOC
- function non-blank LOC
- estimated cyclomatic complexity
- estimated nesting depth
- empty/silent catches
- TypeScript explicit `any`
- TypeScript `@ts-ignore` / `@ts-expect-error`
- unsafe casts: `as any`, `as unknown as`
- dangerous DOM sink: `innerHTML =`
- max parameters per function (default: 5)
- max statements per function (default: 50)
- max exports per module (default: 15)

All pattern detections (any, innerHTML, CCN keywords, silent catches) run on comment/string-stripped content to avoid false positives from literals and comments.

These map well to the current practical needs behind:

- `.claude/core/cleanCode/general.yaml`
- `.claude/core/cleanCode/typescript.yaml`

## Context Profiles, Partial Runtime

The helper can surface framework context, but does not yet claim full enforcement parity for:

- `react`
- `nextjs`
- `nodejs`
- `express`
- `vue`
- `astro`
- `svelte`

Use these profiles as context. Do not claim their full rule sets are enforced unless the report says so.

## Declared In YAML But Not Fully Enforced Yet

Examples that remain gap-reported instead of truly validated:

- strict `tsconfig` parity
- floating promises
- exhaustive discriminated unions
- decorator limits
- no top-level mutation parity
- framework-specific structure rules outside JS/TS helper coverage
- most non-JS/TS stack rules

## Unsupported Families For Compliance Verdicts

Treat these as plan-or-escalate until a shared runtime exists:

- `python`
- `java`
- `go`
- `rust`
- `php`
- `dotnet`
- `django`
- `flask`
- `fastapi`
- `springboot`
- `dart`
- `flutter`
- `html5`
- `styles`
- `mcp`
- `testing`

The skill can still:

- resolve the profile
- read the YAML
- report scope and limitations
- produce a remediation plan

It should not claim full PASS for those families on its own.
