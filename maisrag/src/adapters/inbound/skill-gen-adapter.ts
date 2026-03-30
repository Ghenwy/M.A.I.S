import type { GenerateRagPort } from '../../ports/inbound/GenerateRagPort.js';

export interface SkillGenArgs {
  readonly sourcePaths: readonly string[];
  readonly ragName: string;
  readonly outputPath: string;
  readonly dryRun?: boolean;
  readonly autopilot?: boolean;
}

export class SkillGenAdapter {
  private readonly generatePort: GenerateRagPort;

  constructor(generatePort: GenerateRagPort) {
    this.generatePort = generatePort;
  }

  async run(args: SkillGenArgs): Promise<void> {
    const result = await this.generatePort.generate({
      sourcePaths: args.sourcePaths,
      outputPath: args.outputPath,
      ragName: args.ragName,
      dryRun: args.dryRun,
      autopilot: args.autopilot,
    });
    process.stdout.write(JSON.stringify(result) + '\n');
  }
}
