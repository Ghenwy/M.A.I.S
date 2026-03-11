#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Forensic Audit - Phase 3: Nuclear Code Forensics
 *
 * Deep analysis: CCN violations, god components, dead code detection.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * Calculate Cyclomatic Complexity for a function
 */
function calculateCCN(functionCode) {
  let ccn = 1; // Base complexity

  // Decision keywords
  const decisionPatterns = [
    /\bif\b/g,
    /\belse\b/g,
    /\belse\s+if\b/g,
    /\bfor\b/g,
    /\bwhile\b/g,
    /\bdo\b/g,
    /\bswitch\b/g,
    /\bcase\b/g,
    /\bcatch\b/g,
    /\btry\b/g,
    /\?\s*[^;]/g, // ternary operator
    /\&\&/g,
    /\|\|/g
  ];

  for (const pattern of decisionPatterns) {
    const matches = functionCode.match(pattern);
    if (matches) {
      ccn += matches.length;
    }
  }

  return ccn;
}

/**
 * Extract functions from code and analyze CCN
 */
function analyzeFunctions(code, filePath) {
  const findings = [];
  const lines = code.split('\n');

  // JavaScript/TypeScript function patterns
  const jsFunctionPatterns = [
    /function\s+(\w+)\s*\([^)]*\)\s*{/g,
    /const\s+(\w+)\s*=\s*\([^)]*\)\s*=>\s*{/g,
    /(\w+)\s*\([^)]*\)\s*{/g,
    /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)/g
  ];

  // Python function patterns
  const pyFunctionPatterns = [
    /def\s+(\w+)\s*\([^)]*\)\s*:/g,
    /async\s+def\s+(\w+)\s*\([^)]*\)\s*:/g
  ];

  const isPython = filePath.endsWith('.py');
  const patterns = isPython ? pyFunctionPatterns : jsFunctionPatterns;

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const functionName = match[1] || 'anonymous';
      const startPos = match.index;

      // Find function end (simplified - just count lines until next function or EOF)
      const startLine = code.substring(0, startPos).split('\n').length;
      let endLine = startLine + 10; // Default 10 lines
      let braceCount = 0;
      let foundBrace = false;

      for (let i = startLine; i < lines.length; i++) {
        const line = lines[i];

        if (!isPython) {
          for (const char of line) {
            if (char === '{') {
              braceCount++;
              foundBrace = true;
            } else if (char === '}') {
              braceCount--;
              if (foundBrace && braceCount === 0) {
                endLine = i + 1;
                break;
              }
            }
          }
          if (braceCount === 0 && foundBrace) break;
        } else {
          // Python: check indentation
          if (i > startLine && line.trim() && !line.startsWith(' ')) {
            endLine = i;
            break;
          }
        }
      }

      const functionCode = lines.slice(startLine - 1, endLine).join('\n');
      const ccn = calculateCCN(functionCode);
      const loc = endLine - startLine + 1;

      if (ccn > 15) {
        findings.push({
          function: functionName,
          file: path.relative(PROJECT_ROOT, filePath),
          startLine,
          endLine,
          loc,
          ccn,
          threshold: 15,
          severity: ccn > 25 ? 'HIGH' : 'MEDIUM',
          type: 'CCN_VIOLATION'
        });
      }

      if (loc > 125) {
        findings.push({
          function: functionName,
          file: path.relative(PROJECT_ROOT, filePath),
          startLine,
          endLine,
          loc,
          threshold: 125,
          severity: loc > 300 ? 'HIGH' : 'MEDIUM',
          type: 'FUNCTION_SIZE_VIOLATION'
        });
      }
    }
  }

  return findings;
}

/**
 * Detect god components (>300 LOC, >5 responsibilities)
 */
function detectGodComponents(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const loc = lines.length;

    if (loc > 300) {
      // Count potential responsibilities (classes, functions, exports)
      const responsibilities = {
        classes: (content.match(/class\s+\w+/g) || []).length,
        functions: (content.match(/function\s+\w+/g) || []).length,
        exports: (content.match(/export\s+/g) || []).length
      };

      const totalResponsibilities = responsibilities.classes + responsibilities.functions + responsibilities.exports;

      if (totalResponsibilities > 5) {
        return {
          file: path.relative(PROJECT_ROOT, filePath),
          loc,
          responsibilities: totalResponsibilities,
          severity: loc > 600 ? 'HIGH' : 'MEDIUM',
          type: 'GOD_COMPONENT',
          details: responsibilities
        };
      }
    }

    return null;
  } catch (e) {
    return null;
  }
}

/**
 * Detect dead code (unused exports, commented functions)
 */
function detectDeadCode(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const findings = [];

    // Commented functions (potential dead code)
    const commentedFunctions = content.match(/^\/\/\s*function\s+\w+/gm) ||
                              content.match(/^\/\/\s*const\s+\w+\s*=/gm) ||
                              content.match(/^\/\/\s*export\s+/gm) ||
                              [];

    if (commentedFunctions.length > 0) {
      findings.push({
        file: path.relative(PROJECT_ROOT, filePath),
        type: 'COMMENTED_CODE',
        count: commentedFunctions.length,
        severity: 'LOW',
        description: `${commentedFunctions.length} commented code blocks found`
      });
    }

    // TODO: Unused exports would require full dependency analysis
    // This is a simplified check

    return findings;
  } catch (e) {
    return [];
  }
}

/**
 * Get all source files
 */
