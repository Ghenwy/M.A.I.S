# Runbook Library Index

Runbooks that apply to this repository. Each one uses STEP-NNN steps with executable commands
and an on_failure path.

## docs/runbooks/

| File | Applies to | Severity |
|------|------------|----------|
| test-failure-triage.md | CI/CD test failures | P2 |
| security-incident.md | npm audit CRITICAL/HIGH, exposed credentials | P1/P2 |
| memory-leak-debug.md | WebOS / browser apps | P3 |

## .claude/Framework/runbooks/ (framework templates)

Generic templates for services that consume the framework. They are not verified against a live
environment: host names and metric endpoints are placeholders.

| File | Applies to |
|------|------------|
| slo-breach-response.md | Any SLO breach (burn rate, error budget, latency) |
| http-500-production.md | HTTP 500 in a production API |
| SERVICE_X_HTTP500_DIAGNOSIS.md | Example diagnosis for a placeholder service |
| payments-rollback.md | Example rollback for a payments service |
