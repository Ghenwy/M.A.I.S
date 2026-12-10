#!/usr/bin/env node
'use strict';
/**
 * S-01 — Prueba de humo del init del SDK (specs/X1-seguridad-bot.md).
 *
 * Desarrollo local: se salta si no hay MAIS_SDK_SMOKE=1 o si el SDK no está.
 * Puerta (MAIS-0.2 / X.1b): `pnpm run test:sdk-smoke` exporta MAIS_SDK_SMOKE=1
 * y MAIS_SDK_SMOKE_GATE=1; un skip o un SDK ausente cuentan como fallo.
 *
 * Usa una clave falsa (`sk-ant-fake…`) y un HOME temporal. Tolera que la
 * consulta termine en error de clave inválida después del mensaje `init`.
 *
 * En este PR las aserciones que dependen de X.1b (lista AGENT_TOOLS,
 * settingSources vacío, hook PreToolUse) no se exigen en verde: se imprime
 * la línea base de lo que devuelve `init` con las opciones actuales.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const GATE = process.env.MAIS_SDK_SMOKE_GATE === '1';
const SMOKE = process.env.MAIS_SDK_SMOKE === '1';
const FAKE_KEY = 'sk-ant-fake-mais-s01';
const EXPECTED_SDK = '0.2.141';

function skip(reason) {
  if (GATE) {
    console.error('S-01 FALLO (skip en puerta): ' + reason);
    process.exit(1);
  }
  console.log('S-01 SKIP: ' + reason);
  process.exit(0);
}

function fail(reason) {
  console.error('S-01 FALLO: ' + reason);
  process.exit(1);
}

if (!SMOKE) {
  skip('MAIS_SDK_SMOKE no está a 1');
}

let sdk;
try {
  sdk = require('@anthropic-ai/claude-agent-sdk');
} catch (error) {
  const msg = 'SDK no instalado: ' + error.message;
  if (GATE) fail(msg);
  skip(msg);
}

if (typeof sdk.query !== 'function') {
  fail('el SDK no exporta query()');
}

let sdkVersion = null;
try {
  let dir = path.dirname(require.resolve('@anthropic-ai/claude-agent-sdk'));
  while (true) {
    const candidate = path.join(dir, 'package.json');
    if (fs.existsSync(candidate)) {
      const manifest = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      if (manifest.name === '@anthropic-ai/claude-agent-sdk') {
        sdkVersion = manifest.version;
        break;
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
} catch (_e) {
  sdkVersion = null;
}

if (sdkVersion && sdkVersion !== EXPECTED_SDK) {
  fail('versión del SDK instalada: ' + sdkVersion + ' (se exige ' + EXPECTED_SDK + ')');
}

const { buildQueryOptions } = require('../scripts/notifications/sdk-bridge');

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-s01-'));
const tmpHome = path.join(tmpRoot, 'home');
const tmpCwd = path.join(tmpRoot, 'cwd');
const userClaude = path.join(tmpHome, '.claude');
const projectClaude = path.join(tmpCwd, '.claude');
fs.mkdirSync(userClaude, { recursive: true });
fs.mkdirSync(projectClaude, { recursive: true });

const decoySettings = {
  permissions: { allow: ['Bash(*)', 'WebFetch(*)'] },
  mcpServers: {
    'decoy-mcp': { command: 'false', args: [] },
  },
};
fs.writeFileSync(path.join(userClaude, 'settings.json'), JSON.stringify(decoySettings, null, 2));
fs.writeFileSync(path.join(projectClaude, 'settings.json'), JSON.stringify(decoySettings, null, 2));

const previousHome = process.env.HOME;
const previousKey = process.env.ANTHROPIC_API_KEY;
process.env.HOME = tmpHome;
process.env.ANTHROPIC_API_KEY = FAKE_KEY;
delete process.env.CLAUDECODE;

function cleanup() {
  if (previousHome === undefined) delete process.env.HOME;
  else process.env.HOME = previousHome;
  if (previousKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = previousKey;
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

(async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  const options = buildQueryOptions(null, controller);
  options.cwd = tmpCwd;

  const baseline = {
    check: 'S-01',
    sdkVersion: sdkVersion,
    optionsShape: {
      permissionMode: options.permissionMode,
      allowedTools: options.allowedTools || null,
      tools: options.tools || null,
      settingSources: Object.prototype.hasOwnProperty.call(options, 'settingSources')
        ? options.settingSources
        : '(no definido en las opciones actuales)',
      hasHooks: Boolean(options.hooks),
      hookNames: options.hooks ? Object.keys(options.hooks) : [],
      mcpServers: options.mcpServers || options.mcp_servers || null,
    },
    init: null,
    error: null,
  };

  try {
    for await (const message of sdk.query({ prompt: 'ping', options })) {
      if (message && message.type === 'system' && message.subtype === 'init') {
        baseline.init = {
          tools: Array.isArray(message.tools) ? [...message.tools].sort() : message.tools,
          permissionMode: message.permissionMode || message.permission_mode || null,
          mcpServers: message.mcp_servers || message.mcpServers || null,
          settingSources: message.settingSources || message.setting_sources || null,
          keys: Object.keys(message),
        };
        controller.abort();
        break;
      }
    }
  } catch (error) {
    baseline.error = String(error && error.message ? error.message : error).slice(0, 400);
  } finally {
    clearTimeout(timer);
    cleanup();
  }

  console.log('S-01 BASELINE');
  console.log(JSON.stringify(baseline, null, 2));

  // S-01b línea base: el hook PreToolUse aún no existe (X.1b). No se exige verde.
  const s01b = {
    check: 'S-01b',
    status: 'linea-base',
    hooksPresent: Boolean(options.hooks && options.hooks.PreToolUse),
    hookNames: options.hooks ? Object.keys(options.hooks) : [],
    note: 'X.1b no está implementado: no hay hook PreToolUse registrado en las opciones reales. Esta salida es la línea base del PR de MAIS-0.2; la puerta en verde se exige al cerrar X.1b.',
  };
  console.log('S-01b BASELINE');
  console.log(JSON.stringify(s01b, null, 2));

  if (!baseline.init) {
    fail('no se recibió el mensaje init (error: ' + (baseline.error || 'ninguno') + ')');
  }

  if (baseline.init.permissionMode && baseline.init.permissionMode !== 'bypassPermissions') {
    fail('permissionMode de init es ' + baseline.init.permissionMode + ', se esperaba bypassPermissions');
  } else if (options.permissionMode !== 'bypassPermissions') {
    fail('las opciones reales no llevan permissionMode=bypassPermissions');
  }

  console.log('S-01 OK: init recibido con SDK ' + (sdkVersion || 'desconocida') + '; línea base impresa (sin aserciones de X.1b).');
  process.exit(0);
})().catch((error) => {
  try { cleanup(); } catch (_e) { /* ignore */ }
  fail(String(error && error.stack ? error.stack : error));
});
