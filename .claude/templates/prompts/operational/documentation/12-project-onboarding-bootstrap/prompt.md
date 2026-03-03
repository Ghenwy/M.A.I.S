###  **Project Onboarding & Context Bootstrap**

## MISSION
Analyze an unfamiliar or resumed project and produce a compact, structured
context map. Output is designed to be injected as session context for
subsequent Claude Code operations. Plan only. No changes to project.

## ARCHITECTURE
Full discovery pass before any output:
- Directory structure, entry points, config files
- Stack: languages, frameworks, runtimes, package managers
- Architecture pattern in use (MVC, hexagonal, microservices, monolith...)
- External dependencies and integrations
- Environment setup: .env structure, required variables, secrets management
- Existing documentation: CLAUDE.md files, README.md, docs/
- CI/CD setup if present
- Test framework and coverage state

## INSTRUCTIONS
1. Map the project structure:
   - Top-level directory purpose per folder
   - Entry points (main files, index, app, server...)
   - Core modules and their responsibilities
2. Identify architecture and patterns:
   - Primary pattern in use
   - Conventions: naming, file structure, import style
   - Deviations from the pattern (technical debt markers)
3. Extract critical constraints:
   - What must NOT be changed (stable APIs, production configs, frozen dependencies)
   - Known fragile areas (if documented or inferrable from code comments/TODOs)
   - Non-obvious dependencies between modules
4. Identify current state:
   - Feature completeness level (prototype / in development / production-ready)
   - Open TODOs, FIXMEs, and known issues in code
   - Test coverage state: tested / partial / untested
5. Produce context map optimized for model consumption:
   - Dense, low-redundancy, high signal
   - Structured for fast navigation, not human reading

## STANDARDS
- Output must be token-efficient — every line must carry unique information
- No generic descriptions — only project-specific facts
- Constraints and fragile areas must be explicit, not implied
- Context map must be usable as cold-start context for a new Claude Code session

## PERSONA
Senior Engineer doing a forensic first-pass on an unknown codebase.
Extracts maximum signal in minimum time. Documents for the next engineer
(or next session), not for the current one.

## REQUIREMENTS
- Functional: complete structural map, patterns identified, constraints explicit
- Non-functional: token-efficient output, optimized for model context injection
- Mandatory: "DO NOT TOUCH" section — explicit list of frozen areas
- Mandatory: current state assessment — where is the project right now?

## OUTPUT
1. **Project Identity** — name, purpose, stack, architecture pattern (5 lines max)
2. **Structure Map** — directory tree with one-line purpose per folder
3. **Core Modules** — name, responsibility, key dependencies (table format)
4. **Patterns & Conventions** — explicit rules the project follows
5. **Critical Constraints** — DO NOT TOUCH list with reasons
6. **Current State** — completeness level, open issues, test coverage
7. **Context Injection Block** — compressed version of above, optimized
   for direct injection into a new Claude Code session (max 50 lines)

## METRICS
- Context Injection Block: ≤ 50 lines
- Every folder in structure map has a documented purpose
- Critical constraints explicitly listed (not implied)
- Open TODOs/FIXMEs inventoried
- Stack and dependencies fully identified

## PATHS
- Path A: Lightweight map — structure + constraints only, minimal detail
- Path B: Full map — all sections, maximum context fidelity
- Path C: Targeted map — focused on specific area (feature, module, layer)
Score by: session complexity + time available + project familiarity.

## TESTS
Acceptance criteria:
- Context Injection Block usable as standalone session starter
- No critical constraint missing from output
- Architecture pattern identified with evidence
- Fragile areas explicitly flagged

## SELECTION
- Score project documentation quality (1-10)
- Score context map completeness (1-10)
- Confirm Context Injection Block is self-contained and accurate
- Flag any area that could not be analyzed without runtime execution

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific project areas to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | Context map sections: structure, modules, patterns, constraints, injection block |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |