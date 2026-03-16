'use strict';

const { findDeadCode } = require('./dead-code.js');
const { detectMemoryLeaks } = require('./memory-leaks.js');
const { findDuplicateCode } = require('./duplicate-code.js');
const { writeReport } = require('./shared/reporters.js');

const TOOLS = { findDeadCode, detectMemoryLeaks, findDuplicateCode };

const FLAG_HANDLERS = {
  '--tool':      (args, argv, i) => { args.tool = argv[i + 1] || null; return i + 1; },
  '--target':    (args, argv, i) => { args.target = argv[i + 1] || '.'; return i + 1; },
  '--agent':     (args, argv, i) => { args.agent = argv[i + 1] || 'manual'; return i + 1; },
  '--threshold': (args, argv, i) => { args.threshold = parseInt(argv[i + 1], 10) || 6; return i + 1; },
  '--output':    (args, argv, i) => { args.output = argv[i + 1] || 'text'; return i + 1; }
};

function parseArgs(argv) {
  const args = {
    tool: null,
    target: '.',
    agent: 'manual',
    threshold: 6,
    output: 'text',
    writeReport: true
  };

  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    const handler = FLAG_HANDLERS[token];
    if (handler) {
      i = handler(args, argv, i);
    } else if (token === '--no-report') {
      args.writeReport = false;
    } else if (token === '--help') {
      showHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }

  if (!args.tool) {
    throw new Error('--tool is required. Valid: findDeadCode | detectMemoryLeaks | findDuplicateCode');
  }
  return args;
}

function showHelp() {
  console.log([
    'MAIS+ Code Analysis v1.1',
    '',
    'Usage:',
    '  node .claude/skills/mais-code-analysis/scripts/invoke.js --tool <name> [options]',
    '',
    'Tools:',
    '  findDeadCode         Unused exports + unreachable code blocks',
    '  detectMemoryLeaks    Language-specific resource/memory leak patterns',
    '  findDuplicateCode    Exact and normalized block duplication across files',
    '',
    'Options:',
    '  --tool <name>        Tool to run (required)',
    '  --target <path>      File or directory to analyse (default: .)',
    '  --agent <name>       Agent name for report filename (default: manual)',
    '  --threshold <N>      Min block lines for duplication detection (default: 6)',
    '  --output text|json   Output format (default: text)',
    '  --no-report          Skip writing JSON report to disk',
    '  --help               Show this help'
  ].join('\n'));
}

function printTextSummary(result, reportPath) {
  const r = result.recommendation || 'UNKNOWN';
  const s = result.summary || {};

  console.log(`Tool:           ${result.tool}`);
  console.log(`Target:         ${result.target}`);
  console.log(`Recommendation: ${r}`);

  for (const [k, v] of Object.entries(s)) {
    const display = typeof v === 'object' ? JSON.stringify(v) : v;
    console.log(`  ${k}: ${display}`);
  }

  if (result.findings && result.findings.length > 0) {
    console.log('');
    console.log('Top findings (max 10):');
    for (const f of result.findings.slice(0, 10)) {
      console.log(`  [${f.severity}] ${f.pattern} :: ${f.file}:${f.line} :: ${f.snippet}`);
    }
  }

  if (result.duplicates && result.duplicates.length > 0) {
    console.log('');
    console.log('Duplicate groups (max 5):');
    for (const d of result.duplicates.slice(0, 5)) {
      const locs = d.locations.map(l => `${l.file}:${l.startLine}`).join(' / ');
      console.log(`  [${d.type}] ${locs}`);
    }
  }

  if (reportPath) {
    console.log('');
    console.log(`Report: ${reportPath}`);
  }
}

function run() {
  let args;
  try {
    args = parseArgs(process.argv);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }

  const toolFn = TOOLS[args.tool];
  if (!toolFn) {
    console.error(`ERROR: Unknown tool "${args.tool}". Valid: ${Object.keys(TOOLS).join(', ')}`);
    process.exit(1);
  }

  const opts = { threshold: args.threshold };
  let result;
  try {
    result = toolFn(args.target, opts);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }

  if (result.error) {
    console.error(`ERROR: ${result.error} — no supported files found at: ${result.target}`);
    process.exit(1);
  }

  let reportPath = null;
  if (args.writeReport) {
    try {
      reportPath = writeReport(result, args.tool, args.agent);
    } catch (err) {
      console.error(`WARN: Report write failed: ${err.message}`);
    }
  }

  if (args.output === 'json') {
    console.log(JSON.stringify({ ...result, report_path: reportPath }, null, 2));
    process.exit(0);
  }

  printTextSummary(result, reportPath);
  process.exit(0);
}

run();
