# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Run from `webos/` (the workspace root):

```bash
pnpm run dev          # Vite dev server (port 5173) — also starts Express API server
pnpm run build        # Production build
pnpm run check        # svelte-check TypeScript validation
pnpm run test         # Vitest watch mode
pnpm run test:run     # Vitest single run
pnpm run test:coverage # Coverage report (thresholds: lines 80%, functions 75%, branches 50%)
```

Run a single test file:
```bash
npx vitest run src/apps/maistack/domain/chat/ChatEngine.test.ts
```

## Architecture

MaiStack is an AI-first chat IDE registered as a WebOS window app. It follows hexagonal architecture throughout.

### Port contract

`domain/providers/ProviderAdapter.ts` is the only interface all AI adapters must implement:
- `send(message, conversationId, opts?)` returns `AsyncIterable<StreamChunk>`
- `healthCheck()`, `cancel(conversationId)`
- `SendOptions.resumeId` carries the Claude CLI `--resume <session-id>` for conversation continuity

### Provider adapters (`providers/`)

`ProviderFactory.ts` is the single construction point — `MaiStack.svelte` never calls `new` on adapters directly. Five adapters:

| Provider | Key detail |
|---|---|
| `ClaudeCLIAdapter` | Default. Calls `claude --output-format stream-json --agent mais_cto` via SSE (`/api/shell/stream`). Simulates typewriter streaming at ~70 tok/s since CLI delivers full response in one shot. Stagger-delays `tool_result` chunks (400ms + 600ms * n) so AgentDispatch spinner state renders before the green-tick. |
| `AnthropicAdapter` | Direct Anthropic REST API, real SSE streaming |
| `OpenAICompatAdapter` | Configurable `baseUrl` — works with Ollama, LM Studio, etc. |
| `GLMAdapter` | ZhipuAI GLM |
| `OpenRouterAdapter` | OpenRouter multi-model |

Provider config is persisted via `SettingsService.set('maistack.providerConfig', ...)`.

**Model lists are NOT in the adapter `.ts` files.** They live in the UI components:
- `components/ProviderConfigSections.svelte` — `GLM_OPTIONS` (GLM-5-Turbo / GLM-4.7) used for both `glm` and `zai-claude-cli`.
- `components/ProviderConfigPanel.svelte` — same list as `GLM_MODELS`.
- `claude-cli` has no model field — the CLI picks the model from env vars in `settings.local.json` (`ANTHROPIC_MODEL`, etc.).
- `zai-claude-cli` on activation patches `settings.local.json` with Z.AI env vars via `useMaiStackState.ts`. Switching back restores the original Anthropic vars automatically.

### Domain services

- **`ChatEngine`** (`domain/chat/ChatEngine.ts`): event emitter with per-conversation `history` Map. Emits `message:start | message:chunk | message:done | message:error | history:clear`. Provider is swappable via `setProvider()`. Re-subscribed via Svelte `$effect` whenever the derived `engine` changes (i.e., provider switch).
- **`SessionManager`** (`domain/sessions/SessionManager.ts`): reads/writes via WebOS `/api/fs` REST endpoints. Each session = one JSONL file (append-only) + one `.meta.json`. Sessions directory: `webos/src/apps/maistack/sessions/` (gitignored JSONL content, `.gitkeep` commits the dir).
- **`RunLauncher`** (`domain/run/RunLauncher.ts`): spawns arbitrary commands via `/api/shell/stream` (SSE) with fallback to `/api/shell/exec` (batch). Polled from `MaiStack.svelte` every 500ms when run panel is visible.
- **`StreamParser`** (`components/StreamParser.ts`): pure function parsing Anthropic SSE NDJSON format. Note: `ClaudeCLIAdapter` has its own `parseCliChunks` method for Claude CLI `stream-json` format (different event schema).

### Svelte components

Root: `MaiStack.svelte` — layout is `[Sidebar 250px] | [ChatPanel flex-1 + InputBar] + [RunPanel collapsible 200px]`. Modals: `SessionBrowser`, `ProviderSettings` (slide-over).

`AgentDispatch.svelte` — reads `ToolUse[]` from a message, shows spinner per agent and green tick on `tool.result !== undefined`. Reads `subagent_type` or `name` from tool input to display agent name.

### IPC / theme

MaiStack listens to `bus.on('theme:change')` and emits it back via `handleThemeToggle()`. Theme must write to both the bus AND `SettingsService` — missing either breaks WebOS-wide sync. MAIS_ROOT is injected by the Vite plugin as `window.WEBOS_ROOT`.

### Session persistence pattern

User message is appended optimistically; `engine.sendMessage()` is called after. On `message:done`, the final assistant message is persisted. `claudeSessionId` is stored in `.meta.json` and passed as `opts.resumeId` on the next `sendMessage()` call for Claude CLI session continuity.

### Adding a new provider

1. Implement `ProviderAdapter` in `providers/MyAdapter.ts`
2. Add a new key to `ProviderConfig.providers` in `ProviderFactory.ts`
3. Add a `case` in `createProvider()` switch (TypeScript exhaustive check enforces this)
4. Add UI fields to `ProviderSettings.svelte`

### CSRF

All mutating API calls (`/api/fs/write`, `/api/shell/stream`, etc.) use `fetchWithCsrf()` from `../../../../services/CsrfService`. Never use raw `fetch()` for POST/DELETE to the WebOS server.

---
*MAIS+ Framework v10.3.2 | Verified: 2026-03-24*
