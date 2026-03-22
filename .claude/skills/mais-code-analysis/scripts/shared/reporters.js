'use strict';

const fs = require('fs');
const path = require('path');

// 5 levels up from scripts/shared/ -> .claude/skills/mais-code-analysis/scripts/shared/
const PROJECT_ROOT = path.resolve(__dirname, '../../../../../');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/reports/code-analysis');

function writeReport(result, tool, agent) {
  try {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  } catch (err) {
    throw new Error(`CA-REPORT-DIR: Cannot create reports directory: ${err.message}`);
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeAgent = (agent || 'manual').replace(/[^a-zA-Z0-9_-]/g, '_');
  const baseName = `${stamp}__${safeAgent}__${tool}`;
  const jsonPath = path.join(REPORTS_DIR, `${baseName}.json`);

  fs.writeFileSync(jsonPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');

  return path.relative(PROJECT_ROOT, jsonPath).replaceAll(path.sep, '/');
}

module.exports = { writeReport };
