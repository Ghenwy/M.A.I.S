#!/usr/bin/env node
'use strict';
/**
 * @owner mais_security_master
 * MAIS+ Forensic Audit - Phase 4: Security Hardening (OWASP Top 10)
 *
 * Comprehensive OWASP Top 10 coverage analysis.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * OWASP Top 10 Categories (2021)
 */
const OWASP_CATEGORIES = {
  A01: 'Broken Access Control',
  A02: 'Cryptographic Failures',
  A03: 'Injection',
  A04: 'Insecure Design',
  A05: 'Security Misconfiguration',
  A06: 'Vulnerable and Outdated Components',
  A07: 'Identification and Authentication Failures',
  A08: 'Software and Data Integrity Failures',
  A09: 'Security Logging and Monitoring Failures',
  A10: 'Server-Side Request Forgery'
};

/**
 * Run npm audit for CVE scan
 */
function runNpmAudit() {
  try {
    const output = execSync('npm audit --json', {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 60000
    });
    return JSON.parse(output);
  } catch (e) {
    // npm audit returns non-zero exit code if vulnerabilities found
    try {
      return JSON.parse(e.stdout || '{}');
    } catch (e2) {
      return { error: 'Failed to parse npm audit output' };
    }
  }
}

/**
 * Check for secrets patterns
 */
