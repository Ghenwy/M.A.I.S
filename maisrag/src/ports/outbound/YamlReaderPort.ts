import type { Level0 } from '../../domain/schemas/level-0.js';
import type { Level1 } from '../../domain/schemas/level-1.js';
import type { Level2 } from '../../domain/schemas/level-2.js';
import type { Level3 } from '../../domain/schemas/level-3.js';

export type YamlLevel = 0 | 1 | 2 | 3;
export type ParsedYaml = Level0 | Level1 | Level2 | Level3;

export interface YamlReaderPort {
  readAndValidate(filePath: string, level: YamlLevel): Promise<ParsedYaml>;
}
