<p align="center">
  <a href="https://github.com/Ghenwy/M.A.I.S">
    <img src=".claude/core/assetsGraficos/imagenes/svg/graficos/loader-animated.svg" alt="MAIS+ Loading" width="80">
  </a>
</p>

<p align="center">
  <strong>Transform Claude Code into Your Autonomous Development Team</strong>
</p>

<p align="center">
  <em>35 Skills + 40 Specialist Agents + 13 Workflow Commands + 3-Tier Memory + Claude Cascade</em>
</p>

<p align="center">
  <a href="https://github.com/Ghenwy/M.A.I.S/actions/workflows/test.yml"><img src="https://github.com/Ghenwy/M.A.I.S/actions/workflows/test.yml/badge.svg?branch=master" alt="Tests"></a>
  <a href="https://github.com/Ghenwy/M.A.I.S/actions/workflows/health.yml"><img src="https://github.com/Ghenwy/M.A.I.S/actions/workflows/health.yml/badge.svg?branch=master" alt="Health"></a>
<!-- POLICY_STATUS_START -->
  <a href=".claude/Framework/reports/policy/latest/claims.md"><img src="https://img.shields.io/badge/STATUS-POLICY%20GOVERNED-0E76BC?style=for-the-badge&labelColor=0B0B45" alt="Policy Governed"></a>
<!-- POLICY_STATUS_END -->
  <img src="https://img.shields.io/badge/Claude%20Code-Opus%20%7C%20Sonnet%20%7C%20Haiku-0E76BC?style=for-the-badge&labelColor=0B0B45" alt="Claude Code">
  <img src="https://img.shields.io/badge/Node-24-1E90FF?style=for-the-badge&labelColor=0B0B45" alt="Node 24">
  <img src="https://img.shields.io/badge/pnpm-12-1E90FF?style=for-the-badge&labelColor=0B0B45" alt="pnpm 12">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache%202.0-6DBE45?style=for-the-badge&labelColor=0B0B45" alt="License: Apache 2.0"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-6DBE45?style=for-the-badge&labelColor=0B0B45" alt="PRs welcome"></a>
</p>

<p align="center">
  <a href="#start-building-in-30-seconds">Quick Start</a> -
  <a href="#what-you-get">Features</a> -
  <a href="#under-the-hood--gamechanger-systems">Gamechanger Systems</a> -
  <a href="#skills-catalog">Skills</a> -
  <a href="#specialist-agents">Agents</a> -
  <a href="#workflow-commands">Commands</a> -
  <a href="#contributing">Contributing</a>
</p>

<p align="center">
  <img src="docs/assets/webos-demo.gif" alt="MAIS WebOS: light and dark desktop, MaiStack AI IDE, System Monitor and MAIS Dashboard" width="860">
  <br>
  <sub>MAIS WebOS running locally: MaiStack (AI IDE), System Monitor and the MAIS Dashboard.</sub>
</p>

---

<br>

## The Problem

<p align="center">
<table>
<tr>
<td width="33%" align="center">

### Writing Boilerplate

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/user.svg" width="48">

Hours lost to repetitive, low-value code

</td>
<td width="33%" align="center">

### Context Loss

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/search.svg" width="48">

AI assistants forget between sessions

</td>
<td width="33%" align="center">

### Quality Gaps

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/shield.svg" width="48">

No built-in standards or architecture rules

</td>
</tr>
</table>
</p>

<br>

## The Solution

<p align="center">
  <img src=".claude/core/assetsGraficos/imagenes/logos/maisplus_framework_dark.svg" alt="MAIS+ Framework" width="450">
</p>

> **MAIS+ Framework** is an enterprise-grade AI development system that transforms Claude Code into an autonomous, context-aware development partner with persistent memory, specialized skills, built-in quality gates, and an agent evaluation loop (experimental).

<br>

## What You Get

<p align="center">
<table>
<tr>
<td width="33%" align="center" valign="top">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/framework.svg" width="48">

### 35 Domain Skills

Specialized capabilities invoked with `/skill-name`

Frontend, Backend, Architecture, Security, QA, Ops, Research, RAG, Automation

</td>
<td width="33%" align="center" valign="top">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/api.svg" width="48">

