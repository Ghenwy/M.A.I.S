module.exports = {
  testRunner: 'vitest',
  coverageAnalysis: 'perTest',
  mutate: [
    'src/apps/preferences/**/*.ts',
    'src/apps/system-monitor/**/*.ts',
    'src/apps/terminal/**/*.ts'
  ],
  mutators: {
    javascript: {
      plugins: ['@stryker-mutator/typescript-checker']
    }
  },
  reporters: ['html', 'clear-text'],
  vitestConfigFile: './vitest.config.ts',
  timeoutMS: 60000,
  ignoreStatic: true,
  allowConsoleLogs: true,
  threshold: {
    high: 80,
    low: 60,
    break: 50
  }
};