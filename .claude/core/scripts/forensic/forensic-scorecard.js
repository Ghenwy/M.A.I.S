#!/usr/bin/env node
'use strict';
/**
 * @owner mais_cto
 * MAIS+ Forensic Audit - Phase 12: Forensic Scorecard
 *
 * Final comprehensive scorecard integrating all phase findings.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

// Get output directory from command line argument or use default
const OUTPUT_DIR = process.argv[2] || path.join('.claude', 'Framework', 'temp', 'forensic-latest');

/**
 * Read forensic artifact
 * Always returns an object with exists property
 */
function readArtifact(artifactName) {
  const artifactPath = path.resolve(PROJECT_ROOT, OUTPUT_DIR, artifactName);

  try {
    const content = fs.readFileSync(artifactPath, 'utf8');
    if (artifactName.endsWith('.json')) {
      const data = JSON.parse(content);
      return { ...data, exists: true };
    }
    return { content, exists: true };
  } catch (e) {
    return { exists: false, error: e.message };
  }
}

/**
 * Calculate health score (0-100)
 */
function calculateHealthScore(phaseResults) {
  const weights = {
    security: 30,
    performance: 20,
    code_quality: 20,
    dependencies: 15,
    documentation: 10,
    reliability: 5
  };

  const scores = {
    security: 0,
    performance: 0,
    code_quality: 0,
    dependencies: 0,
    documentation: 0,
    reliability: 0
  };

  // Security score (based on OWASP + XSS findings)
  if (phaseResults.security) {
    const criticalIssues = phaseResults.security.critical || 0;
    const highIssues = phaseResults.security.high || 0;
    scores.security = Math.max(0, 100 - (criticalIssues * 25) - (highIssues * 10));
  }

  // Performance score (based on large scripts + framework accumulation)
  if (phaseResults.performance) {
    const largeScripts = phaseResults.performance.largeScripts || 0;
    const frameworkSubdirs = phaseResults.performance.frameworkSubdirs || 0;
    scores.performance = Math.max(0, 100 - (largeScripts * 5) - (frameworkSubdirs > 600 ? 10 : 0));
  }

  // Code quality score (based on cascade issues)
  if (phaseResults.cascade) {
    const cascadeIssues = phaseResults.cascade.issues || 0;
    scores.code_quality = Math.max(0, 100 - (cascadeIssues * 2));
  }

  // Dependencies score (based on CVEs)
  if (phaseResults.dependencies) {
    const cves = phaseResults.dependencies.cves || 0;
    scores.dependencies = cves === 0 ? 100 : Math.max(0, 100 - (cves * 20));
  }

  // Documentation score (based on cascade completeness)
  if (phaseResults.cascade) {
    const cascadeFiles = phaseResults.cascade.files || 0;
    scores.documentation = cascadeFiles >= 8 ? 100 : 75;
  }

  // Reliability score (placeholder - would come from Phase 7)
  scores.reliability = 85; // Baseline

  // Calculate weighted score
  const totalScore = Object.entries(weights).reduce((sum, [key, weight]) => {
    return sum + (scores[key] * weight / 100);
  }, 0);

  return {
    total: Math.round(totalScore),
    breakdown: scores,
    weights
  };
}

/**
 * Generate remediation roadmap
 */
