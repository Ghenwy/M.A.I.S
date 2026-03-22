========================================
MAIS+ PLAN MODE - EXECUTABLE PLAN
========================================
# Plan ID: mais-plan-cumber-1773837428494
# Generated: 2026-03-18 (updated with deep investigation)
# Issue: https://github.com/Ghenwy/M.A.I.S/issues/105
# Branch: feature/MaiStack
# Scope: PRODUCTION

## Original Request

Implement all 4 items from GitHub Issue #105 in MaiStack (webos/src/apps/maistack/).
Architecture: Hexagonal. Methodology: ATDD. Scope: Production.

## Intent Sequence

| # | Type | Description | Severity |
|---|------|-------------|----------|
| 1 | fix | Token count no se actualiza tras /compact | P1:HIGH |
| 2 | fix | Burbuja vacia post-compact (solo icono maiz) | P2:MEDIUM |
| 3 | create | Slash commands nativos de Claude Code en autocomplete | P2:MEDIUM |
| 4 | fix | Menu slash commands posicion default a la derecha | P3:LOW |

## Analysis

- Primary Intent: fix (3/4 items are fixes)
- Multi-Intent: YES (4 items)
- Domains: frontend (single domain)
- Effort Estimate: 6h
- Execution Mode: sequential-phased (items 1+2 share deps, 3+4 independent)
- Confidence: 92/100 (high — codebase fully mapped + validated)
- Scope: PRODUCTION (full QA gates)

---

## FINDINGS (Pre-Implementation — Validated)

### F-001: usage field from CLI stream silently dropped
- Severity: P1:HIGH
- Location: domain/providers/CliStreamParser.ts:67-91 (parseChunks)
- Evidence: Fixture claude-cli-stream.ndjson line 1: {"type":"message_start","message":{...,"usage":{"input_tokens":12,"output_tokens":0}}} — type "message_start" falls through to empty return. Same for "message_delta" at line 9 with usage.output_tokens.
- Root cause: parseChunks() has no branch for message_start or message_delta types.
- Impact: Token count always estimated (~chars/4), never real.

### F-002: ChatEngine event loop has no usage chunk handling
- Severity: P1:HIGH (blocker for F-001 fix)
- Location: domain/chat/ChatEngine.ts:120-184 (for await loop)
- Evidence: Loop handles heartbeat(122), text(127), tool_use/tool_result(166), error(176), done(180). Any new chunk type like 'usage' would fall through silently.
- Root cause: Exhaustive chunk type handling not implemented.
- Impact: Even if parser emits usage chunks, ChatEngine would ignore them.

### F-003: No compact detection anywhere in maistack
- Severity: P1:HIGH
- Location: Entire webos/src/apps/maistack/ directory
- Evidence: grep -r "compact" returns 0 matches across 90+ files.
- Root cause: Feature never implemented.
- Impact: After /compact, UI shows empty bubble + stale token count.

### F-004: Slash catalog excludes native Claude Code commands
- Severity: P2:MEDIUM
- Location: components/slashCatalog.ts:84-123 (loadSlashCatalogInternal)
- Evidence: Only reads skills.json + context_tree.json via /api/fs/read. No native commands.
- Impact: ~17 native Claude Code commands invisible to user.

### F-005: Popover positions above/below only
- Severity: P3:LOW
- Location: components/CommandAutocomplete.svelte:66-85 (updatePosition)
- Evidence: preferredTop = anchorRect.top - menuHeight - gap. Fallback = anchorRect.bottom + gap. No horizontal positioning logic.
- Impact: UX preference mismatch.

---

## Phase Breakdown

### PHASE 1: Real Token Usage from Stream (ITEM 1 core)

Objective: Parse usage (input_tokens, output_tokens) from Claude CLI stream events
and display real token counts in ContextBar.

Agent: mais_front_one
Dependencies: None (foundation phase)

#### Acceptance Criteria (ATDD)

