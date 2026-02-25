/**
 * Cascade v2.0 - Versioning System
 *
 * Track cascade config versions. Allow rollback to previous state.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class CascadeVersioning {
  constructor() {
    this.versionsDir = '.claude/Framework/cache/cascade-versions';
    this.ensureVersionsDir();
  }

  ensureVersionsDir() {
    if (!fs.existsSync(this.versionsDir)) {
      fs.mkdirSync(this.versionsDir, { recursive: true });
    }
  }

  /**
   * Create version snapshot
   */
  createVersion(description = '') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const versionId = `v-${timestamp}`;
    const versionPath = path.join(this.versionsDir, `${versionId}.json`);

    // Read current config
    const config = this.getCurrentConfig();

    // Get git info if available
    let gitInfo = {};
    try {
      const gitBranch = execSync('git rev-parse --abbrev-ref HEAD', {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      }).trim();
      const gitCommit = execSync('git rev-parse --short HEAD', {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      }).trim();
      gitInfo = { branch: gitBranch, commit: gitCommit };
    } catch (e) {
      // Not a git repo or git not available
    }

    const version = {
      id: versionId,
      timestamp: Date.now(),
      date: new Date().toISOString(),
      description,
      git: gitInfo,
      config: config
    };

    fs.writeFileSync(versionPath, JSON.stringify(version, null, 2));
    console.log(`Version created: ${versionId}`);

    // Cleanup old versions (keep last 10)
    this.cleanupOldVersions(10);

    return versionId;
  }

  /**
   * Rollback to specific version
   */
  rollback(versionId) {
    const versionPath = path.join(this.versionsDir, `${versionId}.json`);

    if (!fs.existsSync(versionPath)) {
      throw new Error(`Version not found: ${versionId}`);
    }

    const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));

    // Backup current before rollback
    this.createVersion('pre-rollback backup');

    // Write version config to current location
    this.writeConfig(version.config);

    console.log(`Rolled back to: ${versionId}`);
    console.log(`Description: ${version.description}`);
    console.log(`Date: ${version.date}`);

    return version;
  }

  /**
   * List all versions
   */
  listVersions() {
    const files = fs.readdirSync(this.versionsDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse();

    return files.map(f => {
      const versionPath = path.join(this.versionsDir, f);
      const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
      return {
        id: version.id,
        description: version.description || '(no description)',
        timestamp: version.timestamp,
        date: version.date,
        git: version.git
      };
    });
  }

  /**
   * Get current config from cascade-config.js
   * SECURITY FIXED: Replaced eval() with dynamic require() to eliminate CWE-95 vulnerability
   *
   * Why this approach:
   * - The file is a JavaScript module with CASCADE_CONFIG as a const
   * - Using require() is safer than eval() and properly parses JS modules
   * - This is the intended way to load JavaScript modules in Node.js
   */
  getCurrentConfig() {
    const configPath = path.resolve('.claude/core/context/cascade-config.js');

    // Clear require cache to ensure we get the latest version
    delete require.cache[require.resolve(configPath)];

    // SAFE: Use Node.js require() to load the module (eliminates eval() risk)
    const module = require(configPath);
    return module.CASCADE_CONFIG;
  }

  /**
   * Write config to cascade-config.js
   */
  writeConfig(config) {
    const configPath = path.resolve('.claude/core/context/cascade-config.js');
    const content = `/**
 * Cascade v2.0 Configuration - Auto-generated
 * @updated ${new Date().toISOString()}
 */

const CASCADE_CONFIG = ${JSON.stringify(config, null, 2)};

module.exports = { CASCADE_CONFIG };
`;
    fs.writeFileSync(configPath, content);
  }

  /**
   * Cleanup old versions
   */
  cleanupOldVersions(keepCount) {
    const files = fs.readdirSync(this.versionsDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse();

    if (files.length > keepCount) {
      const toDelete = files.slice(keepCount);
      for (const f of toDelete) {
        fs.unlinkSync(path.join(this.versionsDir, f));
      }
      console.log(`Cleaned up ${toDelete.length} old versions`);
    }
  }
}

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);
  const versioning = new CascadeVersioning();

  if (args.includes('--create')) {
    const descIdx = args.indexOf('--create');
    const desc = args.slice(descIdx + 1).join(' ') || 'manual snapshot';
    versioning.createVersion(desc);
  } else if (args.includes('--list')) {
    const versions = versioning.listVersions();
    console.log('\nCascade Config Versions:\n');
    versions.forEach((v, i) => {
      console.log(`${i + 1}. ${v.id}`);
      console.log(`   Date: ${v.date}`);
      console.log(`   Desc: ${v.description}`);
      if (v.git?.branch) {
        console.log(`   Git: ${v.git.branch} (${v.git.commit})`);
      }
      console.log('');
    });
    if (versions.length === 0) {
      console.log('No versions found.');
    }
  } else if (args.includes('--rollback')) {
    const rbIdx = args.indexOf('--rollback');
    const versionId = args[rbIdx + 1];
    if (!versionId) {
      console.log('Usage: --rollback <version-id>');
      process.exit(1);
    }
    versioning.rollback(versionId);
  } else {
    console.log('Cascade Versioning CLI');
    console.log('');
    console.log('Commands:');
    console.log('  --create <description>  Create a new version snapshot');
    console.log('  --list                  List all versions');
    console.log('  --rollback <id>         Rollback to specific version');
  }
}

module.exports = { CascadeVersioning };
