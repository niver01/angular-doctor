import { RuleModule } from "../index.js";
import { ChangeDetectionRule } from "./change-detection-rule.js";
import { TemplateParseRule } from "./template-parse-rule.js";

export const CORE_RULE_MODULES: RuleModule[] = [
  TemplateParseRule,
  ChangeDetectionRule,
];
