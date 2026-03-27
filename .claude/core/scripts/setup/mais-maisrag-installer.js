#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MaisRag Installer -- standalone module for interactive survey and asset installation.
 * Called by mais-maisrag-checker when maisrag/ is present but not installed in .claude/.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

const RAG_AGENTS = [
  'mais_rag_analyst', 'mais_rag_explorer',
  'mais_rag_updater', 'mais_rag_validator', 'mais_rag_verifier'
];

const RAG_SKILLS = ['mais-rag-gen', 'mais-rag-use', 'mais-rag-health'];

// The path that works in maisrag/.claude/skills/ but breaks when copied to .claude/skills/
const YAML_IO_BROKEN_PATH = "new URL('../../../../src/domain/schemas/index.js', import.meta.url).pathname";
// The corrected path for the installed location (4 levels up from .claude/skills/*/scripts/ -> PROJECT_ROOT -> maisrag/)
const YAML_IO_FIXED_PATH = "new URL('../../../../maisrag/src/domain/schemas/index.js', import.meta.url).pathname";

// ─── ANSI colors (same palette as mais-start.js) ────────────────────────────

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', cyan: '\x1b[36m',
  green: '\x1b[32m', yellow: '\x1b[33m', dim: '\x1b[2m'
};

// ─── readline helper ─────────────────────────────────────────────────────────

function askQuestion(rl, question) {
  return new Promise(resolve => rl.question(question, resolve));
}

// ─── UI helpers ──────────────────────────────────────────────────────────────