### 40 Specialist Agents

Autonomous agents with **F0-F8 Protocol**

1 Challenger + 7 Masters + 12 Diamonds + 14 Emeralds + 1 Cross-Domain, plus 5 MaisRag agents

</td>
<td width="33%" align="center" valign="top">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/chart.svg" width="48">

### 13 Workflow Commands

Start - PRD - Plan - ATDD Plan - Execute - Plan Mode - Council - Analyze - Fix - Dev Team - Token Audit - WebOS - TUI

Full development lifecycle automation

</td>
</tr>
</table>
</p>

<br>

## Under the Hood — Gamechanger Systems

These are the three systems that separate MAIS+ from any other orchestration framework.

### RSI Loop — Agent Evaluation and Improvement (experimental)

RSI is two separate pieces today. One scores and diagnoses the agent definitions; the other, in Agent Lab, runs an agent on a real task, patches its definition and keeps the patch only if the score goes up. Neither runs on its own: both are started by hand.

| Piece | What it does today | Status |
|-------|--------------------|--------|
| Static scoring (`agent-eval-autopilot.js`) | Lints the 35 agent `.md` files (frontmatter, sections, keywords) into four scores (`sc`, `cq`, `td`, `op`), a total and a grade | Works. It measures the document, not how the agent behaves |
| Diagnosis (`rsi-loop.js --diagnose-only`) | Lists the agents graded B or lower and the gap of each score to its target | Works. Needs the static scoring to have run first |
| Agent Lab pipeline (`POST /api/v2/pipeline/run`) | ANALYZE (run a scenario through the `claude` CLI and score the output against regex patterns) -> DIAGNOSE -> RSI (Claude edits the agent `.md`) -> RE-EVAL -> GATE. The agent file is restored when the re-run scores lower or cannot run | Works end to end with a simulated model; not yet verified against a real one. 6 of 35 agents have a scenario, one each, one sample per measurement |
| CLI phases WRITE, VERIFY and LEARN (`rsi-loop.js` without `--diagnose-only`) | Meant to patch agent memory, re-evaluate, revert on regression and learn patterns across agents | Not operational: nothing is verified, reverted or learned. Being redesigned |

The Agent Lab pipeline needs a `claude` CLI that is installed and signed in (`CLAUDE_BIN` overrides its path). The CLI loop is scheduled for a redesign around a behavioural metric; until then use it for diagnosis only. Details and commands: [`rsi-loop.md`](.claude/core/playBooks/rsi-loop.md).

### Memory Pipeline — Accumulated Operational Experience

Three-tier persistent memory with TF-IDF semantic search, a sliding-window compressor, and an autolearning pipeline that decides autonomously what deserves to be remembered.

| Tier | Store | Format | Retention |
|------|-------|--------|-----------|
| Agent Memory | Execution logs, metrics | MB-XXXXXX | FIFO@30, compacts 60% |
| Framework Memory | Architectural decisions | K-XXXXXX | FIFO@30, compacts 60% |
| Behavioral Memory | Positive/negative patterns | P/N-XXXXXX | No FIFO, permanent |

Auto-learn gate: entry is accepted only when `confidence >= 0.9` AND `structure_score >= 3` AND not duplicate of last 10 entries AND content passes structural validation (WHY/HOW/CONTEXT indicators). Narratives ("Voy a", "Let me", "First") are rejected at the regex level. TF-IDF search indexes all three tiers with an inverted index cached to disk — zero external dependencies.

### Plan Mode v2.0 — Intelligent Planning with Integrity and Autonomy

16 modules across 6 tiers: SHA256 hash validation for tamper detection, a 7-phase reentry detection state machine (so interrupted planning sessions resume exactly where they left off), an agent ranker using `0.60×success_rate + 0.20×speed + 0.20×relevance` against real historical data, a confidence scorer across 5 multifactorial dimensions, a dependency graph optimizer using Kahn's topological sort, and an autonomy engine that decides whether to require human approval or execute automatically.

Autonomy thresholds: `confidence >= 90 AND risk <= 20` triggers `auto_execute` without human intervention. `confidence >= 80 AND risk <= 30` triggers `auto_draft`. Below that: `manual`.

<br>

## Three-Tier Memory System

