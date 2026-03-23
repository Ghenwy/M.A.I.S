+----------------------------------------------------------------------------------------------------------------------
|                                                                                                                      
|                                              CHANGELOG - MAIS+ FRAMEWORK                                               
|                                                                                                                      
|  Generated: 2026-03-23 18:10 UTC                                                                   Total Commits: 651  
|                                                                                                                      
+----------------------------------------------------------------------------------------------------------------------

[R] 651 commits | 222 features | 193 fixes | Last: 23 mar 2026

+======================================================================================================================
|
|                         [LIGHTNING] VELOCITY & ACTIVITY METRICS                                                                             
|
+======================================================================================================================
|
|  [CHART] COMMITS BY PERIOD
|
|     Last 7d:    85 commits  (12.1/day)
|     Last 30d:  604 commits  (20.1/day)
|     Last 90d:  651 commits  (7.2/day)
|
+======================================================================================================================

+----------------------------------------------------------------------------------------------------------------------
|   [CAL] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------------------------------------------------
|
|   [*] NEW (25)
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
|   [72111878] 22/03 - feat(webos): MaiStack AI IDE + 353 TypeScript strict fixes (#124)
|   [77f45378] 23/03 - feat(webos/maistack): SSE heartbeat + connection-loss detection + Retry (Sprint 4)
|   [67b4b3f4] 23/03 - feat(webos/maistack): Sprint 5 — batch listing, GC, rate limiting, queue persistence
|   [510fd680] 23/03 - feat(webos/maistack): Sprint 6 — lazy loading, CSS tokens, type safety, E2E unskip
|   [b6350044] 23/03 - feat(logging): introduce centralized logger utility using Pino for structured logging
|
|   [!] FIX (33)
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
|   [032f80bb] 23/03 - fix(webos): resolve 3 bugs in MaiStack git, CSRF token and shell policy
|   [5e9e1644] 23/03 - fix(webos/maistack): session continuity deep stabilization (10 fixes)
|   [84ad9941] 23/03 - fix(webos/maistack): session continuity deep stabilization (10 fixes)
|   [661e3b54] 23/03 - fix(webos/maistack): resolve health panel display and silent persistence failures
|   [77f9c626] 23/03 - fix(plan-mode): forbid ExitPlanMode in simulated plan mode
|   [fea7bf3e] 23/03 - fix(webos-audit): declare activeRuns Map in vite-audit-plugin (P0-2)
|   [8e59bbe0] 23/03 - fix(webos-audit): P0-1 browser-safe path + P0-3 RemediationPanel handlers
|   [b26f1aa8] 23/03 - fix(webos-audit): scope CSRF compliance test to P1 targets and remove unused function
|   [4007cb5d] 23/03 - fix(webos-audit): P1-6 Quality Tools + P1-7 div-by-zero + P1-8 Zod strict
|
|   [?] REFACTOR (2)
|   ------------------------------------------------------------------------
|   [ddc340cf] 16/03 - refactor(maistack): genericize ThinkingIndicator phrases
|   [38e73f75] 16/03 - refactor(skills): rewrite senior-architect v2.0 -> v2.1
|
|   [#] DOCS (2)
|   ------------------------------------------------------------------------
|   [00560952] 16/03 - docs(runbook): add Service X HTTP 500 production incident runbook
|   [8159e7cd] 16/03 - docs(skills): upgrade mais-deepresearch v3.2 -> v3.3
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
|   [~] CHORE (17)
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
|   [9e67ee31] 23/03 - chore(changelog): update CHANGELOG for Sprint 5-6 MaiStack hardening
|
|   [=] OTHER (3)
|   ------------------------------------------------------------------------
|   [297cdeb4] 16/03 - index on feature/MaiStack: 7eb767d chore: add council analysis outputs and test results
|   [467b129d] 16/03 - WIP on feature/MaiStack: 7eb767d chore: add council analysis outputs and test results
|   [251d36e8] 23/03 - fix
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
|                                   Auto-generated from git log | Lines: 234/1000
|
|                                  *=NEW !=FIX ?=REFACTOR #=DOCS ~=CHORE ==OTHER ^=PERF
|
+----------------------------------------------------------------------------------------------------------------------