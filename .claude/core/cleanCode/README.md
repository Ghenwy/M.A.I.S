# CleanCode - MAIS+ Framework

Language-specific code quality rules with industry-standard limits.

---

## Purpose

CleanCode provides enforceable code quality standards for 27 technology stacks. Each profile defines complexity limits, anti-patterns, and validation rules applied by MAIS+ agents at runtime.

---

## Structure

```
.claude/core/cleanCode/
|-- index.yaml         # Stack index with aliases
|-- {stack}.yaml       # Language-specific profiles (27)
```

---

## Profiles (27)

| Category | Stacks |
|----------|--------|
| **Frontend** | react, vue, angular, astro, html5, styles, flutter, dart, nextjs, svelte |
| **Backend** | nodejs, express, fastapi, django, flask, springboot, java, go, rust, php, dotnet |
| **Languages** | typescript, javascript, python, java, go, rust |
| **Other** | general, mcp, testing |

### Complete List

| Profile | File | Version |
|---------|------|---------|
| angular | angular.yaml | 2025.12-Angular-v4-Industry-Standards |
| astro | astro.yaml | 2025.12-Astro-v1 |
| dart | dart.yaml | 2025.12-Dart-v1 |
| django | django.yaml | 2025.12-Django-v1 |
| dotnet | dotnet.yaml | 2025.12-DotNet-v1 |
| express | express.yaml | 2025.12-Express-v1 |
| fastapi | fastapi.yaml | 2025.12-FastAPI-v4 |
| flask | flask.yaml | 2025.12-Flask-v1 |
| flutter | flutter.yaml | 2025.12-Flutter-v1 |
| general | general.yaml | 2025.12-General-v5.0 |
| go | go.yaml | 2025.12-Go-v1 |
| html5 | html5.yaml | 2025.11-HTML5-v3 |
| java | java.yaml | 2025.12-Java-v4 |
| javascript | javascript.yaml | 2025.12-JS-v4 |
| mcp | mcp.yaml | 2025.11-MCP-v3 |
| nodejs | nodejs.yaml | 2025.12-NodeJS-v4 |
| nextjs | nextjs.yaml | 2025.12-NextJS-v1 |
| php | php.yaml | 2025.12-PHP-v1 |
| python | python.yaml | 2025.12-Python-v4 |
| react | react.yaml | 2025.12-React-v4 |
| rust | rust.yaml | 2025.12-Rust-v1 |
| springboot | springboot.yaml | 2025.12-SpringBoot-v3.1 |
| styles | styles.yaml | 2025.12-Styles-v3 |
| svelte | svelte.yaml | 2025.12-Svelte-v1 |
| testing | testing.yaml | 2025.12-Testing-v2 |
| typescript | typescript.yaml | 2025.12-TypeScript-v5 |
| vue | vue.yaml | 2025.12-Vue-v4 |

---

## Industry-Standard Limits

### General Limits (from general.yaml)

| Metric | Limit |
|--------|-------|
| Complexity (CCN) | 15 per function max |
| Function size | 125 LOC max |
| Module size | 650 LOC max |
| Nesting depth | 5 levels max |

### TypeScript-Specific (example)

| Metric | Limit |
|--------|-------|
| Max params per fn | 5 |
| Max statements per fn | 50 |
| Max exports per module | 15 |
| any usage ratio | <= 15% |
| @ts-ignore count | <= 12 |

---

## Profile Structure

Each YAML profile contains:

```yaml
version: "2025.12-{Stack}-v{X}"
stack: { domain, language, philosophy }
relation_to_general: { load_order, gates_inherit }

policy:
  severity_actions: { critical, high, medium, low }
  gates: { specific limits }

scan:
  include: ["**/*.{ext}"]
  exclude: ["**/node_modules/**", ...]

core_principles:
  - principle_1: true
  - principle_2: true

anti_patterns:
  - { id, name, severity, detect, remediation }

clean_patterns:
  - { id, name, implementation }

checks:
  - { id, desc, validate, severity }

metric_detectors:
  eslint_{lang}: { config, plugins, rules }
  code_metrics: { metric_definitions }

decision_policy:
  gates_eval: { rules }
  overall_status: { rule }

agent_binding:
  expected_outputs: { format, examples }
  autofix_guidance: [ suggestions ]
```

---

## Usage by Agents

```javascript
// Agent runtime
1. Detect stack (package.json | requirements.txt | pom.xml | go.mod | *.csproj)
2. Load .claude/core/cleanCode/{stack}.yaml
3. Apply ALL rules to implementation
4. VIOLATION -> BLOCK
```

---

## Index (index.yaml)

The index file provides:

1. **Stack definitions**: Maps stack names to files and versions
2. **Aliases**: Common shorthand for stacks

### Aliases

```
js: javascript
ts: typescript
jsx: javascript
tsx: typescript
node: nodejs
reactjs: react
vuejs: vue
angularjs: angular
csharp: dotnet
golang: go
py: python
python3: python
html: html5
css: styles
tailwind: styles
sass: styles
scss: styles
```

---

## Anti-Patterns (Example: TypeScript)

| ID | Name | Severity | Detection |
|----|------|----------|-----------|
| TS-ANY-001 | Excessive any | high | any_usage_ratio > threshold |
| TS-TSIGNORE-001 | Excess @ts-ignore | high | ts_ignore_count > threshold |
| TS-UNSAFE-001 | Dangerous type assertions | high | "as any", "as unknown as" |
| TS-DEC-001 | Excessive decorators | medium | decorators_per_class > 5 |
| TS-ENUM-001 | Non-const enums | medium | "enum " pattern |
| TS-EXHAUST-001 | Non-exhaustive switch | high | missing default in discriminated union |
| TS-PROM-001 | Floating promises | high | unawaited promises |
| TS-DOMXSS-001 | Unsafe DOM sinks | critical | innerHTML= (JS-DOMXSS-001 in .js files) |

---

## Quality Gates

| Severity | Actions |
|----------|---------|
| critical | warn, block, show_metrics |
| high | warn, require_review, show_metrics |
| medium | warn, show_metrics, autofix |
| low | info, show_metrics, autofix |

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents load CleanCode profiles at runtime |
| `commands/` | Commands enforce CleanCode in QA gates |
| `skills/` | Skills reference CleanCode for language patterns |

---

## Key Files

| File | Purpose |
|------|---------|
| `index.yaml` | Stack lookup and aliases |
| `general.yaml` | Base rules (inherited by all) |
| `typescript.yaml` | TypeScript-specific rules |
| `python.yaml` | Python-specific rules |

---

*MAIS+ Framework | CleanCode Module*