function printBox(lines) {
  const width = 64;
  const border = '+' + '-'.repeat(width) + '+';
  const padLine = (raw) => {
    const visible = raw.replace(/\x1b\[[0-9;]*m/g, '');
    const padding = Math.max(0, width - 2 - visible.length);
    return '|  ' + raw + ' '.repeat(padding) + '|';
  };
  console.log('');
  console.log('  ' + border);
  for (const line of lines) console.log('  ' + padLine(line));
  console.log('  ' + border);
}

// ─── restart banner ──────────────────────────────────────────────────────────

function printRestartBanner() {
  const width = 64;
  const heavyBorder = '+' + '='.repeat(width) + '+';
  const emptyRow = '|' + ' '.repeat(width) + '|';
  const padLine = (raw) => {
    const visible = raw.replace(/\x1b\[[0-9;]*m/g, '');
    const padding = Math.max(0, width - 2 - visible.length);
    return '|  ' + raw + ' '.repeat(padding) + '|';
  };
  console.log('');
  console.log('  ' + C.yellow + heavyBorder + C.reset);
  console.log('  ' + C.yellow + emptyRow + C.reset);
  console.log('  ' + padLine(`${C.yellow}${C.bold}[!] RESTART REQUIRED${C.reset} -- agents inactive until relaunch`));
  console.log('  ' + C.yellow + emptyRow + C.reset);
  console.log('  ' + padLine('5 agents written to .claude/agents/ but Claude Code'));
  console.log('  ' + padLine('will NOT load them until this session is restarted.'));
  console.log('  ' + C.yellow + emptyRow + C.reset);
  console.log('  ' + padLine(`  ${C.bold}->${C.reset} Quit Claude Code and reopen to activate agents.`));
  console.log('  ' + padLine(`  ${C.bold}->${C.reset} Then: ${C.cyan}/mais-rag-gen${C.reset} to index your codebase.`));
  console.log('  ' + C.yellow + emptyRow + C.reset);
  console.log('  ' + C.yellow + heavyBorder + C.reset);
  console.log('');
}

// ─── file manifest ───────────────────────────────────────────────────────────

function buildFileManifest(ragSrcDir, claudeDir) {
  const entries = [];

  for (const agent of RAG_AGENTS) {
    entries.push({
      src: path.join(ragSrcDir, 'agents', `${agent}.md`),
      dst: path.join(claudeDir, 'agents', `${agent}.md`),
      label: `agents/${agent}.md`
    });
  }

  for (const skill of RAG_SKILLS) {
    const skillSrc = path.join(ragSrcDir, 'skills', skill);
    const skillDst = path.join(claudeDir, 'skills', skill);
    if (!fs.existsSync(skillSrc)) continue;

    const skillMd = path.join(skillSrc, 'SKILL.md');
    if (fs.existsSync(skillMd)) {
      entries.push({ src: skillMd, dst: path.join(skillDst, 'SKILL.md'), label: `skills/${skill}/SKILL.md` });
    }

    const scriptsSrc = path.join(skillSrc, 'scripts');
    if (!fs.existsSync(scriptsSrc)) continue;
    for (const f of fs.readdirSync(scriptsSrc)) {
      if (!f.endsWith('.js') && f !== 'package.json') continue;
      entries.push({
        src: path.join(scriptsSrc, f),
        dst: path.join(skillDst, 'scripts', f),
        label: `skills/${skill}/scripts/${f}`
      });
    }
  }

  return entries;
}

// ─── detailed file list (exported for survey option [3]) ─────────────────────

function showDetailedFileList(ragSrcDir, claudeDir) {
  const manifest = buildFileManifest(ragSrcDir, claudeDir);
  console.log('');
  console.log(`  ${C.bold}Files to be installed:${C.reset}`);
  for (const entry of manifest) {
    const existsMark = fs.existsSync(entry.dst) ? ` ${C.yellow}(already exists)${C.reset}` : '';
    console.log(`    ${C.dim}${entry.label}${C.reset}${existsMark}`);
  }
  console.log(`  ${C.dim}Total: ${manifest.length} files${C.reset}`);
  console.log('');
}

// ─── survey ──────────────────────────────────────────────────────────────────

async function runMaisRagSurvey(ragSrcDir, claudeDir, projectRoot) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const showMenu = () => {
    printBox([
      `${C.bold}MaisRag -- Agentic RAG System${C.reset}`,
      `${C.dim}Detected: maisrag/ present, not yet installed in .claude/${C.reset}`,
      '',
      'Hierarchical YAML-based code intelligence:',
      '5 haiku agents + 3 skills (gen, retrieval, health).',
      'Zero vector embeddings -- pure YAML navigation.',
      '',
      'What gets installed into .claude/:',
      `  ${C.green}5 agents${C.reset}  ->  .claude/agents/mais_rag_*.md`,
      `  ${C.green}3 skills${C.reset}  ->  .claude/skills/mais-rag-{gen,use,health}/`,
      `  ${C.dim}11 scripts + 3 SKILL.md + ESM config + module links${C.reset}`,
      '',
      `  ${C.cyan}[1]${C.reset}  Install MaisRag`,
      `  ${C.cyan}[2]${C.reset}  Skip for now`,
      `  ${C.cyan}[3]${C.reset}  Show detailed file list`,
      `  ${C.cyan}[4]${C.reset}  Install with custom configuration`,
    ]);
  };

  let choice = '';
  while (true) {
    showMenu();
    choice = (await askQuestion(rl, '  Select [1-4]: ')).trim();
    if (['1', '2', '3', '4'].includes(choice)) {
      if (choice === '3') {
        showDetailedFileList(ragSrcDir, claudeDir);
        continue; // back to menu
      }
      break;
    }
    console.log(`  ${C.yellow}Invalid choice. Enter 1, 2, 3, or 4.${C.reset}`);
  }

  if (choice === '2') {
    rl.close();
    return { action: 'skip' };
  }

  // Options [1] and [4]: collect configuration -- ragOutputPath is mandatory, no default
  console.log('');
  let ragOutputPath = '';
  while (!ragOutputPath) {
    const ragInput = (await askQuestion(
      rl,
      '  RAG output directory (where YAML docs will be generated)\n  (required, no default): '
    )).trim();
    if (!ragInput) {
      console.log(`  ${C.yellow}Output path is required. Please provide a directory name.${C.reset}`);
      continue;
    }
    ragOutputPath = ragInput;
  }

  console.log('');
  const sourceInput = (await askQuestion(
    rl,
    '  Source paths to analyze, comma-separated (e.g.: webos/src,.claude/core)\n  [default: . (entire project)]: '
  )).trim();
  const sourcePaths = sourceInput
    ? sourceInput.split(',').map(p => p.trim()).filter(Boolean)
    : ['.'];

  rl.close();
  return { action: 'install', ragOutputPath, sourcePaths };
}

// ─── atomic file operations ──────────────────────────────────────────────────

function copyFileAtomic(src, dst) {
  const dstDir = path.dirname(dst);
  if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
  const tmp = dst + '.install-tmp';
  fs.writeFileSync(tmp, fs.readFileSync(src));
  fs.renameSync(tmp, dst);
}

function fixYamlIoPath(dstPath) {
  if (!fs.existsSync(dstPath)) return false;
  const content = fs.readFileSync(dstPath, 'utf8');
  if (!content.includes(YAML_IO_BROKEN_PATH)) return false;
  const fixed = content.replace(YAML_IO_BROKEN_PATH, YAML_IO_FIXED_PATH);
  const tmp = dstPath + '.patch-tmp';
  fs.writeFileSync(tmp, fixed, 'utf8');
  fs.renameSync(tmp, dstPath);
  return true;
}

function ensureEsmPackageJson(scriptsDir) {
  const pkgPath = path.join(scriptsDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    let existing;
    try { existing = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); }
    catch { existing = {}; }
    if (existing.type === 'module') return;
    existing.type = 'module';
    const tmp = pkgPath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(existing, null, 2));
    fs.renameSync(tmp, pkgPath);
    return;
  }
  const tmp = pkgPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ type: 'module' }, null, 2));
  fs.renameSync(tmp, pkgPath);
}

