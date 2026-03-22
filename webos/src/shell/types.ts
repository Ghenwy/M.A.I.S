// Shared shell types
// Used by TopPanel and TopPanelPopovers (and any future shell consumers).

export interface SystemInfo {
  hostname: string;
  platform: string;
  arch: string;
  release: string;
  user: string;
  homeDir: string;
  cpuCores: number;
  totalMemory: number;
}
