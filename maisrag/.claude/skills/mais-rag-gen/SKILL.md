---
name: mais-rag-gen
description: "Generates a hierarchical YAML RAG index from source code directories. Dispatches mais_rag_analyst agents (up to 7 parallel) to produce summaries and metadata, builds the YAML hierarchy bottom-up (L2->L0), dispatches mais_rag_verifier agents to confirm filesystem validity, writes the YAML files, and registers the RAG in settings.local.json. Supports --dry-run (Phase 0 only, no writes) and --add-domain (incremental domain append)."
---

# mais-rag-gen

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | source paths (auto-detected or user-supplied), RAG name, output path, flags |
| **Outputs** | YAML hierarchy at output path, registry entry in settings.local.json, _changelog.yaml |
| **Error Codes** | RAG-GEN-001..005 (see below) |

### Input Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `--name` | string | no | RAG name (default: project dir name) |
| `--output` | string | no | Output root path (default: `MaisRag_<name>/`) |
| `--source` | string[] | no | Source paths to index (default: auto-detect via zero-config) |
| `--dry-run` | flag | no | Execute Phase 0 only; return projected structure, zero writes |
| `--add-domain` | string | no | Add a single domain to an existing RAG (incremental) |
| `--autopilot` | flag | no | Skip all confirmation prompts |

### Output Artifacts

| Artifact | Location | Description |
|----------|----------|-------------|
| Root index | `<output>/_index.yaml` | Level-0 YAML federating all domains |
| Domain index | `<output>/<domain>/_index.yaml` | Level-2 YAML with per-file entries |
| Changelog | `<output>/_changelog.yaml` | Timestamped event log |
| Registry entry | `settings.local.json` -> `mais_rag.registrations[]` | Name, path, index, active |

### Error Codes

| Code | Trigger | Recovery |
|------|---------|---------|
| `RAG-GEN-001` | No source paths found and zero-config returns empty | Supply --source explicitly |
| `RAG-GEN-002` | mais_rag_analyst escalates ANALYST_FILE_NOT_FOUND for >50% of files | Verify source paths exist |
| `RAG-GEN-003` | Summary Quality Gate: all summaries rejected (<8 words or == filename) | Analyst produced weak output; retry or check source |
| `RAG-GEN-004` | mais_rag_verifier reports VERIFIER_MASS_ORPHAN (>30% ORPHAN) | Source directory changed between Phase 1 and Phase 3 |
| `RAG-GEN-005` | Registry write fails (settings.local.json unwritable) | Check file permissions |

---

## Phases

### F0: Survey

Determine source paths to index.

- If `--source` provided: use as-is after validating paths exist.
- Otherwise: invoke `zero-config.js` to auto-detect directories with >3 code files.
- If `--dry-run`: stop here, return projected domain list without writing anything.
- If `--add-domain`: verify new domain does not overlap existing RAG source paths.

Output: `{ sourcePaths: string[] }`

### F1: Analyze (mais_rag_analyst)

Dispatch `mais_rag_analyst` agents to read source files and produce structured analysis.

- Max 7 agents in parallel. Agents 8+ launch with 15s sequential offset.
- Each agent receives: assigned domain path + file list from F0.
- Agent output per file: `{ path, startLine, endLine, summary, importance, sections, see_also }`.
- **Summary Quality Gate**: reject entries where `summary.split(' ').length < 8` or `summary === path.basename(file)`.
- Rejected entries are logged and excluded from Phase 2.

Output: `AnalystResult[]` per domain.

### F2: Build YAML

Assemble YAML structure bottom-up from analyst results.

- **Level-2**: one `_index.yaml` per domain. `ChildRefL2[]` entries from analyst file results.
  - `sections` field mapped as `SectionRef[]` with name + lines stub + summary.
- **Level-0**: root `_index.yaml` federating all domains as `DomainRef[]`.
  - Each `DomainRef`: name, path, index (relative), source_path, summary (domain-level), last_verified.

Output: `{ l0: Level0, domainYamls: Map<domainName, Level2> }`

### F3: Verify (mais_rag_verifier)

Dispatch `mais_rag_verifier` agents to confirm filesystem validity of all generated entries.

- Max 4 agents in parallel. Each agent verifies a batch of entries.
- Agent checks per entry: file existence, lines.end <= actual file line count, sections present.
- Entries with `status: ORPHAN` are dropped from the final YAML.
- Entries with `status: LINE_DRIFT` have lines.end adjusted to actual file count.

Output: Filtered/adjusted `Level2` per domain.

### F4: Write + Register

Persist the YAML hierarchy and register the RAG.

1. `mkdir -p <output>/<domain>/` for each domain.
2. Write each domain `_index.yaml` via `YamlWriterPort.writeAndValidate(path, data, 2)`.
3. Write root `_index.yaml` via `YamlWriterPort.writeAndValidate(path, data, 0)`.
4. Write `_changelog.yaml` (plain YAML, not schema-validated) with generation event.
5. Register via `RegistryPort.register({ name, path: ragRoot, index: rootIndexPath, active: true })`.

Output: `{ ragRoot, registryEntry }` or error code.

---

## Dry-Run Mode

When `--dry-run` is set:
- Executes F0 only.
- Returns projected structure: `{ domains: [{name, sourcePath, estimatedFiles}] }`.
- Zero filesystem writes. No analyst dispatch. No registry modification.

## Add-Domain Mode

When `--add-domain <domainPath>` is set:
- Validates new domain does not overlap any existing `source_path` in the registry entry.
- Executes F1-F4 for the new domain only.
- Updates root `_index.yaml` with the new `DomainRef` entry.
- Writes cascade: domain `_index.yaml` + updated root `_index.yaml` + appends to `_changelog.yaml`.

---

## PRINCIPIO RECTOR

Agents own ALL content and comprehension decisions.
Scripts do ONLY mechanical I/O (read, write, list, parse).
No summary, importance, or section is ever generated by a script.

---
*MaisRag v0.1.0 | mais-rag-gen | Sprint 3*
