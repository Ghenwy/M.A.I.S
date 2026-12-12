#!/usr/bin/env node
/**
 * MAIS+ Framework - mais-ui-a11y-tools script tests
 *
 * Covers scripts/a11y.js: contrast ratio against known WCAG reference values,
 * RTL and focus scans over a temp fixture, exit codes and usage errors.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT_PATH = path.resolve(__dirname, '../../../skills/mais-ui-a11y-tools/scripts/a11y.js');
const a11y = require(SCRIPT_PATH);

let failed = 0;

function pass(message) {
  console.log(`[PASS] ${message}`);
}

function fail(message) {
  failed += 1;
  console.log(`[FAIL] ${message}`);
}

function check(condition, message) {
  if (condition) {
    pass(message);
  } else {
    fail(message);
  }
}

function runCli(args) {
  const result = spawnSync(process.execPath, [SCRIPT_PATH, ...args], { encoding: 'utf8' });
  let json = null;
  try {
    json = JSON.parse(result.stdout);
  } catch (parseError) {
    json = null;
  }
  return { status: result.status, json, stderr: result.stderr };
}

function writeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-tools-test-'));
  const physicalCss = [
    '.card { margin-left: 8px; }',
    '.menu { position: absolute; left: 0; }',
    '.title { text-align: right; }',
    '.ok { margin-inline-start: 8px; border-left-radius: 0; }'
  ].join('\n');
  const noFocusCss = [
    'button { outline: none; }',
    'input { outline: 0; }'
  ].join('\n');
  const withFocusCss = [
    'a { outline: none; }',
    'a:focus-visible { outline: 2px solid; }'
  ].join('\n');
  const ignoredDir = path.join(root, 'node_modules', 'pkg');
  fs.mkdirSync(ignoredDir, { recursive: true });
  fs.writeFileSync(path.join(root, 'physical.css'), physicalCss);
  fs.writeFileSync(path.join(root, 'no-focus.css'), noFocusCss);
  fs.writeFileSync(path.join(root, 'with-focus.css'), withFocusCss);
  fs.writeFileSync(path.join(ignoredDir, 'vendor.css'), '.x { float: left; outline: none; }');
  return root;
}

// Contrast: reference values from the WCAG 2.x formula.
const black = a11y.parseColor('#000');
const white = a11y.parseColor('rgb(255, 255, 255)');
const maxRatio = a11y.contrastRatio(black, white);
check(Math.abs(maxRatio - 21) < 1e-9, 'black on white is exactly 21:1');

const sameRatio = a11y.contrastRatio(white, white);
check(sameRatio === 1, 'identical colors give 1:1');

const greyPass = a11y.checkContrast({ fg: '#767676', bg: '#ffffff' });
check(greyPass.ratio === 4.54 && greyPass.pass === true, '#767676 on white is 4.54 and passes AA');

const greyFail = a11y.checkContrast({ fg: '#777777', bg: '#ffffff' });
check(greyFail.ratio === 4.47 && greyFail.pass === false, '#777777 on white is 4.47 and fails AA (no rounding up)');

const greyLarge = a11y.checkContrast({ fg: '#777777', bg: '#ffffff', large: true });
check(greyLarge.required === 3 && greyLarge.pass === true, 'large text uses the 3:1 AA threshold');

const greyAaa = a11y.checkContrast({ fg: '#767676', bg: '#ffffff', level: 'AAA' });
check(greyAaa.required === 7 && greyAaa.pass === false, 'AAA requires 7:1 for normal text');

let alphaRejected = false;
try {
  a11y.parseColor('#00000080');
} catch (error) {
  alphaRejected = error instanceof a11y.UsageError;
}
check(alphaRejected, 'a color with alpha is rejected instead of guessed');

// CLI exit codes.
const cliPass = runCli(['contrast', '--fg', '#000', '--bg', '#fff']);
check(cliPass.status === 0 && cliPass.json && cliPass.json.ratio === 21, 'CLI contrast pass exits 0 with JSON');

const cliFail = runCli(['contrast', '--fg', '#777', '--bg', '#fff']);
check(cliFail.status === 1 && cliFail.json && cliFail.json.pass === false, 'CLI contrast fail exits 1 with JSON');

const cliMissing = runCli(['contrast', '--fg', '#777']);
check(cliMissing.status === 2 && cliMissing.json === null, 'CLI without --bg exits 2 and prints no JSON');

const cliUnknown = runCli(['nope']);
check(cliUnknown.status === 2 && /Usage/.test(cliUnknown.stderr), 'unknown command exits 2 with usage on stderr');

// Scans over a fixture.
const fixtureRoot = writeFixture();
try {
  const rtl = a11y.scanRtl(fixtureRoot);
  const rtlRules = rtl.findings.map(finding => finding.rule).sort();
  const expectedRules = ['inset-physical', 'margin-physical', 'text-align-physical'];
  check(JSON.stringify(rtlRules) === JSON.stringify(expectedRules), 'rtl finds the three physical declarations and nothing else');
  check(rtl.findings.every(finding => finding.file === 'physical.css'), 'rtl skips node_modules and logical properties');
  const marginFinding = rtl.findings.find(finding => finding.rule === 'margin-physical');
  check(marginFinding && marginFinding.line === 1, 'rtl reports the line number');

  const focus = a11y.scanFocus(fixtureRoot);
  check(focus.total === 2 && focus.findings.every(finding => finding.file === 'no-focus.css'), 'focus flags outline removal only in files without :focus-visible');
  check(focus.filesWithFocusVisible === 1, 'focus counts files that define :focus-visible');

  const cliRtl = runCli(['rtl', fixtureRoot]);
  check(cliRtl.status === 1 && cliRtl.json && cliRtl.json.total === 3, 'CLI rtl exits 1 when there are findings');

  const cliMissingDir = runCli(['focus', path.join(fixtureRoot, 'missing')]);
  check(cliMissingDir.status === 2, 'CLI focus on a missing directory exits 2');
} finally {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
}

process.exit(failed === 0 ? 0 : 1);