AC-1.1: GIVEN a Claude CLI stream with message_start event containing usage.input_tokens=1500
        WHEN CliStreamParser.parseChunks() processes it
        THEN a StreamChunk with type='usage' and usage.inputTokens=1500 is emitted

AC-1.2: GIVEN a Claude CLI stream with message_delta event containing usage.output_tokens=250
        WHEN CliStreamParser.parseChunks() processes it
        THEN a StreamChunk with type='usage' and usage.outputTokens=250 is emitted

AC-1.3: GIVEN ChatEngine receives a usage chunk
        WHEN forwarded via message:chunk event to MaiStack.svelte
        THEN realTokenCount state updates to usage.inputTokens value

AC-1.4: GIVEN no usage data received (fresh session or non-CLI provider)
        WHEN ContextBar renders
        THEN estimated token count (chars/4) displayed as fallback

AC-1.5: GIVEN real usage inputTokens=50000 and limit=200000
        WHEN ContextBar renders
        THEN shows "50.0K / 200.0K" with correct progress fill

#### Deliverables (exact changes)

1.1 domain/providers/ProviderAdapter.ts (MODIFY)
    - Add to StreamChunk.type union: | 'usage'
    - Add field: usage?: { inputTokens: number; outputTokens: number }

1.2 domain/providers/CliStreamParser.ts (MODIFY)
    - Add parseChunks branch: else if (type === 'message_start') { chunks.push(...this.parseMessageStart(parsed)); }
    - Add parseChunks branch: else if (type === 'message_delta') { chunks.push(...this.parseMessageDelta(parsed)); }
    - New private parseMessageStart(parsed): Extract message.usage.input_tokens + output_tokens
      Return [{ type: 'usage', usage: { inputTokens, outputTokens } }]
    - New private parseMessageDelta(parsed): Extract usage.output_tokens
      Return [{ type: 'usage', usage: { inputTokens: 0, outputTokens } }]

1.3 domain/chat/ChatEngine.ts (MODIFY)
    - Add 'message:usage' to ChatEventType union
    - Add ChatEvent field: usage?: { inputTokens: number; outputTokens: number }
    - In for-await loop (after heartbeat check, ~line 125), add:
      if (chunk.type === 'usage') {
        this.emit({ type: 'message:usage', chunk, conversationId, usage: chunk.usage });
        continue;
      }

1.4 domain/state/useContextMetrics.ts (MODIFY)
    - Add: export function preferRealTokens(real: number | null, estimated: number): number {
        return real !== null && real > 0 ? real : estimated;
      }

1.5 MaiStack.svelte (MODIFY)
    - Add state: let realTokenCount = $state<number | null>(null);
    - In engine.onEvent $effect, add after message:done block (~line 192):
      } else if (event.type === 'message:usage' && event.usage) {
        realTokenCount = event.usage.inputTokens + event.usage.outputTokens;
      }
    - Change contextTokens derived (~line 349):
      let contextTokens = $derived(preferRealTokens(realTokenCount, estimateConversationTokens(messages)));
    - Reset realTokenCount = null in handleNewChat() and handleLoadSession()
    - Import preferRealTokens from useContextMetrics

1.6 domain/providers/__tests__/CliStreamParser.usage.test.ts (CREATE)
    - Test parseChunks with message_start fixture: verify type='usage', inputTokens match
    - Test parseChunks with message_delta fixture: verify outputTokens match
    - Test non-usage events still work (regression)

1.7 domain/state/__tests__/useContextMetrics.test.ts (MODIFY)
    - Add test: preferRealTokens(1500, 2000) returns 1500
    - Add test: preferRealTokens(null, 2000) returns 2000
    - Add test: preferRealTokens(0, 2000) returns 2000

Constraints:
- CliStreamParser remains pure TS (no Svelte, no I/O) — hexagonal domain layer
- StreamChunk is the hexagonal port — additive change, no breaks
- ClaudeCLIAdapter needs NO changes — usage chunks flow through yield naturally (line 129)
- EngineEventProcessor needs NO changes — default: return currentState handles unknown events