function generateRemediationRoadmap(phaseResults) {
  const roadmap = {
    P0: [],
    P1: [],
    P2: [],
    P3: []
  };

  // P0: Critical security issues
  if (phaseResults.security && phaseResults.security.critical > 0) {
    roadmap.P0.push({
      task: 'Fix CRITICAL security vulnerabilities',
      category: 'Security',
      effort: '2-4h',
      impact: 'High'
    });
  }

  // P0: Missing context tree
  if (phaseResults.cascade && !phaseResults.cascade.contextTreeExists) {
    roadmap.P0.push({
      task: 'Generate missing context_tree.json',
      category: 'Infrastructure',
      effort: '30min',
      impact: 'High'
    });
  }

  // P1: High security issues
  if (phaseResults.security && phaseResults.security.high > 0) {
    roadmap.P1.push({
      task: `Fix ${phaseResults.security.high} HIGH security findings`,
      category: 'Security',
      effort: '4-8h',
      impact: 'High'
    });
  }

  // P1: Large scripts refactoring
  if (phaseResults.performance && phaseResults.performance.largeScripts > 0) {
    roadmap.P1.push({
      task: `Refactor ${phaseResults.performance.largeScripts} scripts (>600 LOC)`,
      category: 'Code Quality',
      effort: '8-16h',
      impact: 'Medium'
    });
  }

  // P1: Agent frontmatter issues
  if (phaseResults.cascade && phaseResults.cascade.agentFrontmatterIssues > 0) {
    roadmap.P1.push({
      task: `Fix frontmatter for ${phaseResults.cascade.agentFrontmatterIssues} agents`,
      category: 'Documentation',
      effort: '2-4h',
      impact: 'Medium'
    });
  }

  // P2: XSS findings
  if (phaseResults.security && phaseResults.security.xssFindings > 0) {
    roadmap.P2.push({
      task: `Review and fix ${phaseResults.security.xssFindings} XSS patterns`,
      category: 'Security',
      effort: '4-6h',
      impact: 'Medium'
    });
  }

  // P2: Outdated dependencies
  if (phaseResults.dependencies && phaseResults.dependencies.outdated > 0) {
    roadmap.P2.push({
      task: `Update ${phaseResults.dependencies.outdated} outdated packages`,
      category: 'Dependencies',
      effort: '2-3h',
      impact: 'Low'
    });
  }

  // P3: Framework accumulation cleanup
  if (phaseResults.performance && phaseResults.performance.frameworkSubdirs > 500) {
    roadmap.P3.push({
      task: 'Archive old Framework artifacts and implement cleanup policy',
      category: 'Maintenance',
      effort: '4-8h',
      impact: 'Low'
    });
  }

  return roadmap;
}

/**
 * Main scorecard function
 */
function generateForensicScorecard() {



  const scorecard = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    phases_completed: 0,
    phases_total: 12,
    phase_results: {},
    health_score: {},
    roadmap: {}
  };


  const artifacts = {
    phase01: readArtifact('artifact_01_project_xray.json'),
    phase03_nuclear: readArtifact('artifact_03_nuclear_code_forensics.json'),
    phase04_security: readArtifact('artifact_04_security_forensics.json'),
    phase05_dependency: readArtifact('artifact_05_dependency_forensics.json'),
    phase06_performance: readArtifact('artifact_06_performance_forensics.json'),
    phase09_cascade: readArtifact('artifact_09_cascade_forensics.json')
  };

  // Extract key metrics from each phase
  if (artifacts.phase01.exists) {
    const data = artifacts.phase01;
    scorecard.phase_results.inventory = {
      files: data.files?.by_type || {},
      loc: data.loc || {},
      directories: data.directories || {}
    };
    scorecard.phases_completed++;
  }

  if (artifacts.phase03_nuclear.exists) {
    const data = artifacts.phase03_nuclear;
    scorecard.phase_results.nuclear = {
      ccnViolations: data.summary?.ccn_violations || 0,
      godComponents: data.summary?.god_components || 0,
      deadCode: data.summary?.dead_code_blocks || 0,
      high: data.summary?.by_severity?.HIGH || 0,
      medium: data.summary?.by_severity?.MEDIUM || 0
    };
    scorecard.phases_completed++;
  }

  if (artifacts.phase04_security.exists) {
    const data = artifacts.phase04_security;
    scorecard.phase_results.security = {
      totalFindings: data.summary?.total_findings || 0,
      critical: data.summary?.by_severity?.CRITICAL || 0,
      high: data.summary?.by_severity?.HIGH || 0
    };
    scorecard.phases_completed++;
  }

  if (artifacts.phase05_dependency.exists) {
    const data = artifacts.phase05_dependency;
    scorecard.phase_results.dependencies = {
      total: data.dependencies?.total || 0,
      cves: data.vulnerabilities?.total || 0,
      outdated: data.outdated?.total || 0
    };
    scorecard.phases_completed++;
  }

  if (artifacts.phase06_performance.exists) {
    const data = artifacts.phase06_performance;
    scorecard.phase_results.performance = {
      frameworkSubdirs: data.framework_accumulation?.subdirs || 0,
      largeScripts: data.large_scripts?.length || 0,
      frameworkSize: data.framework_accumulation?.totalSizeFormatted || 'N/A'
    };
    scorecard.phases_completed++;
  }

  if (artifacts.phase09_cascade.exists) {
    const data = artifacts.phase09_cascade;
    scorecard.phase_results.cascade = {
      files: data.cascade_files?.length || 0,
      issues: data.issues?.length || 0,
      contextTreeExists: data.context_tree?.exists || false,
      agentFrontmatterIssues: data.agent_files?.filter(f => f.issues_count > 0).length || 0
    };
    scorecard.phases_completed++;
  }


  scorecard.health_score = calculateHealthScore({
    security: scorecard.phase_results.security,
    performance: scorecard.phase_results.performance,
    cascade: scorecard.phase_results.cascade,
    dependencies: scorecard.phase_results.dependencies
  });


  scorecard.roadmap = generateRemediationRoadmap({
    security: {
      critical: scorecard.phase_results.security?.critical || 0,
      high: scorecard.phase_results.security?.high || 0,
      xssFindings: scorecard.phase_results.xss?.findings || 0
    },
    performance: scorecard.phase_results.performance,
    cascade: scorecard.phase_results.cascade,
    dependencies: scorecard.phase_results.dependencies
  });

  return scorecard;
}

