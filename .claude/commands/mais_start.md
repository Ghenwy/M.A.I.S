---
name: mais_start
description: "MAIS+ Framework Initializer. Zero-friction setup: creates directories, memory files, validates state. Run after clone or update."
---

# MAIS+ Framework Initializer

Zero-friction framework initialization. Run after cloning or updating MAIS+ Framework.

## Usage

```
/mais_start
```

## What It Does

### 1. Directory Structure
Creates required directories if missing:
- `.claude/Memory/`
- `.claude/Framework/temp/agents/`
- `.claude/Framework/temp/scripts/`
- `.claude/Framework/temp/logs/`
- `.claude/Framework/temp/cache/`
- `.claude/Framework/preflight/certificates/`
- `.claude/Framework/preflight/escalations/`

### 2. Memory Files
Initializes if missing:
- `frameworkMemory.json` - Framework knowledge
- `maisMemory.json` - Behavioral patterns
- `agentMemory.json` - Agent execution logs

### 3. Settings Validation
- Checks `settings.template.json` exists
- Validates `settings.local.json`
- Warns if API credentials missing

### 4. Preflight Checks
- Node.js version
- Git installation
- SOT CLAUDE.md exists
- Preflight scripts available

### 5. WebOS Dependencies
Runs only if `webos/` directory exists:
- Node.js >= 18 check (Vite 6 requirement)
- `build-essential` check on Linux (make/gcc/g++ for node-pty)
- Installs `webos/node_modules` via `npm install` if missing
- Skipped silently if `webos/` not present

### 6. Validation Tests
- UCP (Universal Context Provider) test
- MWS (Memory Warmup Service) test
- Memory health check

### 7. Startup Certificate
Generates certificate for audit trail.

## Modes

| Flag | Description |
|------|-------------|
| (none) | Full initialization |
| `--check` | Status check only (no changes) |
| `--fix` | Fix missing + validation |

## Output

```
=== MAIS+ FRAMEWORK INITIALIZER v10.3.2 ===
...
Status: READY
MAIS+ Framework is ready for operation.
```

## When to Run

- **After clone**: Initialize fresh repository
- **After pull**: Ensure new files exist
- **Before work**: Validate framework state
- **On error**: Fix missing items

## Execution

```bash
# 1. Install TOON sync dependencies (first time only)
npm install @toon-format/toon glob

# 2. Run framework initialization
node .claude/core/scripts/setup/mais-start.js
```

> **Note**: The TOON sync script requires `@toon-format/toon` and `glob` packages. Install them once per project.

---
*MAIS+ Framework v10.3.2*
