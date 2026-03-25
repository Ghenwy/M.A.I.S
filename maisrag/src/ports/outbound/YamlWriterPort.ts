import type { ParsedYaml, YamlLevel } from './YamlReaderPort.js';

export interface YamlWriterPort {
  writeAndValidate(filePath: string, data: ParsedYaml, level: YamlLevel): Promise<void>;
}
