#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Rules Drift Detector
 * Detects divergence between canonical rules and their copies across the framework.
 *
 * Usage:
 *   node rules-drift-detector.js --output json
 *   node rules-drift-detector.js --output text
 *   node rules-drift-detector.js --help
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readFile, fileExists } = require('../shared/file-utils');
const { generateHash } = require('../shared/sequence-manager');
const {
  emitGateResult,
  emitGateFailure,
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION
} = require('../shared/gate-emitter');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const RULES_DIR = path.join(PROJECT_ROOT, '.claude', 'rules');
const AGENTS_DIR = path.join(PROJECT_ROOT, '.claude', 'agents');
const CANONICAL_FILE = path.join(RULES_DIR, 'rules.md');
const GATE_ID = 'rules-drift';
const TARGET_SCOPE = '.claude/rules/**/*.md + .claude/agents/**/*.md';

const COPY_TARGETS = [
  path.join(AGENTS_DIR, 'shared', 'rules.md'),
  path.join(RULES_DIR, 'behaviour.md')
];

const HIGH_PRIORITY_PATTERNS = [
  { label: 'No simulation/fabrication', pattern: /never\s+simulate/i },
  { label: 'Evidence required', pattern: /evidence\s+required|runnability_gap/i },
  { label: 'ASCII 7-bit', pattern: /ascii\s+7[- ]?bit/i },
  { label: 'No innerHTML / JS-DOMXSS-001', pattern: /innerhtml|js-domxss-001/i }
];

function showHelp() {
  const help = [
    'MAIS+ Rules Drift Detector v1.0.0',
    '',
    'Usage: node rules-drift-detector.js [options]',
    '',
    'Options:',
    '  --output json|text  Output format (default: json)',
    '  --help              Show this help',
    '',
    'Exit codes: 0 = no drift, 1 = drift detected'
  ].join('\n');
  console.log(help);
}

function parseArgs(argv) {
  const args = { output: 'json' };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--output': args.output = argv[++i] || 'json'; break;
      case '--help': showHelp(); process.exit(0);
    }
  }
  return args;
}

function contentHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex').substring(0, 16);
}

function normalize(text) {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function parseH2Sections(content) {
  const sections = [];
  const lines = content.split('\n');
  let current = null;

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/);
    if (h2Match) {
      if (current) sections.push(current);
      current = { title: h2Match[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  return sections.map(s => ({
    title: s.title,
    text: s.lines.join('\n').trim(),
    hash: contentHash(normalize(s.lines.join('\n')))
  }));
}

function collectAgentMdFiles() {
  const results = [];
  if (!fs.existsSync(AGENTS_DIR)) return results;

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules') continue;
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        results.push(full);
      }
    }
  }

  walk(AGENTS_DIR);
  return results;
}

function findSectionMatch(fileContent, canonicalSection) {
  const normalizedCanonical = normalize(canonicalSection.text);
  if (normalizedCanonical.length < 20) return null;

  const fileSections = parseH2Sections(fileContent);
  const titleNorm = canonicalSection.title.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const fs of fileSections) {
    const fsTitleNorm = fs.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (fsTitleNorm === titleNorm) {
      const copyHash = contentHash(normalize(fs.text));
      return {
        copy_hash: copyHash,
        drift: copyHash !== canonicalSection.hash
      };
    }
  }
  return null;
}

function scanForHighPriority(filePath, fileContent, canonicalSections) {
  const results = [];
  const relPath = path.relative(PROJECT_ROOT, filePath);

  for (const hp of HIGH_PRIORITY_PATTERNS) {
    if (!hp.pattern.test(fileContent)) continue;

    const canonicalSection = canonicalSections.find(s =>
      hp.pattern.test(s.text)
    );
    if (!canonicalSection) continue;

    const lines = fileContent.split('\n');
    const matchLines = [];
    for (let i = 0; i < lines.length; i++) {
      if (hp.pattern.test(lines[i])) {
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 2);
        matchLines.push(lines.slice(start, end).join('\n'));
      }
    }

    const copyText = matchLines.join('\n');
    const copyHash = contentHash(normalize(copyText));

    const canonicalLines = canonicalSection.text.split('\n');
    const canonicalMatchLines = [];
    for (let i = 0; i < canonicalLines.length; i++) {
      if (hp.pattern.test(canonicalLines[i])) {
        const start = Math.max(0, i - 1);
        const end = Math.min(canonicalLines.length, i + 2);
        canonicalMatchLines.push(canonicalLines.slice(start, end).join('\n'));
      }
    }
    const canonicalSnippetHash = contentHash(normalize(canonicalMatchLines.join('\n')));

    results.push({
      section_title: canonicalSection.title + ' [' + hp.label + ']',
      canonical_hash: canonicalSnippetHash,
      copy_file: relPath,
      copy_hash: copyHash,
      drift: copyHash !== canonicalSnippetHash,
      severity: copyHash !== canonicalSnippetHash ? 'WARN' : 'INFO'
    });
  }
  return results;
}

