export type DiagnosticSeverity = 'info' | 'warn' | 'error';

export interface DiagnosticLocation {
  file?: string;
  line?: number;
  column?: number;
}

export interface Diagnostic {
  ruleId: string;
  message: string;
  severity: DiagnosticSeverity;
  location?: DiagnosticLocation;
}

export interface DiagnosticSummary {
  info: number;
  warn: number;
  error: number;
}

export interface DiagnosticReportMetadata {
  analyzedFiles: number;
  analyzedTemplates: number;
  durationMs: number;
}

export interface DiagnosticReport {
  diagnostics: Diagnostic[];
  summary: DiagnosticSummary;
  metadata: DiagnosticReportMetadata;
}

export const createEmptySummary = (): DiagnosticSummary => ({ info: 0, warn: 0, error: 0 });

export const buildSummary = (diagnostics: Diagnostic[]): DiagnosticSummary => {
  return diagnostics.reduce<DiagnosticSummary>((acc, diag) => {
    acc[diag.severity] += 1;
    return acc;
  }, createEmptySummary());
};
