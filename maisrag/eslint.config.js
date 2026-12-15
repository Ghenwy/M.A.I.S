import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
  {
    files: ['src/**/*.ts', 'tests/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
    },
  },
  {
    // Size and complexity limits from .claude/rules/develop_basics.md (CCN 15, nesting 5,
    // 650 non-blank lines per module). Warnings only, so CI does not block: the goal is to see
    // the real figures before deciding what to fix.
    files: ['src/**/*.ts', 'tests/**/*.ts'],
    rules: {
      complexity: ['warn', 15],
      'max-depth': ['warn', 5],
      'max-lines': ['warn', { max: 650, skipBlankLines: true }],
    }
  },
];
