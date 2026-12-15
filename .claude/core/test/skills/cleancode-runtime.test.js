#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-cleancode-enforcement runtime analyzer tests
 *
 * Covers the innerHTML rule (security.md, JS-DOMXSS-001) on plain JS and on TS files.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const ANALYZERS_PATH = path.resolve(__dirname, '../../../skills/mais-cleancode-enforcement/scripts/runtime-analyzers.js');
const { analyzeFiles } = require(ANALYZERS_PATH);

let failed = 0;

function check(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    return;
  }
  failed += 1;
  console.log(`[FAIL] ${message}`);
}

function ruleIds(result) {
  return result.findings.map(finding => finding.rule_id);
}

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-cleancode-'));
try {
  const jsSink = path.join(fixtureRoot, 'render.js');
  const tsSink = path.join(fixtureRoot, 'render.ts');
  const jsClean = path.join(fixtureRoot, 'safe.js');
  fs.writeFileSync(jsSink, 'function render(el, html) {\n  el.innerHTML = html;\n}\nmodule.exports = { render };\n');
  fs.writeFileSync(tsSink, 'export function render(el: HTMLElement, html: string): void {\n  el.innerHTML = html;\n}\n');
  fs.writeFileSync(jsClean, '// innerHTML = is only named in this comment\nfunction render(el, text) {\n  el.textContent = text;\n}\nmodule.exports = { render };\n');
  const toProjectPath = file => path.relative(fixtureRoot, file);

  const jsResult = analyzeFiles([jsSink], 'javascript', {}, toProjectPath);
  check(ruleIds(jsResult).includes('JS-DOMXSS-001'), 'plain JS file with innerHTML= gets JS-DOMXSS-001');
  const jsFinding = jsResult.findings.find(finding => finding.rule_id === 'JS-DOMXSS-001');
  check(jsFinding && jsFinding.severity === 'critical', 'JS-DOMXSS-001 is critical');

  const tsResult = analyzeFiles([tsSink], 'typescript', {}, toProjectPath);
  const tsIds = ruleIds(tsResult);
  check(tsIds.includes('TS-DOMXSS-001') && !tsIds.includes('JS-DOMXSS-001'), 'TS file keeps TS-DOMXSS-001 and is reported once');

  const cleanResult = analyzeFiles([jsClean], 'javascript', {}, toProjectPath);
  check(!ruleIds(cleanResult).some(id => /DOMXSS/.test(id)), 'innerHTML inside a comment is not reported');
} finally {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
}

process.exit(failed === 0 ? 0 : 1);
