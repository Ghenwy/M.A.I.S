#!/usr/bin/env node
'use strict';
/**
 * @owner mais_security_master
 * MAIS+ Forensic Audit - Phase 5: Dependency Health
 *
 * Dependency ecosystem analysis: CVE scan, license compliance, SBOM generation.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

/**
 * Read package.json
 */
function readPackageJson() {
  const pkgPath = path.resolve(PROJECT_ROOT, 'package.json');
  try {
    return JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch (e) {
    return null;
  }
}

/**
 * Run npm audit for CVE scan
 */
function runNpmAudit() {
  try {
    const output = execSync('npm audit --json', {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      stdio: 'pipe'
    });
    return JSON.parse(output);
  } catch (e) {
    try {
      return JSON.parse(e.stdout || '{}');
    } catch (e2) {
      return { error: 'Failed to parse npm audit output' };
    }
  }
}

/**
 * Run npm outdated
 */
function runNpmOutdated() {
  try {
    const output = execSync('npm outdated --json', {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      stdio: 'pipe'
    });
    return JSON.parse(output);
  } catch (e) {
    // npm outdated returns non-zero exit code if outdated packages found
    try {
      return JSON.parse(e.stdout || '{}');
    } catch (e2) {
      return {};
    }
  }
}

/**
 * Analyze dependency licenses
 */
function analyzeLicenses(pkg) {
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  const licenseAnalysis = {
    total: Object.keys(dependencies).length,
    prod: Object.keys(pkg.dependencies || {}).length,
    dev: Object.keys(pkg.devDependencies || {}).length,
    licenses: {},
    unknown: []
  };

  for (const [name, version] of Object.entries(dependencies)) {
    try {
      const pkgPath = path.resolve(PROJECT_ROOT, 'node_modules', name, 'package.json');
      if (fs.existsSync(pkgPath)) {
        const depPkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        const license = depPkg.license || 'UNKNOWN';

        if (!licenseAnalysis.licenses[license]) {
          licenseAnalysis.licenses[license] = [];
        }

        licenseAnalysis.licenses[license].push({ name, version });
      }
    } catch (e) {
      licenseAnalysis.unknown.push({ name, version });
    }
  }

  return licenseAnalysis;
}

/**
 * Generate SBOM (Software Bill of Materials)
 */
function generateSBOM(pkg) {
  const dependencies = pkg.dependencies || {};
  const devDependencies = pkg.devDependencies || {};

  const sbom = {
    bomFormat: 'CycloneDX',
    specVersion: '1.4',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      tools: [
        {
          vendor: 'MAIS+ Framework',
          name: 'Forensic Audit',
          version: '10.3.2'
        }
      ],
      component: {
        name: pkg.name || 'MAIS+ Framework',
        version: pkg.version || '10.3.2',
        type: 'application',
        purl: `pkg:npm/${pkg.name || 'mais-framework'}@${pkg.version || '10.3.2'}`
      }
    },
    components: []
  };

  // Add production dependencies
  for (const [name, version] of Object.entries(dependencies)) {
    try {
      const pkgPath = path.resolve(PROJECT_ROOT, 'node_modules', name, 'package.json');
      if (fs.existsSync(pkgPath)) {
        const depPkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        sbom.components.push({
          type: 'library',
          name,
          version: version.replace(/^[\^~]/, ''),
          description: depPkg.description || '',
          licenses: [{ license: { id: depPkg.license || 'UNKNOWN' } }],
          purl: `pkg:npm/${name}@${version.replace(/^[\^~]/, '')}`,
          externalReferences: depPkg.repository ? [
            {
              type: 'vcs',
              url: depPkg.repository.url || depPkg.repository
            }
          ] : [],
          properties: [
            {
              name: 'cdai:dependencyType',
              value: 'production'
            }
          ]
        });
      }
    } catch (e) {
      // Skip packages that can't be read
    }
  }

  return sbom;
}

/**
 * Main dependency forensics function
 */
function runDependencyForensics() {



  const pkg = readPackageJson();
  if (!pkg) {
    console.error('ERROR: Could not read package.json');
    process.exit(1);
  }

  const audit = {
    timestamp: new Date().toISOString(),
    framework_version: '10.3.2',
    project_root: PROJECT_ROOT,
    package: {
      name: pkg.name,
      version: pkg.version
    },
    dependencies: {
      total: 0,
      production: 0,
      development: 0,
      optional: 0,
      peer: 0
    },
    vulnerabilities: {
      total: 0,
      critical: 0,
      high: 0,
      moderate: 0,
      low: 0
    },
    outdated: {},
    licenses: {},
    sbom: null
  };


  audit.dependencies.production = Object.keys(pkg.dependencies || {}).length;
  audit.dependencies.development = Object.keys(pkg.devDependencies || {}).length;
  audit.dependencies.optional = Object.keys(pkg.optionalDependencies || {}).length;
  audit.dependencies.peer = Object.keys(pkg.peerDependencies || {}).length;
  audit.dependencies.total = audit.dependencies.production +
    audit.dependencies.development +
    audit.dependencies.optional +
    audit.dependencies.peer;


  const npmAudit = runNpmAudit();

  if (npmAudit.vulnerabilities) {
    audit.vulnerabilities.total = Object.values(npmAudit.vulnerabilities)
      .reduce((sum, v) => sum + (v || 0), 0);

    if (npmAudit.metadata) {
      audit.vulnerabilities.critical = npmAudit.metadata.vulnerabilities?.critical || 0;
      audit.vulnerabilities.high = npmAudit.metadata.vulnerabilities?.high || 0;
      audit.vulnerabilities.moderate = npmAudit.metadata.vulnerabilities?.moderate || 0;
      audit.vulnerabilities.low = npmAudit.metadata.vulnerabilities?.low || 0;
    }
  }


  const outdated = runNpmOutdated();
  audit.outdated = {
    total: Object.keys(outdated).length,
    packages: outdated
  };


  audit.licenses = analyzeLicenses(pkg);


  audit.sbom = generateSBOM(pkg);

  return audit;
}

