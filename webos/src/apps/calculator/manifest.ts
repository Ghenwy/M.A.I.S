import type { AppManifest } from '../types';

export const calculatorManifest: AppManifest = {
  id: 'calculator',
  name: 'Calculator',
  version: '1.0.0',
  description: 'Standard and scientific calculator with history',
  icon: 'calculator',
  category: 'utility',
  entrypoint: 'src/apps/calculator/Calculator.svelte',
  windowDefaults: {
    width: 360,
    height: 520,
    minWidth: 300,
    minHeight: 450,
    resizable: false,
    centered: true,
  },
  permissions: {
    clipboard: true,
    notifications: true,
    ipc: [],
  },
  keywords: ['calculator', 'math', 'utility'],
  fileAssociations: [],
};
