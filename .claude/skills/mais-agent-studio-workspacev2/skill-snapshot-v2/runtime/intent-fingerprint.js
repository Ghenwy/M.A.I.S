'use strict';

const fs = require('fs');
const path = require('path');
const { parseFrontmatter } = require('../shared/frontmatter-parser');
const lib = require('./agent-eval-lib');

function unique(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

function normalizeWords(text) {
  return unique(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9_\s-]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 4)
  );
}

function captureSection(description, startToken, endToken) {
  const source = description || '';
  const start = source.search(startToken);
  if (start === -1) return '';
  const sliced = source.slice(start);
  const end = endToken ? sliced.search(endToken) : -1;
  return (end === -1 ? sliced : sliced.slice(0, end)).trim();
}

function parseDescription(description) {
  return {
    mustUse: captureSection(description, /MUST BE USED/i, /Do NOT use|NEVER USE FOR|DELEGATE/i),
    doNotUse: captureSection(description, /Do NOT use/i, /NEVER USE FOR|DELEGATE/i),
    neverUse: captureSection(description, /NEVER USE FOR/i, /DELEGATE/i),
    delegate: captureSection(description, /DELEGATE/i, null)
  };
}

function extractApCodes(text) {
  return unique((text.match(/\bAP-[A-Z_]+-\d+\b/g) || []));
}

function extractMarkdownSection(body, header) {
  const pattern = new RegExp('^##\\s+' + header.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'm');
  const match = body.match(pattern);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = body.slice(start);
  const nextHeader = rest.search(/^##\s+/m);
  return (nextHeader === -1 ? rest : rest.slice(0, nextHeader)).trim();
}

function buildIntentFingerprint(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const { frontmatter, body } = parseFrontmatter(content);
  const fm = lib.normalizeFrontmatter(frontmatter) || {};
  const agentName = path.basename(filePath, '.md');
  const tier = lib.detectTier(agentName);
  const description = parseDescription(fm.description || '');
  const taskFlow = extractMarkdownSection(body, 'Task Flow');
  const mustNot = extractMarkdownSection(body, 'Must Not');
  const escalation = extractMarkdownSection(body, 'Escalation');

  return {
    agent_name: agentName,
    tier,
    token_estimate: Math.round(content.length / 4),
    tools: fm.tools || [],
    skills: fm.skills || [],
    description,
    positive_triggers: normalizeWords(description.mustUse),
    negative_triggers: normalizeWords(description.doNotUse + ' ' + description.neverUse),
    delegate_targets: normalizeWords(description.delegate),
    task_flow_keywords: normalizeWords(taskFlow),
    must_not_keywords: normalizeWords(mustNot),
    escalation_keywords: normalizeWords(escalation),
    ap_codes: extractApCodes(body),
    tone_markers: unique((body.match(/\b(block|escalate|forbidden|mandatory|zero-tolerance)\b/gi) || []).map(value => value.toLowerCase()))
  };
}

if (require.main === module) {
  const fileArg = process.argv.find(arg => arg.startsWith('--file='));
  if (!fileArg) {
    console.error('Usage: node intent-fingerprint.js --file=/abs/path/to/agent.md');
    process.exit(1);
  }
  console.log(JSON.stringify(buildIntentFingerprint(fileArg.split('=')[1]), null, 2));
}

module.exports = { buildIntentFingerprint };
