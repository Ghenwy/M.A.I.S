#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 9: Cascade Context Audit
 *
 * Validates CLAUDE.md cascade, frontmatter, rules drift, and context tree integrity.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * Count lines in a file (non-empty)
 */
function countLines(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return content.split('\n').filter(line => line.trim()).length;
  } catch (e) {
    return 0;
  }
}

/**
 * Extract frontmatter from markdown
 */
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

/**
 * Validate agent frontmatter (8 canonical fields)
 */
function validateAgentFrontmatter(frontmatter, filePath) {
  const canonicalFields = ['name', 'description', 'model', 'color', 'memory', 'background', 'tools', 'skills'];
  const issues = [];

  if (!frontmatter) {
    issues.push({
      severity: 'HIGH',
      code: 'CASCADE-NO-FRONTMATTER',
      file: filePath,
      message: 'Agent file missing frontmatter section'
    });
    return issues;
  }

  // Check for required canonical fields
  for (const field of canonicalFields) {
    if (!frontmatter[field]) {
      issues.push({
        severity: 'MEDIUM',
        code: 'CASCADE-MISSING-FIELD',
        file: filePath,
        field,
        message: `Missing canonical field: ${field}`
      });
    }
  }

  // Check for extra non-canonical fields
  for (const field of Object.keys(frontmatter)) {
    if (!canonicalFields.includes(field)) {
      issues.push({
        severity: 'LOW',
        code: 'CASCADE-EXTRA-FIELD',
        file: filePath,
        field,
        message: `Non-canonical field detected: ${field} (should use only 8 canonical fields)`
      });
    }
  }

  return issues;
}

/**
 * Get all cascade files
 */
function getCascadeFiles() {
  const cascadePaths = [
    '.claude/CLAUDE.md',
    '.claude/agents/CLAUDE.md',
    '.claude/commands/CLAUDE.md',
    '.claude/core/CLAUDE.md',
    '.claude/Framework/CLAUDE.md',
    '.claude/Memory/CLAUDE.md',
    '.claude/skills/CLAUDE.md',
    '.claude/templates/CLAUDE.md'
  ];

  return cascadePaths.map(p => path.resolve(PROJECT_ROOT, p)).filter(p => fs.existsSync(p));
}

/**
 * Get all agent files
 */
function getAgentFiles() {
  const agentsDir = path.resolve(PROJECT_ROOT, '.claude/agents');
  if (!fs.existsSync(agentsDir)) return [];

  const agentFiles = [];
  const entries = fs.readdirSync(agentsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.md')) {
      agentFiles.push(path.resolve(agentsDir, entry.name));
    }
  }

  return agentFiles;
}

/**
 * Get all rule files
 */
function getRuleFiles() {
  const rulesDir = path.resolve(PROJECT_ROOT, '.claude/rules');
  if (!fs.existsSync(rulesDir)) return [];

  const ruleFiles = [];
  const entries = fs.readdirSync(rulesDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.md')) {
      ruleFiles.push(path.resolve(rulesDir, entry.name));
    }
  }

  return ruleFiles;
}

/**
 * Read context tree
 */
