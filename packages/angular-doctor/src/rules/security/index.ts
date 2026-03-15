import { RuleModule } from "../index.js";
import { NoBypassSecurityTrustRule } from "./no-bypass-security-trust-rule.js";
import { NoDirectDomAccessRule } from "./no-direct-dom-access-rule.js";
import { NoInnerHtmlRule } from "./no-inner-html-rule.js";

export const SECURITY_RULE_MODULES: RuleModule[] = [
  NoInnerHtmlRule,
  NoBypassSecurityTrustRule,
  NoDirectDomAccessRule,
];
