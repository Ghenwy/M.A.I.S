# MAIS+ Analyst Report - Telegram Bidirectional Control (Issue #12)
**Agent**: mais_technical_excellence
**Date**: 2026-02-26
**Scope**: bot-daemon.js, bot-security.js, bot-ipc.js, bot-templates.js, notification-config.js, notification-hook.js
**Status**: CRITICAL (block_release=true)
**Decision gate**: P0 correctness bug unresolved -> CRITICAL

---

## EXECUTIVE SUMMARY

10 findings total: 1 CRITICAL, 3 HIGH, 3 MEDIUM, 3 LOW.
Block release: YES - BUG-001 (ratelimiter crash) causes full bot failure on first request.

---

## BUGS

### BUG-001 - CRITICAL - storageClient:undefined breaks ratelimiter on first request
**File**: `bot-security.js:126-136` / called from `bot-daemon.js:94`
**Severity**: CRITICAL
**Confidence**: 100% (confirmed with runtime test)

**Description**:
`createRateLimiter()` calls `limit({ ..., storageClient: undefined })`.
The spread in `@grammyjs/ratelimiter` merges userOptions over defaultOptions:
```
options = { ...defaultOptions, ...userOptions }
// defaultOptions.storageClient = 'MEMORY_STORE'
// userOptions.storageClient = undefined
// Result: options.storageClient = undefined  (overrides MEMORY_STORE!)
```
The code then checks `options.storageClient === 'MEMORY_STORE'` -> FALSE, so it
instantiates `RedisStore(undefined, timeFrame)`. On the first incoming request,
`RedisStore.increment()` calls `this.client.incr(key)` where `this.client` is `undefined`,
throwing: `TypeError: Cannot read properties of undefined (reading 'incr')`.

Confirmed with `node -e` test: RUNTIME CRASH on first message.

**Impact**: Bot crashes on the very first message received. Rate limiting never works.
The `bot.catch()` will catch this for subsequent requests but the initial middleware
crash may prevent the bot from operating normally.

**Fix**:
```javascript
// bot-security.js line 128-129 - remove storageClient from call
function createRateLimiter(requests, windowMs) {
  const maxReqs = typeof requests === 'number' ? requests : 3;
  const timeFrame = typeof windowMs === 'number' ? windowMs : 2000;
  return limit({
    timeFrame,
    limit: maxReqs,
    // DO NOT pass storageClient: undefined - let default 'MEMORY_STORE' apply
    onLimitExceeded: async (ctx) => {
      if (ctx.callbackQuery) {
        await ctx.answerCallbackQuery({ text: 'Demasiadas solicitudes. Espera un momento.', show_alert: false });
      }
    }
  });
}
```

---

### BUG-002 - HIGH - validateConfirmToken deletes token BEFORE TTL check (anti-pattern)
**File**: `bot-security.js:78-81`
**Severity**: HIGH
**Confidence**: 95%

**Description**:
```javascript
function validateConfirmToken(token, ttlMs) {
  const entry = _confirmTokens.get(token);
  if (!entry) return null;
  _confirmTokens.delete(token); // DELETE FIRST
  if (Date.now() - entry.ts > ttlMs) return null; // TTL CHECK AFTER DELETE
  return { action: entry.action, params: entry.params };
}
```
When a token is expired, it gets deleted (good for anti-replay) but returns `null`.
This is correct behavior. HOWEVER: if `ttlMs` is 0 or negative (edge case in tests),
the delete happens before the caller knows the token was expired, which is acceptable.

The REAL issue: the token is consumed even on expired tokens, so an attacker who
intercepts a token (before TTL) cannot replay it after it expires. This is actually
CORRECT behavior per spec "anti-replay". No bug here, but note:

ACTUAL BUG: The spec `implementation-spec.md` line 127 shows `validateToken(token, userId)`
checks `pending.userId !== userId` as an additional same-user validation. The implementation
does NOT check that the user validating the token matches the user who initiated the action.
This violates SC-011 (same-user, no privilege escalation): user A could initiate /stop,
and user B (if somehow both are authorized) could confirm it.

