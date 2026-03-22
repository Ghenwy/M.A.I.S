'use strict';
// filter-engine.js -- Pure domain logic. No I/O. Zero external deps.
// 9-stage pipeline: strip_ansi -> replace -> match_output -> strip_lines_matching
//   -> keep_lines_matching -> truncate_lines_at -> head_lines+tail_lines -> max_lines
// Note: when both head_lines AND tail_lines are set, they act as independent windows
//   on the same array (head block + omission separator + tail block), not sequentially.

const ANSI_RE = /(\x1b\[[0-9;]*[a-zA-Z])/g;

/**
 * Strip ANSI escape codes from a single line.
 * @param {string} line
 * @returns {string}
 */
function stripAnsiLine(line) {
  return line.replace(ANSI_RE, '');
}

/**
 * Stage 1: strip_ansi
 * @param {string[]} lines
 * @param {boolean} enabled
 * @returns {string[]}
 */
function stageStripAnsi(lines, enabled) {
  if (!enabled) return lines;
  return lines.map(stripAnsiLine);
}

/**
 * Stage 2: replace
 * @param {string[]} lines
 * @param {Array<{pattern: string, replacement: string}>} replacements
 * @returns {string[]}
 */
function stageReplace(lines, replacements) {
  if (!Array.isArray(replacements) || replacements.length === 0) return lines;
  return lines.map(function (line) {
    var result = line;
    for (var i = 0; i < replacements.length; i++) {
      var item = replacements[i];
      result = result.replace(new RegExp(item.pattern, 'g'), item.replacement);
    }
    return result;
  });
}

/**
 * Stage 3: match_output -- join lines and test against regex blob.
 * Returns early with short_circuited=true when matched.
 * @param {string[]} lines
 * @param {string|undefined} matchOutput
 * @param {string|undefined} matchOutputResponse
 * @returns {{ lines: string[], short_circuited: boolean }}
 */
function stageMatchOutput(lines, matchOutput, matchOutputResponse) {
  if (!matchOutput) return { lines: lines, short_circuited: false };
  var blob = lines.join('\n');
  var re = new RegExp(matchOutput);
  if (re.test(blob)) {
    var matched = matchOutputResponse !== undefined ? matchOutputResponse : (blob.match(re) || [''])[0];
    return { lines: [matched], short_circuited: true };
  }
  return { lines: lines, short_circuited: false };
}

/**
 * Stage 4: strip_lines_matching -- drop lines matching any pattern in the list.
 * @param {string[]} lines
 * @param {string[]} patterns
 * @returns {string[]}
 */
function stageStripLinesMatching(lines, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return lines;
  var regexes = patterns.map(function (p) { return new RegExp(p); });
  return lines.filter(function (line) {
    for (var i = 0; i < regexes.length; i++) {
      if (regexes[i].test(line)) return false;
    }
    return true;
  });
}

/**
 * Stage 5: keep_lines_matching -- whitelist mode, keep only lines matching any pattern.
 * Skipped if strip_lines_matching ran.
 * @param {string[]} lines
 * @param {string[]} patterns
 * @returns {string[]}
 */
function stageKeepLinesMatching(lines, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return lines;
  var regexes = patterns.map(function (p) { return new RegExp(p); });
  return lines.filter(function (line) {
    for (var i = 0; i < regexes.length; i++) {
      if (regexes[i].test(line)) return true;
    }
    return false;
  });
}

/**
 * Stage 6: truncate_lines_at -- hard char limit per line.
 * @param {string[]} lines
 * @param {number|undefined} limit
 * @returns {string[]}
 */
function stageTruncateLinesAt(lines, limit) {
  if (typeof limit !== 'number') return lines;
  return lines.map(function (line) {
    return line.length > limit ? line.slice(0, limit) : line;
  });
}

/**
 * Stage 7: head_lines -- keep first N lines.
 * @param {string[]} lines
 * @param {number|undefined} n
 * @returns {string[]}
 */
function stageHeadLines(lines, n) {
  if (typeof n !== 'number') return lines;
  return lines.slice(0, n);
}

/**
 * Stage 8: tail_lines -- keep last N lines.
 * When used alone: applied after head_lines sequentially.
 * When used with head_lines: applied to original array independently (see applyFilter).
 * @param {string[]} lines
 * @param {number|undefined} n
 * @returns {string[]}
 */
function stageTailLines(lines, n) {
  if (typeof n !== 'number') return lines;
  return lines.slice(-n);
}

/**
 * Stage 9: max_lines -- absolute line cap.
 * @param {string[]} lines
 * @param {number|undefined} n
 * @returns {string[]}
 */
function stageMaxLines(lines, n) {
  if (typeof n !== 'number') return lines;
  return lines.slice(0, n);
}

/**
 * Apply a filter definition to a lines array through the 8-stage pipeline.
 *
 * @param {string[]} lines - Input lines.
 * @param {Object} filter - FilterDef with optional fields.
 * @returns {{ lines: string[], short_circuited: boolean, stage_stopped: string|null }}
 */
function applyFilter(lines, filter) {
  if (!filter || typeof filter !== 'object') {
    return { lines: lines, short_circuited: false, stage_stopped: null };
  }

  var current = lines.slice(); // defensive copy

  // Stage 1
  current = stageStripAnsi(current, filter.strip_ansi === true);

  // Stage 2
  current = stageReplace(current, filter.replace);

  // Stage 3 -- may short-circuit
  var matchResult = stageMatchOutput(current, filter.match_output, filter.match_output_response);
  if (matchResult.short_circuited) {
    var finalLines = matchResult.lines;
    if (finalLines.length === 0 && filter.on_empty) {
      finalLines = [filter.on_empty];
    }
    return { lines: finalLines, short_circuited: true, stage_stopped: 'match_output' };
  }
  current = matchResult.lines;

  // Stages 4/5 are mutually exclusive: strip takes precedence over keep
  var stripRan = Array.isArray(filter.strip_lines_matching) && filter.strip_lines_matching.length > 0;

  // Stage 4
  if (stripRan) {
    current = stageStripLinesMatching(current, filter.strip_lines_matching);
  }

  // Stage 5 -- only if strip did not run
  if (!stripRan) {
    current = stageKeepLinesMatching(current, filter.keep_lines_matching);
  }

  // Stage 6
  current = stageTruncateLinesAt(current, filter.truncate_lines_at);

  // Stages 7+8: head/tail windows
  var hasHead = typeof filter.head_lines === 'number';
  var hasTail = typeof filter.tail_lines === 'number';

  if (hasHead && hasTail) {
    // Independent windows: head and tail slice the same pre-stage array.
    // Concatenate with omission separator when arrays do not overlap.
    var headCount = filter.head_lines;
    var tailCount = filter.tail_lines;
    if (current.length > headCount + tailCount) {
      var headBlock = current.slice(0, headCount);
      var tailBlock = current.slice(-tailCount);
      var omitted = current.length - headCount - tailCount;
      current = headBlock.concat(
        ['[MAIS-FILTER: ... ' + omitted + ' lines omitted ...]'],
        tailBlock
      );
    }
    // else: arrays overlap or exactly fit — keep all lines unchanged
  } else {
    // Stage 7: head only (passthrough if undefined)
    current = stageHeadLines(current, filter.head_lines);
    // Stage 8: tail only (passthrough if undefined)
    current = stageTailLines(current, filter.tail_lines);
  }

  // Stage 9
  current = stageMaxLines(current, filter.max_lines);

  // on_empty fallback
  if (current.length === 0 && filter.on_empty) {
    current = [filter.on_empty];
  }

  return { lines: current, short_circuited: false, stage_stopped: null };
}

module.exports = { applyFilter };