function ensureNodeModulesLink(scriptsDir, projectRoot) {
  const linkPath = path.join(scriptsDir, 'node_modules');
  const targetAbsolute = path.join(projectRoot, 'maisrag', 'node_modules');
  if (!fs.existsSync(targetAbsolute)) return false;
  if (fs.existsSync(linkPath)) {
    const stat = fs.lstatSync(linkPath);
    return stat.isSymbolicLink();
  }
  const relTarget = path.relative(scriptsDir, targetAbsolute);
  fs.symlinkSync(relTarget, linkPath, 'dir');
  return true;
}

function writeSettingsMaisRag(settingsPath, ragOutputPath, sourcePaths) {
  let settings = {};
  if (fs.existsSync(settingsPath)) {
    try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); }
    catch { settings = {}; }
  }
  if (settings.mais_rag) return; // already present, do not overwrite
  settings.mais_rag = { registrations: [], ragOutputPath, sourcePaths };
  const tmp = settingsPath + '.rag-tmp';
  fs.writeFileSync(tmp, JSON.stringify(settings, null, 2));
  fs.renameSync(tmp, settingsPath);
}

function writeTemplatesMaisRag(templatePath) {
  if (!fs.existsSync(templatePath)) return;
  let template;
  try { template = JSON.parse(fs.readFileSync(templatePath, 'utf8')); }
  catch { return; }
  if (template.mais_rag) return;
  template.mais_rag = {
    registrations: [],
    ragOutputPath: '__RAG_OUTPUT_PATH__',
    sourcePaths: []
  };
  const tmp = templatePath + '.rag-tmp';
  fs.writeFileSync(tmp, JSON.stringify(template, null, 2));
  fs.renameSync(tmp, templatePath);
}

function tryRegenerateIndexes(claudeDir, log) {
  const agentIndexer = path.join(claudeDir, 'core', 'scripts', 'build', 'agent-indexer.js');
  const skillsIndexer = path.join(claudeDir, 'core', 'scripts', 'build', 'skills-indexer.js');

  if (fs.existsSync(agentIndexer)) {
    try {
      execSync(`node "${agentIndexer}"`, { stdio: 'pipe', timeout: 30000 });
      log('ok', 'agents.json index regenerated');
    } catch (e) {
      log('warn', `Agent indexer: ${e.message.substring(0, 60)}`);
    }
  }

  if (fs.existsSync(skillsIndexer)) {
    try {
      execSync(`node "${skillsIndexer}"`, { stdio: 'pipe', timeout: 30000 });
      log('ok', 'skills.json index regenerated');
    } catch (e) {
      log('warn', `Skills indexer: ${e.message.substring(0, 60)}`);
    }
  }
}

