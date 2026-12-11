import svelteParser from 'svelte-eslint-parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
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
  }
];