---

### PHASE 2: Compact Detection and Rich Bubble (ITEMS 1+2)

Objective: Detect /compact, track before/after tokens, render rich compact notification.
Agent: mais_front_one
Dependencies: Phase 1 (real token count must exist)

#### Acceptance Criteria (ATDD)

AC-2.1: GIVEN user sends "/compact" as a message
        WHEN handleSend processes it (MaiStack.svelte:306)
        THEN compactPending flag is set with tokensBefore = current contextTokens

AC-2.2: GIVEN compactPending is set AND message:done fires
        WHEN realTokenCount has changed (lower than tokensBefore)
        THEN a compact notification Message is injected into messages array
        AND compactPending is reset to null

AC-2.3: GIVEN a compact notification message in messages
        WHEN MessageBubble renders it
        THEN shows: "Session compacted" title, tokensBefore, tokensAfter, reduction %

AC-2.4: GIVEN a compact notification
        WHEN rendered
        THEN has info card style with role="status" and aria-live="polite"

AC-2.5: GIVEN /compact but response has text content (non-empty)
        WHEN assistant message arrives
        THEN text renders normally AND compactMeta bar appears below text

#### Deliverables (exact changes)

2.1 domain/chat/Message.ts (MODIFY)
    - Add to Message interface:
      isCompactNotice?: boolean;
      compactMeta?: { tokensBefore: number; tokensAfter: number; reductionPct: number };

2.2 domain/chat/CompactDetector.ts (CREATE — pure domain, no Svelte)
    - export function isCompactCommand(text: string): boolean
      Returns true if trimmed text is "/compact" (case-insensitive, with optional trailing whitespace)
    - export function createCompactMeta(tokensBefore: number, tokensAfter: number): CompactMeta
      Returns { tokensBefore, tokensAfter, reductionPct: Math.round((1 - tokensAfter/tokensBefore) * 100) }
    - export function createCompactNotice(conversationId: string, meta: CompactMeta): Message
      Returns Message with role='system', isCompactNotice=true, compactMeta=meta,
      content="Session compacted: {reductionPct}% reduction"

2.3 MaiStack.svelte (MODIFY)
    - Add state: let compactPending = $state<{ tokensBefore: number } | null>(null);
    - In handleSend (~line 318, after createUserMessage):
      if (isCompactCommand(text)) {
        compactPending = { tokensBefore: contextTokens };
      }
    - In engine.onEvent $effect, in message:done handler (~line 192):
      if (compactPending && realTokenCount !== null) {
        const meta = createCompactMeta(compactPending.tokensBefore, realTokenCount);
        const notice = createCompactNotice(event.conversationId ?? '', meta);
        messages = [...messages, notice];
        compactPending = null;
      }
    - Import isCompactCommand, createCompactMeta, createCompactNotice

2.4 components/CompactNotice.svelte (CREATE — Svelte 5 runes)
    Props: { tokensBefore: number; tokensAfter: number; reductionPct: number }
    Renders:
    - Info card with --ms-surface-2 bg, --ms-border-soft border
    - Title: "Session compacted" with --ms-accent-warm color
    - Before/after token bars (visual comparison)
    - Reduction percentage badge
    - formatTokenCount() for display
    - role="status", aria-live="polite"
    - Animation: ms-enter-soft keyframe on mount

