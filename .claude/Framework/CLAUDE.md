# FRAMEWORK - MAIS+ Framework v10.3.2

Runtime outputs and generated artifacts. NOT for source files.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | THIS FILE |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Directory Structure

```
.claude/Framework/
|-- agents/              # Agent execution outputs (mais_cto/reports/)
|-- cache/               # Cascade cache, versioning
|-- certifications/      # Completion certificates (CERT-*.json)
|-- checkpoints/         # Execution state checkpoints
|-- commands/            # Command artifacts (executor logs, PRDs, plans)
|-- config/              # Framework configuration artifacts
|-- data/                # Data artifacts (analysis, exports)
|-- docs/
|   |-- AUDIT-REPORT*.md # Audit reports
|   |-- BACKLOG-RESEARCH.md
|   `-- MCP-SETUP.md     # MCP configuration guide
|-- DocContratos/        # Contract documentation
|-- Documentacion/       # Technical documentation artifacts
|-- evidence/            # Audit and verification evidence
|-- inventario/          # Framework inventory (00-99 series)
|-- logs/                # Execution logs
|-- metrics/             # Performance and quality metrics
|-- monitoring/          # Monitoring data and dashboards
|-- preflight/           # Certificates, escalations
|-- projects/            # Project tracking
|-- reports/             # Generated reports
|-- research/            # Research artifacts
|-- temp/                # Temporary files (CANONICAL)
`-- README.md
```

---

## Key Artifacts

### Inventario (Framework Inventory)
| File | Content |
|------|---------|
| `inventario/00-resumen-ejecutivo.md` | Executive summary (1,443 files, 66K+ lines) |
| `inventario/02-agentes-comandos.md` | Agents/Commands breakdown |
| `inventario/09-metrics-total.md` | Complete metrics |

---

## Temp Directory Rules

**CANONICAL**: `.claude/Framework/temp/` (agents/ | scripts/ | logs/ | cache/)

- ALL temp files go here
- NEVER in project root
- Max 100MB per file

---

## Important Files

| File | Purpose |
|------|---------|
| docs/MCP-SETUP.md | MCP config guide |
| inventario/00-resumen-ejecutivo.md | Framework metrics |
| preflight/certificates/CERT-*.json | Completion certs |
| agents/[AGENT]/reports/ | Agent execution reports (per-agent) |

**Output Styles**: `.claude/output-styles/` (e.g., `mais-montse.md`)

---

## Subproject CLAUDE.md Files

| File | Scope |
|------|-------|
| `webos/CLAUDE.md` | WebOS root: boot, architecture, backend plugins, services |
| `webos/src/apps/mais-dashboard/CLAUDE.md` | 8-tab dashboard: lazy loading, tokens, test strategy |
| `webos/src/apps/maistack/CLAUDE.md` | MaiStack AI IDE: providers, sessions, CSRF, IPC |

---
*MAIS+ Framework v10.3.2 | Framework Runtime*
