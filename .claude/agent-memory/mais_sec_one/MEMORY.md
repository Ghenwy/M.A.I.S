# mais_sec_one - Security Diamond Memory

## Project: MAIS+ Framework

### Forensic Audit B-04 - notifications/ patterns (2026-03-09)

#### Key confirmed finding: gateway-http.js handleCors undefined reference
- `handleCors()` is called at gateway-http.js:263 but never defined or imported.
- ReferenceError thrown on every OPTIONS CORS preflight. CRITICAL correctness bug.

#### grammy Bot has no explicit HTTP timeout by default
- Both bot-daemon.js and telegram-adapter.js create `new Bot(token)` without setting
  a connect/read timeout on the grammy HTTP client.
- grammy long-poll and sendMessage calls can hang if Telegram API becomes unreachable.
- Pattern: check for `bot.api.config` timeout configuration when auditing grammy-based scripts.

#### Confirmed SAFE patterns in this codebase
- execFileSync always uses array args (never shell:true) + timeout option. AP-SEC-001 PASS.
- Telegram tokens read from settings.local.json (getSettings). Never hardcoded. SEC-TOKEN-001 PASS.
- Audit log uses mode 0o600 + 5MB rotation. Compliant.
- IPC state uses atomic rename (tmp+renameSync). No race conditions.
- Input sanitization in sdk-bridge (CVE-2025-59536): strips null bytes, CRLF, XML tags, template literals.

#### Test coverage gap in notifications/
- Only 5 test files for 14 scripts.
- Missing: bot-daemon, bot-commands, bot-hitl, bot-templates, gateway-http, notification-hook, sdk-bridge, templates.
- The templates.js gap is highest risk: 21 template functions with HTML escaping untested.

#### Score calibration anchors for this domain
- bot-ipc.js: 8.9 (exemplar-grade IPC implementation, atomic writes, path traversal guard)
- bot-security.js: 8.85 (crypto correct, rate limiting, cooldown, audit log)
- gateway-http.js: 5.6 (CRITICAL bug BUG-UNDEF-FUNCTION, no server request timeout)

#### AP-SEC-001 to AP-SEC-007 status for notifications/
- AP-SEC-001 (eval/exec): CLEAN
- AP-SEC-002 (ssl bypass): CLEAN
- AP-SEC-003 (hardcoded secrets): CLEAN
- AP-SEC-004 (JWT without exp): N/A (no JWT in this module)
- AP-SEC-005 (CORS wildcard): CLEAN (gateway uses http://localhost only)
- AP-SEC-006 (SQL concat): N/A (no DB)
- AP-SEC-007 (path traversal): MITIGATED in bot-ipc.js (explicit startsWith check)
