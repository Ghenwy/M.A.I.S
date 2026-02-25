# TOON Pattern - Token-Optimized Object Notation

## Purpose

TOON (Token-Optimized Object Notation) is a compressed markdown format for JSON files that provides 30-60% token savings while maintaining readability.

## Reading Rules

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - All JSON artifacts in .claude/Framework/commands/
  - Analysis reports, plans, executor progress, memory files
```

## Pattern Explanation

- **Priority**: `.toon` > `.json` (if `.toon` exists AND is newer)
- **Fallback**: Use `.json` when `.toon` missing or outdated
- **Auto-generated**: `.toon` files created via compression scripts
- **Cache-friendly**: Fresh `.toon` indicates recent updates

## Usage Note

Reference this file instead of duplicating TOON logic across commands. All commands using TOON should point to this template.

## Implementation

TOON compression/decompression handled by:
- `.claude/core/scripts/shared/toon-helper.js`
- Compression: `toonWrite()` → reduces token usage by ~30-60%
- Decompression: `toonRead()` → restores original JSON structure
