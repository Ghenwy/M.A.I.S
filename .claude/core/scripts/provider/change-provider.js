#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Switch active AI provider in settings.local.json.
 */

const fs = require('fs');
const path = require('path');
const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot } = require('../shared/project-root');
const { writeJson } = require('../shared/file-utils');

const ARG_DEFS = [
  { flag: '--provider', type: 'string', default: '' },
  { flag: '--output', type: 'string', default: 'text', aliases: ['-o'] },
  { flag: '--help', type: 'boolean', default: false, aliases: ['-h'] }
];

const SETTINGS_TEMPLATE = path.join(getProjectRoot(), '.claude/settings.template.json');
const SETTINGS_LOCAL = path.join(getProjectRoot(), '.claude/settings.local.json');

const MODEL_ENV_KEYS = [
  'ANTHROPIC_DEFAULT_HAIKU_MODEL',
  'ANTHROPIC_DEFAULT_SONNET_MODEL',
  'ANTHROPIC_DEFAULT_OPUS_MODEL',
  'ANTHROPIC_MODEL'
];

// The claude preset sets no model ids: `model: sonnet` is an alias that Claude
// Code resolves to the current version, and a pinned id would freeze it.
const PROVIDER_PRESETS = {
  claude: {
    provider: 'claude',
    model: 'sonnet',
    availableModels: ['haiku', 'sonnet', 'opus'],
    env: {}
  },
  glm: {
    provider: 'glm',
    model: 'glm-4.7',
    availableModels: ['glm-4.6', 'glm-4.7', 'glm-5'],
    env: {
      ANTHROPIC_DEFAULT_HAIKU_MODEL: 'glm-4.6',
      ANTHROPIC_DEFAULT_SONNET_MODEL: 'glm-4.7',
      ANTHROPIC_DEFAULT_OPUS_MODEL: 'glm-5',
      ANTHROPIC_MODEL: 'glm-4.7'
    }
  }
};

function printUsage() {
  console.log(`
MAIS+ Change Provider

Usage:
  node .claude/core/scripts/provider/change-provider.js claude
  node .claude/core/scripts/provider/change-provider.js glm --output json
`);
}

function readSettingsBase() {
  const basePath = fs.existsSync(SETTINGS_LOCAL) ? SETTINGS_LOCAL : SETTINGS_TEMPLATE;
  return JSON.parse(fs.readFileSync(basePath, 'utf8'));
}

function applyPreset(settings, provider) {
  const preset = PROVIDER_PRESETS[provider];
  const next = JSON.parse(JSON.stringify(settings));

  const inheritedEnv = { ...(next.env || {}) };
  for (const key of MODEL_ENV_KEYS) {
    delete inheritedEnv[key];
  }
  next.env = {
    ...inheritedEnv,
    ...preset.env
  };
  next.model = preset.model;
  next.availableModels = [...preset.availableModels];
  next._mais_provider = {
    active_provider: provider,
    switched_at: new Date().toISOString()
  };

  if (provider === 'glm') {
    const glm = next.secrets && next.secrets.glm_provider ? next.secrets.glm_provider : null;
    if (!glm || !glm.token || !glm.base_url) {
      throw new Error('GLM provider is not configured: add secrets.glm_provider { token, base_url } to settings.local.json');
    }
    next.env.ANTHROPIC_BASE_URL = glm.base_url;
    next.env.ANTHROPIC_AUTH_TOKEN = glm.token;
  } else {
    delete next.env.ANTHROPIC_BASE_URL;
    delete next.env.ANTHROPIC_AUTH_TOKEN;
  }

  return next;
}

function emit(payload, output) {
  if (output === 'json') {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(`[OK] provider=${payload.provider} model=${payload.model}`);
  console.log(`availableModels=${payload.availableModels.join(',')}`);
}

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  const provider = String(args.provider || args._positional[0] || '').trim().toLowerCase();

  if (args.help || !provider) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  if (!PROVIDER_PRESETS[provider]) {
    emit({
      ok: false,
      error: 'PROVIDER-NOT-SUPPORTED',
      supported: Object.keys(PROVIDER_PRESETS)
    }, args.output);
    process.exit(1);
  }

  try {
    const settings = readSettingsBase();
    const next = applyPreset(settings, provider);
    writeJson(SETTINGS_LOCAL, next, true);

    emit({
      ok: true,
      provider,
      model: next.model,
      availableModels: next.availableModels
    }, args.output);
  } catch (error) {
    emit({
      ok: false,
      error: 'PROVIDER-SWITCH-FAILED',
      message: error.message
    }, args.output);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  applyPreset
};