2.5 components/MessageBubble.svelte (MODIFY)
    - At top of render logic (before structured blocks check):
      {#if message.isCompactNotice && message.compactMeta}
        <div class="msg-compact" use:reveal>
          <CompactNotice
            tokensBefore={message.compactMeta.tokensBefore}
            tokensAfter={message.compactMeta.tokensAfter}
            reductionPct={message.compactMeta.reductionPct}
          />
        </div>
      {:else if ...existing logic...}
    - Import CompactNotice

2.6 components/compact-notice.css (CREATE)
    - .compact-notice: padding, border-radius, glass effect matching maistack.css tokens
    - .compact-title: font-weight 600, --ms-accent-warm
    - .compact-metrics: flex row, gap 12px
    - .compact-bar: height 4px, border-radius, transition with --ms-dur-base
    - .compact-badge: reduction percentage, pill shape
    - Dark mode: :global(.dark) overrides

2.7 domain/chat/__tests__/CompactDetector.test.ts (CREATE)
    - Test isCompactCommand("/compact") === true
    - Test isCompactCommand("/COMPACT") === true (case insensitive)
    - Test isCompactCommand("/compact ") === true (trailing space)
    - Test isCompactCommand("hello /compact") === false (not at start)
    - Test isCompactCommand("/compactar") === false
    - Test createCompactMeta(100000, 50000) === { tokensBefore: 100000, tokensAfter: 50000, reductionPct: 50 }
    - Test createCompactNotice produces valid Message with isCompactNotice=true

2.8 components/__tests__/CompactNotice.test.ts (CREATE)
    - Test renders title "Session compacted"
    - Test renders before/after token counts formatted
    - Test renders reduction percentage
    - Test has role="status"

Constraints:
- CompactDetector is PURE domain (no Svelte, no I/O, no imports from components)
- Compact detection is heuristic: checks if message text starts with /compact
- CompactNotice uses exclusively --ms-* design tokens (no hardcoded colors)
- If realTokenCount is null when message:done fires after /compact, still show notice
  but with "estimated" label

---

### PHASE 3: Native Claude Code Commands in Autocomplete (ITEM 3)

Objective: Add native Claude Code slash commands to autocomplete with visual differentiation.
Agent: mais_front_one
Dependencies: None (independent — can run parallel with Phase 1)

#### Acceptance Criteria (ATDD)

AC-3.1: GIVEN user types "/" in InputBar
        WHEN autocomplete opens
        THEN shows MAIS commands + skills + native Claude Code commands

AC-3.2: GIVEN native commands displayed
        WHEN rendered
        THEN each has "native" badge visually distinct from "skill"/"command"

AC-3.3: GIVEN user types "/com"
        WHEN filtering applied
        THEN results include "/compact" (native) and "/mais_council" (command)

AC-3.4: GIVEN autocomplete items sorted
        THEN order: commands > skills > native

AC-3.5: GIVEN native commands list
        THEN includes minimum 17 commands: compact, clear, help, config, context,
        init, login, logout, status, doctor, permissions, terminal-setup, listen,
        mcp, memory, review, cost

#### Deliverables (exact changes)

3.1 domain/commands/NativeCommandRegistry.ts (CREATE — pure data, no I/O)
    - Export type: import { SlashCatalogItem } from '../../components/slashCatalog'
      (or define inline to avoid circular dep)
    - Export const NATIVE_COMMANDS: Array<{ name: string; description: string }> = [
        { name: 'compact', description: 'Compact conversation context to reduce token usage' },
        { name: 'clear', description: 'Clear conversation history and start fresh' },
        { name: 'help', description: 'Show available commands and usage information' },
        { name: 'config', description: 'View or modify Claude Code configuration' },
        { name: 'context', description: 'Show current context files and token usage' },
        { name: 'init', description: 'Initialize Claude Code in the current project' },
        { name: 'login', description: 'Authenticate with your Anthropic account' },
        { name: 'logout', description: 'Sign out of your Anthropic account' },
        { name: 'status', description: 'Show current session and authentication status' },
        { name: 'doctor', description: 'Diagnose and fix common Claude Code issues' },
        { name: 'permissions', description: 'Manage tool and file access permissions' },
        { name: 'terminal-setup', description: 'Configure terminal integration settings' },
        { name: 'listen', description: 'Listen for external events or webhooks' },
        { name: 'mcp', description: 'Manage Model Context Protocol servers' },
        { name: 'memory', description: 'View or edit persistent memory (CLAUDE.md)' },
        { name: 'review', description: 'Review recent changes or pull requests' },
        { name: 'cost', description: 'Show token usage and estimated costs' },
      ];
    - Export function getNativeCommands(): Array<{ name: string; description: string }>

3.2 components/slashCatalog.ts (MODIFY)
    - Change type: export type SlashItemType = 'skill' | 'command' | 'native';
    - Import getNativeCommands from domain/commands/NativeCommandRegistry
    - In loadSlashCatalogInternal(), after context_tree loop (line 115), add:
      for (const native of getNativeCommands()) {
        items.set(`native:${native.name}`, {
          name: native.name,
          description: native.description,
          type: 'native',
        });
      }
    - Update sort: type priority map: command=-1, skill=0, native=1

3.3 components/CommandAutocomplete.svelte (MODIFY — CSS only)
    - Add CSS for native badge differentiation:
      .autocomplete-type[data-type="native"] or content-based:
      When item.type === 'native': muted blue-gray bg (--ms-surface-2), softer text
      vs skill (orange bg) and command (orange bg, bold)
    - Use a class toggle: class:is-native={item.type === 'native'}
    - Add :global(.dark) variants

3.4 domain/commands/__tests__/NativeCommandRegistry.test.ts (CREATE)
    - Test getNativeCommands() returns array with length >= 17
    - Test each entry has name (non-empty string) and description (non-empty string)
    - Test known commands present: compact, clear, help, config, mcp
    - Test no duplicate names

3.5 components/__tests__/slashCatalog.test.ts (CREATE)
    - Mock fetch for skills.json and context_tree.json
    - Test loadSlashCatalog returns items with all 3 types
    - Test filtering "/com" matches both "compact" (native) and any MAIS command with "com"
    - Test sort order: commands first, skills second, native third
    - Test dedup: if a name exists as both skill and native, only one kept

Constraints:
- NativeCommandRegistry is PURE domain (no fetch, no Svelte, no I/O)
- No circular dependency: slashCatalog imports from domain, not reverse
- Type extension is additive (backward-compatible)
- Cache invalidation: native commands are static, merged at load time

---

### PHASE 4: Slash Menu Position Default Right (ITEM 4)

Objective: Popover opens to the right of textarea by default, with cascade fallback.
Agent: mais_front_one
Dependencies: None (independent — can run parallel with Phase 1+3)

#### Acceptance Criteria (ATDD)

AC-4.1: GIVEN user types "/"
        WHEN autocomplete appears
        THEN positioned to RIGHT of textarea (left = textarea.right + 8px, top = textarea.top)

AC-4.2: GIVEN insufficient viewport space to right
        WHEN menu would overflow right edge
        THEN falls back: left of textarea -> above -> below (cascade)

AC-4.3: GIVEN menu positioned to right
        THEN top aligns with textarea top (anchorRect.top)

AC-4.4: GIVEN menu open and window resized
        THEN repositions correctly maintaining cascade logic

AC-4.5: GIVEN menu positioned to right
        THEN no viewport overflow horizontally or vertically

#### Deliverables (exact changes)

4.1 components/CommandAutocomplete.svelte (MODIFY — updatePosition function)
    Replace updatePosition() (lines 66-85) with cascade positioning:

    function updatePosition(): void {
      void tick().then(() => {
        if (!menuEl) return;
        const rect = menuEl.getBoundingClientRect();
        const menuWidth = rect.width || menuEl.offsetWidth;
        const menuHeight = rect.height || menuEl.offsetHeight;
        const gap = 8;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        let requestedX: number;
        let requestedY: number;

        // Preferred: RIGHT of textarea
        const rightX = anchorRect.left + anchorRect.width + gap;
        if (rightX + menuWidth + gap <= vw) {
          requestedX = rightX;
          requestedY = anchorRect.top;
        }
        // Fallback 1: LEFT of textarea
        else if (anchorRect.left - menuWidth - gap >= gap) {
          requestedX = anchorRect.left - menuWidth - gap;
          requestedY = anchorRect.top;
        }
        // Fallback 2: ABOVE textarea
        else if (anchorRect.top - menuHeight - gap >= gap) {
          requestedX = anchorRect.left;
          requestedY = anchorRect.top - menuHeight - gap;
        }
        // Fallback 3: BELOW textarea
        else {
          requestedX = anchorRect.left;
          requestedY = anchorRect.bottom + gap;
        }

        const adjusted = constrainContextMenuPosition(
          { x: requestedX, y: requestedY },
          { width: menuWidth, height: menuHeight },
          { width: vw, height: vh },
        );
        adjustedPos = { left: adjusted.x, top: adjusted.y };
      });
    }

4.2 components/CommandAutocomplete.svelte (MODIFY — CSS)
    When right-positioned, allow taller menu:
    .autocomplete-dropdown { max-height: min(380px, calc(100vh - 16px)); }
    (increase from current 280px since horizontal space is freed)

4.3 components/__tests__/CommandAutocomplete.position.test.ts (CREATE)
    - Test with wide viewport (1920x1080): menu appears to the RIGHT
    - Test with narrow viewport (360x640): menu falls back to ABOVE or BELOW
    - Test with medium viewport where right overflows: falls back to LEFT
    - Test viewport clamping: no overflow in any direction
    - Mock: window.innerWidth, window.innerHeight, anchorRect, menuEl.getBoundingClientRect

Constraints:
- Use constrainContextMenuPosition() from utils/ (existing utility, no changes)
- Remain position: fixed (no layout shift)
- No changes to InputBar.svelte anchor calculation (getBoundingClientRect of textarea)
- Smooth transition via existing CSS transition on top/left props

---

## Execution Graph

Mode: sequential-phased with parallel groups
Optimal dispatch:
  Round 1 (parallel): Phase 1 + Phase 3 + Phase 4
  Round 2 (sequential): Phase 2 (after Phase 1 completes)

Group A: Phase 1 (usage tracking) — FOUNDATION, blocks Phase 2
Group B: Phase 2 (compact bubble) — DEPENDS on Group A
Group C: Phase 3 (native commands) — INDEPENDENT, parallel with A
Group D: Phase 4 (menu position) — INDEPENDENT, parallel with A+C

## Agent Assignments

| Phase | Intent | Agent | Execution |
|-------|--------|-------|-----------|
| 1 | fix (usage tracking) | mais_front_one | Round 1 parallel |
| 2 | fix (compact detection) | mais_front_one | Round 2 sequential |
| 3 | create (native commands) | mais_front_one | Round 1 parallel |
| 4 | fix (menu position) | mais_front_one | Round 1 parallel |

## QA Gates (Production Scope)

- [ ] LINT: svelte-check passes (no NEW errors)
- [ ] BUILD: npm run build succeeds
- [ ] SMOKE: Dev server starts, MaiStack opens
- [ ] UNIT: All 17 ATDD acceptance tests pass
- [ ] UNIT: Existing 1615+ tests still pass (0 regressions)
- [ ] E2E: Manual verification of all 4 features in browser
- [ ] VISUAL: Light + dark mode for CompactNotice + native badge
- [ ] A11Y: Keyboard navigation for autocomplete in new position
- [ ] A11Y: role="status" on compact notice, aria-live="polite"
- [ ] PERF: No new bundle > 700KB per route
- [ ] CleanCode: CCN < 15, functions < 125 LOC, modules < 650 LOC
- [ ] Design tokens: All --ms-* tokens, no hardcoded colors
- [ ] Contract: StreamChunk type change is additive (no breaks)

## Execution Command

/mais_executor --plan-path .claude/Framework/commands/mais_plan_mode/mais-plan-cumber-1773837428494/full_plan.md

========================================