<p align="center">
<table>
<tr>
<td align="center" width="33%">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/user.svg" width="48">

### Agent Memory

Execution logs, metrics, decisions

`agentMemory.json` — MB-XXXXXX

</td>
<td align="center" width="33%">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/server.svg" width="48">

### Framework Memory

Knowledge base, patterns, solutions

`frameworkMemory.json` — K-XXXXXX

</td>
<td align="center" width="33%">

<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/chart.svg" width="48">

### Behavioral Memory

Learning patterns, preferences

`maisMemory.json` — P/N-XXXXXX

</td>
</tr>
</table>
</p>

> **Result**: Your AI assistant remembers everything across sessions and learns from its own mistakes. No more re-explaining context. Patterns from past sessions are retrieved via TF-IDF semantic search before each agent execution.

<br>

## WebOS + Agent Lab

**WebOS** is a fully functional browser-based desktop OS built on Vite 6 + TypeScript 5.6 strict + Svelte 5 runes. It ships 11 native apps including MaiStack — an AI-first chat IDE with hexagonal architecture, 6 provider adapters (Claude CLI, Anthropic Direct, OpenAI-compat, GLM Z.AI, OpenRouter, ZAI-CLI), session continuity via `--resume`, and a real-time streaming interface.

**Agent Lab** is the evaluation server and dashboard behind the RSI Loop. It exposes a REST + SSE API for running agent benchmarks through the `claude` CLI, shows the static scores and their history, and runs the experimental analyze-patch-re-evaluate pipeline described above.

**MaisRag** is a hierarchical YAML RAG index for codebases (TypeScript strict + Zod, hexagonal). Agents write the summaries and scripts only do mechanical I/O; the `mais-rag-gen`, `mais-rag-use` and `mais-rag-health` skills generate, query and self-heal the index.

<br>

## Start Building in 30 Seconds

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/download.svg" width="48">
</p>

