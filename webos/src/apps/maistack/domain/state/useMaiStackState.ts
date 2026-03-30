// useMaiStackState.ts - Extracted state management logic from MaiStack.svelte
// Pure TypeScript - no Svelte imports (hexagonal architecture)
// Provides constants, pure derivations, and async handler logic.

import type { Message } from '../chat/Message';
import type { SessionMeta } from '../sessions/SessionManager';
import type { SendOptions } from '../providers/ProviderAdapter';
import type { ProviderConfig } from '../../providers/ProviderFactory';
import {
  needsPlanModeTransition,
  getPlanModePrompt,
  getExitPlanModePrompt,
  normalizePermissionMode,
} from '../permissions/PermissionMode';
import { defaultProviderConfig } from '../../providers/ProviderFactory';
import { fetchWithCsrf } from '../../../../services/CsrfService';
import { SettingsService } from '../../../../services/SettingsService';
import { randomUUID } from '../../utils/uuid';

// ── Types ────────────────────────────────────────────────────────────────────

export type ThemeMode = 'light' | 'dark';
export type CheckStatus = 'idle' | 'checking' | 'ok' | 'error';

// ── Constants ────────────────────────────────────────────────────────────────

export const PROVIDER_MODEL_LABELS: Record<string, string> = {
  'claude-cli': 'Claude CLI',
  anthropic: 'Anthropic',
  'openai-compat': 'OpenAI Compat',
  glm: 'Z.AI Direct',
  openrouter: 'OpenRouter',
  'zai-claude-cli': 'Z.AI GLM',
};

// ── Provider config ──────────────────────────────────────────────────────────

export function loadProviderConfig(): ProviderConfig {
  const stored = SettingsService.getSync('maistack.providerConfig') as ProviderConfig | null;
  const defaults = defaultProviderConfig();
  if (!stored) return defaults;
  return { ...defaults, ...stored, providers: { ...defaults.providers, ...stored.providers } };
}

export function deriveActiveModelLabel(config: ProviderConfig): string {
  const pid = config.activeProvider;
  const p = config.providers[pid];
  const base = PROVIDER_MODEL_LABELS[pid] ?? pid;
  const model = ('model' in p && p.model) ? String(p.model) : '';
  return model || base;
}

// ── Send helpers ─────────────────────────────────────────────────────────────

export function buildSendOptions(
  sessions: readonly SessionMeta[],
  conversationId: string,
  currentPermissionMode: string,
): SendOptions | undefined {
  const activeMeta = sessions.find((s) => s.id === conversationId);
  if (!activeMeta) return undefined;

  const normalizedMode = normalizePermissionMode(currentPermissionMode);
  const opts: SendOptions = { permissionMode: normalizedMode };

  if (activeMeta.claudeSessionId) {
    opts.resumeId = activeMeta.claudeSessionId;
    // No fork on mode change — --permission-mode is per-invocation in --print mode.
    // Plan mode transitions use native EnterPlanMode/ExitPlanMode via --append-system-prompt.
    const transition = needsPlanModeTransition(activeMeta.permissionMode, normalizedMode);
    if (transition === 'enter') {
      opts.appendSystemPrompt = getPlanModePrompt();
    } else if (transition === 'exit') {
      opts.appendSystemPrompt = getExitPlanModePrompt();
    }
  }

  return opts;
}

export function createUserMessage(text: string, conversationId: string): Message {
  return {
    id: randomUUID(),
    role: 'user',
    content: text,
    timestamp: Date.now(),
    conversationId,
  };
}

// ── Z.AI CLI settings patch ──────────────────────────────────────────────────

export async function patchZaiCliSettings(
  prev: string,
  next: string,
  newConfig: ProviderConfig,
): Promise<void> {
  if (next === 'zai-claude-cli' && prev !== 'zai-claude-cli') {
    const response = await fetchWithCsrf('/api/zai/patch-cli-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'glm',
        apiKey: newConfig.providers['zai-claude-cli'].apiKey,
      }),
    });
    if (!response.ok) {
      throw new Error(`Failed to patch Z.AI CLI settings (${response.status})`);
    }
  } else if (prev === 'zai-claude-cli' && next !== 'zai-claude-cli') {
    const response = await fetchWithCsrf('/api/zai/patch-cli-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'restore' }),
    });
    if (!response.ok) {
      throw new Error(`Failed to restore Claude CLI settings (${response.status})`);
    }
  }
}
