#!/usr/bin/env node
'use strict';

/**
 * @owner mais_tech_excell
 * trigger-audit.js — Batch audit of all MAIS+ skills trigger accuracy.
 * Runs trigger-eval.js for each skill with evals, max N concurrent.
 *
 * Usage: node trigger-audit.js [--concurrency 3] [--json] [--skill <name>]
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');
const EVAL_SCRIPT = path.join(__dirname, 'trigger-eval.js');
const REPORT_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp');

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { concurrency: 3, json: false, skill: null };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--concurrency' && args[i + 1]) result.concurrency = parseInt(args[++i], 10);
    else if (args[i] === '--json') result.json = true;
    else if (args[i] === '--skill' && args[i + 1]) result.skill = args[++i];
  }
  return result;
}

function discoverSkills(filterSkill) {
  const entries = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (filterSkill && entry.name !== filterSkill) continue;
    const evalPath = path.join(SKILLS_DIR, entry.name, 'evals/trigger-eval.json');
    if (fs.existsSync(evalPath)) {
      skills.push({ name: entry.name, evalPath });
    }
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name));
}

function runEval(skill) {
  return new Promise((resolve) => {
    const proc = spawn('node', [EVAL_SCRIPT, '--skill', skill.name, '--json'], {
      cwd: PROJECT_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env }
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    proc.on('close', (code) => {
      let report;
      try {
        report = JSON.parse(stdout);
      } catch {
        report = {
          skill: skill.name,
          total: 0, passed: 0, failed: 0,
          pass_rate: 0, grade: 'RED',
          error: `Parse error (exit ${code}): ${stderr.substring(0, 200)}`
        };
      }
      resolve(report);
    });

    proc.on('error', (err) => {
      resolve({
        skill: skill.name,
        total: 0, passed: 0, failed: 0,
        pass_rate: 0, grade: 'RED',
        error: err.message
      });
    });
  });
}

async function runWithConcurrency(skills, concurrency) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < skills.length) {
      const current = skills[index++];
      console.error(`[audit] Running: ${current.name} (${index}/${skills.length})`);
      const result = await runEval(current);
      results.push(result);
      const icon = result.grade === 'GREEN' ? '[OK]' : result.grade === 'YELLOW' ? '[!!]' : '[XX]';
      console.error(`  ${icon} ${result.skill}: ${result.passed}/${result.total} (${result.pass_rate}%) ${result.grade}`);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, skills.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function main() {
  const opts = parseArgs();
  const skills = discoverSkills(opts.skill);

  if (skills.length === 0) {
    console.error('[audit] No skills with evals/trigger-eval.json found.');
    if (opts.skill) console.error(`  Searched for: ${opts.skill}`);
    process.exit(1);
  }

  console.error(`[audit] Found ${skills.length} skills with evals. Concurrency: ${opts.concurrency}`);
  console.error(`[audit] Skills: ${skills.map(s => s.name).join(', ')}`);
  console.error('');

  const results = await runWithConcurrency(skills, opts.concurrency);

  // Sort by grade severity
  const gradeOrder = { RED: 0, YELLOW: 1, GREEN: 2 };
  results.sort((a, b) => (gradeOrder[a.grade] || 0) - (gradeOrder[b.grade] || 0));

  const summary = {
    timestamp: new Date().toISOString(),
    total_skills: results.length,
    green: results.filter(r => r.grade === 'GREEN').length,
    yellow: results.filter(r => r.grade === 'YELLOW').length,
    red: results.filter(r => r.grade === 'RED').length,
    overall_pass_rate: results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + r.pass_rate, 0) / results.length)
      : 0,
    skills: results.map(r => ({
      skill: r.skill,
      grade: r.grade,
      pass_rate: r.pass_rate,
      passed: r.passed,
      total: r.total,
      error: r.error || undefined
    }))
  };

  // Write consolidated report
  if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });
  const reportPath = path.join(REPORT_DIR, 'trigger-audit-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));

  if (opts.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('\n=== TRIGGER AUDIT REPORT ===\n');
    console.log(`Skills audited: ${summary.total_skills}`);
    console.log(`GREEN (>=80%): ${summary.green} | YELLOW (50-79%): ${summary.yellow} | RED (<50%): ${summary.red}`);
    console.log(`Overall pass rate: ${summary.overall_pass_rate}%\n`);

    for (const s of summary.skills) {
      const tag = s.grade === 'GREEN' ? '[OK]' : s.grade === 'YELLOW' ? '[!!]' : '[XX]';
      console.log(`  ${tag} ${s.skill}: ${s.passed}/${s.total} (${s.pass_rate}%) ${s.grade}`);
    }

    console.log(`\nReport: ${reportPath}`);
  }

  const exitCode = summary.red > 0 ? 1 : 0;
  process.exit(exitCode);
}

main().catch((err) => {
  console.error('Fatal:', err.message);
  process.exit(2);
});
