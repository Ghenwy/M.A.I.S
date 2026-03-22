'use strict';

const fs = require('fs');
const path = require('path');

function computeScore(summary, coverageGaps) {
  const penalties =
    (summary.by_severity.critical || 0) * 30 +
    (summary.by_severity.high     || 0) * 12 +
    (summary.by_severity.medium   || 0) *  4 +
    (summary.by_severity.low      || 0) *  1 +
    Math.min((coverageGaps || []).length * 2, 10);
  return Math.max(0, 100 - penalties);
}

function scoreGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 70) return 'B';
  if (score >= 50) return 'C';
  return 'D';
}

function buildReport(input) {
  const summary = summarizeFindings(input.findings);
  const verdict = decideVerdict(
    input.args.mode,
    input.primaryProfile,
    summary,
    input.coverageGaps
  );
  const score = computeScore(summary, input.coverageGaps);

  return {
    tool: 'mais-cleancode-enforcement',
    version: '1.0.0',
    generated_at: new Date().toISOString(),
    agent: input.args.agent,
    mode: input.args.mode,
    scope: {
      target: input.args.target,
      files: input.files.map(input.toProjectPath)
    },
    profiles: {
      primary: input.primaryProfile,
      context: input.contextProfiles,
      applied: input.appliedProfiles.map(profile => ({
        name: profile.name,
        role: profile.role,
        version: profile.data && profile.data.version ? profile.data.version : null
      }))
    },
    gates: input.gates,
    metrics: input.metrics,
    summary,
    score,
    grade: scoreGrade(score),
    verdict,
    findings: input.findings,
    coverage_gaps: input.coverageGaps,
    next_actions: buildNextActions(verdict, summary, input.coverageGaps)
  };
}

function summarizeFindings(findings) {
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };

  for (const finding of findings) {
    bySeverity[finding.severity] = (bySeverity[finding.severity] || 0) + 1;
  }

  return {
    total: findings.length,
    by_severity: bySeverity
  };
}

function decideVerdict(mode, primaryProfile, summary, coverageGaps) {
  const unsupportedFamily = !['general', 'javascript', 'typescript'].includes(primaryProfile);
  const strictMode = mode === 'approval' || mode === 'full' || mode === 'diff';

  if (summary.by_severity.critical > 0) {
    return 'BLOCK';
  }
  if (summary.by_severity.high > 0 && strictMode) {
    return 'BLOCK';
  }
  if (unsupportedFamily) {
    return 'ESCALATE';
  }
  if (coverageGaps.length > 0 && mode === 'approval') {
    return 'ESCALATE';
  }
  if (summary.total > 0 || coverageGaps.length > 0) {
    return 'WARN';
  }
  return 'PASS';
}

function buildNextActions(verdict, summary, coverageGaps) {
  const actions = [];

  if (verdict === 'BLOCK') {
    actions.push('Fix critical/high findings in the current scope before declaring the task complete.');
  }
  if (summary.by_severity.high > 0) {
    actions.push('Start with function/module size, CCN, nesting, or TypeScript high-severity findings.');
  }
  if (coverageGaps.length > 0) {
    actions.push('Treat coverage gaps as real limitations; do not claim full profile compliance.');
  }
  if (verdict === 'ESCALATE') {
    actions.push('Escalate to mais_tech_one or mais_tech_excell with the report path and unresolved coverage gaps.');
  }
  if (actions.length === 0) {
    actions.push('No blocking findings detected for the evaluated scope.');
  }

  return actions;
}

