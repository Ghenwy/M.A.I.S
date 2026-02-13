<p align="center">
  <a href="https://github.com/Ghenwy/M.A.I.S">
    <img src=".claude/core/assetsGraficos/imagenes/logos/maisplus_framework_light.svg" alt="MAIS+ Framework" width="400">
  </a>
</p>

<p align="center">
  <strong>Enterprise Autonomous Software Development Framework</strong>
</p>

<p align="center">
  <em>IA-first, deterministic, evidence-driven development for Claude Code</em>
</p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-features">Features</a> •
  <a href="#-skills">Skills</a> •
  <a href="#-agents">Agents</a> •
  <a href="#-architecture">Architecture</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-9.9.1-6DBE45?style=flat-square" alt="Version">
  <img src="https://img.shields.io/badge/claude-4.5%20%7C%204.6-0E76BC?style=flat-square" alt="Claude">
  <img src="https://img.shields.io/badge/node-%3E%3D18-0B0B45?style=flat-square" alt="Node">
  <img src="https://img.shields.io/badge/platform-windows%20%7C%20macos%20%7C%20linux-lightgrey?style=flat-square" alt="Platform">
  <img src="https://img.shields.io/badge/license-PROPRIETARY-red?style=flat-square" alt="License">
</p>

---

## Why MAIS+?

> **Stop writing boilerplate. Start shipping features.**

MAIS+ Framework transforms Claude Code into an autonomous development partner with:

- **22 Domain Skills** - Specialized capabilities for frontend, backend, architecture, and operations
- **5 Specialist Agents** - Structured F0-F8 protocols for complex multi-phase tasks
- **Three-Tier Memory** - Persistent context across sessions (agent, framework, behavioral)
- **Quality Gates** - Built-in validation with scope matrix (PoC to Enterprise)
- **Zero Dependencies** - Pure Node.js/Python, no external runtime requirements

---

## Quick Start

### Prerequisites

```bash
# Required
Claude Code CLI (claude.ai/code)
Node.js >= 18
Git

# Optional (for Python skills)
Python >= 3.10
```

### Installation

```bash
# Clone the framework
git clone https://github.com/Ghenwy/M.A.I.S.git
cd M.A.I.S

# Verify installation
claude --version
node --version
```

### First Steps

1. **Open Claude Code** in the project directory
2. **Skills auto-load** from `.claude/skills/`
3. **Invoke a skill**: `/mais-backend-mastery` or `/senior-architect`
4. **Or spawn an agent** for complex tasks

```markdown
# Example: Generate a changelog
/changelog

# Example: Deep research on a topic
/mais-deepresearch topic="React 19 features comparison"
```

---

## Features

<table>
<tr>
<td width="50%">

### Skills System

22 domain-specific capabilities invoked via `/skill-name`:

- **Frontend**: `mais-frontend-design-patterns`, `mais-tailwind-complete`, `mais-shadcn-compact`, `mais-astro`
- **Backend**: `mais-backend-mastery`, `mais-java`, `mais-python`, `mais-typescript`, `mais-js`
- **Architecture**: `senior-architect`, `senior-frontend`, `senior-backend`
- **Ops**: `mais-ops-reliability`, `mais-playwright`
- **Research**: `mais-deepresearch`, `mais-deepresearchmicro`
- **Design**: `mais-design-system-intelligence`, `mais-frontend-slides`
- **Planning**: `mais-brainstorming`, `mais-game-changing-features`

</td>
<td width="50%">

### Agent System

Specialized agents with **F0-F8 protocol**:

| Phase | Purpose |
|-------|---------|
| F0 | Precondition validation |
| F1 | Stack & locale discovery |
| F2-F6 | Domain-specific analysis |
| F7 | Decision gate |
| F8 | Fix plan & regression |

**Available Agents**:
- `maisui_ux_visual` - UI/UX + Design System + A11y
- `mais_back_api_platform` - Backend + API + DB + Feature Flags
- `mais_frontend_ui_platform` - Architecture + Design System + Performance
- `mais_ops_guardian` - SRE + Observability + Docs

</td>
</tr>
</table>

---

## Skills

### Frontend & UI

| Skill | Purpose |
|-------|---------|
| `mais-frontend-design-patterns` | React/Next.js patterns, hooks, state management |
| `mais-tailwind-complete` | Tailwind v4 migration, tokens, optimization |
| `mais-shadcn-compact` | shadcn/ui integration with MAIS+ brand |
| `mais-astro` | Astro framework for content-driven sites |
| `mais-frontend-slides` | HTML presentations with MAIS+ branding |

### Backend & Languages

| Skill | Purpose |
|-------|---------|
| `mais-backend-mastery` | Scalable systems, security, databases, CI/CD |
| `mais-typescript` | Advanced types, generics, utility types |
| `mais-python` | Style, type hints, ruff/mypy standards |
| `mais-java` | Spring Boot 3.x, WebFlux, JPA, Security |
| `mais-js` | Node.js patterns, ES6+, async patterns |

### Architecture & Ops

