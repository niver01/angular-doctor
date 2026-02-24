import path from 'node:path';
import ts from 'typescript';
import { loadDoctorConfig } from '../config.js';
import { buildSummary, type Diagnostic, type DiagnosticReport } from '../diagnostics/types.js';
import { getEnabledRules } from '../rules/index.js';
import { createLogger } from '../utils/logger.js';
import { createTsProgram, getProjectSourceFiles } from './project.js';
import { loadTemplates } from './templates.js';

export interface AnalyzerOptions {
  projectRoot?: string;
  tsconfigPath?: string;
  configPath?: string;
  templateGlobs?: string[];
}

export const analyzeProject = async (
  options: AnalyzerOptions = {}
): Promise<DiagnosticReport> => {
  const logger = createLogger('analyzer');
  
  const startedAt = Date.now();
  const projectRoot = options.projectRoot ? path.resolve(options.projectRoot) : process.cwd();
  
  const config = await loadDoctorConfig(projectRoot, options.configPath);
  const templateGlobs = options.templateGlobs?.length ? options.templateGlobs : config.templates ?? [];
  
  const { program } = createTsProgram(projectRoot, options.tsconfigPath ?? 'tsconfig.json');
  const templates = await loadTemplates(projectRoot, templateGlobs);

  logger.info(`Loaded ${templates.length} Angular template(s)`);
  if (!program) {
    logger.warn('Unable to construct a TypeScript program. Some rules may be skipped.');
  }

  const diagnostics: Diagnostic[] = [];
  const ruleEntries = getEnabledRules(config.rules);

  for (const entry of ruleEntries) {
    const ruleLogger = createLogger(entry.rule.meta.id);
    await entry.rule.run({
      projectRoot,
      program,
      templates,
      ts,
      logger: ruleLogger,
      severity: entry.severity,
      report: (partial) => {
        diagnostics.push({
          ruleId: entry.rule.meta.id,
          severity: partial.severity ?? entry.severity,
          message: partial.message,
          location: partial.location
        });
      }
    });
  }

  const summary = buildSummary(diagnostics);
  const durationMs = Date.now() - startedAt;

  return {
    diagnostics,
    summary,
    metadata: {
      analyzedFiles: program ? getProjectSourceFiles(program).length : 0,
      analyzedTemplates: templates.length,
      durationMs
    }
  };
};
