#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Cascade Checker - CLAUDE.md validation, cascade integrity, hooks drift.
 * Extracted from mais-start.js to comply with LOC gate (AP-TECH-002).
 * Usage: mixed-in as methods onto MaisInitializer via applyTo(instance).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const CASCADE_CLAUDE_FILES = [
  { key: 'sot',       relPath: '.claude/CLAUDE.md',          limit: 200 },
  { key: 'agents',    relPath: '.claude/agents/CLAUDE.md',    limit: 150 },
  { key: 'commands',  relPath: '.claude/commands/CLAUDE.md',  limit: 150 },
  { key: 'core',      relPath: '.claude/core/CLAUDE.md',      limit: 150 },
  { key: 'framework', relPath: '.claude/Framework/CLAUDE.md', limit: 150 },
  { key: 'memory',    relPath: '.claude/Memory/CLAUDE.md',    limit: 150 },
  { key: 'skills',    relPath: '.claude/skills/CLAUDE.md',    limit: 150 },
  { key: 'templates', relPath: '.claude/templates/CLAUDE.md', limit: 150 }
];

// Prompt hooks that older templates installed. They told every subagent to read the raw
// memory files, which the SessionStart/SubagentStart digest now replaces.
const RETIRED_PROMPT_PREFIXES = [
  'MAIS+ Subagent Init:',
  'Task done. Save learnings to memory'
];

