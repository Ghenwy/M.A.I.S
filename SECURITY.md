# Security Policy

## Supported versions

Only the `master` branch receives security fixes. There are no maintained
release branches.

## Reporting a vulnerability

Do not open a public issue for a vulnerability.

Report it privately through GitHub:
[Report a vulnerability](https://github.com/Ghenwy/M.A.I.S/security/advisories/new).

Include:

- what is affected (file, endpoint, script or workflow),
- how to reproduce it,
- the impact you expect.

Never paste real tokens, keys or credentials in a report. Mask them as
`[REDACTED]`.

## What to expect

- The report is acknowledged in the advisory thread.
- If it is confirmed, the fix is developed in a private fork of the advisory
  and published together with the advisory.
- If it is not a vulnerability, the advisory is closed with the reason.

## Scope

In scope: the framework under `.claude/`, `webos/`, `agent-lab/`, `maisrag/`
and the GitHub Actions workflows of this repository.

Out of scope: vulnerabilities in third-party dependencies with no exploitable
path in this repository (report those upstream), and findings that require an
already compromised machine or account.
