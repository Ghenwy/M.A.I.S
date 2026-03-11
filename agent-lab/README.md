# Agent Lab -- MAIS+ RSI Loop v2.0 + Enhanced Eval Engine

Svelte 5 + Vite 6 + Express dashboard for real-time agent evaluation, RSI (Reflective Self-Improvement) cycles, and behavioral scenario testing.

## Quick Start

```bash
cd agent-lab
npm install
npm run dev          # Starts Vite (4174) + Express API (4175) concurrently
```

Open http://localhost:4174 in browser. API available at http://localhost:4175.

## Architecture

Hexagonal Architecture (Ports & Adapters):

```
agent-lab/
  src/
    components/       # Svelte 5 UI (ScoreMatrix, RsiHistoryPanel, EvalControlPanel, ...)
    services/         # Client adapters (EvalBridge, RsiClient, WsTerminal)
    theme/            # CRT design tokens (tokens.css, crt.css, pixel.css)
    types/            # TypeScript interfaces (eval.ts)
    App.svelte        # Root layout wiring
    main.ts           # Svelte 5 mount
  server.js           # Express API (SSE + WebSocket + REST endpoints)
  scenarios/          # 9 behavioral evaluation scenarios (JSON)
  test/               # Vitest unit tests (services + components)

.claude/core/scripts/hardening/
  rsi-domain.js       # Pure domain (ZERO I/O) -- grades, gaps, VIGIL, Bellman
  rsi-diagnostician.js # Adapter: reads eval-benchmark.json, writes rsi-diagnosis.json
  rsi-patcher.js      # Adapter: VIGIL-guarded MEMORY.md writer
  rsi-memory-pruner.js # Adapter: Bellman utility pruning + archival
  rsi-loop.js         # Orchestrator: 6-phase RSI pipeline
  rsi-eval-pipeline.js # ITER-5 behavioral eval + ITER-6 RSI cycle metrics
```

## Ports

| Port | Service | Protocol |
|------|---------|----------|
| 4174 | Vite dev server (Svelte UI) | HTTP |
| 4175 | Express API server | HTTP + SSE + WebSocket |

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/eval/benchmark | Latest eval-benchmark.json |
| GET | /api/eval/baseline | Agent eval baseline |
| GET | /api/rsi/history | RSI cycle history entries |
| GET | /api/rsi/diagnosis | Latest RSI diagnosis report |
| POST | /api/rsi/run | Trigger RSI cycle (body: { agent?, allEligible? }) |
| GET | /api/eval/stream | SSE stream for real-time eval progress |
| WS | /ws/terminal | WebSocket terminal for live log output |

## RSI CLI Commands

```bash
# Diagnose only (phases 1-3, safe, no writes)
node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only

# Full cycle for single agent
node .claude/core/scripts/hardening/rsi-loop.js --agent mais_back_worker_one

# Full cycle for all eligible (grade B/C/D/CR)
node .claude/core/scripts/hardening/rsi-loop.js --all-eligible

# Behavioral eval (ITER-5)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iteration 5 --agent mais_cto

# Full pipeline (ITER 1-6)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --full
```

## Tests

```bash
# Agent Lab Vitest (services + components + types)
cd agent-lab && npx vitest run

# RSI framework suites (via MAIS+ runner)
node .claude/core/test/runner.js --group=rsi-scripts --verbose

# All agent-lab related suites
node .claude/core/test/runner.js --group=agent-lab --verbose
```

## Grade Scale

S+ (95+) | S (90+) | A (85+) | B (80+) | C (75+) | D (70+) | CR (<70)

---
*MAIS+ Framework v10.3.2 | Agent Lab | Branch: feature/dashboard*