**Impact**: Minor privilege escalation risk in multi-user authorized config.

**Fix**:
```javascript
function validateConfirmToken(token, ttlMs, expectedUserId) {
  const entry = _confirmTokens.get(token);
  if (!entry) return null;
  _confirmTokens.delete(token);
  if (Date.now() - entry.ts > ttlMs) return null;
  // SC-011: validate same user
  if (expectedUserId !== undefined && entry.params && entry.params.userId !== expectedUserId) return null;
  return { action: entry.action, params: entry.params };
}
```
And in `bot-daemon.js:230`:
```javascript
const result = validateConfirmToken(token, ttlMs, userId); // pass userId
```

---

### BUG-003 - HIGH - drainBotCommands is NOT atomic (race condition)
**File**: `bot-ipc.js:91-108`
**Severity**: HIGH
**Confidence**: 90%

**Description**:
```javascript
function drainBotCommands() {
  const file = getCommandsFile();
  try {
    const raw = fs.readFileSync(file, 'utf8');   // READ
    fs.writeFileSync(file, '', 'utf8');            // CLEAR (NOT ATOMIC)
    return raw.split('\n')...
```
Between READ and CLEAR (writeFileSync), the bot could append a new command to
bot-commands.jsonl. That command would be lost when writeFileSync('', ...) truncates the file.

This is a TOCTOU (time-of-check-time-of-use) race condition. In practice the risk is low
(human-speed interactions), but under load or repeated rapid approvals it can silently
drop commands.

Additionally, `drainBotCommands` itself is not atomic - the READ-CLEAR is not a rename
operation like `writeState` uses. If the process crashes between READ and CLEAR,
commands are lost forever (no recovery).

**Fix**:
```javascript
function drainBotCommands() {
  const file = getCommandsFile();
  const tmp = file + '.drain';
  try {
    // Atomic: rename current file to tmp, then read tmp
    if (!fs.existsSync(file)) return [];
    fs.renameSync(file, tmp); // atomic move
    const raw = fs.readFileSync(tmp, 'utf8');
    try { fs.unlinkSync(tmp); } catch (_e) {}
    return raw.split('\n')
      .filter(line => line.trim())
      .reduce((acc, line) => {
        try { acc.push(JSON.parse(line)); } catch (_e) {}
        return acc;
      }, []);
  } catch (_e) {
    return [];
  }
}
```

---

### BUG-004 - MEDIUM - bot.catch() re-throws HttpError (unhandled rejection risk)
**File**: `bot-daemon.js:395-400`
**Severity**: MEDIUM
**Confidence**: 85%

**Description**:
```javascript
bot.catch((err) => {
  ...
  } else if (err.error instanceof HttpError) {
    appendAuditLog({ event: 'HTTP_ERROR', ... });
    throw err.error; // <-- re-throw inside bot.catch
  }
  ...
});
```
In grammy, `bot.catch()` is the global error boundary. Re-throwing from within it
propagates to an outer unhandled rejection. In grammy's long-poll loop, an unhandled
rejection in the error handler can terminate the process or cause undefined behavior.
The spec (section 4.6) says "Bot continues running - does NOT crash" - re-throwing
contradicts this.

**Fix**:
```javascript
} else if (err.error instanceof HttpError) {
  appendAuditLog({ event: 'HTTP_ERROR', message: String(err.error.message || err.error) });
  // Do NOT re-throw. Log and continue. The bot.start() loop handles retries.
}
```

---

### BUG-005 - MEDIUM - watchState does not handle file-not-exists at watch time
**File**: `bot-ipc.js:118-129`
**Severity**: MEDIUM
**Confidence**: 80%

**Description**:
```javascript
function watchState(callback) {
  const file = getStateFile();
  let debounceTimer = null;
  try {
    return fs.watch(file, () => { ... });
  } catch (_e) {
    return { close: () => {} };
  }
}
```
`fs.watch()` on a non-existent file throws immediately and is caught, returning a
no-op watcher. This is correct for the initial case. HOWEVER: when the CLI has not
yet written state-sync.json (bot starts before CLI), the watcher silently does nothing
and never re-tries.