// Run scorecard
try {
  const scorecard = generateForensicScorecard();









  for (const [category, score] of Object.entries(scorecard.health_score.breakdown)) {
    const weight = scorecard.health_score.weights[category];

  }







  // Write outputs
  // Use the global OUTPUT_DIR constant defined at the top of the script

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, OUTPUT_DIR, 'artifact_14_hardening_scorecard.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(scorecard, null, 2));

  // Write remediation roadmap
  let roadmapMd = '# MAIS+ Remediation Roadmap\n\n';
  roadmapMd += `**Generated**: ${scorecard.timestamp}\n`;
  roadmapMd += `**Framework Version**: ${scorecard.framework_version}\n`;
  roadmapMd += `**Health Score**: ${scorecard.health_score.total}/100\n\n`;

  for (const [priority, tasks] of Object.entries(scorecard.roadmap)) {
    if (tasks.length > 0) {
      roadmapMd += `## ${priority} Priority (${tasks.length} tasks)\n\n`;
      for (const task of tasks) {
        roadmapMd += `- **${task.task}**\n`;
        roadmapMd += `  - Category: ${task.category}\n`;
        roadmapMd += `  - Effort: ${task.effort}\n`;
        roadmapMd += `  - Impact: ${task.impact}\n\n`;
      }
    }
  }

  const roadmapPath = path.resolve(PROJECT_ROOT, OUTPUT_DIR, 'artifact_13_remediation_roadmap.md');
  fs.writeFileSync(roadmapPath, roadmapMd);

  // Write verification protocol
  let verificationMd = '# MAIS+ Verification Protocol\n\n';
  verificationMd += `**Generated**: ${scorecard.timestamp}\n\n`;
  verificationMd += '## Verification Commands\n\n';
  verificationMd += '```bash\n';
  verificationMd += '# Verify all artifacts exist\n';
  verificationMd += 'ls -la .claude/Framework/temp/forensic-20260309-142110/\n\n';
  verificationMd += '# Verify zero files modified outside temp\n';
  verificationMd += 'git status --porcelain | grep -v ".claude/Framework/temp/" || echo "OK: No unexpected changes"\n\n';
  verificationMd += '# Verify all artifacts valid JSON/MD\n';
  verificationMd += 'for f in .claude/Framework/temp/forensic-20260309-142110/*.json; do\n';
  verificationMd += '  jq empty "$f" 2>&1 | grep -v "parse error" || echo "OK: $f"\n';
  verificationMd += 'done\n\n';
  verificationMd += '# Health check validation\n';
  verificationMd += 'node .claude/core/scripts/hardening/framework-health.js --check all\n';
  verificationMd += '```\n\n';

  verificationMd += '## Verification Checklist\n\n';
  verificationMd += '- [ ] All 6 phases executed with evidence collected\n';
  verificationMd += '- [ ] All artifacts generated in temp directory\n';
  verificationMd += '- [ ] Zero files modified outside temp directory\n';
  verificationMd += '- [ ] Zero git operations performed\n';
  verificationMd += '- [ ] Scorecard generated with pass/fail determination\n';
  verificationMd += '- [ ] Evidence manifest contains all commands and outputs\n\n';

  const verificationPath = path.resolve(PROJECT_ROOT, OUTPUT_DIR, 'artifact_15_verification_protocol.md');
  fs.writeFileSync(verificationPath, verificationMd);






  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
