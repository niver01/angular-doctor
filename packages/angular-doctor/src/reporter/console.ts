import pc from 'picocolors';
import type { DiagnosticReport } from '../diagnostics/types.js';

const severityColor = {
  error: pc.red,
  warn: pc.yellow,
  info: pc.blue
};

export const renderConsoleReport = (report: DiagnosticReport): void => {
  if (!report.diagnostics.length) {
    console.log(pc.green('✅ Angular Doctor did not detect any issues.'));
  } else {
    for (const diagnostic of report.diagnostics) {
      const color = severityColor[diagnostic.severity];
      const location = diagnostic.location?.file
        ? `${diagnostic.location.file}:${diagnostic.location.line ?? 0}:${diagnostic.location.column ?? 0}`
        : 'unknown';
      console.log(
        `${color(diagnostic.severity.toUpperCase())} ${pc.bold(diagnostic.ruleId)} ${pc.dim(location)}\n  ${diagnostic.message}`
      );
    }
  }

  console.log();
  console.log(
    pc.bold('Summary:'),
    `${report.summary.error} error(s), ${report.summary.warn} warning(s), ${report.summary.info} info message(s)`
  );
  console.log(
    pc.dim(
      `Analyzed ${report.metadata.analyzedFiles} TS file(s), ${report.metadata.analyzedTemplates} template(s) in ${report.metadata.durationMs}ms.`
    )
  );
};