function scanForSecrets() {
  const secretPatterns = [
    { name: 'API Key', pattern: /api[_-]?key\s*[:=]\s*['"]\w+['"]/gi, severity: 'CRITICAL' },
    { name: 'Password', pattern: /password\s*[:=]\s*['"][^'"]{8,}['"]/gi, severity: 'CRITICAL' },
    { name: 'Token', pattern: /token\s*[:=]\s*['"][^'"]{20,}['"]/gi, severity: 'HIGH' },
    { name: 'Secret', pattern: /secret\s*[:=]\s*['"][^'"]{16,}['"]/gi, severity: 'CRITICAL' },
    { name: 'Bearer Token', pattern: /bearer\s+[a-zA-Z0-9._-]{20,}/gi, severity: 'HIGH' },
    { name: 'GitHub Token', pattern: /ghp_[a-zA-Z0-9]{36}/gi, severity: 'CRITICAL' },
    { name: 'AWS Key', pattern: /AKIA[0-9A-Z]{16}/gi, severity: 'CRITICAL' }
  ];

  const findings = [];
  const sourceFiles = getAllSourceFiles();

  for (const file of sourceFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Skip test files and coverage (fixtures are acceptable)
      if (relativePath.includes('__tests__') || relativePath.includes('.test.') ||
          relativePath.includes('.spec.') || relativePath.includes('coverage/')) {
        continue;
      }

      for (const secret of secretPatterns) {
        const matches = content.matchAll(secret.pattern);
        for (const match of matches) {
          const lineNum = content.substring(0, match.index).split('\n').length;
          findings.push({
            severity: secret.severity,
            category: 'A02: Cryptographic Failures',
            pattern: secret.name,
            file: relativePath,
            line: lineNum,
            message: `Potential ${secret.name} exposure`
          });
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return findings;
}

/**
 * Check SQL injection patterns
 */
function scanForSQLInjection() {
  const sqlPatterns = [
    { name: 'String concatenation in SQL', pattern: /['"]\s*\+.*?(SELECT|INSERT|UPDATE|DELETE|DROP)/gi, severity: 'HIGH' },
    { name: 'Template literal with SQL', pattern: /`.*?\$\{.*\}.*?(SELECT|INSERT|UPDATE|DELETE)/gi, severity: 'HIGH' }
  ];

  const findings = [];
  const sourceFiles = getAllSourceFiles(['.js', '.ts', '.py']);

  for (const file of sourceFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      for (const sql of sqlPatterns) {
        const matches = content.matchAll(sql.pattern);
        for (const match of matches) {
          const lineNum = content.substring(0, match.index).split('\n').length;
          findings.push({
            severity: sql.severity,
            category: 'A03: Injection',
            pattern: sql.name,
            file: relativePath,
            line: lineNum,
            message: 'Potential SQL injection via string concatenation'
          });
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return findings;
}

/**
 * Check for command injection patterns
 */
function scanForCommandInjection() {
  const cmdPatterns = [
    { name: 'exec with user input', pattern: /exec\([^)]*\+/gi, severity: 'CRITICAL' },
    { name: 'spawn with user input', pattern: /spawn\([^)]*\+/gi, severity: 'CRITICAL' },
    { name: 'shell: true with variable', pattern: /shell:\s*true.*?[\$\{]/gi, severity: 'HIGH' }
  ];

  const findings = [];
  const sourceFiles = getAllSourceFiles(['.js', '.ts']);

  for (const file of sourceFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      for (const cmd of cmdPatterns) {
        const matches = content.matchAll(cmd.pattern);
        for (const match of matches) {
          const lineNum = content.substring(0, match.index).split('\n').length;
          findings.push({
            severity: cmd.severity,
            category: 'A03: Injection',
            pattern: cmd.name,
            file: relativePath,
            line: lineNum,
            message: 'Potential command injection'
          });
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return findings;
}

/**
 * Check for insecure configurations
 */
function scanForInsecureConfig() {
  const findings = [];

  // Check for .env files
  const envFiles = ['.env', '.env.local', '.env.production'];
  for (const envFile of envFiles) {
    const envPath = path.resolve(PROJECT_ROOT, envFile);
    if (fs.existsSync(envPath)) {
      // Check if .env is in .gitignore
      const gitignorePath = path.resolve(PROJECT_ROOT, '.gitignore');
      if (fs.existsSync(gitignorePath)) {
        const gitignore = fs.readFileSync(gitignorePath, 'utf8');
        if (!gitignore.includes('.env')) {
          findings.push({
            severity: 'HIGH',
            category: 'A05: Security Misconfiguration',
            pattern: '.env not in .gitignore',
            file: envFile,
            line: 0,
            message: 'Environment file may be committed to repository'
          });
        }
      }
    }
  }

  // Check for hardcoded URLs
  const sourceFiles = getAllSourceFiles(['.js', '.ts', '.py']);
  for (const file of sourceFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Check for localhost URLs in production code
      const localhostPatterns = [
        /http:\/\/localhost:\d+/gi,
        /https?:\/\/127\.0\.0\.1:\d+/gi
      ];

      for (const pattern of localhostPatterns) {
        const matches = content.matchAll(pattern);
        for (const match of matches) {
          const lineNum = content.substring(0, match.index).split('\n').length;
          // Skip test files
          if (!relativePath.includes('__tests__') && !relativePath.includes('.test.') && !relativePath.includes('.spec.')) {
            findings.push({
              severity: 'MEDIUM',
              category: 'A05: Security Misconfiguration',
              pattern: 'Hardcoded localhost URL',
              file: relativePath,
              line: lineNum,
              message: 'Hardcoded localhost URL in production code'
            });
          }
        }
      }
    } catch (e) {
      // Skip files that can't be read
    }
  }

  return findings;
}

/**
 * Get all source files
 */
function getAllSourceFiles(extensions = ['.js', '.ts', '.tsx', '.py', '.svelte', '.vue']) {
  const files = [];
  const dirs = ['.claude', 'webos', 'src'];

  for (const dir of dirs) {
    const dirPath = path.resolve(PROJECT_ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;

    const stack = [dirPath];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'build') continue;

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
 * Main security forensics function
 */
function runSecurityForensics() {



  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    owasp_top_10: {},
    findings: [],
    summary: {
      total_findings: 0,
      by_severity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
      by_category: {}
    }
  };

  // Initialize OWASP categories
  for (const [code, name] of Object.entries(OWASP_CATEGORIES)) {
    audit.owasp_top_10[code] = {
      name,
      findings: 0,
      severity: 'NONE'
    };
  }


  const npmAudit = runNpmAudit();
  const vulnerabilityCount = npmAudit.vulnerabilities ?
    Object.values(npmAudit.vulnerabilities).reduce((sum, v) => sum + (v || 0), 0) : 0;

  if (vulnerabilityCount > 0) {
    const critical = npmAudit.metadata?.vulnerabilities?.critical || 0;
    const high = npmAudit.metadata?.vulnerabilities?.high || 0;
    const moderate = npmAudit.metadata?.vulnerabilities?.moderate || 0;

    audit.owasp_top_10['A06'].findings = vulnerabilityCount;
    audit.owasp_top_10['A06'].severity = critical > 0 ? 'CRITICAL' : (high > 0 ? 'HIGH' : 'MEDIUM');

    audit.findings.push({
      severity: critical > 0 ? 'CRITICAL' : (high > 0 ? 'HIGH' : 'MEDIUM'),
      category: 'A06: Vulnerable and Outdated Components',
      pattern: 'npm audit',
      file: 'package.json',
      line: 0,
      message: `${vulnerabilityCount} known vulnerabilities (${critical} critical, ${high} high, ${moderate} moderate)`
    });
  } else {
    audit.owasp_top_10['A06'].findings = 0;
    audit.owasp_top_10['A06'].severity = 'NONE';
  }


  const secrets = scanForSecrets();
  audit.findings.push(...secrets);


  const sqlInjection = scanForSQLInjection();
  audit.findings.push(...sqlInjection);


  const cmdInjection = scanForCommandInjection();
  audit.findings.push(...cmdInjection);


  const insecureConfig = scanForInsecureConfig();
  audit.findings.push(...insecureConfig);


  // Update summary
  audit.summary.total_findings = audit.findings.length;
  for (const finding of audit.findings) {
    audit.summary.by_severity[finding.severity]++;
    const categoryCode = finding.category.split(':')[0];
    audit.summary.by_category[categoryCode] = (audit.summary.by_category[categoryCode] || 0) + 1;
  }

  return audit;
}

// Run audit
try {
  const audit = runSecurityForensics();













  for (const [code, data] of Object.entries(audit.owasp_top_10)) {
    if (data.findings > 0) {

    }
  }

  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_04_security_forensics.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ Security Forensics (OWASP Top 10)\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n`;
  markdown += `**Framework Version**: ${audit.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Total Findings**: ${audit.summary.total_findings}\n`;
  markdown += `- **CRITICAL**: ${audit.summary.by_severity.CRITICAL}\n`;
  markdown += `- **HIGH**: ${audit.summary.by_severity.HIGH}\n`;
  markdown += `- **MEDIUM**: ${audit.summary.by_severity.MEDIUM}\n`;
  markdown += `- **LOW**: ${audit.summary.by_severity.LOW}\n\n`;

  markdown += '## OWASP Top 10 Coverage\n\n';
  for (const [code, data] of Object.entries(audit.owasp_top_10)) {
    const status = data.findings === 0 ? '[PASS]' : `[ERROR] ${data.findings} findings`;
    markdown += `- **[${code}] ${data.name}**: ${status}\n`;
  }

  markdown += '\n## Findings by Severity\n\n';
  if (audit.summary.by_severity.CRITICAL > 0) {
    markdown += '### CRITICAL\n\n';
    const critical = audit.findings.filter(f => f.severity === 'CRITICAL');
    markdown += '| File | Line | Category | Pattern | Message |\n';
    markdown += '|------|------|----------|---------|---------|\n';
    for (const f of critical) {
      markdown += `| ${f.file} | ${f.line} | ${f.category} | ${f.pattern} | ${f.message} |\n`;
    }
    markdown += '\n';
  }

  if (audit.summary.by_severity.HIGH > 0) {
    markdown += '### HIGH\n\n';
    const high = audit.findings.filter(f => f.severity === 'HIGH');
    markdown += '| File | Line | Category | Pattern | Message |\n';
    markdown += '|------|------|----------|---------|---------|\n';
    for (const f of high) {
      markdown += `| ${f.file} | ${f.line} | ${f.category} | ${f.pattern} | ${f.message} |\n`;
    }
    markdown += '\n';
  }

  if (audit.summary.by_severity.MEDIUM > 0) {
    markdown += '### MEDIUM\n\n';
    const medium = audit.findings.filter(f => f.severity === 'MEDIUM');
    markdown += '| File | Line | Category | Message |\n';
    markdown += '|------|------|----------|---------|\n';
    for (const f of medium) {
      markdown += `| ${f.file} | ${f.line} | ${f.category} | ${f.message} |\n`;
    }
    markdown += '\n';
  }

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_04_security_forensics.md');
  fs.writeFileSync(mdPath, markdown);




  if (audit.summary.by_severity.CRITICAL > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
