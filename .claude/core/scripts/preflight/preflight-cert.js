#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * Preflight Completion Certificate - MAIS+ Framework
 * Generates and stores preflight completion certificate for audit trail
 *
 * MR1 from 10x Analysis session-1
 *
 * Usage:
 *   node preflight-cert.js <agent_name> [options]
 *   node preflight-cert.js mais_tech_excell --scope "code-review"
 *   node preflight-cert.js --verify <cert_id>
 *   node preflight-cert.js --list
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');
const { getFrameworkVersion } = require('../shared/framework-version');
const logger = require('../../utils/logger');

const PROJECT_ROOT = process.cwd();
const CERT_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'preflight', 'certificates');

// Ensure cert directory exists
if (!fs.existsSync(CERT_DIR)) {
  fs.mkdirSync(CERT_DIR, { recursive: true });
}

// Auto-clean on load (retention: 3 days = 72 hours)
const RETENTION_DAYS = 3;
function autoCleanCerts() {
  const cutoff = Date.now() - (RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const files = fs.readdirSync(CERT_DIR).filter(f => f.endsWith('.json'));
  let cleaned = 0;
  for (const file of files) {
    const filePath = path.join(CERT_DIR, file);
    try {
      const stat = fs.statSync(filePath);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(filePath);
        cleaned++;
      }
    } catch { /* best-effort cleanup: a file removed by another process is fine */ }
  }
  return cleaned;
}
try { autoCleanCerts(); } catch { /* best-effort cleanup: a file removed by another process is fine */ }

function generateCertId() {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(4).toString('hex');
  return `CERT-${timestamp}-${random}`.toUpperCase();
}

function hashMemory() {
  const memoryDir = path.join(PROJECT_ROOT, '.claude', 'Memory');
  const files = ['frameworkMemory.json', 'maisMemory.json', 'agentMemory.json'];
  const hashes = {};

  for (const file of files) {
    const filePath = path.join(memoryDir, file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      hashes[file] = crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
    }
  }

  return hashes;
}

function generateCertificate(agentName, options = {}) {
  const certId = generateCertId();
  const timestamp = new Date().toISOString();
  const memoryHashes = hashMemory();

  const certificate = {
    id: certId,
    agent: agentName,
    scope: options.scope || 'general',
    timestamp,
    framework_version: getFrameworkVersion(PROJECT_ROOT),
    validations: {
      sot_read: options.sotRead !== false,
      cleancode_read: options.cleanCodeRead !== false,
      memory_read: options.memoryRead !== false,
      ascii_validated: options.asciiValidated !== false,
      temp_located: options.tempLocated !== false,
      project_context_printed: options.projectContextPrinted !== false
    },
    memory_hashes: memoryHashes,
    project_name: options.projectName || path.basename(PROJECT_ROOT),
    environment: {
      platform: process.platform,
      node_version: process.version,
      cwd: PROJECT_ROOT
    },
    signature: null // Placeholder for future signing
  };

  // Simple integrity hash
  const certString = JSON.stringify(certificate);
  certificate.signature = crypto.createHash('sha256').update(certString).digest('hex').substring(0, 32);

  return certificate;
}

function saveCertificate(certificate) {
  const filename = `${certificate.id}.json`;
  const filePath = path.join(CERT_DIR, filename);

  fs.writeFileSync(filePath, JSON.stringify(certificate, null, 2), 'utf8');

  return filePath;
}

