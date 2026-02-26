+----------------------------------------------------------------------------------------------------------------------
|
|                                              CHANGELOG - MAIS+ FRAMEWORK
|
|  Updated: 2026-02-26 18:30 UTC                                                                      Total Commits: 63
|
+----------------------------------------------------------------------------------------------------------------------

## [Unreleased] - Telegram Bidirectional Control (Issue #12)

### Added
- bot-security.js: Authentication middleware (from.id whitelist), confirmation tokens
  (crypto.randomBytes, 60s TTL, anti-replay), audit logger (JSONL), command cooldowns,
  rate limiter factory (@grammyjs/ratelimiter)
- bot-ipc.js: File-based IPC - state-sync.json reader/writer (atomic SC-010),
  bot-commands.jsonl queue, PID file, HITL pending approval read/write
- bot-daemon.js: Grammy bot with long polling, /status /stop /log /help commands,
  HITL InlineKeyboard gateway, heartbeat reader (LIVE/STALE/OFFLINE), graceful
  shutdown, setMyCommands, global bot.catch()
- bot-templates.js: Pure message formatters for status, HITL, stop confirmation,
  notifications with InlineKeyboard

### Modified
- notification-config.js: Added getControlConfig() for bidirectional control settings
- notification-hook.js: Added startHeartbeat/stopHeartbeat for CLI liveness tracking
- settings.local.json: Added telegram.bidirectional_control section
- settings.template.json: Added telegram.bidirectional_control placeholder

### Security
- SC-001 to SC-011: All 11 security items implemented and verified
- CVE-2025-52572 mitigation: no spawn() usage in new files
- Rate limiting: 3 req/2s per user via @grammyjs/ratelimiter
- Confirmation tokens: single-use, 60s TTL, anti-replay

### Tests
- 34 unit/integration tests, 0 failures
- bot-security.test.js (14 tests), bot-ipc.test.js (12 tests), test-telegram-e2e.js (8 tests)

[R] 63 commits | 27 features | 7 fixes | Last: 26 feb 2026

+======================================================================================================================
|
|                         [LIGHTNING] VELOCITY & ACTIVITY METRICS                                                                             
|
+======================================================================================================================
|
|  [CHART] COMMITS BY PERIOD
|
|     Last 7d:    15 commits  (2.1/day)
|     Last 30d:   62 commits  (2.1/day)
|     Last 90d:   62 commits  (0.7/day)
|
+======================================================================================================================

+----------------------------------------------------------------------------------------------------------------------
|   [CAL] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------------------------------------------------
|
|   [*] NEW (6)
|   ------------------------------------------------------------------------
|   [baaa0dc8] 26/02 - feat(cascade): complete Context Tree Audit v2 - fix drift, add routing, create navigation...
|   [d9d94345] 26/02 - feat(rules): add auto-commit rule for verified change sets
|   [db975df2] 26/02 - feat(prd): add HR-PRD-001 to HR-PRD-004 hard rules to prevent output format violations
|   [4d19384c] 26/02 - feat(prd): add HR-PRD-001 to HR-PRD-004 hard rules to prevent output format violations
|   [21b6a6f5] 26/02 - feat(rules): add heavy command dispatch rule for token limit protection
|   [aeef83c4] 26/02 - feat(notifications): implement Telegram Notification Bot for MAIS+ Framework (#11)
|
|   [!] FIX (5)
|   ------------------------------------------------------------------------
|   [a3a2567c] 26/02 - fix: update project name in package-lock.json and adjust sync timestamps in executor_memo...
|   [2691917e] 26/02 - fix(prd): add critical execution directive to prevent agent routing bypass
|   [9170932f] 26/02 - fix(prd): add critical execution directive to prevent agent routing bypass
|   [19c90672] 26/02 - fix(executor): add missing frontmatter and critical execution directive
|   [89998a4f] 26/02 - fix(executor): add missing frontmatter and critical execution directive
|
|   [?] REFACTOR (1)
|   ------------------------------------------------------------------------
|   [c9658e50] 26/02 - refactor(templates): reorganize prompts library into generation/ and operational/ domains
|
|   [#] DOCS (1)
|   ------------------------------------------------------------------------
|   [af4ddf2d] 26/02 - docs(cascade): add Templates module to Claude Cascade and fix stale core/templates refs
|
|   [=] OTHER (2)
|   ------------------------------------------------------------------------
|   [f8bda5ec] 25/02 - Merge PR #7
|   [d722ace4] 25/02 - Delete testremoto.md
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|   [GRAPH] RECENT HISTORY - Last 30 Days
+----------------------------------------------------------------------------------------------------------------------
|   [CAL] Sun, Feb 15 - 7 commit(s)
|       [*] NEW: 5
|       [?] REFACTOR: 1
|       [#] DOCS: 1
|
|   [CAL] Sat, Feb 14 - 1 commit(s)
|       [*] NEW: 1
|
|   [CAL] Fri, Feb 13 - 22 commit(s)
|       [?] REFACTOR: 3
|       [*] NEW: 9
|       [!] FIX: 2
|       [#] DOCS: 2
|       [~] CHORE: 6
|
|   [CAL] Thu, Feb 12 - 17 commit(s)
|       [=] OTHER: 10
|       [*] NEW: 5
|       [?] REFACTOR: 1
|       [#] DOCS: 1
|
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|
|                                   Auto-generated from git log | Lines: 92/1000
|
|                                  *=NEW !=FIX ?=REFACTOR #=DOCS ~=CHORE ==OTHER ^=PERF
|
+----------------------------------------------------------------------------------------------------------------------