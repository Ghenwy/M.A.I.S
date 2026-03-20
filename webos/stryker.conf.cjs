module.exports = {
  testRunner: 'vitest',
  coverageAnalysis: 'perTest',
  mutate: [
    'src/apps/preferences/domain/types.ts',
    'src/apps/preferences/domain/PreferenceMapper.ts',
    'src/apps/system-monitor/SystemMetrics.ts',
    'src/apps/maistack/domain/shared/ToolMetaNormalizer.ts',
    'src/apps/maistack/domain/chat/EngineEventProcessor.ts',
    'src/apps/maistack/domain/providers/CliBackgroundWatcher.ts'
  ],
  mutators: ['typescript-checker'],
  reporters: ['clear-text'],
  vitestConfigFile: './vitest.config.ts',
  timeoutMS: 60000,
  ignoreStatic: true,
  disableTypeChecks: false,
  warnings: {
    preprocessorErrors: false
  }
};