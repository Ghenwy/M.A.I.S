# INVENTARIO MAIS+ FRAMEWORK - Configuracion y Build

**Fecha**: 2026-02-16

---

## Archivos de Configuracion

### Root

| Archivo | Proposito |
|---------|-----------|
| package.json | Dependencias (2: glob, @toon-format/toon) |
| .gitignore | Exclusiones git |
| CLAUDE.md | Root instructions |

### package.json

```json
{
  "dependencies": {
    "@toon-format/toon": "^2.1.0",
    "glob": "^13.0.3"
  }
}
```

**Nota**: Zero runtime dependencies. Solo 2 dependencias para scripts auxiliares.

### .gitignore

```
# Local settings with credentials
.claude/settings.local.json

# Memory files (user-specific data, not shared)
.claude/Memory/agentMemory.json
.claude/Memory/agentMemoryLD.json
.claude/Memory/frameworkMemory.json
.claude/Memory/maisMemory.json

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo

# Node modules
node_modules/

# Temporary files
tmp_*
debug_*
*.tmp
*.log

# TOON files (token-optimized JSON, auto-generated)
*.toon
```

---

## Configuracion MCP

### MCPs Requeridos

| MCP | Proposito |
|-----|-----------|
| desktopCommander | Terminal + File ops + Process management |
| playwright | UI testing + Browser automation + Smoke tests |

### Setup

```bash
node .claude/core/scripts/setup/mcp-setup.js --install
```

### Referencia

- `.claude/Framework/docs/MCP-SETUP.md`

---

## Git Configuration

### Branch Actual

- **Branch**: feature/improvements
- **Main**: main
- **Status**: clean (no uncommitted changes)

### Commits Recientes

```
b374c74 docs(backlog): update difficulty-ordered research backlog
1f6a84a docs(backlog): add difficulty-ordered research backlog and session artifacts
59f9668 docs(backlog): expand Task 6 to Claude Code wrapper research
f6a8006 docs(backlog): add WebOS hybrid approach for mini IDE
b47a35e docs(backlog): clarify mini IDE must be LOCAL PC, not web-based
```

### Conventional Commits

El framework usa Conventional Commits:
- `feat`: New features
- `fix`: Bug fixes
- `docs`: Documentation
- `refactor`: Code refactoring
- `chore`: Maintenance

### Hooks

| Hook | Proposito |
|------|-----------|
| commit-msg | Quality gate para mensajes (opcional) |
| pre-push | Validacion antes de push (opcional) |

**Instalacion**:
```bash
node .claude/core/scripts/changelog/install-hook.js
```

---

## Build Configuration

### Scripts (package.json)

No hay scripts de build definidos. El framework es interpretable directamente.

### Ejecucion Directa

```bash
# Todos los scripts son ejecutables directamente
node .claude/core/scripts/changelog/generate.js
node .claude/core/scripts/executor/tui-dashboard.js
node .claude/core/scripts/operativa/memory-bank-writer.js
```

---

## Estructura Templates

```
.claude/core/templates/
|-- agentMemory/
|   +-- agentMemoryTemplate.json
|-- frameworkMemory/
|   +-- frameworkMemoryTemplate.json
|-- maisMemory/
|   +-- maisMemoryTemplate.json
|-- plans/
|-- progress/
|-- specs/
|-- errors/
    +-- errors.md
```

### Error Codes

| Prefijo | Dominio |
|---------|---------|
| ANALYST-* | Analysis errors |
| FIXER-* | Fixer errors |
| PLAN-* | Planning errors |
| EXEC-* | Executor errors |
| PRD-* | PRD generation errors |
| ARCH-* | Architecture errors |
| OPS-* | Operations errors |
| DISPATCH-* | Parallel dispatch errors |
| DR-* | Deep research errors |
| BACK-* | Backend errors |

---

## Settings

### Template

`.claude/settings.template.json` contiene configuracion por defecto.

### Local (No versionado)

`.claude/settings.local.json` para credenciales y configuracion personal.

---

## CleanCode Configuration

### Perfiles Disponibles (26)

| Stack | Archivo |
|-------|---------|
| General | general.yaml |
| TypeScript | typescript.yaml |
| Python | python.yaml |
| Java | java.yaml |
| Go | go.yaml |
| Rust | rust.yaml |
| React | react.yaml |
| Vue | vue.yaml |
| Angular | angular.yaml |
| Astro | astro.yaml |
| Node.js | nodejs.yaml |
| Express | express.yaml |
| FastAPI | fastapi.yaml |
| Flask | flask.yaml |
| Django | django.yaml |
| Spring Boot | springboot.yaml |
| .NET | dotnet.yaml |
| PHP | php.yaml |
| Dart | dart.yaml |
| Flutter | flutter.yaml |
| HTML5 | html5.yaml |
| MCP | mcp.yaml |
| Testing | testing.yaml |
| Styles | styles.yaml |
| JavaScript | javascript.yaml |

### Metricas Limite

| Metrica | Limite | Severidad |
|---------|--------|-----------|
| CCN por funcion | 15 | HIGH |
| LOC por funcion | 125 | HIGH |
| LOC por modulo | 650 | MEDIUM |
| Nesting depth | 5 | HIGH |
| Params por funcion | 5 | MEDIUM |
| Exports por modulo | 15 | MEDIUM |

---

## Scope Matrix Configuration

| Scope | Time (IA) | QA Requirements |
|-------|-----------|-----------------|
| PoC | <2.5h | LINT + BUILD + SMOKE |
| MVP | <5h | + UNIT (critical) |
| MVP+ | <8.3h | + E2E; VISUAL if UI |
| Production | <20h | + MANUAL + LOG + A11Y |
| Enterprise | <50h | Same as Production |

---

*Generado por: mais_master_orchestrator*
