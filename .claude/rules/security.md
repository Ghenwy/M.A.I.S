---
description: Security rules for code prohibitions (no eval/exec/innerHTML concatenation), secrets management (settings.local.json, SEC-TOKEN-001 never expose tokens), HTTP (timeout, HTTPS, retry), TypeScript strict mode, input validation, and dependency security
id: RULE-SEC-001
domain: security
tier: all
enforcement: behavioral
last_verified: "2026-03-13"
---
# Security Rules -- MAIS+ v10.3.2

## Critical Code Prohibitions
- NEVER use eval(), exec(), or new Function() with user-controlled input.
- NEVER use subprocess/child_process with shell=True or shell: true.
- NEVER deserialize untrusted data via pickle.loads or equivalent.
- NEVER assign innerHTML= directly (JS-DOMXSS-001). Use textContent or DOMPurify.

## Database
- ALL queries: parameterized statements or ORM safe methods (PY-SQL-001).
- NEVER concatenate user input into SQL strings.
- Validate and sanitize at all system boundaries (user input, external APIs, env vars).

## Secrets Management
- ALL secrets in settings.local.json (gitignored). No hardcoded credentials in source.
- NEVER commit .env files, settings.local.json, or token files.
- Template with placeholders: settings.template.json (committed, no real values).
- HARD RULE SEC-TOKEN-001: NEVER print, log, echo, or display any token, PAT, API key, password, or credential value in terminal output, chat, logs, or any visible surface. Mask always as [REDACTED] or [TOKEN]. Zero exceptions.

## HTTP and Network
- ALL outbound HTTP calls: explicit timeout (connect + read). No open-ended calls.
- Use HTTPS. Validate certificates. No ssl_verify=False or equivalent.
- Apply retry with exponential backoff and jitter. Max retries: 3.

## TypeScript
- strict mode ON mandatory. No tsconfig override to disable strict.
- any_usage_ratio <= 15% per module. Prefer unknown over any.
- No @ts-ignore without documented justification comment above it.

## Input Validation
- Validate at system boundaries only. Trust internal type-safe contracts.
- Use schema validation (zod, pydantic, joi) for all external data shapes.
- Reject invalid input early; return typed errors, not raw exceptions.

## Dependency Security
- No dependencies with known CRITICAL CVEs unpatched.
- Pin versions in lock files. Audit periodically: npm audit / pip-audit.

---
*MAIS+ Framework v10.3.2 | Security Rules | Verified: 2026-03-05*