Additionally, on Linux with `inotify`, `fs.watch()` for a file that is deleted and
recreated (the atomic rename in writeState) may generate 'rename' events instead of
'change' events. The current handler `fs.watch(file, () => { ... })` receives event
type as the first argument, but ignores it - which is acceptable. However, after
an atomic rename (tmp -> file), the original file inode watched by inotify is gone,
so the watcher may STOP triggering events. This is a known Linux fs.watch limitation.

**Fix**: Use directory watching instead of file watching to handle rename events:
```javascript
function watchState(callback) {
  const dir = getIpcDir();
  const filename = 'state-sync.json';
  let debounceTimer = null;
  try {
    return fs.watch(dir, (event, changedFile) => {
      if (changedFile === filename) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(callback, 100);
      }
    });
  } catch (_e) {
    return { close: () => {} };
  }
}
```

---

### BUG-006 - MEDIUM - HITL handler generates new token if approval lacks one (token mismatch)
**File**: `bot-daemon.js:309-315`
**Severity**: MEDIUM
**Confidence**: 85%

**Description**:
```javascript
_watcher = watchState(() => {
  const approval = readPendingApproval();
  if (!approval || !authorizedUsers.length) return;
  const token = approval.token || generateConfirmToken('hitl', { action: approval.action });
  const { text, reply_markup } = buildHitlRequestMessage(
    approval.action || 'unknown',
    approval.description || '',
    token,  // approveToken
    token   // rejectToken - SAME TOKEN for both buttons!
  );
```

Two issues:
1. If `approval.token` exists, it is used directly BUT was NOT registered in `_confirmTokens`
   map (it was generated by the CLI, not by `generateConfirmToken`). When the user taps
   Approve, `validateConfirmToken(token, ttlMs)` will return `null` because the token is
   not in the in-memory Map. Approval silently fails.
2. The same token is used for both approve and reject callbacks. While the regex patterns
   (`/^approve:(.+)$/` and `/^reject:(.+)$/`) differentiate by prefix, using the same token
   for both means that once one action consumes it (single-use), the other becomes invalid.
   This is acceptable but potentially confusing.

**Fix**: Always generate a new token via `generateConfirmToken` when sending HITL message:
```javascript
const token = generateConfirmToken('hitl', { action: approval.action });
```
Remove the `approval.token ||` fallback. The CLI should store its own decision ID
separately from the bot confirmation token.

---

## SECURITY

### SEC-001 - HIGH - SC-001 VIOLATED: Auth middleware is NOT first in chain
**File**: `bot-daemon.js:90-101`
**Severity**: HIGH
**Confidence**: 100%

**Description**:
```javascript
function createBot(cfg, ctrlCfg) {
  const bot = new Bot(cfg.bot_token);

  // Rate limiter FIRST (SC-005)
  const rateLimiter = createRateLimiter(...);
  bot.use(rateLimiter);

  // Auth middleware second (SC-001)
  const authMiddleware = createAuthMiddleware(...);
  bot.use(authMiddleware);

  return bot;
}
```
The comment claims "Rate limiter FIRST (SC-005)" but the security checklist
`implementation-spec.md` section 8 explicitly states:
`- [ ] Auth middleware registered FIRST in bot.use() chain`
`- [ ] Rate limiter: 3 updates/2s via @grammyjs/ratelimiter`

The spec intends auth FIRST, rate limiter SECOND. With current order:
1. Rate limiter processes ALL requests (including unauthorized users)
2. Unauthorized users consume rate limit slots
3. An attacker can exhaust the rate limiter for legitimate users by flooding from
   unknown user IDs (rate limiter is per-user key, but still processes the request)

More critically: the rate limiter fires `onLimitExceeded` which calls
`ctx.answerCallbackQuery()` for unauthorized users - this is information leakage
(SC-002 violation: unauthorized users should get SILENT DROP, not any response).