| Skill | Purpose |
|-------|---------|
| `senior-architect` | Architecture assessment, debt, ADRs |
| `senior-frontend` | Production frontend review, a11y, performance |
| `senior-backend` | Performance, security, contract validation |
| `mais-ops-reliability` | SRE, SLOs, incident response, observability |
| `mais-playwright` | E2E tests, browser automation, screenshots |

### Research & Planning

| Skill | Purpose |
|-------|---------|
| `mais-deepresearch` | Deep web research with citations |
| `mais-deepresearchmicro` | Quick facts and current data |
| `mais-brainstorming` | Structured ideas with actionable bullets |
| `mais-game-changing-features` | 10x product opportunities |

---

## Agents

### `maisui_ux_visual`

**F0-F8 Protocol**: UI/UX design, Design System validation, WCAG 2.1 AA accessibility audits, i18n/L10n preparation.

**Outputs**:
- `ui-contract.yaml` - UI specifications
- `design-system.yaml` - Component tokens
- `a11y-report.yaml` - Accessibility findings
- `i18n-readiness.yaml` - Localization status

### `mais_back_api_platform`

**Holistic Backend**: Implementation + Contracts + DB Migrations + Feature Flags.

**Use for**: API releases, schema changes, feature rollouts, data migrations.

### `mais_frontend_ui_platform`

**Holistic Frontend**: Architecture + Design System + Tokens + A11y + Performance.

**Use for**: UI implementations, design system migrations, bundle analysis.

### `mais_ops_guardian`

**Holistic Ops**: SRE + Observability + Documentation + API Contract Integrity.

**Use for**: Critical releases, service audits, complex handoffs.

---

## Architecture

```
.claude/
├── agents/              # Specialist agents with F0-F8 protocols
├── commands/            # Command definitions
├── core/
│   ├── brandBook/       # MAIS+ design system tokens
│   ├── cleanCode/       # Language-specific standards (26 YAML)
│   ├── scopeMatrix/     # Project scope levels (PoC to Enterprise)
│   ├── scripts/         # Automation (changelog, setup)
│   └── templates/       # Memory templates
├── Framework/           # Runtime outputs
│   ├── agents/          # Agent execution reports
│   ├── cache/           # Cached data
│   └── research/        # Research artifacts
├── Memory/              # Three-tier memory system
│   ├── agentMemory.json     # Execution logs
│   ├── frameworkMemory.json # Knowledge base
│   └── maisMemory.json      # Behavioral patterns
├── rules/               # Base rules (rules.md)
├── skills/              # 22 domain-specific skills
└── CLAUDE.md            # Source of Truth
```

### Memory Priority

1. `.claude/CLAUDE.md` - Primary SOT
2. `.claude/rules/rules.md` - Base rules
3. `.claude/Memory/*.json` - Context (same level as rules)

---

## Scope Matrix

| Scope | Human Time | IA Time | QA Required |
|-------|------------|---------|-------------|
| PoC | <24h | <2.5h | LINT + BUILD + SMOKE |
| MVP | <80h | <5h | + UNIT in critical |
| MVP+ | <168h | <8.3h | + E2E; VISUAL if UI |
| Production | <360h | <20h | + MANUAL + LOG + A11Y |
| Enterprise | <720h | <50h | Same as Production |

**Quality Gates**: All `SUCCESS_CRITERIA` must be validated before COMPLETED. No bypass flags.

---

## Design System

### Product UI Palette

| Token | Hex | Role |
|-------|-----|------|
| `mais-navy` | `#0B0B45` | Dark background, danger |
| `mais-blue` | `#1E90FF` | Primary actions, links |
| `mais-cyan` | `#00BFFF` | Info, highlights |
| `mais-green` | `#32CD32` | Success, positive |
| `mais-lime` | `#7FFF00` | Warnings, accents |

### Marketing Palette

| Token | Hex | Role |
|-------|-----|------|
| `primary-500` | `#6DBE45` | Main brand green |
| `secondary-500` | `#0E76BC` | Main brand blue |

---

## Roadmap

<details>
<summary>View Roadmap</summary>

### v10.0.0 (Next)

- [ ] Visual dashboard for agent monitoring
- [ ] Multi-project workspace support
- [ ] Plugin system for custom skills
- [ ] Cloud sync for memory

### v9.9.x (Current)

- [x] JavaScript changelog skill
- [x] Spanish date format
- [x] Unified agent protocols
- [x] Memory three-tier system

### v9.8.x

- [x] 22 domain skills
- [x] F0-F8 agent protocol
- [x] BrandBook integration

</details>

---

## Contributing

This is a **proprietary framework**. Contributions are welcome but subject to license terms.

1. Fork the repository
2. Create a feature branch (`feat/your-feature`)
3. Follow Conventional Commits (`feat(scope): description`)
4. Ensure quality gates pass
5. Submit a pull request

---

## License

**PROPRIETARY** - See [LICENSE](LICENSE) for details.

MAIS+ Framework is proprietary software. All rights reserved.

---

<p align="center">
  <a href="https://github.com/Ghenwy/M.A.I.S">
    <img src=".claude/core/assetsGraficos/imagenes/svg/graficos/isotipo.svg" alt="MAIS+" width="60">
  </a>
</p>

<p align="center">
  <sub>Built with Claude Code by MAIS+ Team</sub>
</p>
