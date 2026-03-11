#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 10: Script Audit
 *
 * Script ownership, orphan detection, documentation, cross-platform compatibility.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

function runScriptAudit() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    summary: {
      total_scripts: 0,
      with_documentation: 0,
      with_shebang: 0,
      orphan_scripts: 0,
      cross_platform: 0
    },
    scripts: []
  };


  const scriptsDir = path.resolve(PROJECT_ROOT, '.claude/core/scripts');
  const scripts = [];

  if (fs.existsSync(scriptsDir)) {
    const stack = [scriptsDir];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
          scripts.push(full);
        }
      }
    }
  }

  audit.summary.total_scripts = scripts.length;





  for (const script of scripts) {
    try {
      const content = fs.readFileSync(script, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, script);

      const scriptInfo = {
        file: relativePath,
        has_documentation: false,
        has_shebang: false,
        is_orphan: false,
        cross_platform: false
      };

      // Check for documentation (comment header)
      if (content.match(/^\/\*\*[\s\S]*?\*\//m) || content.match(/^\/\/\*[\s\S]*?\*\//m)) {
        scriptInfo.has_documentation = true;
        audit.summary.with_documentation++;
      }

      // Check for shebang
      if (content.startsWith('#!/usr/bin/env node') || content.startsWith('#!/bin/bash') || content.startsWith('#!/usr/bin/env python')) {
        scriptInfo.has_shebang = true;
        audit.summary.with_shebang++;
      }

      // Check for cross-platform compatibility
      if (content.includes('path.join') || content.includes('path.sep') || !content.includes('\\\\')) {
        scriptInfo.cross_platform = true;
        audit.summary.cross_platform++;
      }

      // Check if orphan (no references in other files)
      const scriptName = path.basename(script, '.js');
      const isReferenced = scripts.some(s => {
        if (s === script) return false;
        try {
          const otherContent = fs.readFileSync(s, 'utf8');
          return otherContent.includes(scriptName) || otherContent.includes(relativePath);
        } catch (e) {
          return false;
        }
      });

      if (!isReferenced && !relativePath.includes('shared/') && !relativePath.includes('forensic/')) {
        scriptInfo.is_orphan = true;
        audit.summary.orphan_scripts++;
      }

      audit.scripts.push(scriptInfo);
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return audit;
}

// Run audit
try {
  const audit = runScriptAudit();











  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_10_script_forensics.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown
  let markdown = '# MAIS+ Script Forensics\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Total Scripts**: ${audit.summary.total_scripts}\n`;
  markdown += `- **With Documentation**: ${audit.summary.with_documentation} (${Math.round(audit.summary.with_documentation/audit.summary.total_scripts*100)}%)\n`;
  markdown += `- **With Shebang**: ${audit.summary.with_shebang}\n`;
  markdown += `- **Orphan Scripts**: ${audit.summary.orphan_scripts}\n`;
  markdown += `- **Cross-Platform**: ${audit.summary.cross_platform}\n\n`;

  if (audit.summary.orphan_scripts > 0) {
    markdown += '## Orphan Scripts\n\n';
    markdown += 'The following scripts appear to be unused:\n\n';
    markdown += '| File | Documentation | Shebang |\n';
    markdown += '|------|----------------|---------|\n';
    for (const script of audit.scripts.filter(s => s.is_orphan)) {
      markdown += `| ${script.file} | ${script.has_documentation ? 'Yes' : 'No'} | ${script.has_shebang ? 'Yes' : 'No'} |\n`;
    }
    markdown += '\n';
  }

  if (audit.summary.without_documentation > 0) {
    markdown += '## Scripts Without Documentation\n\n';
    const withoutDocs = audit.scripts.filter(s => !s.has_documentation);
    markdown += `Count: ${withoutDocs.length}\n\n`;
    if (withoutDocs.length <= 20) {
      for (const script of withoutDocs) {
        markdown += `- ${script.file}\n`;
      }
    }
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_10_script_forensics.md');
  fs.writeFileSync(mdPath, markdown);




  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