function run(argv) {
  if (!fileExists(CANONICAL_FILE)) {
    throw new Error(`Canonical rules.md not found: ${CANONICAL_FILE}`);
  }

  const canonicalContent = readFile(CANONICAL_FILE);
  const canonicalSections = parseH2Sections(canonicalContent);
  const drifts = [];

  for (const target of COPY_TARGETS) {
    if (!fileExists(target)) continue;
    const content = readFile(target);
    const relPath = path.relative(PROJECT_ROOT, target);

    for (const section of canonicalSections) {
      const match = findSectionMatch(content, section);
      if (match) {
        drifts.push({
          section_title: section.title,
          canonical_hash: section.hash,
          copy_file: relPath,
          copy_hash: match.copy_hash,
          drift: match.drift,
          severity: match.drift ? 'WARN' : 'INFO'
        });
      }
    }

    const hpResults = scanForHighPriority(target, content, canonicalSections);
    for (const hp of hpResults) {
      const already = drifts.some(d => d.copy_file === hp.copy_file && d.section_title.startsWith(hp.section_title.split(' [')[0]));
      if (!already) drifts.push(hp);
    }
  }

  const agentFiles = collectAgentMdFiles();
  for (const agentFile of agentFiles) {
    if (COPY_TARGETS.includes(agentFile)) continue;
    const content = readFile(agentFile);
    const hpResults = scanForHighPriority(agentFile, content, canonicalSections);
    drifts.push(...hpResults);
  }

  const hasDrift = drifts.some(d => d.drift);

  return {
    gate_id: GATE_ID,
    status: hasDrift ? 'FAIL' : 'PASS',
    exit_code: hasDrift ? 1 : 0,
    version: GATE_RESULT_VERSION,
    scanned_at: new Date().toISOString(),
    canonical_sections: canonicalSections.length,
    copies_found: drifts.length,
    drifts,
    pass: !hasDrift,
    summary: {
      message: hasDrift
        ? `${drifts.filter(d => d.drift).length} rule drift(s) detected`
        : `No rules drift detected across ${drifts.length} matched copies/snippets`,
      totals: {
        canonical_sections: canonicalSections.length,
        copies_found: drifts.length,
        drifts: drifts.filter(d => d.drift).length
      }
    },
    evidence: {
      generated_at: new Date().toISOString(),
      producer: 'rules-drift-detector',
      target_scope: TARGET_SCOPE,
      files_scanned: drifts.length,
      violations_count: drifts.filter(d => d.drift).length
    },
    schema: GATE_RESULT_SCHEMA,
    text_lines: drifts.map(drift => {
      const status = drift.drift ? 'DRIFT' : 'OK';
      return `${status} ${drift.copy_file} :: ${drift.section_title}`;
    })
  };
}

if (require.main === module) {
  const args = parseArgs(process.argv);
  try {
    const result = run(process.argv);
    emitGateResult(result, { format: args.output });
    process.exit(result.exit_code);
  } catch (error) {
    emitGateFailure({
      gateId: GATE_ID,
      format: args.output,
      exitCode: 1,
      message: 'Rules drift detector failed before producing a valid result',
      errorMessage: error.message,
      errorDetails: {
        stack: error.stack
      },
      producer: 'rules-drift-detector',
      targetScope: TARGET_SCOPE,
      legacy: {
        pass: false,
        drifts: [],
        summary: {
          message: 'Rules drift detector failed before producing a valid result',
          totals: {
            canonical_sections: 0,
            copies_found: 0,
            drifts: 0
          }
        }
      }
    });
    process.exit(1);
  }
}

module.exports = { run, parseH2Sections, contentHash, normalize };
