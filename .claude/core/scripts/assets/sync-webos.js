#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * sync-webos.js -- F3 (GC3 partial): Wallpaper sync assetsGraficos -> webos/public
 * Compares SHA256 and copies if different. Reports result.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const SRC_DIR = path.join(PROJECT_ROOT, '.claude/core/assetsGraficos/imagenes/Fondos');
const DEST_DIR = path.join(PROJECT_ROOT, 'webos/public/wallpapers');

const SYNC_MAP = [
  { src: 'maiswp.jpeg', dest: 'maiswp.jpeg' },
  { src: 'yurt6.jpg',   dest: 'yurt6.jpg' },
];

function sha256(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function main() {
  console.log('=== F3: Wallpaper Sync (assetsGraficos -> webos/public) ===\n');

  if (!fs.existsSync(DEST_DIR)) {
    fs.mkdirSync(DEST_DIR, { recursive: true });
    console.log('[INIT] Created:', DEST_DIR);
  }

  let synced = 0;
  let alreadyInSync = 0;
  const errors = [];

  for (const { src, dest } of SYNC_MAP) {
    const srcPath  = path.join(SRC_DIR, src);
    const destPath = path.join(DEST_DIR, dest);

    if (!fs.existsSync(srcPath)) {
      errors.push(`[SKIP] Source not found: ${src}`);
      continue;
    }

    if (fs.existsSync(destPath)) {
      const srcHash  = sha256(srcPath);
      const destHash = sha256(destPath);
      if (srcHash === destHash) {
        console.log(`[OK]   In sync: ${dest} (${srcHash.slice(0, 8)}...)`);
        alreadyInSync++;
        continue;
      }
      console.log(`[DIFF] Mismatch: ${dest} -- copying from source`);
    } else {
      console.log(`[NEW]  Missing in dest: ${dest} -- copying`);
    }

    fs.copyFileSync(srcPath, destPath);
    console.log(`[COPY] ${src} -> webos/public/wallpapers/${dest}`);
    synced++;
  }

  for (const msg of errors) console.log(msg);

  console.log(`\n[RESULT] Synced: ${synced} / Already in sync: ${alreadyInSync} / Errors: ${errors.length}`);
  if (errors.length > 0) process.exit(1);
}

main();