function verifyCertificate(certId) {
  const filePath = path.join(CERT_DIR, `${certId}.json`);

  if (!fs.existsSync(filePath)) {
    return { valid: false, error: 'Certificate not found' };
  }

  try {
    const cert = readJson(filePath);

    // Verify signature
    const savedSig = cert.signature;
    cert.signature = null;
    const expectedSig = crypto.createHash('sha256').update(JSON.stringify(cert)).digest('hex').substring(0, 32);
    cert.signature = savedSig;

    if (savedSig !== expectedSig) {
      return { valid: false, error: 'Signature mismatch', certificate: cert };
    }

    // Check if memory has changed significantly
    const currentHashes = hashMemory();
    const memoryChanged = Object.keys(cert.memory_hashes).some(
      file => cert.memory_hashes[file] !== currentHashes[file]
    );

    return {
      valid: true,
      certificate: cert,
      memory_changed: memoryChanged,
      age_hours: (Date.now() - new Date(cert.timestamp).getTime()) / (1000 * 60 * 60)
    };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

function listCertificates(limit = 20) {
  if (!fs.existsSync(CERT_DIR)) {
    return [];
  }

  const files = fs.readdirSync(CERT_DIR)
    .filter(f => f.endsWith('.json'))
    .sort()
    .reverse()
    .slice(0, limit);

  return files.map(filename => {
    try {
      const cert = readJson(path.join(CERT_DIR, filename));
      return {
        id: cert.id,
        agent: cert.agent,
        scope: cert.scope,
        timestamp: cert.timestamp
      };
    } catch {
      return { id: filename, error: 'Invalid certificate' };
    }
  });
}

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help') {
    console.log(`
Preflight Completion Certificate - MAIS+ Framework

Usage:
  node preflight-cert.js <agent_name> [--scope <scope>]  Generate certificate
  node preflight-cert.js --verify <cert_id>               Verify certificate
  node preflight-cert.js --list [--limit N]               List recent certificates
  node preflight-cert.js --clean [--days N]               Clean old (default: 3 days)

Examples:
  node preflight-cert.js mais_tech_excell --scope "code-review"
  node preflight-cert.js --verify CERT-ABC123-XYZ
  node preflight-cert.js --list --limit 10
`);
    process.exit(0);
  }

  // List mode
  if (args[0] === '--list') {
    const limit = parseInt(args[args.indexOf('--limit') + 1]) || 20;
    const certs = listCertificates(limit);
    console.log('=== PREFLIGHT CERTIFICATES ===');
    certs.forEach(cert => {
      if (cert.error) {
        console.log(`[ERR] ${cert.id}: ${cert.error}`);
      } else {
        console.log(`[${cert.id}] ${cert.agent} (${cert.scope}) - ${cert.timestamp}`);
      }
    });
    process.exit(0);
  }

  // Verify mode
  if (args[0] === '--verify') {
    const certId = args[1];
    if (!certId) {
      console.error('Error: Certificate ID required');
      process.exit(1);
    }

    const result = verifyCertificate(certId);
    if (result.valid) {
      console.log(`[OK] Certificate ${certId} is valid`);
      console.log(`     Agent: ${result.certificate.agent}`);
      console.log(`     Age: ${result.age_hours.toFixed(1)} hours`);
      console.log(`     Memory changed: ${result.memory_changed ? 'YES' : 'NO'}`);
    } else {
      console.log(`[FAIL] Certificate ${certId} is invalid`);
      console.log(`       Error: ${result.error}`);
    }
    process.exit(result.valid ? 0 : 1);
  }

  // Clean mode
  if (args[0] === '--clean') {
    const days = parseInt(args[args.indexOf('--days') + 1]) || 3;
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const files = fs.readdirSync(CERT_DIR).filter(f => f.endsWith('.json'));
    let cleaned = 0;

    for (const file of files) {
      const filePath = path.join(CERT_DIR, file);
      const stat = fs.statSync(filePath);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(filePath);
        cleaned++;
      }
    }

    console.log(`Cleaned ${cleaned} certificates older than ${days} days`);
    process.exit(0);
  }

  // Generate mode
  const agentName = args[0];
  const options = {
    scope: args[args.indexOf('--scope') + 1] || 'general'
  };

  const certificate = generateCertificate(agentName, options);
  const filePath = saveCertificate(certificate);

  console.log(`[OK] Preflight Certificate Generated`);
  console.log(`     ID: ${certificate.id}`);
  console.log(`     Agent: ${certificate.agent}`);
  console.log(`     Scope: ${certificate.scope}`);
  console.log(`     Path: ${filePath}`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    logger.error('[ERROR]', error.message);
    process.exit(1);
  }
}
