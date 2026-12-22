import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { getErrorMessage, resolveTokenProjectModule, sendJSON, tokenRequire } from './shared.ts';

const fileAgesSchema = z.object({
  directory: z.string().optional().default('.claude/'),
});

type FileAgeRecord = {
  path: string;
  age_days: number;
  size: number;
  size_formatted?: string;
  modified?: string;
};

export async function handleFileAges(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const host = Array.isArray(req.headers.host) ? req.headers.host[0] : req.headers.host;
    const url = new URL(req.url ?? '/', `http://${host ?? 'localhost'}`);
    const directory = url.searchParams.get('directory') || '.claude/';
    const validated = fileAgesSchema.safeParse({ directory });
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.issues[0].message }, 400);
      return;
    }

    const analyzerPath = resolveTokenProjectModule('.claude', 'core', 'scripts', 'token-audit', 'age', 'file-age-analyzer');
    const riskPath = resolveTokenProjectModule('.claude', 'core', 'scripts', 'token-audit', 'age', 'risk-indicators');
    const analyzer = tokenRequire(analyzerPath);
    const { getRiskReport } = tokenRequire(riskPath);
    const projectRoot = resolveTokenProjectModule();
    const targetDirectory = resolveTokenProjectModule(validated.data.directory);
    const result = analyzer.analyze(targetDirectory, {
      recursive: true,
    });
    const files = Object.values(result.files_by_category ?? {}).flat() as FileAgeRecord[];
    const risk = getRiskReport(files);
    const oldestFiles = analyzer.identifyOldest(files, 20);

    sendJSON(res, {
      ok: true,
      data: {
        total_files: result.total_files,
        by_risk: {
          low: risk.by_risk?.low || 0,
          medium: risk.by_risk?.medium || 0,
          high: risk.by_risk?.high || 0,
          critical: risk.by_risk?.critical || 0,
        },
        oldest_files: oldestFiles.map((file: FileAgeRecord) => ({
          path: file.path.replace(projectRoot, ''),
          age_days: file.age_days,
          size: file.size_formatted ?? file.size,
        })),
      },
    });
  } catch (error: unknown) {
    console.error('[TokenRoutes] File ages error:', error);
    sendJSON(res, { ok: false, error: getErrorMessage(error, 'Failed to analyze file ages') }, 500);
  }
}
