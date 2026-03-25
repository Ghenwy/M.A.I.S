export const PASSIVE_DIR_LIST: readonly string[] = [
  'node_modules',
  'dist',
  '.git',
  '.svn',
  'coverage',
  '.nyc_output',
  'build',
  '__pycache__',
  '.venv',
  'venv',
  '.env',
  'vendor',
  'target',
  '.idea',
  '.vscode',
  '.cache',
  'tmp',
  'temp',
  'logs',
  '.claude/Framework/temp',
];

export function isPassiveDir(dirName: string): boolean {
  return PASSIVE_DIR_LIST.includes(dirName);
}

export function filterPassiveDirs(dirs: string[]): string[] {
  return dirs.filter((d) => !isPassiveDir(d));
}
