import type { TmplAstElement } from "@angular/compiler";
import {
  getSourceLocation,
  hasBoundInput,
  walkAst,
} from "../../analyzer/ast-utils.js";
import type { RuleModule } from "../index.js";

const ruleId = "security/no-inner-html";

const DANGEROUS_BINDINGS = ["innerHTML", "outerHTML"] as const;

export const NoInnerHtmlRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid binding to innerHTML / outerHTML",
    description:
      "Binding to [innerHTML] or [outerHTML] can introduce XSS vulnerabilities. Use Angular's built-in content projection or DomSanitizer when unavoidable.",
    recommended: "warn",
  },

  run(context) {
    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (!el.name) return;

        for (const binding of DANGEROUS_BINDINGS) {
          if (hasBoundInput(el, binding)) {
            const loc = getSourceLocation(el);
            context.report({
              message: `Binding to [${binding}] is a potential XSS risk. Use Angular's DomSanitizer or restructure the template to avoid direct HTML injection.`,
              location: { file: template.filePath, ...loc },
            });
          }
        }
      });
    }
  },
};
