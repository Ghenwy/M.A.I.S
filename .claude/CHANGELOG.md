+----------------------------------------------------------------------------------------------------------------------
|                                                                                                                      
|                                              CHANGELOG - MAIS+ FRAMEWORK                                               
|                                                                                                                      
|  Generated: 2026-03-22 02:28 UTC                                                                   Total Commits: 746  
|                                                                                                                      
+----------------------------------------------------------------------------------------------------------------------

[R] 746 commits | 252 features | 221 fixes | Last: 22 mar 2026

+======================================================================================================================
|
|                         [LIGHTNING] VELOCITY & ACTIVITY METRICS                                                                             
|
+======================================================================================================================
|
|  [CHART] COMMITS BY PERIOD
|
|     Last 7d:   180 commits  (25.7/day)
|     Last 30d:  699 commits  (23.3/day)
|     Last 90d:  746 commits  (8.3/day)
|
+======================================================================================================================

+----------------------------------------------------------------------------------------------------------------------
|   [CAL] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------------------------------------------------
|
|   [*] NEW (55)
|   ------------------------------------------------------------------------
|   [55bcad09] 16/03 - feat(maistack): render Markdown in assistant bubbles (tables, bold, headings)
|   [ccdcce83] 16/03 - feat(maistack): word-by-word streaming simulation at ~70 tokens/sec
|   [f6c90c5e] 16/03 - feat(maistack): add ThinkingIndicator with rotating MAIS phrases
|   [ad7a72b8] 16/03 - feat(maistack): expand ThinkingIndicator phrases + double interval
|   [96a02505] 16/03 - feat(maistack): add AgentDispatch live board -- spinner per agent, green tick on complete
|   [8b8eda16] 16/03 - feat(maistack): session actions + UI fixes + 20 tests
|   [eb28998f] 16/03 - feat(skills): add 0-100 quality score + universal trigger to mais-cleancode-enforcement
|   [b6e78b75] 16/03 - feat(mais-code-analysis): rewrite skill to production quality — real runtimes, fixed trig...
|   [b99ccf33] 16/03 - feat(skills): rewrite mais-context to production quality v1.1
|   [f4267336] 16/03 - feat(skills): rewrite mais-design-system-intelligence to v1.1
|   [d9f32df8] 16/03 - feat(skills): rewrite mais-dispatching-parallel-agents v3.1 — triggers + workflow + fixes
|   [1d415b34] 16/03 - feat(skills): rewrite mais-frontend-design-patterns v1.0 -> v2.0
|   [ed1c90cd] 16/03 - feat(skills): rewrite mais-backend-mastery v3.0 — triggers, TypeScript, fixed code
|   [2a413cbe] 16/03 - feat(skills): rewrite mais-quality-tools v1.0 -> v2.0 — TypeScript, triggers, runnable code
|   [ed6fe56c] 16/03 - feat(skills): add mais-critical-memory v1.0 — LLM-driven critical memory vault
|   [9a96041d] 16/03 - feat(agents): add mais-critical-memory skill to all 35 agents
|   [6c6fc315] 16/03 - feat(maistack): MaiStack AI IDE — full agent streaming, FileTree, FS write
|   [0f0b7eea] 16/03 - feat(maistack): add Z.AI Claude Code GLM provider + settings.local.json patch
|   [d344c314] 16/03 - feat(webos): auto-fullscreen on boot + dock auto-width
|   [f0b3e118] 16/03 - feat(webos): desktop context menus + icon drag & drop with persistence
|   [010b64c4] 17/03 - feat(webos): MaiStack GitOps, FileTree refactor, Dashboard components
|   [62113af3] 17/03 - feat(webos): slash command autocomplete + keyboard navigation + security
|   [2e2ca2b9] 17/03 - feat(webos): TypeScript strict compliance, DesktopIcons decomposition + dep upgrades
|   [de9d4517] 17/03 - feat(webos): enterprise hardening - Security P0, CleanCode P0, Frontend P1
|   [5ae94c83] 17/03 - feat(webos): P2 batches 1-2 complete - Security, CI, WebSocket, App Testing
|   [840e8f62] 17/03 - feat(webos): P2 batch 3 complete - A11y Core enhancements
|   [27c76e80] 17/03 - feat(webos): P2 batch 4 partial - Server Testing + CleanCode
|   [08ec44fe] 17/03 - feat(webos): P2 batch 4 partial - Server Testing + CleanCode
|   [bf023bdf] 17/03 - feat(webos): P2 batch 5 partial - A11y Extended + Mutation Setup
|   [d7da8fd6] 17/03 - feat(webos): mais-audit quality and security adapters
|   [ddb8334d] 17/03 - feat(webos/mais-audit): A-grade hardening — eliminate simulation, CSRF coverage, TS strict
|   [8d4f7d69] 17/03 - feat(maistack): MR-3 Context Window Visualizer
|   [2dd49e9a] 17/03 - feat(webos/maistack): Phase 2-3 10x batch — MR-1, GC-3, GC-4 + Sidebar wiring
|   [4e86a74e] 18/03 - feat(webos): audit hardening plan — P1 bugs, sec, a11y, hexagonal arch, splits, tests
|   [ffa32506] 18/03 - feat(webos/maistack): group Edit diffs into collapsible section
|   [cb6aa505] 18/03 - feat(webos/maistack): group main conversation tool calls into single dispatch block
|   [0be94d0e] 18/03 - feat(agents): add LANG hard rule to mais_cto — respond in castellano
|   [f2344dbb] 18/03 - feat(webos/maistack): implement 10x animation & motion features (plan web-maistack-10x-an...
|   [3a3514ad] 18/03 - feat(webos/dock): default dock position to right, fix position-aware show/hide/autohide
|   [99e91c8f] 18/03 - feat(webos/maistack): implement all 4 items from Issue #105
|   [8a2200da] 18/03 - feat(webos/maistack): fix context window meter with real JSONL usage data
|   [b21d80ca] 20/03 - feat(mais-start): portability contract v2
|   [17ee66f3] 20/03 - feat(webos): production-readiness audit & remediation — 9 phases, 42 findings
|   [cac378cc] 20/03 - feat(skills): add trigger eval wrapper + audit all 30 skills for undertriggering
|   [c33a5696] 20/03 - feat(maistack): add Tab key support to slash command autocomplete
|   [2079e053] 20/03 - feat(maistack): replace blink cursor with animated SVG loading indicator
|   [3ee3f0ad] 20/03 - feat(quality-tools): ship eval evidence for mais-quality-tools v3.1
|   [deaa3842] 20/03 - feat(maistack): fix permission mode selector — 3-mode Shift+Tab cycle (issue #107)
|   [102b76b4] 20/03 - feat(maistack): surface skill invocations in chat stream (issue #112)
|   [73f4071a] 20/03 - feat(maistack): implement conversation fork tabs (issue #110)
|   [a214cf25] 20/03 - feat(maistack): implement message queue for streaming UX (issue #114)
|   [1eabbd3a] 20/03 - feat(output-filter): implement MAIS Output Filter Engine v1.0
|   [142233c9] 20/03 - feat(output-filter): independent head+tail windows + fix ENOENT bug in run.js
|   [069a2435] 21/03 - feat(output-filter): add gh CLI catalog (11 filters) + --json passthrough guard
|   [84804766] 22/03 - feat(output-filter): add npx+curl catalogs + fix node passthrough dead code
|
|   [!] FIX (61)
|   ------------------------------------------------------------------------
|   [f0c8010e] 16/03 - fix(maistack): BUG-1/2/3/4/5/6 + tests + E2E selectors
|   [1309e76c] 16/03 - fix(maistack): resolve claude CLI hang + missing --verbose flag
|   [477e76e9] 16/03 - fix(maistack): parse assistant+result NDJSON events from claude CLI
|   [9b91f381] 16/03 - fix(maistack): set cwd=WEBOS_ROOT so claude CLI finds .claude/ agents/skills
|   [a88a72dc] 16/03 - fix(maistack): set --agent mais_cto for all CLI sessions
|   [9129fae6] 16/03 - fix(maistack): a11y aria-hidden + rename-load guard + MAIS brand icon
|   [e56383c7] 16/03 - fix(maistack): avatar M-mark + AgentDispatch stagger + sessions gitignore
|   [8c273015] 16/03 - fix(runbooks): add verify section to STEP-008 in payments-rollback
|   [7a0bc5ec] 16/03 - fix(agents): correct mais_ops_docs_worker_one via CORRECT mode C
|   [9bd6938c] 16/03 - fix(agents): improve mais_tech_one — resolve 2 P1 benchmark defects
|   [c347c043] 16/03 - fix(skills): add canonical agent-eval write-through to workspace-benchmark-recorder
|   [d0e169e4] 16/03 - fix(agents): correct mais_cto — CORRECT mode C v2-native iter2 77/B
|   [8e596df3] 16/03 - fix(agents): correct mais_researcher escalation — add decision authority trigger
|   [adb47abb] 16/03 - fix(agents): mais_styles_one precision rewrite — Grade S+ (95/100)
|   [638b8b5c] 16/03 - fix(agents): mais_styles_one SD defect fix — add no-direct-implementation rule
|   [d9ac4b9b] 16/03 - fix(skills): supreme quality refactor of mais-cleancode-enforcement v1.0
|   [24bc3986] 16/03 - fix(skills): patch mais-quality-tools v2.0 -> v2.1
|   [51e38b76] 16/03 - fix(skills): audit Batch A+B -- rewrite contracts, IA-First Contract, unified error codes
|   [4e296009] 16/03 - fix(skills): audit Batch C+D -- ES triggers, consistency, version alignment
|   [db3b4ee7] 16/03 - fix(skills): audit Batch E -- minor improvements, guards, LOC reduction
|   [484914bf] 16/03 - fix(skills): upgrade mais-critical-memory v1.0 -> v1.1 — audit-driven improvements
|   [3b3bd234] 16/03 - fix(skills): expand mais-critical-memory triggers ES+EN — v1.1 ready
|   [021e4bc9] 16/03 - fix(maistack): ClaudeCLIAdapter fixes + integration test expansion
|   [f58a5733] 16/03 - fix(wm): maximize windows use full height (dock autohide overlay)
|   [7e7d6671] 17/03 - fix(webos): WCAG AA text tokens - priority accessibility fix
|   [83c952e9] 17/03 - fix(webos/maistack): remove unused imports and variables — TS strict cleanup
|   [d6e1a5d1] 17/03 - fix(webos): Initialize critical services - P0/P1 bugs resolved
|   [f85e728b] 17/03 - fix(wm): Add DOM focus to WindowManager.focusWindow() - P1 accessibility
|   [6e8030e8] 17/03 - fix(webos): resolve T-01/T-03 CSRF endpoint + T-07 E2E submit key
|   [e5ef3a84] 18/03 - fix(webos/maistack): align sidebar panels to MaiStack design tokens for dark mode
|   [6bbf483a] 18/03 - fix(webos/maistack): fix message grouping regression from animation features
|   [e93c5b36] 18/03 - fix(webos): fix 11 failing tests across 9 test files (0 failures now)
|   [5c659f11] 18/03 - fix(maistack): resolve context meter always showing estimates instead of real usage
|   [a00b431d] 18/03 - fix(maistack): read cache tokens from stream message_start for accurate context bar
|   [fc68d5b5] 18/03 - fix(maistack): extract real context usage from assistant events in Claude Code stream
|   [ba142d69] 20/03 - fix(mais-start): restore log() output and printSummary() Health Card
|   [65d8af49] 20/03 - fix(maistack): production readiness — CCN, types, tests, security
|   [7f4ca2c3] 20/03 - fix(mais-start): gitignore integrity + 15-dir coverage + START-NPM-003 diagnose
|   [0317bc15] 20/03 - fix(mais-start): auto-install MCPs when missing instead of warning-only
|   [e5c148d1] 20/03 - fix(webos/tests): fix node-pty vi.mock factory for dynamic imports in shell-stream tests
|   [0066b82b] 20/03 - fix(skills): optimize 23 skill descriptions for trigger accuracy
|   [bbed9374] 20/03 - fix(maistack): copy button invisible in dark mode — use surface-sunken background
|   [602e5bbb] 20/03 - fix(rules): remove unsupported frontmatter fields from all 16 rule files
|   [087198a3] 20/03 - fix(maistack): slow down progress bar — 94% cap now at 300s
|   [ab807889] 20/03 - fix(maistack): replace Q button label with clock icon + Queue text (issue #114)
|   [4361846c] 20/03 - fix(maistack): remove dashed border from pending fork tabs, fix E2E selectors
|   [ae4945d1] 20/03 - fix(maistack): fix canCreateFork Svelte 5 reactivity bug + E2E tests
|   [471ffd54] 20/03 - fix(webos): patch CVE HIGH flatted + add fetch timeouts in Boot.ts (closes #118, #119)
|   [1efe8387] 20/03 - fix(maistack): fix fork tab sessionId sync — BUG-001/002/003/004
|   [b3c9e711] 20/03 - fix(webos/coverage): switch from v8 to istanbul provider (closes #120 partial)
|   [266c7f32] 20/03 - fix(tests): eliminate 2 flaky tests + resolve CVE HIGH flatted (G4+G5a)
|   [1c8898fe] 20/03 - fix(security): remediate CRITICAL C-02..C-08 + HIGH H-01..H-09 — WebOS server hardening
|   [8c38b250] 20/03 - fix(security): M-03 exec->execFile + quality hardening (M-06/M-15/L-11/ESLint)
|   [c5e91548] 20/03 - fix(tests): align CsrfService tests with double-submit cookie pattern
|   [d8ad7610] 20/03 - fix(a11y): add aria-label to ProcessList table and kill buttons (M-04/A11y)
|   [fbe2769f] 20/03 - fix(output-filter): bump npm_run max_lines 60 -> 90
|   [93aa573c] 21/03 - fix(security): wire JWT auth middleware to all protected API routes (C-01)
|   [28330c41] 21/03 - fix(security): lazy-init JWT middleware in configureServer to prevent build failure
|   [95a6bf16] 22/03 - fix(cleancode): reduce CCN violations in build-tokens.js and tfidf-search.js
|   [3292196b] 22/03 - fix(webos): resolve TypeScript vi.fn() mock typing errors in maistack tests
|   [c21387e5] 22/03 - fix(mais-audit): resolve TypeScript Response type errors in test files
|
|   [?] REFACTOR (4)
|   ------------------------------------------------------------------------
|   [ddc340cf] 16/03 - refactor(maistack): genericize ThinkingIndicator phrases
|   [38e73f75] 16/03 - refactor(skills): rewrite senior-architect v2.0 -> v2.1
|   [1db70cf0] 17/03 - refactor(webos): stryker config renamed to .cjs for ES modules compatibility
|   [abf45902] 20/03 - refactor(cleancode): D-01..D-10 component decomposition — all 10 LOC gates pass
|
|   [#] DOCS (6)
|   ------------------------------------------------------------------------
|   [00560952] 16/03 - docs(runbook): add Service X HTTP 500 production incident runbook
|   [8159e7cd] 16/03 - docs(skills): upgrade mais-deepresearch v3.2 -> v3.3
|   [61f4a172] 20/03 - docs(mais-start): close #106 -- portability contract v2 complete
|   [e1792aec] 21/03 - docs(output-filter): register engine across all cascade docs + context graph
|   [87b18929] 22/03 - docs(cascade): fix all WARN items — skills count, webos LOC, context tree
|   [0bcd8b2b] 22/03 - docs(core): fix output-filter catalog count 7->9 in core/CLAUDE.md
|
|   [+] TEST (11)
|   ------------------------------------------------------------------------
|   [6c8f9a49] 17/03 - test(webos): batch 4 server test infrastructure
|   [75aee314] 17/03 - test(webos): apps exploration E2E suite + comprehensive coverage
|   [d78048d5] 17/03 - test(webos/maistack): 8 Playwright E2E specs for 10x features — 30 tests
|   [15910f1e] 18/03 - test(webos/e2e): full audit + fix broken selectors in apps-exploration
|   [7e9be9e2] 18/03 - test(webos/shell): add dock position-aware tests and fix BUILT_IN_APPS count
|   [c6ae139c] 18/03 - test(webos/maistack): add NativeCommandRegistry unit tests
|   [19abc995] 20/03 - test(webos/maistack): add comprehensive unit tests for ShellGitAdapter
|   [e6f6599f] 20/03 - test(coverage): add unit tests for shared components, image-viewer domain, fileExplorerSt...
|   [4b2382e8] 20/03 - test: add comprehensive unit tests for MaiStack domain modules
|   [99ce018e] 21/03 - test(webos/coverage): close coverage gap + add E2E data-testid selectors
|   [452b6dcb] 21/03 - test(output-filter): add 54-test suite + fix && passthrough guard
|
|   [^] PERF (1)
|   ------------------------------------------------------------------------
|   [ae0557a0] 16/03 - perf(cleancode): optimize runtime-analyzers + runtime-context for speed and accuracy
|
|   [$] STYLE (2)
|   ------------------------------------------------------------------------
|   [3f21ed87] 16/03 - style(maistack): increase bubble width 15% + improve visual separation
|   [d64a8d7c] 16/03 - style(dock): full-width autohide dock with 1s hide delay
|
|   [~] CHORE (37)
|   ------------------------------------------------------------------------
|   [1f019f98] 16/03 - chore(framework): regenerate CHANGELOG + skills index
|   [a4121f65] 16/03 - chore(framework): full sync v10.3.2 — cascade + context tree + inventario + webOS CLAUDE.md
|   [4bc923a6] 16/03 - chore(framework): sync agents, checkpoints, and workspace v2 artifacts
|   [ff1fc4b6] 16/03 - chore(framework): sync workspace v2 — mais_styles_one iter6 91/S + mais_cto manifest
|   [0bb60448] 16/03 - chore(changelog): regenerate after mais_styles_one CORRECT-C iter6 Grade S
|   [513cd37a] 16/03 - chore(changelog): sync .claude/CHANGELOG.md — mais_styles_one S + mais_cto B cycle
|   [09ef967a] 16/03 - chore(skills): remove 4 unused language/framework skills
|   [0ae019ad] 16/03 - chore(agents): add mais-cleancode-enforcement to all 35 agents
|   [ab045d21] 16/03 - chore(skills): remove mais-shadcn-compact (React-only, Svelte/TS project)
|   [fa0f81ee] 16/03 - chore(skills): remove 5 redundant skills, update count to 31
|   [12e67526] 16/03 - chore(skills): remove mais-planning-tools, update count to 30
|   [59f741b6] 16/03 - chore(cascade): purge 11 deleted skills from inventario + context_tree
|   [1e0e6c0f] 16/03 - chore(cascade): purge remaining stale skill refs in commands + skills
|   [35f15762] 16/03 - chore(agents): rebalance skill assignments — 3-6 range enforced
|   [d3c8499b] 16/03 - chore(cascade): sync skills/CLAUDE.md categories + inventario skill table
|   [7eb767de] 16/03 - chore: add council analysis outputs and test results
|   [82da264a] 17/03 - chore(root): framework dependencies and mais-audit persistence
|   [e4b9c956] 17/03 - chore(hygiene): remove 920 MB of build artifacts + lock .gitignore
|   [4e6b5251] 17/03 - chore(e2e): update visual regression screenshots + remove stale lock
|   [500aada4] 17/03 - chore(framework): repository hygiene — remove stale/deprecated artifacts
|   [a7199939] 18/03 - chore(agents): remove tools field from mais_cto frontmatter
|   [025f3d40] 18/03 - chore(agents): clarify LANG rule scope in mais_cto — chat only, not docs/artifacts
|   [1164ca54] 20/03 - chore(webos): npm install + gitignore runtime state files
|   [7a8dcf54] 20/03 - chore(config): remove desktopCommander MCP completely
|   [1033d25d] 20/03 - chore(changelog): update CHANGELOG for permission mode selector fix
|   [9f352d79] 20/03 - chore(changelog): update CHANGELOG for skill chip feature (issue #112)
|   [befa5cf9] 20/03 - chore(changelog): update CHANGELOG for message queue feature (issue #114)
|   [b4386317] 20/03 - chore(changelog): update CHANGELOG for quality pipeline fixes (#118 #119 #120)
|   [f81f2ad7] 20/03 - chore(gitignore): ignore entire .claude/Framework/temp/ directory
|   [be186c12] 20/03 - chore(registry): register 4 output-filter scripts in script-registry.json
|   [8a134eb9] 21/03 - chore(registry): add output-filter hook.js to hook-registry allowed_commands
|   [3f3839f0] 21/03 - chore(pipeline): generate CHANGELOG + update skills index for prod-ready pipeline run
|   [fc5d59d1] 21/03 - chore(framework): update checkpoints + skills index post prod-ready pipeline
|   [a9d82d8b] 21/03 - chore(changelog): bump root CHANGELOG commit counter to 734
|   [456ebd16] 21/03 - chore(gitignore): untrack temp/context-tests/test-entry.json (already in .gitignore)
|   [48b5f937] 22/03 - chore(framework): update checkpoints index + skills index timestamp
|   [0e11647d] 22/03 - chore(framework): update checkpoints index + skills index
|
|   [=] OTHER (3)
|   ------------------------------------------------------------------------
|   [297cdeb4] 16/03 - index on feature/MaiStack: 7eb767d chore: add council analysis outputs and test results
|   [467b129d] 16/03 - WIP on feature/MaiStack: 7eb767d chore: add council analysis outputs and test results
|   [e832929d] 18/03 - Refactor code structure for improved readability and maintainability
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|   [GRAPH] RECENT HISTORY - Last 30 Days
+----------------------------------------------------------------------------------------------------------------------
|   [CAL] Fri, Mar 13 - 30 commit(s)
|       [*] NEW: 12
|       [~] CHORE: 3
|       [!] FIX: 13
|       [=] OTHER: 2
|
|   [CAL] Thu, Mar 12 - 21 commit(s)
|       [*] NEW: 15
|       [!] FIX: 5
|       [+] TEST: 1
|
|   [CAL] Wed, Mar 11 - 35 commit(s)
|       [~] CHORE: 6
|       [!] FIX: 13
|       [*] NEW: 10
|       [#] DOCS: 3
|       [+] TEST: 1
|       [=] OTHER: 2
|
|   [CAL] Tue, Mar 10 - 63 commit(s)
|       [#] DOCS: 3
|       [*] NEW: 23
|       [!] FIX: 25
|       [=] OTHER: 2
|       [?] REFACTOR: 1
|       [~] CHORE: 8
|       [+] TEST: 1
|
|   [CAL] Mon, Mar 9 - 72 commit(s)
|       [?] REFACTOR: 9
|       [*] NEW: 23
|       [~] CHORE: 15
|       [!] FIX: 23
|       [+] TEST: 2
|
|   [CAL] Sun, Mar 8 - 3 commit(s)
|       [*] NEW: 2
|       [!] FIX: 1
|
|   [CAL] Fri, Mar 6 - 44 commit(s)
|       [!] FIX: 12
|       [?] REFACTOR: 4
|       [~] CHORE: 8
|       [#] DOCS: 4
|       [*] NEW: 14
|       [+] TEST: 2
|
|   [CAL] Thu, Mar 5 - 41 commit(s)
|       [*] NEW: 7
|       [!] FIX: 13
|       [~] CHORE: 10
|       [=] OTHER: 3
|       [#] DOCS: 5
|       [+] TEST: 1
|       [$] STYLE: 1
|       [?] REFACTOR: 1
|
|   [CAL] Wed, Mar 4 - 57 commit(s)
|       [!] FIX: 17
|       [~] CHORE: 13
|       [?] REFACTOR: 5
|       [*] NEW: 17
|       [=] OTHER: 1
|       [#] DOCS: 4
|
|   [CAL] Tue, Mar 3 - 35 commit(s)
|       [=] OTHER: 4
|       [~] CHORE: 7
|       [!] FIX: 6
|       [*] NEW: 13
|       [?] REFACTOR: 4
|       [#] DOCS: 1
|
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|   [ARCHIVE] HISTORICAL ARCHIVE
+----------------------------------------------------------------------------------------------------------------------
|   [CAL] February 2026: 47 commits
|       - Initial commit: Add Claude Code configuration
|       - Rename skills with mais+ prefix
|       - Clean duplicate content and fix frontmatter
|       - Eliminar licencia y versión de los archivos SKILL.
|       - Merge branch 'master' of https://github.com/Ghenwy
|
+----------------------------------------------------------------------------------------------------------------------
+----------------------------------------------------------------------------------------------------------------------
|
|                                   Auto-generated from git log | Lines: 332/1000
|
|                                  *=NEW !=FIX ?=REFACTOR #=DOCS ~=CHORE ==OTHER ^=PERF
|
+----------------------------------------------------------------------------------------------------------------------