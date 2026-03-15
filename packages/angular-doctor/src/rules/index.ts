import type * as ts from 'typescript';
import type { TemplateInfo } from '../analyzer/templates.js';
import type { Diagnostic, DiagnosticSeverity } from '../diagnostics/types.js';
import type { Logger } from '../utils/logger.js';
import { ChangeDetectionRule } from './core/change-detection-rule.js';
import { TemplateParseRule } from './core/template-parse-rule.js';
import { ImgAltRule } from './a11y/img-alt-rule.js';
import { ButtonContentRule } from './a11y/button-content-rule.js';
import { FormFieldLabelRule } from './a11y/form-field-label-rule.js';
import { NoInnerHtmlRule } from './security/no-inner-html-rule.js';
import { NoBypassSecurityTrustRule } from './security/no-bypass-security-trust-rule.js';
import { NoDirectDomAccessRule } from './security/no-direct-dom-access-rule.js';

export interface RuleContext {
  projectRoot: string;
  program: ts.Program | null;
  templates: TemplateInfo[];
  ts: typeof import('typescript');
  logger: Logger;
  severity: DiagnosticSeverity;
  report: (finding: Omit<Diagnostic, 'ruleId' | 'severity'> & { severity?: DiagnosticSeverity }) => void;
}

export interface RuleMeta {
  id: string;
  title: string;
  description: string;
  recommended: DiagnosticSeverity;
}

export interface RuleModule {
  meta: RuleMeta;
  run: (context: RuleContext) => Promise<void> | void;
}

export type RuleSetting = DiagnosticSeverity | 'off';
export type RuleConfigMap = Record<string, RuleSetting | undefined>;

export const builtinRules: RuleModule[] = [
  TemplateParseRule,
  ChangeDetectionRule,
  ImgAltRule,
  ButtonContentRule,
  FormFieldLabelRule,
  NoInnerHtmlRule,
  NoBypassSecurityTrustRule,
  NoDirectDomAccessRule
];

export const getEnabledRules = (config: RuleConfigMap = {}): Array<{
  rule: RuleModule;
  severity: DiagnosticSeverity;
}> => {
  return builtinRules
    .map((rule) => {
      const override = config[rule.meta.id];
      if (override === 'off') {
        return null;
      }
      const severity = (override as DiagnosticSeverity) ?? rule.meta.recommended;
      return { rule, severity };
    })
    .filter((entry): entry is { rule: RuleModule; severity: DiagnosticSeverity } => Boolean(entry));
};