function writeReports(report, projectRoot, toProjectPath) {
  const reportsDir = path.join(projectRoot, '.claude/Framework/reports/cleancode');
  try {
    fs.mkdirSync(reportsDir, { recursive: true });
  } catch (err) {
    throw new Error(`CCE-REPORT-DIR: Cannot create reports directory: ${err.message}`);
  }

  const stamp = report.generated_at.replace(/[:.]/g, '-');
  const safeAgent = report.agent.replace(/[^a-zA-Z0-9_-]/g, '_');
  const baseName = `${stamp}__${safeAgent}__${report.mode}`;
  const jsonPath = path.join(reportsDir, `${baseName}.json`);
  const mdPath = path.join(reportsDir, `${baseName}.md`);

  fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(mdPath, renderMarkdown(report), 'utf8');

  return {
    json: toProjectPath(jsonPath),
    markdown: toProjectPath(mdPath)
  };
}

function renderMarkdown(report) {
  const lines = [
    '# CleanCode Report',
    '',
    `- Score: ${report.score}/100 [${report.grade}]`,
    `- Verdict: ${report.verdict}`,
    `- Agent: ${report.agent}`,
    `- Mode: ${report.mode}`,
    `- Primary profile: ${report.profiles.primary}`,
    `- Context profiles: ${report.profiles.context.join(', ') || 'none'}`,
    `- Files: ${report.scope.files.length}`,
    '',
    '## Summary',
    '',
    `- Critical: ${report.summary.by_severity.critical}`,
    `- High: ${report.summary.by_severity.high}`,
    `- Medium: ${report.summary.by_severity.medium}`,
    `- Low: ${report.summary.by_severity.low}`,
    '',
    '## Findings',
    ''
  ];

  if (report.findings.length === 0) {
    lines.push('- None');
  } else {
    for (const finding of report.findings.slice(0, 20)) {
      lines.push(`- [${finding.severity}] ${finding.rule_id} :: ${finding.file} :: ${finding.message} :: ${finding.evidence}`);
    }
  }

  lines.push('', '## Coverage Gaps', '');
  if (report.coverage_gaps.length === 0) {
    lines.push('- None');
  } else {
    for (const gap of report.coverage_gaps) {
      lines.push(`- ${gap}`);
    }
  }

  lines.push('', '## Next Actions', '');
  for (const action of report.next_actions) {
    lines.push(`- ${action}`);
  }
  lines.push('');

  return `${lines.join('\n')}\n`;
}

function emit(report, output, reportPaths) {
  if (output === 'json') {
    console.log(JSON.stringify({
      ...report,
      report_paths: reportPaths || null
    }, null, 2));
    return;
  }

  console.log(formatText(report, reportPaths));
}

function formatText(report, reportPaths) {
  const { critical, high, medium, low } = report.summary.by_severity;
  const gaps = report.coverage_gaps.length;
  const penaltyDetail = [
    critical > 0 ? `critical ${critical}x30=-${critical*30}` : null,
    high     > 0 ? `high ${high}x12=-${high*12}` : null,
    medium   > 0 ? `medium ${medium}x4=-${medium*4}` : null,
    low      > 0 ? `low ${low}x1=-${low}` : null,
    gaps     > 0 ? `gaps ${gaps}x2=-${Math.min(gaps*2,10)}` : null
  ].filter(Boolean).join(', ');

  const lines = [
    `Score: ${report.score}/100 [${report.grade}] | Verdict: ${report.verdict}`,
    `Penalties: ${penaltyDetail || 'none'}`,
    `Primary profile: ${report.profiles.primary}`,
    `Context profiles: ${report.profiles.context.join(', ') || 'none'}`,
    `Files: ${report.scope.files.length}`,
    `Findings: critical=${critical}, high=${high}, medium=${medium}, low=${low}`
  ];

  if (report.coverage_gaps.length > 0) {
    lines.push(`Coverage gaps: ${report.coverage_gaps.length}`);
  }
  if (reportPaths) {
    lines.push(`JSON report: ${reportPaths.json}`);
    lines.push(`Markdown report: ${reportPaths.markdown}`);
  }

  return lines.join('\n');
}

function exitCodeFor(verdict) {
  if (verdict === 'BLOCK') return 1;
  if (verdict === 'ESCALATE') return 2;
  return 0;
}

module.exports = {
  buildReport,
  writeReports,
  emit,
  exitCodeFor
};
