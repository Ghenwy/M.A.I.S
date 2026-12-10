# Smart .claudeignore Generator

MAIS+ Framework v10.3.2 - Token Hygiene Optimization

## Overview

The Smart .claudeignore Generator automatically detects and generates optimal ignore patterns for your MAIS+ project, reducing Claude Code context usage while maintaining project functionality.

## Features

- **Automatic Pattern Detection**: Scans codebase for common patterns (dependencies, build outputs, cache, logs)
- **Framework Detection**: Identifies React, Next.js, Vue, NestJS, Django, and more
- **Confidence Scoring**: Rates patterns 0-1 for reliability (high/medium/low)
- **Safe Operations**: Preview, apply, and append modes with automatic backups
- **MAIS+ Aware**: Special handling for Framework directories and TOON files

## Architecture

### Modules

1. **pattern-analyzer.js** (~350 LOC)
   - `analyze(projectRoot)`: Comprehensive project scan
   - `detectFramework()`: Identifies 10+ frameworks
   - `scanDirectories()`: Finds common patterns up to 3 levels deep
   - `detectMAISPatterns()`: Framework-specific patterns

2. **ignore-generator.js** (~400 LOC)
   - `generate(patterns, options)`: Creates .claudeignore content
   - `apply(content, projectRoot, options)`: Writes to file (preview/apply/append)
   - `generateAndApply()`: One-step generation and application
   - Base patterns: 40+ common patterns always included

3. **confidence-scorer.js** (~350 LOC)
   - `scorePattern(pattern, evidence)`: 0-1 reliability score
   - `scoreAll(patterns, evidenceMap)`: Batch scoring with summary
   - `buildEvidenceMap(patterns, projectRoot)`: Filesystem validation
   - `getPatternsForIgnore()`: Format patterns for .claudeignore

### Confidence Tiers

| Tier | Score | Action | Examples |
|------|-------|--------|----------|
| **High** | 0.8-1.0 | Always include | node_modules/, .claude/Framework/cache/ |
| **Medium** | 0.5-0.8 | Include with comment | dist/, .vscode/, *.log |
| **Low** | 0-0.5 | Optional (--aggressive) | Thumbs.db, *.tmp |

## Usage

### Command Line

```bash
# Preview without writing (default)
node .claude/core/scripts/token-audit/token-audit.js generate-ignore --preview

# Generate and write to file
node .claude/core/scripts/token-audit/token-audit.js generate-ignore --apply

# Append to existing file (never overwrites)
node .claude/core/scripts/token-audit/token-audit.js generate-ignore --apply --append

# Include low-confidence patterns
node .claude/core/scripts/token-audit/token-audit.js generate-ignore --apply --aggressive

# Output in text format
node .claude/core/scripts/token-audit/token-audit.js generate-ignore --preview --output text
```

### Programmatic API

```javascript
const { analyze } = require('./pattern-analyzer');
const { generate, apply } = require('./ignore-generator');
const { scoreAll, buildEvidenceMap } = require('./confidence-scorer');

// Step 1: Analyze project
const analysis = analyze('/path/to/project');
console.log(`Detected: ${analysis.frameworks.join(', ')}`);

// Step 2: Score patterns
const evidenceMap = buildEvidenceMap(analysis.recommended_patterns, '/path/to/project');
const scored = scoreAll(analysis.recommended_patterns, evidenceMap);
console.log(`High confidence: ${scored.summary.high}`);

// Step 3: Generate content
const content = generate(analysis.recommended_patterns, { mode: 'preview' });
console.log(content);

// Step 4: Apply to file
const result = apply(content, '/path/to/project', { mode: 'apply', backup: true });
console.log(`Written: ${result.file_path}`);
```

## Base Patterns

Always included when detected:

### Critical (High Confidence)
- `node_modules/` - Dependencies
- `dist/`, `build/` - Build outputs
- `.next/`, `.nuxt/` - Framework builds
- `.claude/Framework/cache/` - MAIS+ cache
- `.claude/Framework/logs/` - MAIS+ logs
- `.claude/Framework/temp/` - MAIS+ temp
- `*.toon` - TOON format files
- `.env.local`, `.env.*.local` - Local env files
- `*.pem`, `*.key` - Certificates and keys

### High Confidence
- `coverage/` - Test coverage
- `*.log`, `*.log.*` - Log files
- `out/` - Static output
- `.cache/` - Cache directories

### Medium Confidence
- `.vscode/`, `.idea/` - IDE settings
- `.DS_Store`, `Thumbs.db` - OS files
- `test-results/` - Test outputs
- `tmp/`, `temp/` - Temp directories
- `*.sqlite`, `*.db` - Database files

## Framework Detection

Supported frameworks:

- **Frontend**: React, Vue, Next.js, Nuxt, Svelte, Angular
- **Backend**: NestJS, Express, Fastify, Django, Flask, Rails
- **Languages**: Go (go.mod), Rust (Cargo.toml)

## Safety Features

1. **Never Overwrites Without Backup**: Automatic `.backup` file creation
2. **Append Mode**: Preserves existing patterns, adds new ones
3. **Preview Mode**: Show what will be generated without writing
4. **Path Validation**: All paths verified inside project root
5. **Evidence-Based**: Patterns scored by filesystem existence

## Integration with token-audit.js

The generator integrates seamlessly with the existing token-audit.js CLI:

```javascript
// In token-audit.js main() switch:
case 'generate-ignore':
  result = generateIgnore(args);
  break;
```

## Testing

Comprehensive test suite with 300+ LOC:

```bash
node .claude/core/test/runner.js --suite=claudeignore-generator --verbose
```

Test coverage:
- Pattern detection accuracy
- Confidence scoring correctness
- Preview/apply/append modes
- File system validation
- Module size limits (<= 650 LOC)
- CCN limits (<= 15 per function)

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `GEN-ANALYSIS-FAIL` | Pattern analysis failed | Check project structure |
| `GEN-SCORING-FAIL` | Confidence scoring failed | Check filesystem permissions |
| `GEN-APPLY-FAIL` | File write failed | Check write permissions |
| `GEN-BACKUP-FAIL` | Backup creation failed | Check disk space |

## Performance

- **Scan Depth**: 3 levels (configurable)
- **Max Patterns**: ~150 typical project
- **Execution Time**: < 2s for 10K files
- **Memory**: < 50MB for large projects

## Maintenance

- **Pattern Updates**: Add to `FRAMEWORK_PATTERNS` or `DIRECTORY_PATTERNS`
- **Scoring Tuning**: Adjust `WEIGHTS` in confidence-scorer.js
- **Base Patterns**: Update `BASE_PATTERNS` in ignore-generator.js

## License

Apache-2.0 - MAIS+ Framework v10.3.2 (see the LICENSE file at the repository root)

## Author

@owner mais_tech_excell
