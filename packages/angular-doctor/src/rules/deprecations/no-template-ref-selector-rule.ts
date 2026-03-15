import type { TmplAstElement } from "@angular/compiler";
import { getSourceLocation, walkAst } from "../../analyzer/ast-utils.js";
import type { RuleModule } from "../index.js";

const ruleId = "deprecations/no-template-ref-selector";

export const NoTemplateRefSelectorRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Use <ng-template> instead of <template>",
    description:
      "The <template> element was removed in Angular 8 in favour of <ng-template>. Replace all <template> occurrences with <ng-template>.",
    recommended: "error",
  },

  run(context) {
    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (el.name === "template") {
          const loc = getSourceLocation(el);
          context.report({
            message:
              "<template> has been removed since Angular 8. Use <ng-template> instead.",
            location: { file: template.filePath, ...loc },
          });
        }
      });
    }
  },
};
