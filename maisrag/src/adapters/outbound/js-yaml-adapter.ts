import * as yaml from 'js-yaml';
import fsPromises from 'fs/promises';
import type { YamlReaderPort, ParsedYaml, YamlLevel } from '../../ports/outbound/YamlReaderPort.js';
import type { YamlWriterPort } from '../../ports/outbound/YamlWriterPort.js';
import { Level0Schema } from '../../domain/schemas/level-0.js';
import { Level1Schema } from '../../domain/schemas/level-1.js';
import { Level2Schema } from '../../domain/schemas/level-2.js';
import { Level3Schema } from '../../domain/schemas/level-3.js';

const SCHEMA_MAP = {
  0: Level0Schema,
  1: Level1Schema,
  2: Level2Schema,
  3: Level3Schema,
} as const satisfies Record<YamlLevel, { parse(data: unknown): ParsedYaml }>;

export class JsYamlAdapter implements YamlReaderPort, YamlWriterPort {
  async readAndValidate(filePath: string, level: YamlLevel): Promise<ParsedYaml> {
    const content = await fsPromises.readFile(filePath, 'utf8');
    const parsed = yaml.load(content);
    return SCHEMA_MAP[level].parse(parsed);
  }

  async writeAndValidate(filePath: string, data: ParsedYaml, level: YamlLevel): Promise<void> {
    const validated = SCHEMA_MAP[level].parse(data);
    const yamlContent = yaml.dump(validated, { indent: 2, lineWidth: 120 });
    const tmpPath = filePath + '.tmp';
    await fsPromises.writeFile(tmpPath, yamlContent, 'utf8');
    await fsPromises.rename(tmpPath, filePath);
  }
}
