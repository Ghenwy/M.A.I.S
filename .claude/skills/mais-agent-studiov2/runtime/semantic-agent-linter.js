'use strict';

const fs = require('fs');
const path = require('path');
const { parseFrontmatter } = require('../shared/frontmatter-parser');
const lib = require('./agent-eval-lib');
const { CONTRACT, PROJECT_ROOT } = require('./studio-contract');

function blockContent(body, header) {
  const pattern = new RegExp('^##\\s+' + header.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'm');
  const match = body.match(pattern);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = body.slice(start);
  const nextHeader = rest.search(/^##\s+/m);
  return (nextHeader === -1 ? rest : rest.slice(0, nextHeader)).trim();
}

function extractApCodes(text) {
  return Array.from(new Set((text.match(/\bAP-[A-Z_]+-\d+\b/g) || [])));
}

function extractDescriptionSegments(description) {
  const text = description || '';
  const sections = {
    mustUse: '',
    doNotUse: '',
    neverUse: '',
    delegate: ''
  };
  const patterns = [
    { key: 'mustUse', re: /MUST BE USED[\s\S]*?(?=Do NOT use|NEVER USE FOR|DELEGATE|$)/i },
    { key: 'doNotUse', re: /Do NOT use[\s\S]*?(?=NEVER USE FOR|DELEGATE|$)/i },
    { key: 'neverUse', re: /NEVER USE FOR[\s\S]*?(?=DELEGATE|$)/i },
    { key: 'delegate', re: /DELEGATE[\s\S]*$/i }
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern.re);
    if (match) sections[pattern.key] = match[0];
  }
  return sections;
}

function splitKeywords(text) {
  return Array.from(new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9_\s-]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 4)
  ));
}

function validateSkillsExist(skills) {
  const skillsDir = path.join(PROJECT_ROOT, '.claude', 'skills');
  const available = fs.existsSync(skillsDir)
    ? new Set(fs.readdirSync(skillsDir))
    : new Set();
  return (skills || []).filter(skill => !available.has(skill));
}

function lintAgentFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const { frontmatter, body } = parseFrontmatter(content);
  const fm = lib.normalizeFrontmatter(frontmatter);
  const agentName = path.basename(filePath, '.md');
  const tier = lib.detectTier(agentName);
  const frontmatterValidation = lib.validateFrontmatter(fm, tier, agentName);
  const errors = [...frontmatterValidation.errors];
  const warnings = [...frontmatterValidation.warnings];
  const findings = [];

  const description = fm ? (fm.description || '') : '';
  const descriptionSegments = extractDescriptionSegments(description);
  const missingDescriptionParts = Object.entries(descriptionSegments)
    .filter(([, value]) => !value.trim())
    .map(([key]) => key);
  if (missingDescriptionParts.length > 0) {
    errors.push('Description missing segments: ' + missingDescriptionParts.join(', '));
  }

  const mustNotBlock = blockContent(body, 'Must Not');
  const taskFlowBlock = blockContent(body, 'Task Flow');
  const contradictions = [];
  if (/orchestration/i.test(descriptionSegments.neverUse) && /(dispatch|delegate|Agent tool|subagent)/i.test(taskFlowBlock)) {
    contradictions.push('Description forbids orchestration while Task Flow delegates work');
  }
  if (/do not modify|never modify/i.test(mustNotBlock) && /(edit|write|patch)/i.test(taskFlowBlock)) {
    contradictions.push('Must Not forbids modification while Task Flow instructs edits');
  }
  if (contradictions.length > 0) {
    errors.push(...contradictions);
  }

  const mustUseKeywords = splitKeywords(descriptionSegments.mustUse);
  const negativeKeywords = splitKeywords(descriptionSegments.doNotUse + ' ' + descriptionSegments.neverUse);
  const overlaps = mustUseKeywords.filter(keyword => negativeKeywords.includes(keyword));
  if (overlaps.length > 0) {
    warnings.push('Trigger overlap detected: ' + overlaps.slice(0, 8).join(', '));
  }

  const missingSkills = validateSkillsExist(fm ? fm.skills : []);
  if (missingSkills.length > 0) {
    errors.push('Unknown skills referenced: ' + missingSkills.join(', '));
  }

  const allAllowedApCodes = new Set(Object.values(CONTRACT.domain_ap_codes).flat());
  const unknownApCodes = extractApCodes(body).filter(code => !allAllowedApCodes.has(code));
  if (unknownApCodes.length > 0) {
    warnings.push('Unknown AP codes: ' + unknownApCodes.join(', '));
  }

  const insecurePatterns = [
    /npm install/i,
    /pip install/i,
    /package-lock\.json/i,
    /package\.json/i,
    /rm\s+-rf/i,
    /file:\/\//i
  ];
  for (const re of insecurePatterns) {
    if (re.test(body)) {
      findings.push({ type: 'security', severity: 'high', message: 'Insecure or fragile pattern: ' + re });
    }
  }

  return {
    valid: errors.length === 0,
    agentName,
    tier,
    errors,
    warnings,
    findings,
    descriptionSegments
  };
}

if (require.main === module) {
  const fileArg = process.argv.find(arg => arg.startsWith('--file='));
  if (!fileArg) {
    console.error('Usage: node semantic-agent-linter.js --file=/abs/path/to/agent.md');
    process.exit(1);
  }
  const result = lintAgentFile(fileArg.split('=')[1]);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.valid ? 0 : 1);
}

module.exports = { lintAgentFile };
