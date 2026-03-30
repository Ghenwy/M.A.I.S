+----------------------------------------------------------------------------------------------------------------------
|                                                                                                                      
|                                              CHANGELOG - MAIS+ FRAMEWORK                                               
|                                                                                                                      
|  Generated: 2026-03-30 15:39 UTC                                                                   Total Commits: 658  
|                                                                                                                      
+----------------------------------------------------------------------------------------------------------------------

[R] 658 commits | 219 features | 189 fixes | Last: 30 mar 2026

+======================================================================================================================
|
|                         [LIGHTNING] VELOCITY & ACTIVITY METRICS                                                                             
|
+======================================================================================================================
|
|  [CHART] COMMITS BY PERIOD
|
|     Last 7d:    98 commits  (14.0/day)
|     Last 30d:  555 commits  (18.5/day)
|     Last 90d:  658 commits  (7.3/day)
|
+======================================================================================================================

+----------------------------------------------------------------------------------------------------------------------
|   [CAL] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------------------------------------------------
|
|   [*] NEW (26)
|   ------------------------------------------------------------------------
|   [77f45378] 23/03 - feat(webos/maistack): SSE heartbeat + connection-loss detection + Retry (Sprint 4)
|   [67b4b3f4] 23/03 - feat(webos/maistack): Sprint 5 — batch listing, GC, rate limiting, queue persistence
|   [510fd680] 23/03 - feat(webos/maistack): Sprint 6 — lazy loading, CSS tokens, type safety, E2E unskip
|   [b6350044] 23/03 - feat(logging): introduce centralized logger utility using Pino for structured logging
|   [4e5415a8] 23/03 - feat(mais_start): Sprint 3+4 -- project analyzer, cascade checker tests, spec update
|   [a6647c43] 23/03 - feat(webos-audit): wire scheduler timestamps + audit report endpoints (P2-1, P2-7)
|   [a0be8aab] 23/03 - feat(webos-audit): P3 polish -- a11y + design tokens + tests + error boundaries
|   [18e40b5e] 23/03 - feat: harden control planes and add audit dossier
|   [c01dd5c8] 24/03 - feat(maistack): native plan mode + no-fork permission architecture
|   [283395fe] 24/03 - feat(maistack/permissions): persist permissionMode to disk + E2E test suite
|   [93863135] 24/03 - feat(maistack): update GLM model catalog to GLM-5-Turbo
|   [f9bffbde] 24/03 - feat(setup): add pnpm workspace scaffolding to mais-start
|   [68c96277] 25/03 - feat(mcp): add MaisMcp native server + mcp-rules + setup integration
|   [4f8e1c93] 25/03 - feat(mcp): add MaisMcp native server + mcp-rules + setup integration
|   [1642433c] 25/03 - feat(maisrag): Sprint 1 Foundation CP-001 — hexagonal scaffold complete
|   [a9aad16e] 25/03 - feat(maisrag): Sprint 2 CP-002 — 11 mechanical scripts + fixtures + 109 tests green
|   [dac2448b] 25/03 - feat(maisrag): Sprint 3-5 CP-003..CP-007 -- agents, services, MCP integration
|   [d914a6da] 25/03 - feat(maisrag): Sprint 6 CP-008 -- WebOS E2E smoke test green
|   [f5dff269] 26/03 - feat(mais_start): add MaisRag detection and installation as official checker
|   [4ef61163] 27/03 - feat(maisrag): Sprint 4 CP-009 -- MCP fast YAML lookup path for mais_rag_query
|   [21b0e86a] 27/03 - feat(maistack): P0/P1 remediation — WCAG contrast, Anthropic proxy, CCN refactors
|   [de7c7738] 27/03 - feat(maisrag): OPT-1+OPT-2+OPT-3+OPT-4 skill performance optimizations
|   [0beee0f1] 27/03 - feat(maisrag): OPT-5+OPT-6 hybrid fast path -- MCP oracle + inline semantic ranking
|   [e37c7793] 27/03 - feat(maisrag): add RAG-FIRST implicit trigger protocol
|   [b99c228b] 30/03 - feat(maisstart): add post-init NOTICES block with restart reminder and RAG/MCP tips
|   [d26d2282] 30/03 - feat(maisRag): complete MaisMcp audit remediation -- 5 sprints, 61 findings
|
|   [!] FIX (33)
|   ------------------------------------------------------------------------
|   [032f80bb] 23/03 - fix(webos): resolve 3 bugs in MaiStack git, CSRF token and shell policy
|   [5e9e1644] 23/03 - fix(webos/maistack): session continuity deep stabilization (10 fixes)
|   [84ad9941] 23/03 - fix(webos/maistack): session continuity deep stabilization (10 fixes)
|   [661e3b54] 23/03 - fix(webos/maistack): resolve health panel display and silent persistence failures
|   [77f9c626] 23/03 - fix(plan-mode): forbid ExitPlanMode in simulated plan mode
|   [fea7bf3e] 23/03 - fix(webos-audit): declare activeRuns Map in vite-audit-plugin (P0-2)
|   [8e59bbe0] 23/03 - fix(webos-audit): P0-1 browser-safe path + P0-3 RemediationPanel handlers
|   [b26f1aa8] 23/03 - fix(webos-audit): scope CSRF compliance test to P1 targets and remove unused function
|   [4007cb5d] 23/03 - fix(webos-audit): P1-6 Quality Tools + P1-7 div-by-zero + P1-8 Zod strict
|   [a052d0a3] 24/03 - fix(claude): close sprint 1 and regenerate census
|   [c370c3eb] 24/03 - fix(agent-lab): close sprint 2 and regenerate census
|   [6ac3a284] 24/03 - fix(webos): restore sprint 3 typecheck baseline
|   [a54a8495] 24/03 - fix(claude): Context Tree + Cascade integrity audit — Sprint 1 & 2
|   [76d9be64] 24/03 - fix(webos): stabilize gates and ignore generated audit artifacts
|   [2acb07b9] 24/03 - fix(webos): reduce sprint 6 backend lint debt
|   [b2dc41d5] 24/03 - fix(webos): continue sprint 6 backend lint cleanup
|   [72b2a58b] 24/03 - fix(webos): finish sprint 6 backend lint cleanup
|   [a5bc5f8a] 24/03 - fix(webos): reduce sprint 7 idb adapter lint debt
|   [f40f9ec0] 25/03 - fix(webos): finish sprint 8 and 9 quality cleanup
|   [accfa6d6] 25/03 - fix(webos): add terminal fallback when node-pty is unavailable
|   [89f09440] 25/03 - fix(mcp): robustez en 4 tools + SEC-TOKEN-001
|   [0d69a9a6] 25/03 - fix(mcp): robustez en 4 tools + SEC-TOKEN-001 + cascade enhancements
|   [d8b1e195] 26/03 - fix(maisrag): revert bad settings + refactor installer for non-TTY compatibility
|   [1f855159] 27/03 - fix(maisrag): add restart required banner after agent installation
|   [9eb5ff1f] 27/03 - fix(maisrag): auto-repair stale installs + fix AT-MCP-002 acceptance tests
|   [e0283527] 27/03 - fix(maisrag): sync SKILL.md installed from source -- replace <<REMOVED>> with validate-fi...
|   [3fe75074] 27/03 - fix(maisrag): correct release-gate adapter nested object parsing + E2E field name
|   [3eef1dfc] 27/03 - fix(maisrag): Run-6 real benchmarks + BEN-001 rule + mapFinding path->file bug
|   [b374fa9f] 27/03 - fix(mcp): install global wrapper at ~/.mais/mcp/server.js
|   [fdee0291] 28/03 - fix(mcp): mcp-setup.js installs global wrapper instead of project path
|   [e598dc04] 28/03 - fix(mcp): wrapper must call server.start() — require.main guard
|   [662d473f] 28/03 - fix(maisrag): add mais_rag_query to CLAUDE.md tools list + gitignore MaisMcp cache
|   [2cfe3384] 30/03 - fix(maisRag): apply missing validator.js audit fixes S1-11/S2-01/S2-04/S4-08
|
|   [?] REFACTOR (1)
|   ------------------------------------------------------------------------
|   [97ebfca3] 23/03 - refactor(webos-audit): P2 dead code removal + CSRF + LLM errors + memory leak
|
|   [#] DOCS (5)
|   ------------------------------------------------------------------------
|   [552ba420] 24/03 - docs(readme): full rewrite v10.3.2 — accurate counts, gamechanger systems
|   [15330832] 24/03 - docs(readme): document cascade network, treegraph, and inventario systems
|   [105418ed] 27/03 - docs(maisrag): add post-optimization real benchmark results to traceability doc
|   [576c81b9] 27/03 - docs(maisrag): update test suite counts in benchmark (55u+16i+smoke PASS)
|   [898279da] 30/03 - docs(maisrag): update MaisMcp README with global install, onboarding and discovery logic
|
|   [+] TEST (20)
|   ------------------------------------------------------------------------
|   [66647fa1] 24/03 - test(webos-audit): implement 6 happy path acceptance tests (ATDD)
|   [d30c361c] 24/03 - test(webos): align github and token adapters with csrf
|   [c7192d3a] 24/03 - test(webos): reduce sprint 7 ui lint debt
|   [d8bb76dc] 24/03 - test(webos): reduce sprint 7 audit and github lint debt
|   [eaee802c] 24/03 - test(webos): reduce sprint 7 shell lint debt
|   [240c9df4] 24/03 - test(webos): reduce sprint 7 shell and utility lint debt
|   [fc12ad35] 24/03 - test(webos): reduce sprint 7 wm lint debt
|   [d31f42c2] 24/03 - test(webos): reduce sprint 7 uuid lint debt
|   [74666b8c] 24/03 - test(webos): reduce sprint 7 session manager lint debt
|   [b1043fd3] 24/03 - test(webos): reduce sprint 7 maistack lint debt
|   [132f735d] 24/03 - test(webos): reduce sprint 7 file operations lint debt
|   [b020648b] 24/03 - test(webos): reduce sprint 7 terminal, vfs, and wm lint debt
|   [2f8957ff] 24/03 - test(webos): reduce sprint 7 project health lint debt
|   [985f0850] 24/03 - test(webos): reduce sprint 7 services lint debt
|   [8b64845c] 24/03 - test(webos): reduce sprint 7 dashboard and vfs lint debt
|   [11b178a9] 24/03 - test(webos): reduce sprint 7 virtual filesystem lint debt
|   [45f5e6fa] 24/03 - test(webos): reduce sprint 7 context and metrics lint debt
|   [fd459b2f] 24/03 - test(webos): reduce sprint 7 shared helper lint debt
|   [14233938] 24/03 - test(webos): cut sprint 7 lint debt to final 25
|   [24f44fe1] 25/03 - test(webos): stabilize remaining e2e session and terminal specs
|
|   [^] PERF (1)
|   ------------------------------------------------------------------------
|   [0d60c5b6] 27/03 - perf(maisrag): CP-010 -- LRU cache + improved domain summaries
|
|   [~] CHORE (10)
|   ------------------------------------------------------------------------
|   [9e67ee31] 23/03 - chore(changelog): update CHANGELOG for Sprint 5-6 MaiStack hardening
|   [e7190532] 24/03 - chore(claude): resync policy portfolio contracts
|   [852694e5] 25/03 - chore(claude): resync policy portfolio contracts
|   [fb2eccd9] 25/03 - chore(repo): close final census findings
|   [dd7617ba] 25/03 - chore(repo): finalize changelogs and tab coverage
|   [28d09216] 25/03 - chore(changelog): update CHANGELOG + skills index post mcpEvolution fixes
|   [945c5ec7] 25/03 - chore(maisrag): update CHANGELOG, skills index + add PRD spec artifact
|   [97ac3648] 27/03 - chore(maisrag): sync OPT-1..6 from installed to maisrag package source
|   [adec1448] 30/03 - chore(maisRag): update CHANGELOG and skills index post-audit commit
|   [c5a7b806] 30/03 - chore(maisRag): update framework CHANGELOG
|
|   [=] OTHER (2)
|   ------------------------------------------------------------------------
|   [251d36e8] 23/03 - fix
|   [b55e6e70] 25/03 - Merge pull request #132 from Ghenwy/feature/fixes_y_mejoras
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|   [GRAPH] RECENT HISTORY - Last 30 Days
+----------------------------------------------------------------------------------------------------------------------
|   [CAL] Sun, Mar 22 - 1 commit(s)
|       [*] NEW: 1
|
|   [CAL] Fri, Mar 13 - 21 commit(s)
|       [*] NEW: 7
|       [~] CHORE: 3
|       [!] FIX: 9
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
|   [CAL] Mon, Mar 9 - 74 commit(s)
|       [?] REFACTOR: 9
|       [*] NEW: 23
|       [~] CHORE: 15
|       [!] FIX: 23
|       [=] OTHER: 2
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
+----------------------------------------------------------------------------------------------------------------------

+----------------------------------------------------------------------------------------------------------------------
|   [ARCHIVE] HISTORICAL ARCHIVE
+----------------------------------------------------------------------------------------------------------------------
|   [CAL] February 2026: 103 commits
|       - Initial commit: Add Claude Code configuration
|       - Rename skills with mais+ prefix
|       - Clean duplicate content and fix frontmatter
|       - Eliminar licencia y versión de los archivos SKILL.
|       - Merge branch 'master' of https://github.com/Ghenwy
|
+----------------------------------------------------------------------------------------------------------------------
+----------------------------------------------------------------------------------------------------------------------
|
|                                   Auto-generated from git log | Lines: 243/1000
|
|                                  *=NEW !=FIX ?=REFACTOR #=DOCS ~=CHORE ==OTHER ^=PERF
|
+----------------------------------------------------------------------------------------------------------------------