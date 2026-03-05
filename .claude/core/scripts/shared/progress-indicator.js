/**
 * @owner mais_tech_excell
 * MAIS+ Progress Indicator
 * Show progress during script execution
 *
 * Provides visual feedback during long-running operations
 *
 * @version 1.0.0
 * @license MIT
 */

// readline removed (dead import)

/**
 * @owner mais_tech_excell
 * ANSI color codes for terminal output
 */
const Colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

/**
 * @owner mais_tech_excell
 * Progress bar class
 */
class ProgressBar {
  constructor(options = {}) {
    this.total = options.total || 100;
    this.current = 0;
    this.width = options.width || 40;
    this.label = options.label || 'Progress';
    this.showPercent = options.showPercent !== false;
  }

  /**
   * Update progress
   * @param {number} value - Current value
   */
  update(value) {
    this.current = Math.min(value, this.total);
    this.render();
  }

  /**
   * Increment progress
   * @param {number} amount - Amount to increment (default: 1)
   */
  increment(amount = 1) {
    this.update(this.current + amount);
  }

  /**
   * Render progress bar
   */
  render() {
    const percent = this.current / this.total;
    const filled = Math.round(this.width * percent);
    const empty = this.width - filled;

    const bar = Colors.bold +
      Colors.green +
      '#'.repeat(filled) +
      Colors.dim +
      '-'.repeat(empty) +
      Colors.reset;

    let output = `\r${this.label}: [${bar}]`;

    if (this.showPercent) {
      const percentStr = String(Math.round(percent * 100)).padStart(3, ' ');
      output += ` ${percentStr}%`;
    }

    output += ` (${this.current}/${this.total})`;

    process.stdout.write(output);

    if (this.current >= this.total) {
      process.stdout.write('\n');
    }
  }

  /**
   * Complete progress bar
   */
  complete() {
    this.update(this.total);
  }
}

/**
 * @owner mais_tech_excell
 * Spinner for indeterminate progress
 */
class Spinner {
  constructor(options = {}) {
    this.message = options.message || 'Working...';
    this.frames = options.frames || ['|', '/', '-', '\\'];
    this.interval = options.interval || 80;
    this.frameIndex = 0;
    this.timer = null;
  }

  /**
   * Start spinner
   */
  start() {
    // Hide cursor
    process.stdout.write('\x1b[?25l');

    this.timer = setInterval(() => {
      const frame = this.frames[this.frameIndex];
      process.stdout.write(`\r${Colors.cyan}${frame}${Colors.reset} ${this.message}`);
      this.frameIndex = (this.frameIndex + 1) % this.frames.length;
    }, this.interval);
  }

  /**
   * Stop spinner
   * @param {string} [finalMessage] - Final message to display
   */
  stop(finalMessage) {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    // Clear line and show cursor
    process.stdout.write('\r\x1b[K');

    if (finalMessage) {
      process.stdout.write(`${Colors.green}${Colors.bold}+${Colors.reset} ${finalMessage}\n`);
    } else {
      // Show cursor
      process.stdout.write('\x1b[?25h');
    }
  }
}

/**
 * @owner mais_tech_excell
 * Execute tasks with progress bar
 * @param {Array} tasks - Array of tasks { name, fn }
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Array>} Array of results
 */
async function withProgress(tasks, onProgress) {
  const total = tasks.length;
  let current = 0;

  const progress = new ProgressBar({
    total,
    label: 'Executing',
    showPercent: true
  });

  const results = [];

  for (const task of tasks) {
    const result = await task.fn();
    results.push(result);

    current++;
    progress.update(current);

    if (onProgress) {
      onProgress(current, total, task.name, result);
    }
  }

  return results;
}

/**
 * @owner mais_tech_excell
 * Simple step counter
 */
class StepCounter {
  constructor(total, label = 'Steps') {
    this.total = total;
    this.current = 0;
    this.label = label;
  }

  /**
   * Advance to next step
   * @param {string} [message] - Step message
   */
  next(message) {
    this.current++;
    const percent = Math.round((this.current / this.total) * 100);

    const output = `${this.label}: [${this.current}/${this.total}] ${percent}%`;

    if (message) {
      console.log(`${Colors.blue}>${Colors.reset} ${output} - ${message}`);
    } else {
      console.log(`${Colors.blue}>${Colors.reset} ${output}`);
    }
  }

  /**
   * Complete all steps
   */
  complete() {
    console.log(`${Colors.green}${Colors.bold}+${Colors.reset} ${this.label}: Complete [${this.current}/${this.current}]`);
  }
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Progress Indicator

USAGE:
  node progress-indicator.js --mode <mode> [OPTIONS]

MODES:
  bar     Show progress bar
  spinner Show spinner
  steps   Show step counter

OPTIONS (bar mode):
  --total <N>      Total items (default: 100)
  --label <TEXT>   Progress label (default: "Progress")
  --width <N>      Bar width (default: 40)

OPTIONS (spinner mode):
  --message <TEXT> Spinner message (default: "Working...")

OPTIONS (steps mode):
  --total <N>      Total steps (default: 10)
  --label <TEXT>   Step label (default: "Steps")

EXAMPLES:
  node progress-indicator.js --mode bar --total 50 --label "Processing"
  node progress-indicator.js --mode spinner --message "Loading..."
  node progress-indicator.js --mode steps --total 5
`);
    process.exit(0);
  }

  let mode = null;
  let options = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--mode') mode = args[++i];
    else if (args[i] === '--total') options.total = parseInt(args[++i], 10);
    else if (args[i] === '--label') options.label = args[++i];
    else if (args[i] === '--message') options.message = args[++i];
    else if (args[i] === '--width') options.width = parseInt(args[++i], 10);
  }

  switch (mode) {
    case 'bar':
      const bar = new ProgressBar(options);
      for (let i = 0; i <= (options.total || 100); i += 5) {
        bar.update(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      break;

    case 'spinner':
      const spinner = new Spinner(options);
      spinner.start();
      await new Promise(resolve => setTimeout(resolve, 3000));
      spinner.stop('Demo complete');
      break;

    case 'steps':
      const steps = new StepCounter(options.total || 10, options.label);
      for (let i = 0; i < (options.total || 10); i++) {
        steps.next(`Step ${i + 1}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      steps.complete();
      break;

    default:
      console.error('Error: --mode is required (bar|spinner|steps)');
      process.exit(1);
  }

  process.exit(0);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  ProgressBar,
  Spinner,
  StepCounter,
  withProgress
};
