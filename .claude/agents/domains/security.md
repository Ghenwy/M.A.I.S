# Domain Pack: Security — MAIS+ v2.1

## OWASP Top 10 (2021) Coverage Obligatorio
- A01 Broken Access Control: RBAC verificado, no IDOR, no path traversal
- A02 Cryptographic Failures: TLS 1.2+, bcrypt/argon2 para passwords, no MD5/SHA1 para credenciales
- A03 Injection: parameterized queries ALWAYS, no eval/exec con input usuario
- A04 Insecure Design: threat modeling en features criticas
- A05 Security Misconfiguration: no default credentials, cabeceras de seguridad, CORS configurado
- A06 Vulnerable Components: npm audit / pip-audit en CI, no CVE CRITICAL sin parche
- A07 Auth Failures: JWT con exp, brute-force protection, secure session management
- A08 Software Integrity: SBOM, dependency pinning, no download no verificado
- A09 Logging Failures: log de eventos de seguridad, no PII en logs
- A10 SSRF: validar URLs de entrada, allowlist de destinos externos

## Code Prohibitions (Absoluto)
- NEVER eval() / exec() / new Function() con input de usuario (AP-SEC-001 critical)
- NEVER innerHTML= directa sin DOMPurify (JS-DOMXSS-001 critical)
- NEVER deserialize untrusted data via pickle.loads / eval-based deserialization
- NEVER subprocess/child_process con shell=true
- NEVER ssl_verify=False o certificate bypass (AP-SEC-002 critical)

## Secrets Management
- ALL secrets en settings.local.json (gitignored) — NUNCA en codigo
- Template con placeholders: settings.template.json (committed, sin valores reales)
- NEVER commit .env, settings.local.json, o token files
- Grep patterns de deteccion: grep -r "password\s*=" . / grep -r "api_key\s*=" .

## JWT Patterns
- Algoritmo: HS256 (shared secret) o RS256 (keypair) — NUNCA 'none'
- exp OBLIGATORIO: access token <=1h, refresh token <=7d
- Refresh token rotation: invalidar el anterior al rotar
- Almacenar en httpOnly cookie, no localStorage para access tokens

## HTTP Security Headers
- Strict-Transport-Security: max-age=31536000; includeSubDomains
- Content-Security-Policy: default-src 'self'; script-src 'self'
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- Referrer-Policy: strict-origin-when-cross-origin
- CORS wildcard en produccion: PROHIBIDO (AP-SEC-005 major)

## Dependency Audit
- npm audit --audit-level=high antes de cada merge
- pip-audit para Python projects
- Pin versions en lock files (package-lock.json / poetry.lock)
- No dependencies con CRITICAL CVE sin parche disponible
- SBOM generation: npm sbom / cyclonedx-node para inventario de dependencias

## CVE Triage SLA
- CRITICAL (CVSS >=9.0): P0, remediation <24h, feature freeze until patched
- HIGH (CVSS 7.0-8.9): P1, remediation <72h
- MEDIUM (CVSS 4.0-6.9): P2, remediation <2 weeks
- LOW (CVSS <4.0): P3, batch with next maintenance cycle
- Unpatched CRITICAL: escalate mais_cto, block all deploys to affected services

## Incident Response Protocol (P0-SEQ)
- Sequence: Detect -> Revoke -> Isolate -> Escalate -> Contain -> Investigate -> Remediate -> Report
- Revoke BEFORE clean: exposed credential = immediate revocation, then git history cleanup
- 15min response window for P0. Incident channel mandatory
- Post-mortem within 48h. Include: timeline, root cause, remediation, prevention measures
- Credential rotation: all secrets in same scope as compromised credential

## Periodic Audit Cadence
- Weekly: automated dependency scan (npm audit / pip-audit in CI)
- Monthly: manual secrets sweep (grep -r patterns for hardcoded tokens)
- Quarterly: OWASP Top 10 posture review per service
- Per-release: security review for new auth endpoints, PII fields, external integrations

## Secrets Detection Patterns
- grep -rn "password\s*=\s*['\"]" --include="*.{js,ts,py}" .
- grep -rn "api_key\s*=\s*['\"]" --include="*.{js,ts,py}" .
- grep -rn "secret\s*=\s*['\"]" --include="*.{js,ts,py}" .
- grep -rn "ghp_\|gho_\|github_pat_" --include="*.{js,ts,py,json}" .
- Automated: eslint-plugin-no-secrets, detect-secrets (Python)

## Input Validation Standards
- System boundaries only: API endpoints, webhook handlers, external data consumers
- Schema-first: zod (TS), pydantic (Python), joi (Node.js)
- Reject early: invalid input returns 400 with typed error, never reaches business logic
- Sanitize before storage: trim, normalize Unicode, reject control characters
- Never trust client-side validation alone

---
*MAIS+ Framework v2.1 | Domain Pack: Security*