// ─── main install function ───────────────────────────────────────────────────

async function installMaisRag(config, claudeDir, projectRoot, log) {
  const { ragOutputPath, sourcePaths } = config;
  const ragSrcDir = path.join(projectRoot, 'maisrag', '.claude');
  let copiedCount = 0;

  log('step', 'Installing MaisRag assets...');

  // 1. Copy agents
  for (const agent of RAG_AGENTS) {
    const src = path.join(ragSrcDir, 'agents', `${agent}.md`);
    const dst = path.join(claudeDir, 'agents', `${agent}.md`);
    if (!fs.existsSync(src)) { log('warn', `Agent source missing: ${agent}.md`); continue; }
    copyFileAtomic(src, dst);
    copiedCount++;
    log('ok', `Agent installed: ${agent}.md`);
  }

  // 2. Copy skill dirs (SKILL.md + scripts/*.js)
  for (const skill of RAG_SKILLS) {
    const skillSrc = path.join(ragSrcDir, 'skills', skill);
    const skillDst = path.join(claudeDir, 'skills', skill);
    if (!fs.existsSync(skillSrc)) { log('warn', `Skill source missing: ${skill}`); continue; }

    const srcSkillMd = path.join(skillSrc, 'SKILL.md');
    if (fs.existsSync(srcSkillMd)) {
      copyFileAtomic(srcSkillMd, path.join(skillDst, 'SKILL.md'));
      copiedCount++;
    }

    const scriptsSrc = path.join(skillSrc, 'scripts');
    const scriptsDst = path.join(skillDst, 'scripts');
    if (fs.existsSync(scriptsSrc)) {
      if (!fs.existsSync(scriptsDst)) fs.mkdirSync(scriptsDst, { recursive: true });
      for (const f of fs.readdirSync(scriptsSrc)) {
        if (!f.endsWith('.js') && f !== 'package.json') continue;
        copyFileAtomic(path.join(scriptsSrc, f), path.join(scriptsDst, f));
        copiedCount++;
      }
    }

    log('ok', `Skill installed: ${skill}`);
  }

  // 3. Fix yaml-io.js schema path (critical: broken relative path after copy)
  const yamlIoDst = path.join(claudeDir, 'skills', 'mais-rag-gen', 'scripts', 'yaml-io.js');
  const patched = fixYamlIoPath(yamlIoDst);
  if (patched) log('ok', 'yaml-io.js schema path corrected for installed location');

  // 4. Ensure ESM package.json + node_modules symlink per scripts dir
  for (const skill of RAG_SKILLS) {
    const scriptsDst = path.join(claudeDir, 'skills', skill, 'scripts');
    if (!fs.existsSync(scriptsDst)) continue;
    ensureEsmPackageJson(scriptsDst);
    const linked = ensureNodeModulesLink(scriptsDst, projectRoot);
    if (!linked) log('warn', `node_modules not linked for ${skill} -- run: cd maisrag && npm install`);
  }

  // 5. Update settings
  const localSettings = path.join(claudeDir, 'settings.local.json');
  const templateSettings = path.join(claudeDir, 'settings.template.json');
  writeSettingsMaisRag(localSettings, ragOutputPath, sourcePaths);
  writeTemplatesMaisRag(templateSettings);
  log('ok', 'settings.local.json: mais_rag section added');

  // 6. Regenerate indexes (non-blocking)
  tryRegenerateIndexes(claudeDir, log);

  console.log('');
  console.log(`  ${C.green}[OK]${C.reset} MaisRag installed: ${copiedCount} files`);
  console.log(`  RAG output path : ${C.cyan}${ragOutputPath}${C.reset}`);
  console.log(`  Source paths    : ${C.cyan}${sourcePaths.join(', ')}${C.reset}`);
  printRestartBanner();
}

// ─── exports ─────────────────────────────────────────────────────────────────

module.exports = { runMaisRagSurvey, installMaisRag, showDetailedFileList };
