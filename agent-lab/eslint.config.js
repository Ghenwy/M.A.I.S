import svelteParser from 'svelte-eslint-parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
  {
    // Scenario fixtures are CommonJS copied to a temp dir, with deliberately bad code in them.
    ignores: ['scenarios/**', 'dist/**', 'coverage/**']
  },
  {
    // Server, root scripts and their tests: plain JavaScript (ES modules).
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      // `const { secret: _omitted, ...rest } = obj` is how the server drops a key.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'no-empty': 'error',
      'no-unreachable': 'error',
      'no-dupe-keys': 'error',
      'no-redeclare': 'error',
      'no-cond-assign': 'error',
      'no-fallthrough': 'error',
      'no-unsafe-finally': 'error',
      'no-async-promise-executor': 'error',
      'no-var': 'error',
    }
  },
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      }
    },
    plugins: {
      '@typescript-eslint': tsPlugin
    },
    rules: {
      // F9/ESLint hardening: critical rules upgraded from warn → error.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      // Security: prohibit eval-family (OWASP injection prevention).
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
    }
  },
  {
    files: ["**/*.svelte"],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        parser: tsParser,
        extraFileExtensions: ['.svelte'],
      }
    },
    plugins: {
      '@typescript-eslint': tsPlugin
    },
    // Accessibility of Svelte markup is reported by the Svelte compiler through svelte-check
    // (`pnpm run check`), not here: eslint-plugin-jsx-a11y only understands JSX nodes.
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'warn',
    }
  },
  {
    // Size and complexity limits from .claude/rules/develop_basics.md (CCN 15, nesting 5,
    // 650 non-blank lines per module). Warnings only, so CI does not block: the goal is to see
    // the real figures before deciding what to fix.
    files: ['**/*.js', '**/*.mjs', '**/*.cjs', '**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts', '**/*.svelte'],
    rules: {
      complexity: ['warn', 15],
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 650, skipBlankLines: true }],
    }
  },
  {
    // .claude/rules/frontend.md: at most 300 lines per component. Warning only.
    files: ['**/*.svelte'],
    rules: {
      'max-lines': ['warn', { max: 300, skipBlankLines: true }],
    }
  },
];
