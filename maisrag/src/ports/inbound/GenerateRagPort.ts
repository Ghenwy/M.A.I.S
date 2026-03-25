export interface GenerateRagInput {
  readonly sourcePaths: readonly string[];
  readonly outputPath: string;
  readonly ragName: string;
  readonly dryRun?: boolean;
  readonly autopilot?: boolean;
}

export interface GenerateRagOutput {
  readonly success: boolean;
  readonly ragPath: string;
  readonly domainsGenerated: number;
  readonly filesIndexed: number;
  readonly registryEntry?: string;
}

export interface GenerateRagPort {
  generate(input: GenerateRagInput): Promise<GenerateRagOutput>;
}
