'use strict';
/**
 * @owner mais_tech_excell
 * Declarative CLI argument parser - shared utility
 *
 * Eliminates repetitive switch(argv[i]) patterns across scripts.
 *
 * Usage:
 *   const { parseCliArgs } = require('./arg-parser');
 *   const ARG_DEFS = [
 *     { flag: '--profile', type: 'string',  default: 'general' },
 *     { flag: '--output',  type: 'string',  default: 'text' },
 *     { flag: '--strict',  type: 'boolean', default: false },
 *     { flag: '--count',   type: 'number',  default: 0 },
 *   ];
 *   const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
 *   // args.profile, args.output, args.strict, args.count
 *
 * Supports:
 *   --flag value        string/number args
 *   --flag=value        inline value syntax
 *   --flag              boolean toggle
 *   aliases: ['--short', '-s']
 *   positional: collected in args._positional[]
 *
 * @module shared/arg-parser
 * @version 1.0.0
 */

/**
 * Parse CLI arguments declaratively.
 *
 * @param {Array<{
 *   flag: string,
 *   type?: 'string'|'boolean'|'number',
 *   default?: *,
 *   aliases?: string[]
 * }>} defs - Argument definitions
 * @param {string[]} argv - Argument vector (typically process.argv.slice(2))
 * @returns {Object} Parsed args keyed by flag name (without leading --)
 *                   Plus args._positional[] for unrecognized positional args
 */
function parseCliArgs(defs, argv) {
  const result = { _positional: [] };
  const flagMap = {};

  for (const def of defs) {
    const key = def.flag.replace(/^-+/, '');
    result[key] = def.default !== undefined ? def.default : null;
    flagMap[def.flag] = { key, def };
    for (const alias of (def.aliases || [])) {
      flagMap[alias] = { key, def };
    }
  }

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];

    // --flag=value inline syntax
    const eqIdx = raw.indexOf('=');
    if (eqIdx > 0 && raw.startsWith('-')) {
      const flag = raw.slice(0, eqIdx);
      const val = raw.slice(eqIdx + 1);
      const entry = flagMap[flag];
      if (entry) {
        result[entry.key] = entry.def.type === 'number' ? Number(val) : val;
      }
      continue;
    }

    const entry = flagMap[raw];
    if (!entry) {
      if (!raw.startsWith('-')) result._positional.push(raw);
      continue;
    }

    const { key, def } = entry;
    if (def.type === 'boolean') {
      result[key] = true;
    } else {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('-')) {
        result[key] = def.type === 'number' ? Number(next) : next;
        i++;
      } else {
        result[key] = def.default !== undefined ? def.default : null;
      }
    }
  }

  return result;
}

module.exports = { parseCliArgs };
