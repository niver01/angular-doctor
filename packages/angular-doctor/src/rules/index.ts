import type * as ts from "typescript";
import type { TemplateInfo } from "../analyzer/templates.js";
import type { Diagnostic, DiagnosticSeverity } from "../diagnostics/types.js";
import type { Logger } from "../utils/logger.js";
import { A11Y_RULE_MODULES } from "./a11y/index.js";
import { SECURITY_RULE_MODULES } from "./security/index.js";
import { CORE_RULE_MODULES } from "./core/index.js";
import { DEPRECATED_RULE_MODULES } from "./deprecations/index.js";

export interface RuleContext {
  projectRoot: string;
  program: ts.Program | null;
  templates: TemplateInfo[];
  ts: typeof import("typescript");
  logger: Logger;
  severity: DiagnosticSeverity;
  report: (
    finding: Omit<Diagnostic, "ruleId" | "severity"> & {
      severity?: DiagnosticSeverity;
    },
  ) => void;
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

export type RuleSetting = DiagnosticSeverity | "off";
export type RuleConfigMap = Record<string, RuleSetting | undefined>;

export const builtinRules: RuleModule[] = [
  ...A11Y_RULE_MODULES,
  ...SECURITY_RULE_MODULES,
  ...CORE_RULE_MODULES,
  ...DEPRECATED_RULE_MODULES,
];

export const getEnabledRules = (
  config: RuleConfigMap = {},
): Array<{
  rule: RuleModule;
  severity: DiagnosticSeverity;
}> => {
  return builtinRules
    .map((rule) => {
      const override = config[rule.meta.id];
      if (override === "off") {
        return null;
      }
      const severity =
        (override as DiagnosticSeverity) ?? rule.meta.recommended;
      return { rule, severity };
    })
    .filter(
      (entry): entry is { rule: RuleModule; severity: DiagnosticSeverity } =>
        Boolean(entry),
    );
};
