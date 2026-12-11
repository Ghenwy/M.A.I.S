// Prints one coverage figure with its scope, and appends it to the job summary when run in Actions.
// Usage: node .github/scripts/coverage-summary.mjs "<scope label>" <path to coverage-summary.json>
import fs from 'node:fs';

const [label, summaryPath] = process.argv.slice(2);
if (!label || !summaryPath) {
  process.stderr.write('usage: coverage-summary.mjs "<scope label>" <coverage-summary.json>\n');
  process.exit(2);
}

let line;
if (fs.existsSync(summaryPath)) {
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const total = summary.total;
  line = `${label}: lines ${total.lines.pct}% | statements ${total.statements.pct}% | functions ${total.functions.pct}% | branches ${total.branches.pct}%`;
} else {
  line = `${label}: no report at ${summaryPath}`;
}

process.stdout.write(`${line}\n`);
const jobSummaryPath = process.env.GITHUB_STEP_SUMMARY;
if (jobSummaryPath) {
  fs.appendFileSync(jobSummaryPath, `- ${line}\n`);
}
