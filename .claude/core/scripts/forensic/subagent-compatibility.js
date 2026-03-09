#!/usr/bin/env node
'use strict';
/**
 * @owner mais_cto
 * MAIS+ Forensic Audit - Phase 11: Sub-Agent Compatibility
 *
 * Agent frontmatter validation, skills discoverability, escalation matrix, index integrity.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

function extractFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim();
      frontmatter[key] = value;
    }
  }

  return frontmatter;
}

function validateAgentFrontmatter(frontmatter, filePath) {
  const canonicalFields = ['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills'];
  const issues = [];

  if (!frontmatter) {
    issues.push({ severity: 'HIGH', code: 'NO-FRONTMATTER', message: 'Agent missing frontmatter' });
    return issues;
  }

  for (const field of canonicalFields) {
    if (!frontmatter[field]) {
      issues.push({ severity: 'MEDIUM', code: 'MISSING-FIELD', field, message: `Missing: ${field}` });
    }
  }

  const extraFields = Object.keys(frontmatter).filter(f => !canonicalFields.includes(f));
  for (const field of extraFields) {
    issues.push({ severity: 'LOW', code: 'EXTRA-FIELD', field, message: `Non-canonical field: ${field}` });
  }

  return issues;
}

function runSubagentCompatibilityAudit() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    summary: {
      agents_analyzed: 0,
      agents_with_issues: 0,
      skills_analyzed: 0,
      escalation_entries: 0,
      index_valid: false
    },
    findings: []
  };


  const agentsDir = path.resolve(PROJECT_ROOT, '.claude/agents');
  const agents = [];

  if (fs.existsSync(agentsDir)) {
    const entries = fs.readdirSync(agentsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.md')) {
        agents.push(path.resolve(agentsDir, entry.name));
      }
    }
  }

  for (const agentFile of agents) {
    try {
      const content = fs.readFileSync(agentFile, 'utf8');
      const frontmatter = extractFrontmatter(content);
      const issues = validateAgentFrontmatter(frontmatter, path.relative(PROJECT_ROOT, agentFile));

      audit.summary.agents_analyzed++;

      if (issues.length > 0) {
        audit.summary.agents_with_issues++;
        audit.findings.push({
          type: 'agent',
          file: path.relative(PROJECT_ROOT, agentFile),
          issues
        });
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }


  const skillsDir = path.resolve(PROJECT_ROOT, '.claude/skills');
  const skills = [];

  if (fs.existsSync(skillsDir)) {
    const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.md')) {
        skills.push(path.resolve(skillsDir, entry.name));
      }
    }
  }

  audit.summary.skills_analyzed = skills.length;


  const escalationPath = path.resolve(PROJECT_ROOT, '.claude/agents/escalation-matrix.json');
  if (fs.existsSync(escalationPath)) {
    try {
      const escalation = JSON.parse(fs.readFileSync(escalationPath, 'utf8'));
      audit.summary.escalation_entries = Array.isArray(escalation) ? escalation.length : Object.keys(escalation).length;
    } catch (e) {
      audit.findings.push({ type: 'escalation', error: 'Invalid JSON' });
    }
  }


  const indexPath = path.resolve(PROJECT_ROOT, '.claude/core/index/agents.json');
  if (fs.existsSync(indexPath)) {
    try {
      const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      audit.summary.index_valid = Array.isArray(index) && index.length === audit.summary.agents_analyzed;
    } catch (e) {
      audit.summary.index_valid = false;
    }
  }

  return audit;
}

// Run audit
try {
  const audit = runSubagentCompatibilityAudit();











  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_11_subagent_compatibility.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown
  let markdown = '# MAIS+ Sub-Agent Compatibility\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Agents Analyzed**: ${audit.summary.agents_analyzed}\n`;
  markdown += `- **Agents With Issues**: ${audit.summary.agents_with_issues}\n`;
  markdown += `- **Skills Analyzed**: ${audit.summary.skills_analyzed}\n`;
  markdown += `- **Escalation Entries**: ${audit.summary.escalation_entries}\n`;
  markdown += `- **Index Valid**: ${audit.summary.index_valid ? 'Yes' : 'No'}\n\n`;

  if (audit.findings.length > 0) {
    markdown += '## Issues Found\n\n';
    markdown += '| Type | File | Issues |\n';
    markdown += '|------|------|--------|\n';
    for (const finding of audit.findings.slice(0, 30)) {
      if (finding.type === 'agent') {
        const issues = finding.issues.map(i => `${i.code}: ${i.message}`).join('; ');
        markdown += `| Agent | ${finding.file} | ${issues} |\n`;
      }
    }
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_11_subagent_compatibility.md');
  fs.writeFileSync(mdPath, markdown);




  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