// Run audit
try {
  const audit = runDependencyForensics();






















  for (const [license, count] of Object.entries(audit.licenses.licenses)) {

  }
  if (audit.licenses.unknown.length > 0) {

  }

  // Write outputs
  const outputDir = process.argv[2] || '.claude/Framework/temp/forensic-latest';

  // Write JSON
  const jsonPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_05_dependency_forensics.json');
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(audit, null, 2));

  // Write SBOM
  const sbomPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_05_sbom.json');
  fs.writeFileSync(sbomPath, JSON.stringify(audit.sbom, null, 2));

  // Write Markdown report
  let markdown = '# MAIS+ Dependency Forensics\n\n';
  markdown += `**Generated**: ${audit.timestamp}\n`;
  markdown += `**Framework Version**: ${audit.framework_version}\n\n`;

  markdown += '## Executive Summary\n\n';
  markdown += `- **Total Dependencies**: ${audit.dependencies.total}\n`;
  markdown += `- **Production**: ${audit.dependencies.production}\n`;
  markdown += `- **Development**: ${audit.dependencies.development}\n`;
  markdown += `- **Vulnerabilities**: ${audit.vulnerabilities.total}\n`;
  markdown += `  - Critical: ${audit.vulnerabilities.critical}\n`;
  markdown += `  - High: ${audit.vulnerabilities.high}\n`;
  markdown += `  - Moderate: ${audit.vulnerabilities.moderate}\n`;
  markdown += `  - Low: ${audit.vulnerabilities.low}\n`;
  markdown += `- **Outdated Packages**: ${audit.outdated.total}\n\n`;

  if (audit.vulnerabilities.total > 0) {
    markdown += '## Vulnerabilities\n\n';
    markdown += '### CVE Status\n\n';
    if (audit.vulnerabilities.critical > 0) {
      markdown += `**CRITICAL**: ${audit.vulnerabilities.critical} vulnerabilities require immediate remediation.\n\n`;
    }
    if (audit.vulnerabilities.high > 0) {
      markdown += `**HIGH**: ${audit.vulnerabilities.high} vulnerabilities should be addressed soon.\n\n`;
    }
    if (audit.vulnerabilities.moderate > 0) {
      markdown += `**MODERATE**: ${audit.vulnerabilities.moderate} vulnerabilities should be evaluated.\n\n`;
    }
  } else {
    markdown += '## Vulnerabilities\n\n';
    markdown += '[OK] **Zero CVEs detected** - Dependency security baseline is strong.\n\n';
  }

  if (audit.outdated.total > 0) {
    markdown += '## Outdated Packages\n\n';
    markdown += '| Package | Current | Wanted | Latest |\n';
    markdown += '|---------|---------|--------|--------|\n';
    for (const [name, info] of Object.entries(audit.outdated.packages)) {
      markdown += `| ${name} | ${info.current} | ${info.wanted} | ${info.latest} |\n`;
    }
    markdown += '\n';
  }

  markdown += '## License Analysis\n\n';
  markdown += '| License | Count | Packages |\n';
  markdown += '|---------|-------|----------|\n';
  for (const [license, packages] of Object.entries(audit.licenses.licenses)) {
    const packageNames = packages.map(p => p.name).join(', ');
    markdown += `| ${license} | ${packages.length} | ${packageNames.substring(0, 50)}... |\n`;
  }

  if (audit.licenses.unknown.length > 0) {
    markdown += `\n**Unknown Licenses**: ${audit.licenses.unknown.length} packages\n`;
  }

  markdown += '\n## Software Bill of Materials (SBOM)\n\n';
  markdown += `SBOM generated: [artifact_05_sbom.json](artifact_05_sbom.json)\n`;
  markdown += `- Format: CycloneDX 1.4\n`;
  markdown += `- Components: ${audit.sbom.components.length}\n`;
  markdown += `- Dependencies tracked: ${audit.dependencies.production}\n\n`;

  const mdPath = path.resolve(PROJECT_ROOT, outputDir, 'artifact_05_dependency_forensics.md');
  fs.writeFileSync(mdPath, markdown);





  if (audit.vulnerabilities.critical > 0 || audit.vulnerabilities.high > 0) {
    process.exit(1);
  }
  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
