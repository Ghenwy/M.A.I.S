# Contributing to MAIS+

Thanks for your interest in MAIS+. Bug reports, fixes, docs improvements and
new ideas are all welcome. This guide explains how to get set up and what a
pull request needs to be merged.

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug**: open an issue with the
  [Bug Report](https://github.com/Ghenwy/M.A.I.S/issues/new?template=bug_report.yml)
  form. Include exact steps to reproduce.
- **Propose a feature**: use the
  [Feature Request](https://github.com/Ghenwy/M.A.I.S/issues/new?template=feature_request.yml)
  form. For larger ideas, start a thread in
  [Discussions](https://github.com/Ghenwy/M.A.I.S/discussions) first.
- **Ask a question**: see [SUPPORT.md](SUPPORT.md). Please do not use issues
  for questions.
- **Report a vulnerability**: never in a public issue. Follow
  [SECURITY.md](SECURITY.md).
- **Pick up work**: issues labelled
  [`good first issue`](https://github.com/Ghenwy/M.A.I.S/labels/good%20first%20issue)
  and [`help wanted`](https://github.com/Ghenwy/M.A.I.S/labels/help%20wanted)
  are a good place to start. Comment on the issue before you begin so work is
  not duplicated.

## Development setup

Requirements:

- Node.js 24 (see `.nvmrc`)
- pnpm 12.23.0, enabled through Corepack (the version is pinned in
  `package.json`)
- [Claude Code](https://code.claude.com/docs) if you want to run
  the skills, agents and commands

```bash
git clone https://github.com/Ghenwy/M.A.I.S.git
cd M.A.I.S
corepack enable
pnpm install --frozen-lockfile
```

The repository is a pnpm workspace with four packages: `webos`, `agent-lab`,
`maisrag` and `.claude/core`. Use `pnpm` only. Do not add a
`package-lock.json` or `yarn.lock`.

## Running the checks

These are the same checks CI runs on every pull request
([`.github/workflows/test.yml`](.github/workflows/test.yml)):

```bash
# Framework test suite (all suites, or one with --suite=<name>)
node .claude/core/test/runner.js --all
node .claude/core/test/runner.js --suite=<name> --verbose

# WebOS
pnpm --filter ./webos run check
pnpm --filter ./webos run check:server
pnpm --filter ./webos run lint
pnpm --filter ./webos run test:coverage

# Agent Lab
pnpm --filter ./agent-lab run check
pnpm --filter ./agent-lab test

# MaisRag and MaisMcp
pnpm --filter ./maisrag run typecheck
pnpm --filter ./maisrag run lint
pnpm run test:maisrag
pnpm run test:mcp

# Every test suite in one go (framework, MaisMcp, MaisRag, WebOS, Agent Lab)
pnpm test

# Framework health
node .claude/core/scripts/hardening/framework-health.js --check scripts,drift,rules --output json --strict
```

On Ubuntu 24.04 the Output Filter suite needs unprivileged user namespaces:
`sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0`.

## Coding rules

The project rules live in [`.claude/rules/`](.claude/rules/). The ones that
matter most for a first contribution:

- **Clean code gates**: cyclomatic complexity <= 15 per function, <= 125 lines
  per function, <= 650 lines per module, nesting depth <= 5
  ([`develop_basics.md`](.claude/rules/develop_basics.md)).
- **One action per line**: assign intermediate results to named variables
  instead of chaining several steps in one expression.
- **No silent catch blocks**. Handle or re-throw errors with context.
- **Logging**: no `console.log` / `console.error` for diagnostics in
  `.claude/core/scripts`. Stdout is reserved for JSON output; use
  `.claude/core/utils/logger.js`.
- **Secrets**: never commit tokens, keys or `.claude/settings.local.json`. Use
  `.claude/settings.template.json` with placeholders.
- **Encoding**: UTF-8 source files; rules and operational output in ASCII.
- **TypeScript**: strict mode, prefer `unknown` over `any`.
- **Tests**: every bug fix or feature comes with a test. No trivial
  assertions, no flaky tests
  ([`QA_testing.md`](.claude/rules/QA_testing.md)).

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/):
`type(scope): description`, for example:

```
fix(webos): close the terminal session when the window is destroyed
feat(framework): add --json output to framework-health
```

Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `build`, `ci`,
`style`, `revert`. The scope is optional. You can check a message with
`node .claude/core/scripts/changelog/commit-quality-gate.js .git/COMMIT_EDITMSG`.
Keep one logical change per commit.

## Pull requests

1. Fork the repository and create a branch from `master`.
2. Make your change, with tests.
3. Run the checks above.
4. Open a pull request against `master` and fill in the template, including
   the evidence section (command you ran and its output).

`master` is protected: every change goes through a pull request and CI must be green.

## License

MAIS+ is licensed under the [Apache License 2.0](LICENSE). By submitting a
contribution you agree that it is licensed under the same terms, as described
in section 5 of the license.