function getAllSourceFiles() {
  const files = [];
  const extensions = ['.js', '.ts', '.tsx', '.py', '.jsx', '.svelte'];
  const searchDirs = ['.claude', 'webos', 'src'];

  for (const dir of searchDirs) {
    const dirPath = path.resolve(PROJECT_ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;

    const stack = [dirPath];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') continue;
        if (entry.name === 'coverage' || entry.name === '.git') continue;

        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.isFile() && extensions.includes(path.extname(entry.name))) {
          files.push(full);
        }
      }
    }
  }

  return files;
}

/**
 * Main nuclear forensics function
 */
function runNuclearForensics() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    summary: {
      files_analyzed: 0,
      ccn_violations: 0,
      god_components: 0,
      dead_code_blocks: 0,
      by_severity: { HIGH: 0, MEDIUM: 0, LOW: 0 }
    },
    findings: {
      ccn_violations: [],
      god_components: [],
      dead_code: []
    }
  };


  const files = getAllSourceFiles();
  audit.summary.files_analyzed = files.length;


  let processedCount = 0;

  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const functionFindings = analyzeFunctions(content, file);

      for (const finding of functionFindings) {
        if (finding.type === 'CCN_VIOLATION') {
          audit.findings.ccn_violations.push(finding);
          audit.summary.ccn_violations++;
          audit.summary.by_severity[finding.severity]++;
        } else if (finding.type === 'FUNCTION_SIZE_VIOLATION') {
          audit.findings.ccn_violations.push(finding);
          audit.summary.by_severity[finding.severity]++;
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }

    processedCount++;
    if (processedCount % 100 === 0) {

    }
  }


  for (const file of files) {
    try {
      const godComponent = detectGodComponents(file);
      if (godComponent) {
        audit.findings.god_components.push(godComponent);
        audit.summary.god_components++;
        audit.summary.by_severity[godComponent.severity]++;
      }

      const deadCode = detectDeadCode(file);
      for (const finding of deadCode) {
        audit.findings.dead_code.push(finding);
        audit.summary.dead_code_blocks += finding.count || 1;
        audit.summary.by_severity[finding.severity]++;
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }



  return audit;
}

// Run audit
try {
  const audit = runNuclearForensics();















  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-20260309-142110';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_03_nuclear_code_forensics.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ Nuclear Code Forensics\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n`;
  markdown += `**Framework Version**: ${audit.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Files Analyzed**: ${audit.summary.files_analyzed}\n`;
  markdown += `- **CCN Violations**: ${audit.summary.ccn_violations}\n`;
  markdown += `- **God Components**: ${audit.summary.god_components}\n`;
  markdown += `- **Dead Code Blocks**: ${audit.summary.dead_code_blocks}\n`;
  markdown += `- **HIGH**: ${audit.summary.by_severity.HIGH}\n`;
  markdown += `- **MEDIUM**: ${audit.summary.by_severity.MEDIUM}\n`;
  markdown += `- **LOW**: ${audit.summary.by_severity.LOW}\n\n`;

  if (audit.findings.ccn_violations.length > 0) {
    markdown += '## CCN & Function Size Violations\n\n';
    markdown += '| Function | File | Line | LOC | CCN | Severity |\n';
    markdown += '|----------|------|------|-----|-----|----------|\n';

    const sortedByCCN = audit.findings.ccn_violations
      .sort((a, b) => (b.ccn || 0) - (a.ccn || 0))
      .slice(0, 20);

    for (const finding of sortedByCCN) {
      const ccn = finding.ccn || finding.loc;
      markdown += `| ${finding.function} | ${finding.file} | ${finding.startLine} | ${finding.loc} | ${ccn} | ${finding.severity} |\n`;
    }

    if (audit.findings.ccn_violations.length > 20) {
      markdown += `\n*... and ${audit.findings.ccn_violations.length - 20} more*\n`;
    }
    markdown += '\n';
  }

  if (audit.findings.god_components.length > 0) {
    markdown += '## God Components (>300 LOC, >5 responsibilities)\n\n';
    markdown += '| File | LOC | Responsibilities | Severity |\n';
    markdown += '|------|-----|-----------------|----------|\n';
    for (const component of audit.findings.god_components) {
      markdown += `| ${component.file} | ${component.loc} | ${component.responsibilities} | ${component.severity} |\n`;
    }
    markdown += '\n';
  }

  if (audit.findings.dead_code.length > 0) {
    markdown += '## Dead Code Detection\n\n';
    markdown += '| File | Type | Count | Description |\n';
    markdown += '|------|------|-------|-------------|\n';
    for (const code of audit.findings.dead_code.slice(0, 20)) {
      markdown += `| ${code.file} | ${code.type} | ${code.count} | ${code.description} |\n`;
    }

    if (audit.findings.dead_code.length > 20) {
      markdown += `\n*... and ${audit.findings.dead_code.length - 20} more*\n`;
    }
    markdown += '\n';
  }

  markdown += '## Analysis Notes\n\n';
  markdown += '- **CCN Threshold**: 15 (CleanCode standard)\n';
  markdown += '- **Function Size Threshold**: 125 LOC\n';
  markdown += '- **God Component Threshold**: 300 LOC with >5 responsibilities\n';
  markdown += '- **Dead Code**: Commented functions and unused code blocks\n';

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_03_nuclear_code_forensics.md');
  fs.writeFileSync(mdPath, markdown);




  if (audit.summary.by_severity.HIGH > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
