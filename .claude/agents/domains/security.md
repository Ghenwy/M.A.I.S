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

---
*MAIS+ Framework v2.1 | Domain Pack: Security*
