# INVENTARIO MAIS+ FRAMEWORK - Scripts Core

**Fecha**: 2026-02-19

---

## Scripts (72 archivos JS: 61 en scripts/ + 11 en context/)

### changelog/ (5 scripts)

| Script | Proposito | Lineas |
|--------|-----------|--------|
| common.js | Modulo comun (git, parsing, validation) | ~300 |
| generate.js | Generador principal changelog | ~450 |
| commit-quality-gate.js | Validador mensajes commit | ~60 |
| install-hook.js | Instalador/desinstalador hooks | ~80 |
| release-notes.js | Generador release notes | ~180 |

**Features**:
- Zero dependencies (Node.js puro)
- Windows compatible (PowerShell/CMD)
- FIFO automatico (max 1000 lineas)
- Categorizacion automatica (feat, fix, refactor, docs, etc.)
- Velocity metrics (commits/dia)

**Uso**:
```bash
node .claude/core/scripts/changelog/generate.js
node .claude/core/scripts/changelog/generate.js --compact
node .claude/core/scripts/changelog/install-hook.js
```

### operativa/ (5 scripts)

| Script | Proposito |
|--------|-----------|
| memory-bank-writer.js | Session logging a agentMemory.json |
| session-analyzer.js | Analisis sesiones |
| status-line.js | Status line para output |
| auto-memory-save.js | Auto-save memoria |
| contract-evolution-tracker.js | Tracking evolucion contratos |

**Uso memory-bank-writer**:
```bash
node .claude/core/scripts/operativa/memory-bank-writer.js "agent_name" "scope" "status:ok" "refs" "notes"
```

### preflight/ (6 scripts)

| Script | Proposito |
|--------|-----------|
| ucp.js | Universal Context Provider |
| mws.js | Memory Warmup Service |
| memory-check.js | Health check memoria |
| preflight-cert.js | Generacion certificados |
| preflight-escalate.js | Escalacion preflight |
| temp-enforcer.js | Enforcer archivos temporales |

### executor/ (2 scripts)

| Script | Proposito |
|--------|-----------|
| tui-dashboard.js | Dashboard TUI real-time |
| launch-tui.js | Launcher dashboard |

**Uso**:
```bash
# Nueva ventana terminal
node .claude/core/scripts/executor/launch-tui.js

# Modo inline
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/launch-tui.js
```

### setup/ (2 scripts)

| Script | Proposito |
|--------|-----------|
| mais-start.js | Inicializacion framework |
| mcp-setup.js | Setup MCP (desktopCommander, playwright) |

**Uso**:
```bash
node .claude/core/scripts/setup/mais-start.js
node .claude/core/scripts/setup/mcp-setup.js --install
```

### planning/ (2 scripts)

| Script | Proposito |
|--------|-----------|
| complexity-analyzer.js | Analisis complejidad codigo |
| learning-prd-engine.js | Motor PRD con aprendizaje |

### toon/ (2 scripts)

| Script | Proposito |
|--------|-----------|
| toon-manager.js | Gestion formato TOON |
| toon-sync.js | Sincronizacion JSON <-> TOON |

**TOON**: Token-Optimized Object Notation. Ahorra 30-60% tokens por archivo.

### build/ (1 script)

| Script | Proposito |
|--------|-----------|
| agent-indexer.js | Indexacion agentes |

### legion/ (1 script)

| Script | Proposito |
|--------|-----------|
| sync-legion-agents.js | Sincronizacion agentes legion |

### a11y/ (1 script)

| Script | Proposito |
|--------|-----------|
| a11y-quick-checks.js | Chequeos accesibilidad rapidos |

### research/ (1 script)

| Script | Proposito |
|--------|-----------|
| parallel-aggregator.js | Agregacion research paralelo |

---

## CleanCode Profiles (26 YAML)

| Perfil | Dominio |
|--------|---------|
| general.yaml | Reglas generales |
| typescript.yaml | TypeScript ES2022+ |
| javascript.yaml | JavaScript ES2022+ |
| python.yaml | Python 3.10+ |
| java.yaml | Java 17+ |
| go.yaml | Go 1.21+ |
| rust.yaml | Rust 1.70+ |
| react.yaml | React 18+ |
| vue.yaml | Vue 3+ |
| angular.yaml | Angular 17+ |
| astro.yaml | Astro 4+ |
| nodejs.yaml | Node.js 20+ |
| express.yaml | Express 4+ |
| fastapi.yaml | FastAPI 0.100+ |
| flask.yaml | Flask 3+ |
| django.yaml | Django 5+ |
| springboot.yaml | Spring Boot 3+ |
| dotnet.yaml | .NET 8+ |
| php.yaml | PHP 8.2+ |
| dart.yaml | Dart 3+ |
| flutter.yaml | Flutter 3+ |
| html5.yaml | HTML5/CSS3 |
| mcp.yaml | MCP servers |
| testing.yaml | Test frameworks |
| styles.yaml | CSS/SCSS/Tailwind |
| vue.yaml | Vue 3 Composition API |

### Metricas Limite (General)

| Metrica | Limite |
|---------|--------|
| CCN por funcion | 15 |
| LOC por funcion | 125 |
| LOC por modulo | 650 |
| Profundidad nesting | 5 |
| Parametros por funcion | 5 |
| Exports por modulo | 15 |

---

## Assets Graficos

### SVG Iconos (color + mono)

| Categoria | Cantidad |
|-----------|----------|
| Iconos color | 21 |
| Iconos mono | 21 |
| Graficos | 14 |
| Logos | 12 |
| **Total SVG** | **69** |

### Imagenes

| Archivo | Tipo |
|---------|------|
| MAISFRAMEWORKBLANCO.jpeg | Logo |
| MAISFRAMEWORKNEGRO.jpeg | Logo |
| MAISNETWORK.jpeg | Logo |
| MAISNETWORK@.jpeg | Logo |
| Maislogo.jpeg | Logo |
| MAISblanco.jpeg | Logo |
| MAISnegro.jpeg | Logo |

### Videos

| Archivo | Duracion |
|---------|----------|
| MAISblueTech.mp4 | Branding |
| MAISLOGOVIDEO.mp4 | Logo animado |
| MAISLOGOVIDEO2.mp4 | Logo animado |
| MAISWELCOME.mp4 | Welcome |
| MAISvideoParticulasVerdes.mp4 | Particulas |
| MAISVIDEOTEXTO.mp4 | Texto |

---

*Generado por: mais_master_orchestrator*
