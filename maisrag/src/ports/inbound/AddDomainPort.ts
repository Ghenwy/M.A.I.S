export interface AddDomainInput {
  readonly ragName: string;
  readonly domainName: string;
  readonly sourcePath: string;
  readonly pathAlias?: string;
}

export interface AddDomainOutput {
  readonly success: boolean;
  readonly domainPath: string;
  readonly filesIndexed: number;
}

export interface AddDomainPort {
  addDomain(input: AddDomainInput): Promise<AddDomainOutput>;
}