The spec section 3.3 Control #1 says "Silent drop for unauthorized (no response =
no fingerprinting)". Placing rate limiter before auth breaks this.

**Fix**: Swap middleware order:
```javascript
function createBot(cfg, ctrlCfg) {
  const bot = new Bot(cfg.bot_token);

  // Auth FIRST (SC-001) - silent drop for unauthorized
  const authMiddleware = createAuthMiddleware(ctrlCfg.authorized_users);
  bot.use(authMiddleware);

  // Rate limiter SECOND (SC-005) - only for authorized users
  const rateLimiter = createRateLimiter(ctrlCfg.rate_limit_requests, ctrlCfg.rate_limit_window_seconds * 1000);
  bot.use(rateLimiter);

  return bot;
}
```

---

### SEC-002 - MEDIUM - SC-009: Input validation absent for callback data
**File**: `bot-daemon.js:224, 245, 319, 339`
**Severity**: MEDIUM
**Confidence**: 75%

**Description**:
The spec requires "Input validation: max 200 chars, allowlist commands only" (SC-009).
The callback_data tokens embedded in inline keyboards are 32-char hex strings, so max
length is well-defined. However:
1. No validation on callback_data length before regex match
2. Callback data could theoretically be crafted by a Telegram client bug or MITM
   (though Telegram's MTProto prevents MITM, the spec notes callback_data validation)
3. The regex patterns like `/^stop_confirm:(.+)$/` have unbounded `.+` capture - any
   length token is accepted

**Fix**: Add length validation in callback handlers:
```javascript
bot.callbackQuery(/^stop_confirm:(.+)$/, async (ctx) => {
  const token = ctx.match[1];
  if (!token || token.length !== 32 || !/^[a-f0-9]{32}$/.test(token)) {
    await ctx.answerCallbackQuery({ text: 'Token invalido.' });
    return;
  }
  // ... rest of handler
});
```

---

### SEC-003 - LOW - SC-006: Audit log path hardcoded differs from spec
**File**: `bot-security.js:24`
**Severity**: LOW
**Confidence**: 90%

**Description**:
```javascript
const AUDIT_FILE = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'bot-ipc', 'bot-audit.jsonl');
```
The spec (section 6.4) states: `bot-audit.jsonl` should be at
`.claude/Framework/temp/bot-audit.jsonl` (root of temp, not in bot-ipc/).
The implementation places it in bot-ipc/ subdirectory.

This is a minor deviation but means audit logs are co-located with IPC files,
complicating log rotation/cleanup separation.

**Fix**: Either align with spec path or document the deviation. No security impact.

---

### SEC-004 - LOW - SC-010: appendBotCommand not using atomic write
**File**: `bot-ipc.js:79-82`
**Severity**: LOW
**Confidence**: 85%

**Description**:
```javascript
function appendBotCommand(cmd) {
  const entry = Object.assign({}, cmd, { ts: cmd.ts || new Date().toISOString() });
  fs.appendFileSync(getCommandsFile(), JSON.stringify(entry) + '\n', 'utf8');
}
```
`fs.appendFileSync` is NOT atomic. On systems without write barriers, concurrent
appends could interleave bytes. On Linux, appends to local filesystems are generally
atomic for small writes (<512 bytes) due to O_APPEND semantics, so the practical
risk is very low. However, the module comment says "SC-010: atomic writes via tmp+rename
pattern" - this only applies to `writeState`, not `appendBotCommand`.

This is acceptable given the single-user design, but worth noting the inconsistency
with the module's stated contract.

---

## CODE SMELLS

### SMELL-001 - MEDIUM - notification-hook.js heartbeat runs indefinitely (process leak)
**File**: `notification-hook.js:117-136`
**Severity**: MEDIUM
**Confidence**: 90%

**Description**:
```javascript
function startHeartbeat(intervalSecs) {
  ...
  _heartbeatInterval = setInterval(tick, (intervalSecs || 10) * 1000);
}
```
`notification-hook.js` is a short-lived hook script (runs, sends notification, exits).
But `startHeartbeat()` sets up a `setInterval` that keeps the process alive indefinitely.
The script relies on `stopHeartbeat()` being called on `session-end` event.

However: if the hook is killed (SIGKILL), crashes, or `session-end` is never fired,
`_heartbeatInterval` never gets cleared and the hook process runs forever as a zombie.

The `process.exit(0)` at the end of the IIFE (line 233) runs immediately after `await adapter.send(message)`,
but on `session-start` the heartbeat is started and then the process exits immediately
(line 233), leaving no chance for the setInterval to fire - actually the setInterval
will be garbage collected when the process exits.

Wait - for `session-start`, the flow is:
1. startHeartbeat() -> setInterval created
2. loadConfig() -> check
3. adapter.send(message) -> send notification
4. process.exit(0) -> process exits

The setInterval IS cleaned up by process.exit(). BUT: the INTENT is that heartbeat
runs for the entire session duration. If the hook exits immediately, heartbeat stops.

This is a fundamental architectural issue: heartbeat cannot work in a short-lived hook
process. The heartbeat needs to run in the bot daemon or the main CLI process, not
in the hook.

**Fix**: Move heartbeat responsibility to `bot-daemon.js` (it already watches state).
Or have `notification-hook.js` on `session-start` spawn a long-lived heartbeat process.
Document this known limitation.

---

### SMELL-002 - MEDIUM - bot-daemon.js registerHitlHandlers: watchState called before IPC dir exists
**File**: `bot-daemon.js:306`
**Severity**: MEDIUM
**Confidence**: 80%

**Description**:
`registerHitlHandlers()` is called during `main()` which may run before the IPC directory
exists (if bot starts before CLI). `watchState()` handles this gracefully with try/catch,
but returns a no-op watcher. If the IPC directory is created AFTER bot starts, the watcher
is never re-established.

**Fix**: Add directory creation before `watchState()`, or poll for directory existence
and retry watcher setup. Low risk for typical usage but documented gap.

---

### SMELL-003 - LOW - bot-templates.js buildHitlRequestMessage uses same token for approve and reject
**File**: `bot-templates.js:66-81`
**Severity**: LOW
**Confidence**: 95%

**Description**:
```javascript
function buildHitlRequestMessage(action, description, approveToken, rejectToken) {
```
The signature accepts separate `approveToken` and `rejectToken`, which is good API design.
However, `bot-daemon.js:310-315` calls it with `token, token` (same value for both).
The function correctly embeds them as separate callback prefixes (`approve:${token}` and
`reject:${token}`), so they are differentiated.

The real issue: since tokens are single-use, pressing Approve consumes the token, and
the Reject button becomes a dead link (returns "Token expirado" message). This is
acceptable behavior but creates confusing UX. The spec does not address this explicitly.

**Fix**: Generate separate tokens for approve and reject if UX permits:
```javascript
const approveToken = generateConfirmToken('approve', { action: approval.action });
const rejectToken = generateConfirmToken('reject', { action: approval.action });
```

---

### SMELL-004 - LOW - notification-config.js getControlConfig reads file twice (loadConfig + getControlConfig)
**File**: `notification-config.js:114-131` and `bot-daemon.js:379-380`
**Severity**: LOW
**Confidence**: 95%

**Description**:
```javascript
// bot-daemon.js main()
const cfg = loadConfig();         // reads settings.local.json
const ctrlCfg = getControlConfig(); // reads settings.local.json AGAIN
```
Both `loadConfig()` and `getControlConfig()` independently read `settings.local.json`
via `readJson()`. For a startup-once script this is fine, but it adds 2 unnecessary
disk I/O operations. Not a correctness issue.

**Fix**: Merge both reads into a single `loadAllConfig()` function, or cache the
settings file parse result. Low priority.

---

### SMELL-005 - LOW - bot-ipc.js getIpcDir() called on every operation (no caching)
**File**: `bot-ipc.js:31-34`
**Severity**: LOW
**Confidence**: 90%

**Description**:
Every call to `readState()`, `writeState()`, `appendBotCommand()`, `drainBotCommands()`,
`watchState()`, `writePid()`, `readPid()`, `cleanupIpc()` calls `getIpcDir()` which
calls `getControlConfig()` which reads `settings.local.json` from disk.

For a bot that processes interactive commands at human speed, this is not a performance
issue. But it could become noisy in log monitoring and accumulates unnecessary I/O.

**Fix**: Cache IPC dir on first call:
```javascript
let _cachedIpcDir = null;
function getIpcDir() {
  if (!_cachedIpcDir) {
    const cfg = getControlConfig();
    _cachedIpcDir = path.resolve(PROJECT_ROOT, cfg.ipc_dir);
  }
  return _cachedIpcDir;
}
```

---

## PERFORMANCE

### PERF-001 - MEDIUM - _cooldowns Map grows indefinitely (memory leak)
**File**: `bot-security.js:29, 147-155`
**Severity**: MEDIUM
**Confidence**: 95%

**Description**:
```javascript
const _cooldowns = new Map(); // never cleaned

function checkCooldown(userId, command, cooldownMs) {
  const key = `${userId}:${command}`;
  const last = _cooldowns.get(key);
  const now = Date.now();
  if (last && (now - last) < cooldownMs) {
    return true;
  }
  _cooldowns.set(key, now); // SET but never DELETE
  return false;
}
```
Each unique `userId:command` pair adds a permanent entry. With 4 commands and 1 user,
this is 4 entries - negligible. But if multiple authorized users are added over time,
entries accumulate indefinitely without eviction.

Unlike `_confirmTokens` which has `cleanExpiredTokens()`, `_cooldowns` has no cleanup.
This is a minor memory leak that will not cause issues in practice (bounded by
`authorized_users.length * 4 commands`), but it's a design inconsistency.

**Fix**: Add periodic cleanup:
```javascript
function cleanExpiredCooldowns(cooldownMs) {
  const now = Date.now();
  for (const [key, last] of _cooldowns.entries()) {
    if (now - last > cooldownMs) _cooldowns.delete(key);
  }
}
```
Or reuse the existing 5-minute cleanup interval in bot-daemon.js.

---

### PERF-002 - LOW - JSONL audit file unbounded growth
**File**: `bot-security.js:106-113`
**Severity**: LOW
**Confidence**: 90%

**Description**:
`appendAuditLog()` appends to `bot-audit.jsonl` indefinitely with no rotation or
size limit. The spec does not require rotation, but over extended use (especially
with AUTH_DENIED events from probing) the file can grow significantly.

Each audit entry is ~100 bytes. At 1000 events/day, growth is ~100KB/day.
In a 30-day window, ~3MB. Not critical but worth monitoring.

**Fix**: Add size-based rotation check (optional):
```javascript
function appendAuditLog(entry) {
  try {
    const line = JSON.stringify(Object.assign({}, entry, { ts: new Date().toISOString() })) + '\n';
    // Optional: rotate if > 10MB
    try {
      const stat = fs.statSync(AUDIT_FILE);
      if (stat.size > 10 * 1024 * 1024) {
        fs.renameSync(AUDIT_FILE, AUDIT_FILE + '.old');
      }
    } catch (_e) {}
    fs.appendFileSync(AUDIT_FILE, line, 'utf8');
  } catch (_e) {}
}
```

---

### PERF-003 - LOW - notification-hook.js readStdinJson has 2s timeout hardcoded
**File**: `notification-hook.js:54`
**Severity**: LOW
**Confidence**: 85%

**Description**:
```javascript
const timeout = setTimeout(() => resolve(null), 2000);
```
The 2-second timeout blocks the hook for up to 2 seconds when stdin is not a TTY
but also has no data (edge case). This delays each lifecycle notification by 2s
in misconfigured environments. The timeout should be configurable or reduced.

**Fix**: Consider reducing to 500ms or making it configurable via environment variable.

---

## COMPATIBILITY

### COMPAT-001 - HIGH - Node.js v14 incompatibility
**File**: Multiple files
**Severity**: HIGH
**Confidence**: 80%

**Description**:
The spec states "The server runs v14.21.3 LTS". However:
1. `fs.rmSync` with `{ recursive: true, force: true }` requires Node.js 14.14+.
   `bot-ipc.test.js:71` uses `fs.rmSync(TEST_IPC_DIR, { recursive: true, force: true })`.
   The `force` option was added in Node.js 16.0.0, NOT 14.x.
   On Node 14, the `force` option is silently ignored, but `recursive: true` IS
   supported since Node 14.14. Partial compat issue.

2. Optional chaining (`?.`) used in `notification-hook.js` is supported since Node 14.0.
   OK.

3. Logical nullish assignment (`??=`) is NOT used. OK.

4. `Array.prototype.at()` is NOT used. OK.

Actually checking: `fs.rmSync` with `force` was added in Node 14.14.0 for the `force`
flag. The current server runs 14.21.3 which is > 14.14.0. Re-evaluating: `force` option
for `fs.rmSync` - checking Node.js docs: `force` option added in 16.0.0.

ACTUAL impact: On Node 14, `fs.rmSync(dir, { force: true, recursive: true })` will
throw if the directory does not exist (because `force:true` is ignored). The test
teardown could fail. The test itself is not production code, so impact is LOW for
production but HIGH for CI reliability.

Runtime server is v20.20.0 (confirmed via `node --version`). The v14 concern from
spec may be outdated. No actual compat issue on v20.

**Revised Confidence**: 40% (server actually runs v20.20.0)
**Revised Severity**: LOW

---

### COMPAT-002 - MEDIUM - @grammyjs/ratelimiter storageClient interface change risk
**File**: `bot-security.js:126-136`
**Severity**: MEDIUM (bundled with BUG-001)
**Confidence**: 100%

**Description**:
Already covered in BUG-001. The `storageClient: undefined` issue is a compatibility
bug with how the ratelimiter merges options. The default value 'MEMORY_STORE' is
overridden by explicit `undefined`. This is the root cause of BUG-001.

---

## TEST COVERAGE ANALYSIS

### TEST-001 - MEDIUM - bot-security.test.js lacks rate limiter tests
**Severity**: MEDIUM
**Confidence**: 95%

The `createRateLimiter()` function has zero test coverage. Given BUG-001 is in this
function, a test would have caught it immediately.

### TEST-002 - LOW - bot-ipc.test.js does not test concurrent writes
**Severity**: LOW
**Confidence**: 80%

`drainBotCommands` race condition (BUG-003) is not covered by tests. A test with
concurrent appendBotCommand and drainBotCommands would reveal the TOCTOU issue.

### TEST-003 - LOW - No integration test for middleware order (SEC-001)
**Severity**: LOW
**Confidence**: 90%

The auth/rate-limiter order (SEC-001) is not tested. An integration test that verifies
unauthorized users get silent drops (not rate limiter responses) would catch this.

---

## FINDINGS MATRIX

| ID | Severity | Category | File | Line | Confidence |
|----|----------|----------|------|------|------------|
| BUG-001 | CRITICAL | Bug | bot-security.js | 126-136 | 100% |
| SEC-001 | HIGH | Security | bot-daemon.js | 90-101 | 100% |
| BUG-002 | HIGH | Bug | bot-security.js | 78-81 | 95% |
| BUG-003 | HIGH | Bug | bot-ipc.js | 91-108 | 90% |
| BUG-004 | MEDIUM | Bug | bot-daemon.js | 395-400 | 85% |
| BUG-005 | MEDIUM | Bug | bot-ipc.js | 118-129 | 80% |
| BUG-006 | MEDIUM | Bug | bot-daemon.js | 309-315 | 85% |
| SMELL-001 | MEDIUM | Smell | notification-hook.js | 117-136 | 90% |
| SMELL-002 | MEDIUM | Smell | bot-daemon.js | 306 | 80% |
| PERF-001 | MEDIUM | Perf | bot-security.js | 29, 147 | 95% |
| SEC-002 | MEDIUM | Security | bot-daemon.js | 224,245,319,339 | 75% |
| SEC-003 | LOW | Security | bot-security.js | 24 | 90% |
| SEC-004 | LOW | Security | bot-ipc.js | 79-82 | 85% |
| SMELL-003 | LOW | Smell | bot-templates.js | 66-81 | 95% |
| SMELL-004 | LOW | Smell | notification-config.js | 114-131 | 95% |
| SMELL-005 | LOW | Smell | bot-ipc.js | 31-34 | 90% |
| PERF-002 | LOW | Perf | bot-security.js | 106-113 | 90% |
| PERF-003 | LOW | Perf | notification-hook.js | 54 | 85% |
| COMPAT-001 | LOW | Compat | bot-ipc.test.js | 71 | 40% |

---

## SECURITY CHECKLIST VALIDATION

| Item | Code | Status | Finding |
|------|------|--------|---------|
| SC-001: Auth middleware FIRST | bot-daemon.js:93-99 | FAIL | SEC-001 - Rate limiter is first |
| SC-002: Silent drop unauthorized | bot-security.js:46-48 | PASS | Correct |
| SC-003: spawn(shell:false) | (no spawn usage) | N/A | Bot does not spawn processes |
| SC-004: Confirmation tokens for destructive | bot-daemon.js:215 | PASS | /stop uses tokens |
| SC-005: Token TTL 60s, single-use, anti-replay | bot-security.js:76-81 | PASS | Correct. Note BUG-002 edge |
| SC-006: Audit JSONL every command | bot-security.js:106-113 | PASS | All commands audited |
| SC-007: Rate limiter configured | bot-security.js:123-136 | FAIL | BUG-001 crashes on use |
| SC-008: Command cooldowns | bot-security.js:147-155 | PASS | Cooldowns work correctly |
| SC-009: Input validation | bot-daemon.js handlers | PARTIAL | SEC-002 - no token length check |
| SC-010: No bot token in logs | bot-daemon.js:393 | PASS | Audit logs contain description only |
| SC-011: Same user (no priv escalation) | bot-security.js:76-81 | PARTIAL | BUG-002 - userId not validated in token |

---

## MODULE METRICS

| Module | LOC | CCN Max | Functions >125 LOC | Score |
|--------|-----|---------|--------------------|----|
| bot-daemon.js | 430 | ~6 (main()) | None | PASS |
| bot-security.js | 167 | ~3 | None | PASS |
| bot-ipc.js | 209 | ~2 | None | PASS |
| bot-templates.js | 124 | ~2 | None | PASS |
| notification-config.js | 134 | ~3 | None | PASS |
| notification-hook.js | 235 | ~4 | None | PASS |

All modules are within the 650 LOC module limit and 125 LOC function limit.
Maximum CCN observed is ~6 (main() in bot-daemon.js) - well within the 15 CCN limit.

---

## DECISION GATE

**Status**: CRITICAL
**block_release**: true
**Reason**: BUG-001 (CRITICAL) causes bot crash on first message received.
SEC-001 (HIGH) violates the explicit security checklist requirement SC-001.

**P0 findings**: 1 (BUG-001)
**P1 findings**: 3 (SEC-001, BUG-002, BUG-003)
**P2 findings**: 7 (BUG-004, BUG-005, BUG-006, SMELL-001, SMELL-002, SEC-002, PERF-001)
**P3 findings**: 8 (remaining LOW findings)

Fix BUG-001 and SEC-001 at minimum before any testing. BUG-003 and BUG-002 should
also be fixed before production deployment.

---

*Generated by mais_technical_excellence | 2026-02-26*
*Scope: Issue #12 - Telegram Bidirectional Control*
*Analysis method: manual code review + runtime verification (node -e tests)*
