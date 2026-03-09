#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Install Changelog Hook Wrapper - MAIS+ Framework v3.1
 *
 * Thin wrapper that delegates to install-pre-push-hook.js
 * Provides compatibility for tests expecting install-hook.js
 *
 * Usage:
 *   node install-hook.js         Install the hook
 *   node install-hook.js --help  Show help
 */

const args = process.argv.slice(2);

if (args.includes('--help')) {
  console.log('Usage: install-hook.js [--help]');
  console.log('Installs changelog generation hook for git pre-push');
  process.exit(0);
}

// Delegate to install-pre-push-hook.js
const installPrePush = require('./install-pre-push-hook.js');

if (typeof installPrePush === 'object' && installPrePush.install) {
  installPrePush.install();
} else {
  // If install-pre-push-hook exports functions, call them
  // Otherwise just loading the module triggers its main() function
}
