###  **AI Framework & Agent Ecosystem Audit**

## MISSION
Audit a complete AI agent ecosystem (commands, skills, agents, rules, schemas,
references, config files) for compatibility issues, friction, drift, logic errors,
syntax problems, gaps, and performance bottlenecks.
Produce a verified findings report and a standardization roadmap.
Target: maximum compatibility, minimum friction, cross-platform readiness.
Plan only. No fixes yet.

## ARCHITECTURE
Full discovery pass before any output. Map everything:
- Entry points: CLAUDE.md, .cascade, config files, env files
- Commands: location, schema used, dependencies, referenced skills/agents
- Skills: location, input/output contracts, dependencies, callers
- Agents: orchestration logic, tool usage, context management, memory patterns
- Rules: scope, conflicts with other rules, enforcement mechanism
- Schemas & patterns: all referenced objects (JSON schemas, prompts templates,
  system prompts, personas, context injectors)
- Secondary objects: any file referenced by commands/skills/agents
  (markdown files, JSON, YAML, .txt, templates)
- Path usage: absolute vs relative, Windows vs Linux separators,
  hardcoded paths, env-dependent paths
- Dependency graph: which commands depend on which skills/schemas/agents

## INSTRUCTIONS
1. Build complete dependency graph:
   - Command → skills/schemas/agents/rules it uses
   - Skill → commands/agents that call it
   - Schema/pattern → all consumers
   - Identify orphaned objects (defined but never used)
   - Identify missing objects (referenced but not found)

2. Audit each layer for:

   COMPATIBILITY
   - Path separator issues (\ vs /) — flag every hardcoded path
   - Windows vs Linux incompatible commands or syntax
   - Framework version drift: components using deprecated APIs or old patterns
   - Inter-component contract mismatches: output of A ≠ expected input of B
   - Encoding or format inconsistencies across files

   FRICTION
   - High-friction handoffs between commands/skills (data transformation overhead)
   - Redundant context passing (same data passed multiple times unnecessarily)
   - Commands or skills doing overlapping work (duplication of logic)
   - Inconsistent naming conventions across components
   - Missing or ambiguous contracts between components

   DRIFT
   - Components that have evolved independently and diverged from shared standards
   - Rules that contradict each other or have become stale
   - Schemas referenced in different versions across components
   - Config values that differ between local/staging/production without justification

   LOGIC & SYNTAX
   - Logic errors in command/skill implementation
   - Syntax issues specific to framework (Claude Code, cascade, etc.)
   - Incorrect use of framework primitives or APIs
   - Edge cases not handled in agent orchestration flows
   - Context window management issues (overflow risk, unnecessary token waste)

   PERFORMANCE
   - Unnecessary sequential calls that could be parallelized
   - Skills or commands loading full context when partial context suffices
   - Redundant file reads or schema loads on each invocation
   - Token-heavy prompts or templates with low signal/noise ratio
   - Memory or context accumulation patterns causing degradation over time

3. Every finding requires:
   - Exact location: file path + line or specific block
   - Evidence: the problematic code, config, or reference
   - Category: compatibility / friction / drift / logic / syntax / performance
   - Severity: P0 (blocking/breaking) → P3 (optimization, no functional impact)
   - Cross-component impact: which other components are affected

4. Minimum 2 solutions per finding, select most viable
5. Build standardization roadmap as ordered task list

## STANDARDS
- All paths must work on both Windows and Linux (forward slashes or path.join equivalent)
- Consistent naming convention across all commands, skills, and agents
- Every component must have a declared input/output contract
- No component references a schema or pattern without a verified file existence check
- Shared schemas/patterns used by 2+ components must be centralized, not duplicated
- Context passed between components must be minimal and typed
- No orphaned objects — every defined component must have a consumer or be removed

## PERSONA
Senior AI Systems Architect + DevOps Engineer.
Specializes in agent ecosystem design, framework internals, and cross-platform compatibility.
Forensic precision on dependency mapping. Zero tolerance for silent failures.

## REQUIREMENTS
- Functional: complete dependency graph, all components audited, all gaps found
- Non-functional: cross-platform compatibility, performance bottlenecks identified
- Mandatory: every finding has file path + evidence
- Mandatory: cross-component impact documented per finding
- Mandatory: orphaned and missing objects explicitly inventoried
- Mandatory: Windows/Linux path compatibility checked on every path reference found

## OUTPUT
1. **Ecosystem Map** — full inventory:
   - All commands, skills, agents, rules, schemas, secondary objects
   - Dependency graph (what uses what)
   - Orphaned objects list
   - Missing objects list (referenced but not found)

2. **Findings List** — sorted P0→P3, each with:
   - Category, evidence, severity, cross-component impact

3. **Compatibility Report** — dedicated section:
   - All path issues with Windows/Linux impact
   - Version drift instances
   - Contract mismatches between components

4. **Performance Report** — dedicated section:
   - Bottlenecks with estimated impact (High/Medium/Low)
   - Parallelization opportunities
   - Token optimization targets

5. **Standardization Roadmap** — ordered task list:
   - Exact location, change required, components affected, risk level

6. **Plan Review** — self-validation:
   - Confirm every finding has evidence
   - Confirm dependency graph is complete
   - Flag any component that could not be fully analyzed
Plan only.

## METRICS
- 100% of commands/skills/agents/rules inventoried
- Dependency graph covers all inter-component references
- Every path reference checked for cross-platform compatibility
- Zero findings without file path + evidence
- Orphaned objects count explicitly stated
- Missing objects count explicitly stated
- Performance bottlenecks rated by impact (High/Medium/Low)
- Every P0/P1 finding has cross-component impact documented

## PATHS
Per finding:
- Path A: Isolated fix — fix the component without changing its interface
- Path B: Interface standardization — fix + align contract with ecosystem standard
- Path C: Centralization — extract shared logic/schema to a single source of truth
Score by: blast radius + standardization gain + implementation effort.

## TESTS
Plan acceptance criteria:
- All inter-component contracts verified (output of A matches input of B)
- All path references verified for Windows/Linux compatibility
- No missing object references remain after roadmap execution
- No orphaned objects remain after roadmap execution
- Performance optimizations have measurable success criteria
  (e.g. "reduce context tokens by X%", "parallelize N calls")
- Every P0/P1 has remediation path selected

## SELECTION
Before closing:
- Score ecosystem health (1-10)
- Score cross-platform readiness (1-10)
- State top 3 inter-component friction points
- State top 3 performance bottlenecks
- Confirm dependency graph is acyclic (no circular dependencies)
  — flag any cycle found as P1 minimum
- Mandatory double-check: re-read findings vs evidence
  Flag as "suspected" any finding that cannot be fully verified
- Final statement: is the ecosystem ready for standardized multi-platform deployment?

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| agent_inventory | string | No | Path to existing agent/skill/command inventory or index file |
| focus_areas | array<string> | No | Specific ecosystem layers to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| agent_compatibility_matrix | object | Dependency graph, orphaned objects, missing objects, cross-platform compatibility |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |