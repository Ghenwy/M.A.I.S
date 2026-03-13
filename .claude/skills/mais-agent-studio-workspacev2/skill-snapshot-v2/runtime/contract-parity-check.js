'use strict';

const fs = require('fs');
const path = require('path');
const { CONTRACT, SKILL_DIR, WORKSPACE_DIR } = require('./studio-contract');

function mustContain(text, needle, label, errors) {
  if (!text.includes(needle)) {
    errors.push(label + ' missing: ' + needle);
  }
}

function runContractParityCheck() {
  const errors = [];
  const warnings = [];
  const skillText = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
  const gradingText = fs.readFileSync(path.join(SKILL_DIR, 'references', 'grading-system.md'), 'utf8');

  mustContain(skillText, 'name: ' + CONTRACT.skill_name, 'SKILL frontmatter', errors);
  mustContain(skillText, CONTRACT.workspace_name, 'workspace reference', errors);
  mustContain(skillText, 'v' + CONTRACT.version, 'version reference', warnings);
  mustContain(skillText, 'opus/sonnet', 'master model parity', errors);
  mustContain(skillText, 'taskId', 'task grading schema parity', errors);

  mustContain(gradingText, 'Phase 3', 'grading system', errors);
  mustContain(gradingText, '95-100', 'grade threshold S+', warnings);
  mustContain(gradingText, 'taskId', 'grading JSON schema', errors);

  const workspaceExists = fs.existsSync(WORKSPACE_DIR);
  if (!workspaceExists) {
    errors.push('workspace missing: ' + WORKSPACE_DIR);
  }

  return { valid: errors.length === 0, errors, warnings };
}

if (require.main === module) {
  const result = runContractParityCheck();
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.valid ? 0 : 1);
}

module.exports = { runContractParityCheck };
