export type AppCategory = 'utility' | 'productivity' | 'system' | 'media';

export interface AppWindowDefaults {
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  resizable?: boolean;
  centered?: boolean;
}

export interface AppPermissions {
  vfs?: 'read' | 'read-write';
  clipboard?: boolean;
  notifications?: boolean;
  ipc?: string[];
}

export interface AppManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  category: AppCategory;
  entrypoint: string;
  windowDefaults: AppWindowDefaults;
  permissions: AppPermissions;
  keywords?: string[];
  fileAssociations?: string[];
}