Requirements: [Claude Code](https://code.claude.com/docs), Node.js 24 and pnpm 12 (via Corepack).

```bash
# 1. Clone and install
git clone https://github.com/Ghenwy/M.A.I.S.git && cd M.A.I.S
corepack enable && pnpm install --frozen-lockfile

# 2. Setup MCP (optional but recommended)
node .claude/core/scripts/setup/mcp-setup.js --install

# 3. Open Claude Code
claude

# 4. Initialize framework
/mais_start

# 5. Invoke a skill or command
/mais-backend-mastery
/mais_prd_gen
/mais_plan_mode

# Done. Start building.
```

> **Latest Release**: v10.3.2 — See [CHANGELOG.md](CHANGELOG.md) for full history and what is coming in the next release.

<br>

## Workflow Commands

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/dashboard.svg" width="48">
</p>

| Command | Description |
|---------|-------------|
| `/mais_start` | **Framework initializer** — run after clone, health check + repair |
| `/mais_prd_gen` | Generate PRD/Specs from requirements |
| `/mais_plan_creator` | Create implementation plan from PRD |
| `/mais_plan_creator_atdd` | Create ATDD plan (tests-first, Red-Green-Refactor) |
| `/mais_executor` | Execute plan with deterministic agent dispatch |
| `/mais_plan_mode` | **Interactive plan mode** — analyze -> PRD -> plan -> autonomy gate -> implement |
| `/mais_analyst_debug` | Deep project analysis (bugs, smells, security, technical debt) |
| `/mais_fixer` | Automated fixer for analysis findings, loop until coverage acceptable |
| `/mais_dev_team` | **Full pipeline** — PRD to Fix, never-interrupt execution |
| `/mais_council` | **Multi-agent council** — debate + consensus + parallel implementation |
| `/mais_token_audit` | Token hygiene audit with interactive survey |
| `/mais_webOS` | Launch WebOS dev environment (Vite + Express, port 5173) |
| `/tui` | Open TUI Dashboard for real-time executor monitoring |

<br>

## Skills Catalog

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/dashboard.svg" width="48">
</p>

### Frontend & UI

| Skill | What It Does |
|-------|--------------|
| `mais-frontend-design-patterns` | React/Next.js App Router, hooks, state management, a11y |
| `mais-tailwind-complete` | Tailwind v4 migration, design tokens, dark mode WCAG AA |
| `mais-design-system-intelligence` | Brandbook compliance, design token audits, visual QA |
| `mais-ui-a11y-tools` | Automated contrast checks, RTL detection, focus audits |

### Backend & Languages

| Skill | What It Does |
|-------|--------------|
| `mais-backend-mastery` | Scalable APIs, auth, caching, databases, microservices, OWASP 2025 |
| `mais-typescript` | Advanced generics, conditional types, mapped types, branded types |

### Architecture & Quality

| Skill | What It Does |
|-------|--------------|
| `senior-architect` | C4 architecture maps, ADRs, debt tracking, anti-pattern detection |
| `mais-cleancode-enforcement` | CCN gates, LOC limits, TS any%, quality scores 0-100 |
| `mais-prod-ready` | 18-phase production readiness pipeline |
| `mais-quality-tools` | Full QA pipeline — CleanCode + Security + E2E + A11y + Release Gate |
| `mais-code-analysis` | Dead code, memory leak detection, duplicate code analysis |
| `mais-critical-memory` | Permanent corrections and anti-patterns vault |
| `mais-docs` | Context bootstrap, technical docs, onboarding guide generation |

### Research & Planning

| Skill | What It Does |
|-------|--------------|
| `mais-deepresearch` | Deep multi-source research with citations and confidence scoring |
| `mais-deepresearchmicro` | Quick fact-checking, time-boxed parallel web search |
| `mais-game-changing-features` | 10x product opportunities, strategic roadmap, competitive analysis |
| `mais-council` | Multi-agent debate before implementation, consensus-driven design |

### Agent Studio & Learning

| Skill | What It Does |
|-------|--------------|
| `mais-agent-studiov2` | Contract kernel, semantic linting, smoke benchmarks, confidence scoring |
| `mais-agent-studio` | Standard agent creation, correction, migration, benchmarking |
| `mais-skill-creator` | Skill lifecycle — create, improve, audit, benchmark |
| `mais-learn` | Session learning extraction, persist to 3-tier memory |
| `mais-context` | Context and memory management (MWS, compressor, TF-IDF, incremental updater) |

### Security & Ops

| Skill | What It Does |
|-------|--------------|
| `mais-security-tools` | Pentest executor, secrets scanner, CVE prioritizer, HTTP headers, SOC2 evidence |
| `mais-ops-reliability` | SRE, SLO/SLI, incident response, rollback validation |
| `mais-playwright` | E2E tests, browser automation, MAIS+ viewport standards |

### RAG

| Skill | What It Does |
|-------|--------------|
| `mais-rag-gen` | Build a hierarchical YAML RAG index from source directories |
| `mais-rag-use` | Agentic retrieval over the index, staleness-aware, zero fabrication |
| `mais-rag-health` | Three-layer health check that detects and heals orphan, stale and drifted entries |

### Automation & Integration

| Skill | What It Does |
|-------|--------------|
| `mais-git-sync` | Safe git commit, push, sync with team protection + GitHub issue sync |
| `mais-github-actions` | CI/CD monitoring, PR management, issue triage, DORA metrics |
| `mais-gitlab-actions` | Read-only GitLab API v4 client for any instance — pipelines, MRs, issues, registry |
| `mais-dispatching-parallel-agents` | Parallel agent orchestration, confidence scoring, conflict detection |
| `mais-telegram` | Telegram bot gateway — session handoff CLI<->mobile |
| `changelog` | Activity report from git history, Conventional Commits validation |
| `remote-sync` | Sync the framework to a configurable server over rsync/SSH |

<br>

## Specialist Agents

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/user.svg" width="48">
</p>

### Challenger (1 agent)

| Agent | Expertise |
|-------|-----------|
| `mais_cto` (Vicente) | CTO-level orchestration, strategy, cross-domain decisions, P0 incidents |

### Masters (7 agents)

| Agent | Domain | Expertise |
|-------|--------|-----------|
| `mais_front_master` | Frontend | React/Next.js, design systems, A11y, CWV |
| `mais_back_master` | Backend | Scalable systems, APIs, databases, contract changes |
| `mais_qa_master` | QA | Test strategy, pyramid restructure, coverage thresholds |
| `mais_security_master` | Security | Auth strategy, secrets policy, OWASP posture, P0 incidents |
| `mais_ops_docs_master` | Ops & Docs | Deployment strategy, SLO/SLI, runbook protocol |
| `mais_styles_master` | Styles | Design system architecture, token contracts, brandbook |
| `mais_tech_excell` | Technical Excellence | CCN budget, LOC limits, TS strict policy, ADR approval |

### Diamonds (12 agents)

| Agent | Domain | Expertise |
|-------|--------|-----------|
| `mais_front_one` | Frontend | Complex UI features, multi-component, P0/P1 implementation |
| `mais_front_two` | Frontend | SSR/Next.js audit, WCAG 2.1 deep audit, i18n/l10n |
| `mais_back_one` | Backend | Complex APIs, DB schema, JWT auth, multi-service |
| `mais_back_two` | Backend | Event-driven/CQRS validation, API contract testing, migration safety |
| `mais_qa_one` | QA | E2E suite, test strategy design, P0/P1 coverage enforcement |
| `mais_qa_two` | QA | Contract testing, mutation testing, test quality audit |
| `mais_sec_one` | Security | OWASP audit, CVE triage, P0/P1 remediation, 3-phase scan-review-fix |
| `mais_sec_two` | Security | Parallel security scanning, supply chain review, dependency audit |
| `mais_ops_docs_one` | Ops & Docs | Runbook design, SLO/SLI structured implementation, CHANGELOG |
| `mais_styles_one` | Styles | Brandbook compliance audit, WCAG 2.1 AA validation, Tailwind v4 |
| `mais_tech_one` | Tech Excellence | CCN analysis, ADR creation, TypeScript strict compliance, performance profiling |
| `mais_researcher` | Research | Multi-source research, competitive analysis, state-of-the-art investigation |

### Emeralds (14 agents)

| Agent | Domain | Expertise |
|-------|--------|-----------|
| `mais_front_worker_one` | Frontend | Single component/CSS fix, unit tests, focused refactor |
| `mais_front_worker_two` | Frontend | Peer review of front_w_1, React anti-pattern detection |
| `mais_front_worker_three` | Frontend | React context/reducer, memoization, Suspense/lazy |
| `mais_back_worker_one` | Backend | Endpoint/middleware fix, unit tests for API routes |
| `mais_back_worker_two` | Backend | Peer review of back_w_1, parameterized query validation |
| `mais_back_worker_three` | Backend | DB query fix, ORM optimization, migration read-only validation |
| `mais_qa_worker_one` | QA | Unit test implementation, mock setup, BDD/AAA pattern |
| `mais_qa_worker_two` | QA | Peer review of qa_w_1 output, flaky timer detection |
| `mais_qa_worker_three` | QA | Integration tests for API boundaries, external service mocking |
| `mais_sec_worker_one` | Security | OWASP grep scan, secrets detection, eslint-security enforcement |
| `mais_sec_worker_two` | Security | Peer review of sec_w_1 scan, XSS pattern check, CSRF validation |
| `mais_ops_docs_worker_one` | Ops & Docs | Single runbook section, changelog entry, SLO note |
| `mais_styles_worker_one` | Styles | CSS fix, Tailwind token replacement, dark mode patch |
| `mais_tech_worker_one` | Tech Excellence | CCN reduction via extraction, TypeScript any fix, dead code detection |

### Cross-Domain (1 agent)

| Agent | Expertise |
|-------|-----------|
| `mais_qa_back_reviewer` | Backend unit test peer review — BDD/AAA audit, fragile mock detection |

### MaisRag Agents (5 agents, skill-scoped)

These agents are dispatched only by the RAG skills and sit outside the 35-agent hierarchy.

| Agent | Role |
|-------|------|
| `mais_rag_analyst` | Reads source files and writes summaries, importance and links for the index |
| `mais_rag_verifier` | Confirms files, line ranges and sections exist; detects orphans |
| `mais_rag_explorer` | Navigates the YAML hierarchy and builds breadcrumb chains |
| `mais_rag_validator` | Validates findings against real files and deduplicates them |
| `mais_rag_updater` | Heals stale entries and recalculates line ranges |

**Hierarchy Protocol**: Challenger (strategic) -> Masters (domain authority) -> Diamonds (implementation + validation) -> Emeralds (atomic execution)

**Escalation Matrix**: 56 routing entries across 8 domains. Security domain always routes through Master — no bypass possible.

<br>

## Architecture

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/network.svg" width="48">
</p>

```
.claude/
├── CLAUDE.md            # Source of Truth (SOT) — Index and routing
├── agents/              # 40 agents: 35-agent hierarchy (F0-F8) + 5 MaisRag
│   └── CLAUDE.md        # Claude Cascade — Agents module
├── commands/            # 13 Workflow commands
│   └── CLAUDE.md        # Claude Cascade — Commands module
├── templates/           # Schemas, prompts, shared patterns
│   └── CLAUDE.md        # Claude Cascade — Templates module
├── core/
│   ├── brandBook/       # MAIS+ design system tokens
│   ├── cleanCode/       # Language-specific clean code standards
│   ├── scopeMatrix/     # Project scope (PoC -> Enterprise)
│   ├── scripts/
│   │   ├── hardening/   # RSI Loop, agent eval, framework health, release gate
│   │   ├── plan-mode/   # Plan Mode v2.0 (16 modules)
│   │   ├── context/     # TF-IDF search, compressor, incremental updater
│   │   ├── preflight/   # Memory Warmup Service (MWS)
│   │   ├── output-filter/ # 9-stage token compression pipeline
│   │   └── notifications/ # Telegram SDK bridge, session handoff
│   └── CLAUDE.md        # Claude Cascade — Core module
├── Framework/           # Runtime outputs
│   ├── CLAUDE.md        # Claude Cascade — Framework module
│   ├── reports/         # Hardening, policy, certification artifacts
│   ├── commands/        # Command execution artifacts
│   └── temp/            # Temporary files
├── Memory/              # Three-tier memory system
│   ├── CLAUDE.md        # Claude Cascade — Memory module
│   ├── agentMemory.json # Operational logs (MB-XXXXXX)
│   ├── frameworkMemory.json  # Knowledge base (K-XXXXXX)
│   └── maisMemory.json  # Behavioral patterns (P/N-XXXXXX)
├── rules/               # Base rules for all operations
│   └── rules.md         # Critical MAIS+ Framework rules
└── skills/              # 35 domain-specific skills
    └── CLAUDE.md        # Claude Cascade — Skills module

agent-lab/               # RSI Loop evaluation server (REST + SSE)
maisrag/                 # Hierarchical YAML RAG library (TypeScript + Zod)
webos/                   # Browser-based desktop OS (Vite 6 + Svelte 5)
```

### Claude Cascade System — Nested CLAUDE.md Network

Context-routing network of 12+ nested `CLAUDE.md` files. When a task starts, the framework loads only the relevant module — never the full corpus. Each file is a node: it answers "what is here and where to go next."

**Three cascade levels:**

| Level | Files | Purpose |
|-------|-------|---------|
| **L1 — SOT** | `.claude/CLAUDE.md` | Master index. Routes every query to the right module. |
| **L2 — Modules** | 8 `CLAUDE.md` files (agents, commands, core, framework, memory, skills, templates, rules) | Domain-specific routing and documentation. |
| **L3 — Subproject** | `webos/CLAUDE.md` + `webos/src/apps/*/CLAUDE.md` (mais-dashboard, maistack) | App-level context for WebOS and embedded AI IDE. |

Navigation guarantee: any agent reaches any file in the project in **2 hops maximum** (SOT → module → target).

---

### Context Tree — TreeGraph Navigation System

The cascade is also encoded as a machine-readable directed graph: `context_tree.toon` (`.claude/core/context/`). Each node carries precise navigation metadata:

```yaml
# .claude/core/context/context_tree.toon (v1.1.0)
root:
  node_id: SOT
  file: .claude/CLAUDE.md
  summary: "Primary entry point. Navigate here first."
  children[8]:
    - node_id: AGENTS
      file: .claude/agents/CLAUDE.md
      children[1]:
        - node_id: AGENTS-INDEX
          file: .claude/core/index/agents.json     # machine index: 35 agents
    - node_id: MEMORY
      file: .claude/Memory/CLAUDE.md
      children[3]:
        - node_id: MEMORY-MAIS       # P/N-XXXXXX behavioral patterns
        - node_id: MEMORY-FRAMEWORK  # K-XXXXXX knowledge base
        - node_id: MEMORY-AGENT      # MB-XXXXXX execution logs
    - node_id: CORE | RULES | COMMANDS | FRAMEWORK | SKILLS | TEMPLATES
```

The `.toon` format saves 30-60% tokens versus equivalent JSON. A parallel index (`context_tree.json`) serves programmatic lookups. The system is extended via **TreeRAG** (Tree + Retrieval-Augmented Generation), which combines the navigation graph with TF-IDF search for sub-file retrieval without loading entire documents.

Bootstrap templates for new projects: `prompts/27-project-context-tree-bootstrap` (single), `27b` (multi-project), `27c` (portfolio).

---

### Framework Inventario — Living Census

`.claude/Framework/inventario/` — 15 structured audit files generated by `mais_cto` that capture a verified snapshot of the entire framework at a point in time.

```
inventario/
├── 00-resumen-ejecutivo.md    # Executive summary: 1,443 files, 66K+ JS LOC
├── 01-estructura-directorios.md
├── 02-agentes-comandos.md     # All 35 agents, 14 commands
├── 03-skills-docs.md
├── 04-scripts-core.md         # 243 scripts in 34 categories
├── 05-memory-framework.md
├── 06-patio-backlog.md
├── 07-configuracion-build.md
├── 08-issues-gap-detected.md
├── 09-metrics-total.md        # Full KPI table (quality score: 9.3/10)
├── 10-scripts-completo.md
├── 11-skills-completo.md
├── 12-comandos-agentes-completo.md
├── 99-VALIDACION-REPORT.md
└── validation-report.yaml
```

Key metrics from the last census (2026-03-16). This is a historical snapshot, not live counts:

| KPI | Value |
|-----|-------|
| Total files in `.claude/` | 1,443 |
| Markdown files | 352 |
| JavaScript files | 202 (66,688 LOC) |
| TOON files | 162 |
| Core scripts | 243 (34 categories) |
| Quality score | 9.3 / 10 |

The inventario is not auto-updated on every commit — it is a deliberate census run by `mais_cto context sync` and stored as authoritative evidence. Use it to audit framework drift or verify component counts.

<br>

## Scope Matrix

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/chart.svg" width="48">
</p>

| Scope | Human Time | AI Time | QA Level |
|-------|------------|---------|----------|
| **PoC** | <24h | <2.5h | LINT + BUILD + SMOKE |
| **MVP** | <80h | <5h | + UNIT in critical |
| **MVP+** | <168h | <8.3h | + E2E + VISUAL if UI |
| **Production** | <360h | <20h | + MANUAL + LOG + A11Y |
| **Enterprise** | <720h | <50h | Full Production + Security Audit |

> **Quality Gates**: All `SUCCESS_CRITERIA` validated before COMPLETED. No bypass flags.

<br>

## Hardening & Release Gates

Production hardening is scriptable, evidence-based, and deterministic.

```bash
# Framework health (10 structured checks)
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict

# Command-script drift detection
node .claude/core/scripts/hardening/drift-detector.js --output json --strict

# Release gate — final PASS/BLOCK decision
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict

# RSI Loop — agent gap diagnosis (run agent-eval-autopilot.js first)
node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only

# Output Filter analytics — token compression stats
node .claude/core/scripts/output-filter/analytics.js
```

Evidence artifacts:
- `.claude/Framework/reports/hardening/latest/*.json`
- `.claude/Framework/certifications/production-ready-YYYY-MM-DD.json`

CI coverage (GitHub Actions, Linux):
- `test.yml` — framework test suite, MaisMcp and MaisRag tests, framework health and policy engine; WebOS unit tests with coverage thresholds, type checks, lint and E2E (Playwright); Agent Lab checks and E2E; gitleaks, audit, Trivy and SBOM; bundle size; and a final **Test Gate**
- `health.yml` — weekly (Monday 08:00 UTC): full health check, policy engine and release gate
- `labeler.yml` — auto-labels PRs by changed paths

<br>

## Design System

<p align="center">
<img src=".claude/core/assetsGraficos/imagenes/svg/iconos/color/settings.svg" width="48">
</p>

### Product UI Palette

| Token | Color | Usage |
|-------|-------|-------|
| `mais-navy` | `#0B0B45` | Dark background, danger |
| `mais-blue` | `#1E90FF` | Primary actions, links |
| `mais-cyan` | `#00BFFF` | Info, highlights |
| `mais-green` | `#32CD32` | Success, positive |

### Marketing Palette

| Token | Color | Usage |
|-------|-------|-------|
| `primary-500` | `#6DBE45` | Main brand green |
| `secondary-500` | `#0E76BC` | Main brand blue |

<br>

---

<br>

## FAQ

<details>
<summary><strong>What Claude models are supported?</strong></summary>

MAIS+ runs inside Claude Code and uses its session, so no `ANTHROPIC_API_KEY` is required. Agents declare a model tier instead of a fixed version: the Challenger (`mais_cto`) and the Masters use `opus`, the Diamonds use `sonnet`, the Emeralds use `haiku`. Claude Code resolves each tier to the current model.
</details>

<details>
<summary><strong>Is this free to use?</strong></summary>

Yes. MAIS+ Framework is open source under the [Apache License 2.0](LICENSE). You can use, modify and redistribute it, including commercially, as long as you keep the license and the attribution in [NOTICE](NOTICE).
</details>

<details>
<summary><strong>How is this different from other AI coding tools?</strong></summary>

- **Agent Evaluation**: static scoring and gap diagnosis for the 35 agents, plus an experimental Agent Lab pipeline that patches an agent and keeps the patch only if a re-run scores higher
- **Persistent Memory**: 3-tier TF-IDF-indexed memory remembers across sessions and learns from mistakes
- **Plan Mode v2.0**: SHA256 tamper detection, 7-phase reentry, Bellman-scored autonomy engine
- **Claude Cascade**: Context-routing system loads only relevant modules — no token bloat
- **Output Filter Engine**: 9-stage pipeline compresses bash output before Claude reads it (30-60% token savings)
- **WebOS + Agent Lab**: Full browser desktop OS + agent evaluation server
- **56-Entry Escalation Matrix**: Deterministic agent routing — no free-form agent soup
- **Runs locally**: Node.js scripts, no external services required
</details>

<details>
<summary><strong>What platforms are supported?</strong></summary>

MAIS+ Framework is written to be cross-platform (Windows, Linux, macOS, WSL) with portable paths. CI runs on Linux; on other platforms, please [report](https://github.com/Ghenwy/M.A.I.S/issues/new?template=bug_report.yml) anything that breaks.
</details>

<details>
<summary><strong>Can I contribute?</strong></summary>

Yes. Contributions are welcome and are licensed under Apache-2.0, like the rest of the project. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Start with [CONTRIBUTING.md](CONTRIBUTING.md): setup, the checks CI runs and the commit format.
</details>

<br>

## Contributing

Contributions are welcome: bug reports, fixes, docs and new skills or agents.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).
- Questions and ideas go to [Discussions](https://github.com/Ghenwy/M.A.I.S/discussions); see [SUPPORT.md](SUPPORT.md).
- Looking for a first task? Check [`good first issue`](https://github.com/Ghenwy/M.A.I.S/labels/good%20first%20issue).
- Security issues: report them privately as described in [SECURITY.md](SECURITY.md).

## License

Licensed under the [Apache License 2.0](LICENSE). Keep the [NOTICE](NOTICE) file when you redistribute MAIS+ or build on it.

<br>

---

<br>

<p align="center">
  <strong>Ready to ship faster?</strong>
</p>

<p align="center">
  <a href="https://github.com/Ghenwy/M.A.I.S">
    <img src="https://img.shields.io/badge/GET%20STARTED-CLONE%20NOW-6DBE45?style=for-the-badge&labelColor=0B0B45" alt="Get Started">
  </a>
</p>

<p align="center">
  <sub>Built with Claude Code by <a href="https://github.com/Ghenwy">MAIS+ Team</a></sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-10.3.2-0E76BC?style=flat-square" alt="Version">
  <img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square" alt="License">
</p>
