# MAIS+ Fixer Report - Telegram Bidirectional Control
**Agent**: mais_technical_excellence
**Command**: /mais_fixer
**Date**: 2026-02-26
**Scope**: bot-security.js, bot-daemon.js, bot-ipc.js, notification-hook.js
**Status**: COMPLETED - All 8 findings resolved

---

## Summary

8 findings fixed (1 CRITICAL, 3 HIGH, 3 MEDIUM, 1 MEDIUM/SMELL).
Tests: 17 passed (bot-security) + 12 passed (bot-ipc) = 29 total. 0 failures.
CleanCode: all files within 650 LOC limit. Syntax verified with `node -c`.

---

## Fixes Applied

### BUG-001 - CRITICAL - bot-security.js:createRateLimiter
**Status**: FIXED
**Change**: Removed `storageClient: undefined` from the `limit({...})` call.
**Reason**: `undefined` spread-overwrites the default `'MEMORY_STORE'` value, causing
`RedisStore(undefined)` to be instantiated. On first request, `this.client.incr(key)`
threw `TypeError: Cannot read properties of undefined (reading 'incr')`.
**File**: `.claude/core/scripts/notifications/bot-security.js` line 126-137
**Validation**: `node -c` OK. Bot-security tests 17/17 pass.

### SEC-001 - HIGH - bot-daemon.js:createBot
**Status**: FIXED
**Change**: Swapped middleware order: auth middleware registered FIRST, then rate limiter.
**Reason**: Spec SC-001 requires unauthorized users to be silently dropped before any
response is generated. Rate limiter was responding to unauthenticated users.
**File**: `.claude/core/scripts/notifications/bot-daemon.js` lines 91-107
**Validation**: `node -c` OK.

### BUG-002 - HIGH - bot-security.js:validateConfirmToken
**Status**: FIXED
**Change**: Added optional `expectedUserId` parameter. When provided and entry has
`params.userId`, they must match; mismatch returns null.
**Reason**: SC-011 same-user check - user A must not confirm an action initiated by user B.
**File**: `.claude/core/scripts/notifications/bot-security.js` lines 68-93
**Validation**: 3 new tests added (userId match, userId mismatch, backward compat).
17/17 tests pass.
**Call sites updated**: `stop_confirm` and `approve` callbacks in bot-daemon.js now pass
`userId` as third argument to `validateConfirmToken`.

### BUG-003 - HIGH - bot-ipc.js:drainBotCommands
**Status**: FIXED
**Change**: Replaced non-atomic READ+CLEAR pattern with `renameSync(file, tmp)` atomic
claim. Bot writes to a fresh `bot-commands.jsonl`; drain reads from `.drain` tmp.
**Reason**: Between `readFileSync` and `writeFileSync('', '')`, the bot could append a
new command that gets overwritten with empty content, losing the command.
**File**: `.claude/core/scripts/notifications/bot-ipc.js` lines 90-125
**Validation**: `node -c` OK. Bot-ipc tests 12/12 pass.

### BUG-004 - MEDIUM - bot-daemon.js:bot.catch()
**Status**: FIXED
**Change**: Removed `throw err.error` from HttpError branch. Now logs via `appendAuditLog`
and returns.
**Reason**: Re-throwing inside `bot.catch()` causes an unhandled promise rejection that
can crash the bot process, violating the spec's no-crash requirement.
**File**: `.claude/core/scripts/notifications/bot-daemon.js` lines 397-412
**Validation**: `node -c` OK.

### BUG-005 - MEDIUM - bot-ipc.js:watchState
**Status**: FIXED
**Change**: Changed `fs.watch(file, ...)` to `fs.watch(dir, (eventType, filename) => {...})`
with a filter for the target filename.
**Reason**: On Linux, `renameSync(tmp -> file)` generates a `rename` event on the
file inode. After the rename, `fs.watch(file)` loses the watcher on the original inode
and stops firing. Watching the directory and filtering by filename avoids this.
**File**: `.claude/core/scripts/notifications/bot-ipc.js` lines 118-148
**Validation**: `node -c` OK. Bot-ipc tests 12/12 pass.