// A framework-owned hook script: node .claude/core/... or node .claude/hooks/...
const FRAMEWORK_SCRIPT_PATTERN = /(?:^|\s|["'])(\.claude\/(?:core|hooks)\/[^\s"']+\.(?:c|m)?js)/;

/**
 * True when a local hook belongs to something the framework retired: a framework
 * script that no longer exists, or one of the old prompt hooks. Hooks the user wrote
 * (any other path or prompt) are never touched.
 */
function isRetiredHook(hookEntry, projectRoot) {
  if (hookEntry.type === 'prompt') {
    const prompt = String(hookEntry.prompt || '');
    return RETIRED_PROMPT_PREFIXES.some(prefix => prompt.startsWith(prefix));
  }
  if (hookEntry.type !== 'command') return false;
  const match = String(hookEntry.command || '').match(FRAMEWORK_SCRIPT_PATTERN);
  if (!match) return false;
  const scriptPath = path.join(projectRoot, match[1]);
  return !fs.existsSync(scriptPath);
}

/**
 * Remove retired hooks from a hooks object. Blocks and events left empty are dropped.
 * Returns the new hooks object and the list of removed hooks (event + command or prompt).
 */
function pruneRetiredHooks(hooks, projectRoot) {
  const pruned = {};
  const removed = [];
  for (const [eventType, blocks] of Object.entries(hooks || {})) {
    const keptBlocks = [];
    for (const block of (blocks || [])) {
      const entries = block.hooks || [];
      const kept = entries.filter(entry => !isRetiredHook(entry, projectRoot));
      const dropped = entries.filter(entry => isRetiredHook(entry, projectRoot));
      for (const entry of dropped) {
        const label = entry.command || String(entry.prompt || '').split('\n')[0];
        removed.push({ event: eventType, hook: label });
      }
      if (kept.length > 0) keptBlocks.push({ ...block, hooks: kept });
    }
    if (keptBlocks.length > 0) pruned[eventType] = keptBlocks;
  }
  return { hooks: pruned, removed };
}

function applyTo(instance, { CLAUDE_DIR, PROJECT_ROOT }) {

  instance.checkCascadeCLAUDEFiles = function checkCascadeCLAUDEFiles() {
    this.log('step', 'Validating Cascade CLAUDE.md files...');
    let found = 0, valid = 0;

    for (const entry of CASCADE_CLAUDE_FILES) {
      const fp = path.join(PROJECT_ROOT, entry.relPath);
      if (!fs.existsSync(fp)) {
        this.errors.push(`Cascade CLAUDE.md missing: ${entry.relPath}`);
        this.log('error', `Missing: ${entry.relPath}`);
        continue;
      }
      found++;
      const lines = fs.readFileSync(fp, 'utf8').split('\n').length;
      if (lines > entry.limit) {
        this.warnings.push(`Cascade CLAUDE.md over limit: ${entry.relPath} (${lines}/${entry.limit})`);
        this.log('warn', `Over limit: ${entry.relPath} (${lines}/${entry.limit})`);
      } else {
        valid++;
        this.results.checks.passed.push(`Cascade CLAUDE.md OK: ${entry.key} (${lines})`);
        this.log('ok', `OK: ${entry.relPath} (${lines} lines)`);
      }
    }

    // Root CLAUDE.md if distinct from SOT
    const rootMd = path.join(PROJECT_ROOT, 'CLAUDE.md');
    let expected = CASCADE_CLAUDE_FILES.length;
    if (rootMd !== path.join(PROJECT_ROOT, '.claude/CLAUDE.md') && fs.existsSync(rootMd)) {
      expected++;
      found++;
      const lines = fs.readFileSync(rootMd, 'utf8').split('\n').length;
      if (lines > 200) this.warnings.push(`Root CLAUDE.md over limit: ${lines} lines (limit 200)`);
      else { valid++; this.results.checks.passed.push(`Root CLAUDE.md OK (${lines})`); }
    }

    // webos/CLAUDE.md if webos/ present
    const webosDir = path.join(PROJECT_ROOT, 'webos');
    if (fs.existsSync(webosDir)) {
      expected++;
      const webosMd = path.join(webosDir, 'CLAUDE.md');
      if (!fs.existsSync(webosMd)) {
        this.warnings.push('webos/CLAUDE.md missing');
      } else {
        found++;
        const lines = fs.readFileSync(webosMd, 'utf8').split('\n').length;
        if (lines > 150) this.warnings.push(`webos/CLAUDE.md over limit: ${lines} lines (limit 150)`);
        else { valid++; this.results.checks.passed.push(`webos/CLAUDE.md OK (${lines})`); }
      }
    }
    this._cascadeClaudeMdScore = { found, valid, total: expected };
  };

  instance.checkCascadeIntegrity = function checkCascadeIntegrity() {
    this.log('step', 'Validating Cascade integrity...');
    try {
      const validatePath = path.join(CLAUDE_DIR, 'core', 'context', 'cascade-validate.js');
      const configPath = path.join(CLAUDE_DIR, 'core', 'context', 'cascade-config.js');

      if (!fs.existsSync(validatePath) || !fs.existsSync(configPath)) {
        this.warnings.push('Cascade: cascade-validate.js or cascade-config.js not found');
        this._cascadeIntegrityScore = 50;
        return;
      }

      const { validateConfig } = require(validatePath);
      const { CASCADE_CONFIG } = require(configPath);
      const result = validateConfig(CASCADE_CONFIG);

      if (result.errors.length === 0 && result.warnings.length === 0) {
        this.results.checks.passed.push('Cascade config: VALID');
        this.log('ok', 'Cascade config: VALID');
        this._cascadeIntegrityScore = 100;
      } else if (result.errors.length === 0) {
        result.warnings.forEach(w => this.warnings.push(`Cascade: ${w}`));
        this._cascadeIntegrityScore = 70;
      } else {
        result.errors.forEach(e => this.errors.push(`Cascade: ${e}`));
        result.warnings.forEach(w => this.warnings.push(`Cascade: ${w}`));
        this._cascadeIntegrityScore = 30;
      }

      const treePath = path.join(CLAUDE_DIR, 'core', 'context', 'context_tree.json');
      if (!fs.existsSync(treePath)) {
        this.warnings.push('Cascade: context_tree.json missing (run mais-start --fix to regenerate)');
        this._cascadeIntegrityScore = Math.max(0, this._cascadeIntegrityScore - 20);
      } else {
        try { JSON.parse(fs.readFileSync(treePath, 'utf8')); this.results.checks.passed.push('Cascade: context_tree.json valid'); }
        catch { this.warnings.push('Cascade: context_tree.json is invalid JSON'); this._cascadeIntegrityScore = Math.max(0, this._cascadeIntegrityScore - 20); }
      }
    } catch (e) {
      this.warnings.push(`Cascade integrity check failed: ${e.message}`);
      this._cascadeIntegrityScore = 0;
    }
  };

  instance.checkSettingsHooksDrift = function checkSettingsHooksDrift() {
    this.log('step', 'Checking settings hooks drift...');
    const templatePath = path.join(CLAUDE_DIR, 'settings.template.json');
    const localPath = path.join(CLAUDE_DIR, 'settings.local.json');

    if (!fs.existsSync(templatePath) || !fs.existsSync(localPath)) {
      this.warnings.push('Hooks drift: settings file(s) missing -- skipping check');
      this._hooksScore = 0;
      return;
    }

    let templateSettings, localSettings;
    try {
      templateSettings = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
      localSettings = JSON.parse(fs.readFileSync(localPath, 'utf8'));
    } catch (e) {
      this.warnings.push(`Hooks drift: parse error: ${e.message}`);
      this._hooksScore = 0;
      return;
    }

    const templateHooks = templateSettings.hooks || {};
    const localHooks = localSettings.hooks || {};
    const templateEvents = Object.keys(templateHooks);
    let matched = 0;

    for (const eventType of templateEvents) {
      if (!localHooks[eventType]) {
        this.warnings.push(`Hooks drift: event type "${eventType}" missing from local settings`);
        continue;
      }
      matched++;

      const templateCmds = (templateHooks[eventType] || [])
        .flatMap(b => b.hooks || []).filter(h => h.type === 'command');
      const localEntries = (localHooks[eventType] || [])
        .flatMap(b => b.hooks || []).filter(h => h.type === 'command');
      const localCmds = new Set(localEntries.map(h => h.command));

      for (const th of templateCmds) {
        if (!localCmds.has(th.command))
          this.warnings.push(`Hooks drift: command missing in "${eventType}": ${th.command}`);
      }

      for (const lh of localEntries) {
        if (isRetiredHook(lh, PROJECT_ROOT)) {
          this.warnings.push(`Hooks: retired hook in "${eventType}" (mais-start removes it): ${lh.command}`);
          continue;
        }
        const m = lh.command.match(/(?:node\s+|^)([^\s]+\.js)/);
        if (m && !fs.existsSync(path.join(PROJECT_ROOT, m[1]))) {
          this.errors.push(`Hooks: script not found for "${eventType}": ${m[1]}`);
          this.log('error', `Hook script missing: ${m[1]} (event: ${eventType})`);
        }
      }
    }

    this._hooksScore = templateEvents.length > 0
      ? Math.round((matched / templateEvents.length) * 100) : 100;

    if (this._hooksScore === 100) {
      this.results.checks.passed.push('Hooks drift: no missing event types');
      this.log('ok', 'Settings hooks: all event types present');
    } else {
      this.log('warn', `Settings hooks score: ${this._hooksScore}% event types present`);
    }
  };

  instance.reconcileHooks = function reconcileHooks() {
    this.log('step', 'Reconciling settings hooks...');
    const templatePath = path.join(CLAUDE_DIR, 'settings.template.json');
    const localPath = path.join(CLAUDE_DIR, 'settings.local.json');

    if (!fs.existsSync(templatePath) || !fs.existsSync(localPath)) {
      this.warnings.push('Hooks reconcile: settings file(s) missing -- skipping');
      return;
    }

    let templateSettings, localSettings;
    try {
      templateSettings = JSON.parse(fs.readFileSync(templatePath, 'utf8'));
      localSettings = JSON.parse(fs.readFileSync(localPath, 'utf8'));
    } catch (e) {
      this.warnings.push(`Hooks reconcile: parse error: ${e.message}`);
      return;
    }

    const templateHooks = templateSettings.hooks || {};
    const pruneResult = pruneRetiredHooks(localSettings.hooks, PROJECT_ROOT);
    const localHooks = pruneResult.hooks;
    let changed = pruneResult.removed.length > 0;
    for (const item of pruneResult.removed) {
      this.log('ok', `Hooks reconcile: removed retired hook from "${item.event}": ${item.hook}`);
    }

    try {
      fs.writeFileSync(localPath + '.hooks-backup.json', JSON.stringify(localSettings, null, 2));
    } catch (e) {
      this.warnings.push(`Hooks reconcile: backup write failed: ${e.message}`);
      return;
    }

    for (const [eventType, templateBlocks] of Object.entries(templateHooks)) {
      if (!localHooks[eventType]) {
        localHooks[eventType] = templateBlocks;
        changed = true;
        this.log('ok', `Hooks reconcile: added missing event type "${eventType}"`);
      } else {
        const localCmds = new Set(
          (localHooks[eventType] || []).flatMap(b => b.hooks || [])
            .filter(h => h.type === 'command').map(h => h.command)
        );
        for (const block of (templateBlocks || [])) {
          for (const hookEntry of (block.hooks || [])) {
            if (hookEntry.type === 'command' && !localCmds.has(hookEntry.command)) {
              if (localHooks[eventType][0] && localHooks[eventType][0].hooks)
                localHooks[eventType][0].hooks.push(hookEntry);
              else
                localHooks[eventType].push({ matcher: '', hooks: [hookEntry] });
              changed = true;
            }
          }
        }
      }
    }

    if (!changed) { this.log('ok', 'Hooks reconcile: no changes needed'); return; }

    localSettings.hooks = localHooks;
    const tmpPath = localPath + '.tmp';
    try {
      fs.writeFileSync(tmpPath, JSON.stringify(localSettings, null, 2));
      fs.renameSync(tmpPath, localPath);
      this.results.checks.passed.push('Hooks reconcile: settings.local.json updated');
      this.log('ok', 'Hooks reconcile: settings.local.json updated');
    } catch (e) {
      this.errors.push(`Hooks reconcile: atomic write failed: ${e.message}`);
      this.log('error', `Hooks reconcile write error: ${e.message}`);
      try { fs.unlinkSync(tmpPath); } catch { /* best-effort cleanup */ }
    }
  };

  instance.regenerateCascadeArtifacts = function regenerateCascadeArtifacts() {
    this.log('step', 'Regenerating Cascade artifacts...');
    try {
      const genPath = path.join(CLAUDE_DIR, 'core', 'scripts', 'build', 'context-tree-generator.js');
      if (fs.existsSync(genPath)) {
        const { generateContextTree } = require(genPath);
        generateContextTree();
        this.results.checks.passed.push('Cascade: context_tree.json regenerated');
        this.log('ok', 'context_tree.json regenerated');
      } else {
        this.warnings.push('Cascade: context-tree-generator.js not found -- skipping regeneration');
      }
    } catch (e) {
      this.warnings.push(`Cascade artifact regeneration failed: ${e.message}`);
    }

    try {
      const cachePath = path.join(CLAUDE_DIR, 'Framework', 'cache', 'cascade-cache.json');
      if (fs.existsSync(cachePath)) {
        fs.unlinkSync(cachePath);
        this.results.checks.passed.push('Cascade: cache invalidated');
        this.log('ok', 'Cascade cache invalidated');
      }
    } catch (e) {
      this.warnings.push(`Cascade cache invalidation failed: ${e.message}`);
    }
  };

  instance.checkSubprojectCLAUDEFiles = function checkSubprojectCLAUDEFiles() {
    const appsDir = path.join(PROJECT_ROOT, 'webos', 'src', 'apps');
    if (!fs.existsSync(appsDir)) return;
    try {
      for (const entry of fs.readdirSync(appsDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const appDir = path.join(appsDir, entry.name);
        if (fs.existsSync(path.join(appDir, 'CLAUDE.md'))) continue;
        let count = 0;
        try { count = fs.readdirSync(appDir).filter(f => f.endsWith('.ts') || f.endsWith('.svelte')).length; }
        catch { /* skip unreadable */ }
        if (count > 5)
          this.log('info', `Subproject suggestion: webos/src/apps/${entry.name} has ${count} TS/Svelte files but no CLAUDE.md`);
      }
    } catch (e) {
      this.warnings.push(`Subproject CLAUDE.md scan failed: ${e.message}`);
    }
  };
}

module.exports = { applyTo, pruneRetiredHooks, isRetiredHook };
