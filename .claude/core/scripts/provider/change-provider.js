#!/usr/bin/env node
'use strict';

const fs   = require('fs');
const path = require('path');

const SETTINGS_PATH = path.resolve(__dirname, '../../../settings.local.json');

const CLAUDE_CONFIG = {
  env: {
    ANTHROPIC_DEFAULT_HAIKU_MODEL:  'claude-haiku-4-5',
    ANTHROPIC_DEFAULT_SONNET_MODEL: 'claude-sonnet-4-6',
    ANTHROPIC_DEFAULT_OPUS_MODEL:   'claude-opus-4-6',
    ANTHROPIC_MODEL:                'claude-sonnet-4-6'
  },
  removeEnv:       ['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN'],
  model:           'sonnet',
  availableModels: ['haiku', 'sonnet', 'opus']
};

const GLM_CONFIG = {
  env: {
    ANTHROPIC_BASE_URL:             'https://api.z.ai/api/anthropic',
    ANTHROPIC_DEFAULT_HAIKU_MODEL:  'glm-4.7',
    ANTHROPIC_DEFAULT_SONNET_MODEL: 'glm-5',
    ANTHROPIC_DEFAULT_OPUS_MODEL:   'glm-5',
    ANTHROPIC_MODEL:                'glm-5'
  },
  model:           'glm-5',
  availableModels: ['glm-4.7', 'glm-5', 'glm-5']
};

function main() {
  const provider = (process.argv[2] || '').toLowerCase().trim();

  if (!['claude', 'glm'].includes(provider)) {
    console.error('Usage: change-provider.js <claude|glm>');
    process.exit(1);
  }

  const settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));

  if (provider === 'glm') {
    const token = settings.secrets?.glm_provider?.token;
    if (!token) {
      console.error('ERROR: secrets.glm_provider.token not found in settings.local.json');
      process.exit(1);
    }

    Object.assign(settings.env, GLM_CONFIG.env);
    settings.env.ANTHROPIC_AUTH_TOKEN = token;
    settings.model           = GLM_CONFIG.model;
    settings.availableModels = GLM_CONFIG.availableModels;

  } else {
    CLAUDE_CONFIG.removeEnv.forEach(k => delete settings.env[k]);
    Object.assign(settings.env, CLAUDE_CONFIG.env);
    settings.model           = CLAUDE_CONFIG.model;
    settings.availableModels = CLAUDE_CONFIG.availableModels;
  }

  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n', 'utf8');
  console.log(`[OK] Provider switched to: ${provider.toUpperCase()}`);
  console.log(`     model = ${settings.model}`);
  console.log(`     availableModels = ${JSON.stringify(settings.availableModels)}`);
  if (provider === 'glm') {
    console.log(`     ANTHROPIC_BASE_URL = ${settings.env.ANTHROPIC_BASE_URL}`);
  }
}

main();
