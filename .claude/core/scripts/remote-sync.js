#!/usr/bin/env node

/**
 * @owner mais_tech_excell
 * MAIS+ Remote Sync Script
 * Sincroniza el framework local con el servidor remoto develop2
 *
 * Uso:
 *   node .claude/core/scripts/remote-sync.js
 *   node .claude/core/scripts/remote-sync.js --dry-run
 *   node .claude/core/scripts/remote-sync.js --verify
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { readJson } = require('./shared/file-utils');
const { getProjectRoot } = require('./shared/project-root');

// Dynamic configuration from settings.local.json or environment
const PROJECT_ROOT = getProjectRoot();
const settings = (() => { try { return readJson(path.join(PROJECT_ROOT, 'settings.local.json')); } catch (e) { return {}; } })();
const remoteConf = (settings.secrets || {}).remote_server || {};

const CONFIG = {
  local: remoteConf.local || process.env.MAIS_LOCAL_PATH || PROJECT_ROOT,
  remote: {
    host: remoteConf.host || process.env.MAIS_REMOTE_HOST || '',
    port: remoteConf.port || process.env.MAIS_REMOTE_PORT || '22',
    user: remoteConf.user || process.env.MAIS_REMOTE_USER || '',
    path: remoteConf.path || process.env.MAIS_REMOTE_PATH || '~/projects/MAIS+'
  },
  excludes: [
    'node_modules',
    '.git',
    '.claude/Framework/temp',
    '.claude/Framework/reports',
    '.claude/Framework/plans',
    '.claude/Framework/architecture-analysis'
  ],
  sshKey: '~/.ssh/id_ed25519'
};

// Colores para terminal
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function exec(command, description) {
  try {
    log(`\n→ ${description}`, 'blue');
    const result = execSync(command, {
      encoding: 'utf-8',
      stdio: 'inherit',
      maxBuffer: 50 * 1024 * 1024 // 50MB buffer
    });
    return result;
  } catch (error) {
    log(`✗ Error: ${error.message}`, 'red');
    throw error;
  }
}

function verifyConnection() {
  log('\n=== VERIFICANDO CONEXIÓN SSH ===', 'yellow');
  const testCmd = `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "whoami && hostname"`;
  exec(testCmd, 'Probando conexión SSH...');
  log('✓ Conexión SSH exitosa', 'green');
}

function syncFiles(dryRun = false) {
  log('\n=== SINCRONIZANDO ARCHIVOS ===', 'yellow');

  const excludes = CONFIG.excludes.map(exc => `--exclude '${exc}'`).join(' ');
  const dryRunFlag = dryRun ? '--dry-run' : '';

  // Usar rsync si está disponible, sino scp
  const syncCmd = `
    cd "${CONFIG.local}" &&
    find . -maxdepth 1 \\
      ! -name '.' \\
      ${CONFIG.excludes.map(exc => `! -name '${exc}'`).join(' ')} \\
      -exec scp -P ${CONFIG.remote.port} -r -i ${CONFIG.sshKey} {} ${CONFIG.remote.user}@${CONFIG.remote.host}:${CONFIG.remote.path}/ \\;
  `;

  if (dryRun) {
    log('\n[DRY RUN] Archivos que se copiarían:', 'blue');
    exec(`cd "${CONFIG.local}" && find . -maxdepth 1 ! -name '.' ${CONFIG.excludes.map(exc => `! -name '${exc}'`).join(' ')}`, 'Listando archivos...');
  } else {
    exec(syncCmd, 'Copiando archivos al servidor remoto...');
    log('✓ Sincronización completada', 'green');
  }
}

function verifyRemote() {
  log('\n=== VERIFICANDO ESTADO REMOTO ===', 'yellow');

  const checks = [
    {
      cmd: `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "du -sh ${CONFIG.remote.path}"`,
      desc: 'Verificando tamaño remoto...'
    },
    {
      cmd: `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} "find ${CONFIG.remote.path} -type f | wc -l"`,
      desc: 'Contando archivos remotos...'
    },
    {
      cmd: `ssh -p ${CONFIG.remote.port} -i ${CONFIG.sshKey} ${CONFIG.remote.user}@${CONFIG.remote.host} ". ~/.nvm/nvm.sh && nvm use 20 && cd ${CONFIG.remote.path} && node --version"`,
      desc: 'Verificando Node.js en remoto...'
    }
  ];

  checks.forEach(check => {
    exec(check.cmd, check.desc);
  });

  log('✓ Verificación completada', 'green');
}

function showSummary() {
  log('\n=== RESUMEN DE CONFIGURACIÓN ===', 'yellow');
  console.log(`Local:     ${CONFIG.local}`);
  console.log(`Remoto:     ${CONFIG.remote.user}@${CONFIG.remote.host}:${CONFIG.remote.path}`);
  console.log(`Puerto SSH: ${CONFIG.remote.port}`);
  console.log(`Excluye:   ${CONFIG.excludes.join(', ')}`);
}

// Main
function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const verifyOnly = args.includes('--verify');
  const showHelp = args.includes('--help') || args.includes('-h');

  if (showHelp) {
    console.log(`
Uso: node remote-sync.js [opciones]

Opciones:
  --dry-run    Muestra qué se copiaría sin ejecutar
  --verify     Solo verifica el estado remoto
  --help       Muestra esta ayuda

Ejemplos:
  node remote-sync.js              # Sincroniza local -> remoto
  node remote-sync.js --dry-run    # Vista previa
  node remote-sync.js --verify     # Verifica estado actual
    `);
    return;
  }

  try {
    showSummary();

    if (verifyOnly) {
      verifyRemote();
    } else {
      verifyConnection();
      syncFiles(dryRun);
      if (!dryRun) {
        verifyRemote();
      }
    }

    log('\n✓ OPERACIÓN COMPLETADA CON ÉXITO', 'green');

  } catch (error) {
    log('\n✗ ERROR EN LA OPERACIÓN', 'red');
    process.exit(1);
  }
}

// Ejecutar
if (require.main === module) {
  main();
}

module.exports = { CONFIG, exec, verifyConnection, syncFiles, verifyRemote };