function readContextTree() {
  const contextTreePath = path.resolve(PROJECT_ROOT, '.claude/Framework/context/context_tree.json');

  if (!fs.existsSync(contextTreePath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(contextTreePath, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return null;
  }
}

/**
 * Validate context tree integrity
 */
function validateContextTree(contextTree) {
  const issues = [];

  if (!contextTree) {
    issues.push({
      severity: 'HIGH',
      code: 'CONTEXT-TREE-MISSING',
      message: 'context_tree.json not found or invalid'
    });
    return issues;
  }

  // Check required sections
  const requiredSections = ['agents', 'skills', 'commands', 'rules'];
  for (const section of requiredSections) {
    if (!contextTree[section]) {
      issues.push({
        severity: 'MEDIUM',
        code: 'CONTEXT-TREE-MISSING-SECTION',
        section,
        message: `Context tree missing section: ${section}`
      });
    }
  }

  return issues;
}

/**
 * Main audit function
 */
function runCascadeAudit() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    cascade_files: [],
    agent_files: [],
    rule_files: [],
    context_tree: null,
    issues: []
  };

  // Audit cascade files

  const cascadeFiles = getCascadeFiles();

  for (const file of cascadeFiles) {
    const relativePath = path.relative(PROJECT_ROOT, file);
    const loc = countLines(file);
    const isSOT = relativePath === '.claude/CLAUDE.md';
    const maxLoc = isSOT ? 200 : 100;

    const fileAudit = {
      path: relativePath,
      loc,
      max_allowed: maxLoc,
      status: loc <= maxLoc ? 'PASS' : 'FAIL'
    };

    if (loc > maxLoc) {
      audit.issues.push({
        severity: 'HIGH',
        code: 'CASCADE-LOC-EXCEEDED',
        file: relativePath,
        loc,
        max_allowed: maxLoc,
        message: `CLAUDE.md exceeds ${maxLoc} LOC limit`
      });
    }

    audit.cascade_files.push(fileAudit);
  }

  // Audit agent frontmatter

  const agentFiles = getAgentFiles();

  for (const file of agentFiles) {
    const relativePath = path.relative(PROJECT_ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const frontmatter = extractFrontmatter(content);
    const issues = validateAgentFrontmatter(frontmatter, relativePath);

    audit.agent_files.push({
      path: relativePath,
      frontmatter_valid: issues.length === 0,
      issues_count: issues.length
    });

    audit.issues.push(...issues);
  }

  // Audit rule files

  const ruleFiles = getRuleFiles();

  for (const file of ruleFiles) {
    const relativePath = path.relative(PROJECT_ROOT, file);
    const loc = countLines(file);
    const isBase = path.basename(file) === 'rules.md';
    const isReadme = path.basename(file) === 'README.md';
    const maxLoc = isBase ? 200 : (isReadme ? 100 : 75);

    const fileAudit = {
      path: relativePath,
      loc,
      max_allowed: maxLoc,
      status: loc <= maxLoc ? 'PASS' : 'FAIL'
    };

    if (loc > maxLoc) {
      audit.issues.push({
        severity: 'MEDIUM',
        code: 'RULES-LOC-EXCEEDED',
        file: relativePath,
        loc,
        max_allowed: maxLoc,
        message: `Rule file exceeds ${maxLoc} LOC limit`
      });
    }

    audit.rule_files.push(fileAudit);
  }

  // Validate context tree

  const contextTree = readContextTree();
  const contextIssues = validateContextTree(contextTree);

  audit.context_tree = {
    exists: contextTree !== null,
    valid: contextIssues.length === 0,
    issues_count: contextIssues.length
  };

  audit.issues.push(...contextIssues);

  // Check for drift between cascade and actual structure


  // Check if cascade files reference existing entities
  const cascadeIndex = path.resolve(PROJECT_ROOT, '.claude/core/index/cascade.json');
  if (fs.existsSync(cascadeIndex)) {
    try {
      const indexData = JSON.parse(fs.readFileSync(cascadeIndex, 'utf8'));
      audit.cascade_index_valid = true;
    } catch (e) {
      audit.issues.push({
        severity: 'MEDIUM',
        code: 'CASCADE-INDEX-INVALID',
        file: '.claude/core/index/cascade.json',
        message: 'Cascade index file invalid or corrupted'
      });
      audit.cascade_index_valid = false;
    }
  } else {
    audit.cascade_index_valid = false;
    audit.issues.push({
      severity: 'LOW',
      code: 'CASCADE-INDEX-MISSING',
      message: 'Cascade index file not found (run indexer)'
    });
  }

  return audit;
}

// Run audit
try {
  const audit = runCascadeAudit();






  for (const file of audit.cascade_files) {

  }


  const agentsWithIssues = audit.agent_files.filter(f => f.issues_count > 0);



  const rulesOverLimit = audit.rule_files.filter(f => f.status === 'FAIL');






  const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const issue of audit.issues) {
    severityCounts[issue.severity]++;
  }





  // Write output
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';
  const outputPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_09_cascade_forensics.md');

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  // Generate markdown report
  let markdown = '# MAIS+ Cascade Context Forensics\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n`;
  markdown += `**Framework Version**: ${audit.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Cascade Files**: ${audit.cascade_files.length}\n`;
  markdown += `- **Agent Files**: ${audit.agent_files.length}\n`;
  markdown += `- **Rule Files**: ${audit.rule_files.length}\n`;
  markdown += `- **Total Issues**: ${audit.issues.length}\n\n`;

  markdown += `## Cascade Files Status\n\n`;
  markdown += `| File | LOC | Limit | Status |\n`;
  markdown += `|------|-----|-------|--------|\n`;
  for (const file of audit.cascade_files) {
    markdown += `| ${file.path} | ${file.loc} | ${file.max_allowed} | ${file.status} |\n`;
  }

  markdown += `\n## Agent Frontmatter Issues\n\n`;
  const agentIssues = audit.issues.filter(i => i.code.startsWith('CASCADE-') && i.file);
  if (agentIssues.length > 0) {
    markdown += `| Severity | File | Issue |\n`;
    markdown += `|----------|------|-------|\n`;
    for (const issue of agentIssues) {
      markdown += `| ${issue.severity} | ${issue.file} | ${issue.message} |\n`;
    }
  } else {
    markdown += `No agent frontmatter issues found.\n`;
  }

  markdown += `\n## Rule Files Status\n\n`;
  const ruleIssues = audit.issues.filter(i => i.code === 'RULES-LOC-EXCEEDED');
  if (ruleIssues.length > 0) {
    markdown += `| File | LOC | Limit | Excess |\n`;
    markdown += `|------|-----|-------|--------|\n`;
    for (const issue of ruleIssues) {
      markdown += `| ${issue.file} | ${issue.loc} | ${issue.max_allowed} | +${issue.loc - issue.max_allowed} |\n`;
    }
  } else {
    markdown += `All rule files within LOC limits.\n`;
  }

  markdown += `\n## Context Tree Status\n\n`;
  markdown += `- **Exists**: ${audit.context_tree.exists ? 'Yes' : 'No'}\n`;
  markdown += `- **Valid**: ${audit.context_tree.valid ? 'Yes' : 'No'}\n`;

  markdown += `\n## All Issues\n\n`;
  if (audit.issues.length > 0) {
    markdown += `| Severity | Code | Message |\n`;
    markdown += `|----------|------|---------|\n`;
    for (const issue of audit.issues) {
      markdown += `| ${issue.severity} | ${issue.code} | ${issue.message} |\n`;
    }
  } else {
    markdown += `No issues found. Cascade is healthy.\n`;
  }

  fs.writeFileSync(outputPath, markdown);



  // Also write JSON version
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_09_cascade_forensics.json');
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  if (severityCounts.CRITICAL > 0 || severityCounts.HIGH > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