### BUG-006 - MEDIUM - bot-daemon.js:registerHitlHandlers
**Status**: FIXED
**Change**: Replaced `approval.token || generateConfirmToken(...)` with an unconditional
`generateConfirmToken('hitl', { action: approval.action })`. New token is stored in
the bot's `_confirmTokens` Map. Callback data uses the bot-generated token.
**Reason**: `approval.token` comes from state-sync.json (written by CLI), and is never
stored in the bot's in-memory Map. `validateConfirmToken(approval.token, ttlMs)` always
returned null, causing silent HITL approval failure.
**File**: `.claude/core/scripts/notifications/bot-daemon.js` lines 307-320
**Validation**: `node -c` OK.

### SMELL-001 - MEDIUM - notification-hook.js:startHeartbeat
**Status**: FIXED
**Change**: Replaced `startHeartbeat()` + `stopHeartbeat()` with `writeInitialHeartbeat()`
+ `cleanupHeartbeat()`. Removed `setInterval` from the hook process entirely.
Moved periodic heartbeat `setInterval` to `bot-daemon.js:main()` with proper cleanup
in `gracefulShutdown()`. Also added `writeState` to bot-daemon.js imports.
**Reason**: notification-hook.js exits immediately with `process.exit(0)`. Any
`setInterval` registered there never fires. Periodic writes must live in bot-daemon.js.
**Files**:
- `.claude/core/scripts/notifications/notification-hook.js` lines 108-153
- `.claude/core/scripts/notifications/bot-daemon.js` lines 424-434, 357-382
**Validation**: `node -c` OK on both files.

---

## Test Results

| Suite | Tests | Passed | Failed |
|-------|-------|--------|--------|
| bot-security.test.js | 17 | 17 | 0 |
| bot-ipc.test.js | 12 | 12 | 0 |
| **Total** | **29** | **29** | **0** |

---

## CleanCode Compliance

| File | LOC | Limit | Status |
|------|-----|-------|--------|
| bot-security.js | 175 | 650 | OK |
| bot-daemon.js | 457 | 650 | OK |
| bot-ipc.js | 230 | 650 | OK |
| notification-hook.js | 217 | 650 | OK |

---

## Evidence

| Check | Command | Result |
|-------|---------|--------|
| Syntax all files | `node -c <file>` x4 | ALL OK |
| Security tests | `node .claude/core/test/notifications/bot-security.test.js` | 17/17 PASS |
| IPC tests | `node .claude/core/test/notifications/bot-ipc.test.js` | 12/12 PASS |

---

## Files Modified

1. `.claude/core/scripts/notifications/bot-security.js`
   - BUG-001: removed `storageClient: undefined` from limit() call
   - BUG-002: added `expectedUserId` parameter to validateConfirmToken()

2. `.claude/core/scripts/notifications/bot-daemon.js`
   - SEC-001: auth before rate limiter
   - BUG-002: pass userId to validateConfirmToken() in stop and approve callbacks
   - BUG-004: removed re-throw in HttpError branch of bot.catch()
   - BUG-006: generate fresh bot-owned token for HITL approval
   - SMELL-001: added periodic heartbeat setInterval with proper cleanup

3. `.claude/core/scripts/notifications/bot-ipc.js`
   - BUG-003: atomic drain via renameSync
   - BUG-005: watch directory instead of file in watchState()

4. `.claude/core/scripts/notifications/notification-hook.js`
   - SMELL-001: removed setInterval from short-lived hook process

5. `.claude/core/test/notifications/bot-security.test.js`
   - Added 3 tests for BUG-002 (validateConfirmToken userId check)

---

*MAIS+ Fixer Report | mais_technical_excellence | 2026-02-26*
