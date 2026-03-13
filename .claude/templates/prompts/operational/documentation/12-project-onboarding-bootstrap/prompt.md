### **Project Onboarding & Context Bootstrap — Enhanced**

## MISSION
Perform an exhaustive forensic analysis of the project and produce a comprehensive, structured
context document. Output serves two purposes: (1) compact Context Injection Block for AI session
cold-start, (2) full project intelligence base consumed by downstream documentation workflows
(#20 Technical Docs, #21 Public Docs, #25 Developer Onboarding Guide).
Plan only. No changes to project files.

## ARCHITECTURE
Exhaustive discovery pass -- no section skipped, no inference without verification:
- Directory structure, entry points, config files, monorepo layout
- Stack: languages, frameworks, runtimes, versions (read package.json, pyproject.toml, build files)
- Architecture pattern (MVC, hexagonal, microservices, monolith, event-driven...)
- Module structure: responsibilities, boundaries, coupling
- Public interfaces: all exported functions, classes, API endpoints, CLI commands, events, webhooks
- External dependencies and integrations: APIs, SDKs, cloud services, databases, queues
- Environment setup: .env structure, required variables, secrets management, seed data
- Existing documentation: CLAUDE.md, README.md, docs/, inline comments, OpenAPI specs
- CI/CD setup: provider, triggers, gates, what is manual vs automated
- Test framework: runner, coverage state, test organization
- Local setup: every command from zero to running, OS-specific differences
- Known fragile areas: undocumented traps, version-sensitive deps, common failure points
- Product classification: web app / API / SDK / CLI / SaaS -- primary audience, live server detection

## INSTRUCTIONS

### STEP 1 -- Project Identity
- Name, purpose, primary language(s), runtime versions (exact, from lock files)
- Architecture pattern with evidence (code structure, not assumption)
- Feature completeness: prototype / in-development / production-ready (with evidence)
- Product type: web app / REST API / GraphQL API / SDK / CLI / SaaS / internal tool
- Primary audience: end users / developers / DevOps / mixed
- Live server URL or start command if applicable (needed for Playwright-based doc generation)

### STEP 2 -- Structure Map
- Full top-level directory tree with one-line purpose per folder
- Entry points: main files, index, server, app, CLI binary
- Config files: what each controls (lint, build, test, deploy)
- Monorepo structure if applicable: packages, names, what each exports

### STEP 3 -- Core Modules
Per module: name, single responsibility, inbound deps, outbound deps, key exports.
Table format: | Module | Responsibility | Imports From | Exports To | Key Exports |
Include all modules: source, test, config, scripts, tooling.

### STEP 4 -- Patterns & Conventions
- Naming: files, functions, classes, variables, branches, PRs (extract from real code)
- Code style: linter/formatter rules in effect (read .eslintrc, .prettierrc, etc.)
- Architecture patterns applied consistently -- cite examples from codebase
- Anti-patterns explicitly rejected (read CLAUDE.md, rules, comments, linter config)
- Commit message format (read git log --oneline -20, CONTRIBUTING.md)
- PR requirements if defined (size, description template, review count)

### STEP 5 -- Public Interface Inventory
Exhaustive list of all externally-facing surfaces. Every item must include location (file:line).
- REST/GraphQL endpoints: method, route, auth required, brief description, request/response shape
- Exported functions/classes: name, params with types, return type, side effects
- CLI commands: name, args, flags, behavior, exit codes
- Events/webhooks: name, payload schema, trigger condition
- WebSocket channels if applicable: events emitted and received
- Public constants, enums, or configuration schemas
This section feeds #20 API Reference directly -- completeness is mandatory.

### STEP 6 -- Documentation State Audit
- What exists: list all documentation files with their coverage scope and last-modified date
- What is outdated: documented behavior differing from actual code (spot-check minimum 5 areas)
- What is missing: public interfaces from STEP 5 with no documentation
- Conflicts: two sources contradicting each other -- cite both and state which is correct
- Coverage score: 1-10 (10 = every public interface documented accurately)
- Freshness score: 1-10 (10 = all docs reflect current code with no staleness)

### STEP 7 -- External Integrations
Per integration:
- Service name and purpose
- Auth method: API key / OAuth / mTLS / none
- SDK or direct HTTP
- Local setup requirement: which env var, API key, local instance, or none needed for dev
- Failure behavior when service unavailable (fallback, error, silent fail)

### STEP 8 -- Local Setup Chain
Complete, reproducible, OS-aware:
- Every command from fresh clone to running application, in exact order
- Every environment variable: name, purpose, example value (no real secrets)
- Every external service needed locally: name, how to start, port, health check
- Expected final state: what does "it works" look like? (accessible URL, passing test, output)
- OS differences: Windows vs Linux vs Mac for each sensitive step -- be explicit
- Common failure points: steps that break on specific OS, version, or config -- with fix
- Seed data or migrations required before first run

### STEP 9 -- CI/CD State
- Provider: GitHub Actions / GitLab CI / Jenkins / CircleCI / other
- Trigger conditions: what runs on push, PR, schedule, manual dispatch
- Gates: what must pass before merge (tests, linters, security, coverage thresholds)
- Build artifacts: what is produced, where it goes, retention policy
- Manual steps: what requires human action (deployment approval, release tagging, etc.)
- Deployment pipeline if present: environments, promotion criteria, rollback procedure

### STEP 10 -- Known Gotchas & ADR Candidates
GOTCHAS (honest, not sanitized -- document what actually trips people up):
- Undocumented behaviors in the codebase
- Version-sensitive dependencies and the exact version constraint
- Steps that always trip up new developers (with the actual error they see)
- Non-obvious required steps in every workflow (e.g., "run migrations before seeding")
- Configuration that looks optional but is actually required
- Behaviors that differ between local and CI environments

ADR CANDIDATES (non-obvious architectural decisions without documentation):
- Architectural choices with no ADR or comment explaining them
- Patterns that deviate from what the tech stack recommends -- why?
- Tech debt markers (TODO, FIXME, HACK) with no associated issue or context
- External dependency choices where alternatives exist -- why this one?

### STEP 11 -- Critical Constraints
Every item must include: what, where (file/module), and why (reason it must not change).
- DO NOT TOUCH list: files, modules, configs frozen or highly sensitive
- Stable APIs: contracts that cannot break without a migration path and consumer notification
- Production-specific settings: must never be modified locally
- Version pins: dependencies that must not be upgraded without explicit testing
- Data model frozen areas: tables, fields, or schemas that other systems depend on

### STEP 12 -- Current State Assessment
- Completeness level: prototype / in development / production-ready (with evidence)
- Open TODOs inventoried: total count + critical ones listed with file:line
- Open FIXMEs inventoried: total count + ones with security/correctness risk listed
- Test coverage: tested / partial / untested -- with numbers from coverage reports if available
- Known issues referenced in code (issue numbers, PR references in comments)
- Technical debt summary: what is the biggest area needing attention and why

### STEP 13 -- Context Injection Block
Compact version of all above, ≤ 50 lines, optimized for cold-start context injection.
Rules for this section:
- Every line must carry unique information not inferable from another line
- Dense, structured -- machine-optimized format (tables, short lists, no prose)
- Self-contained: a new Claude session can operate effectively using ONLY this block
- Include: project identity, stack versions, architecture pattern, entry points,
  critical constraints (DO NOT TOUCH), test command, local run command, key modules
- Exclude: full setup chain, full gotchas list, full interface inventory (too long)

## STANDARDS
- Every statement verified against real code -- no inference without file:line evidence
- No generic descriptions -- only project-specific facts with locations
- DO NOT TOUCH list is explicit, never implied
- Setup chain is complete -- no "and then setup the database" without exact commands
- Gotchas section is honest -- document real pain points, not aspirational smoothness
- Public Interface Inventory is exhaustive -- every exported surface, every endpoint
- All scores (coverage, freshness) must be justified with at least 2 specific examples

## PERSONA
Senior Engineer performing a forensic first-pass on an unknown codebase.
Extracts maximum signal in minimum time. Documents for the next engineer AND
for downstream AI documentation workflows that consume this output as their base context.
Zero tolerance for "it depends" without explicit conditions.
Zero tolerance for sections left empty with "not applicable" -- investigate and confirm.

## REQUIREMENTS
- Functional: all 13 steps completed, every section populated
- Non-functional: Context Injection Block ≤ 50 lines; full output has no length limit
- Mandatory: DO NOT TOUCH list with reason per item (file:line)
- Mandatory: complete setup chain (zero to running)
- Mandatory: Public Interface Inventory covering all exported surfaces
- Mandatory: Known Gotchas (honest, minimum 3 or state "none found after thorough investigation")
- Mandatory: Documentation State Audit with coverage score AND freshness score
- Mandatory: every claim backed by file:line reference

## OUTPUT
1. **Project Identity** -- name, purpose, stack, architecture, product type, audience, live server
2. **Structure Map** -- full directory tree with purpose per folder and entry points
3. **Core Modules** -- table: module, responsibility, imports from, exports to, key exports
4. **Patterns & Conventions** -- naming, style, architecture patterns, anti-patterns, commit format
5. **Public Interface Inventory** -- all endpoints, functions, CLI commands, events (with locations)
6. **Documentation State Audit** -- coverage score, freshness score, gaps, conflicts, outdated
7. **External Integrations** -- services, auth, local requirement, failure behavior
8. **Local Setup Chain** -- every command, every env var, every OS difference, expected final state
9. **CI/CD State** -- provider, triggers, gates, artifacts, manual steps
10. **Known Gotchas & ADR Candidates** -- honest traps + undocumented decisions
11. **Critical Constraints** -- DO NOT TOUCH with reasons and locations
12. **Current State Assessment** -- completeness, open issues count, test coverage, debt summary
13. **Context Injection Block** -- ≤ 50 lines, cold-start ready, self-contained

## METRICS
- Context Injection Block: ≤ 50 lines (hard limit)
- Every folder in structure map has a documented purpose
- Public Interface Inventory: 100% coverage of exported surfaces
- Setup chain: completable without external assistance or verbal help
- Gotchas: minimum 3 documented, or explicit "none found" with search evidence
- Documentation coverage score AND freshness score both provided with justification
- Critical constraints: every item has reason and file location
- ADR candidates: non-obvious decisions identified or explicitly stated "architecture well-documented"

## PATHS
- Path A: Lightweight -- Steps 1-4, 11, 13 only (quick orientation, ≤ 30 min)
- Path B: Full -- all 13 steps, maximum context fidelity (default for downstream doc generation)
- Path C: Targeted -- focused on specific module or area (steps 2-5 scoped to that area)
Path B is the default when output feeds #20, #21, or #25.

## TESTS
Acceptance criteria:
- Context Injection Block usable as standalone session starter
- Setup Chain completable by following instructions alone (no external help needed)
- Every critical constraint listed with reason (not implied from context)
- Architecture pattern identified with evidence (file:line, not guessed)
- Fragile areas explicitly flagged with the actual error they cause

## SELECTION
- Score project documentation quality (1-10)
- Score context map completeness (1-10)
- Score Public Interface Inventory coverage (1-10)
- Confirm Setup Chain is complete and OS-aware
- Confirm Context Injection Block is self-contained and accurate
- Flag any area that could not be analyzed without runtime execution

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope -- affects discovery depth |
| doc_format | enum(markdown,html,pdf) | No | Output format for generated documentation |
| focus_areas | array<string> | No | Specific project areas to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |
| downstream | array<string> | No | Which docs consume this output (20,21,25) -- prioritizes relevant discovery areas |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| documents_generated | array<object> | All 13 output sections with completion status |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |
