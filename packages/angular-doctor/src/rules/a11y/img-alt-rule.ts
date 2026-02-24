import type { TmplAstElement } from "@angular/compiler";
import {
  getSourceLocation,
  hasBoundInput,
  walkAst,
} from "../../analyzer/ast-utils.js";
import type { RuleModule } from "../index.js";

const ruleId = "a11y/img-alt";

export const ImgAltRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Images must have an alt attribute",
    description:
      'All <img> elements must have an "alt" attribute. Use alt="" for decorative images and a descriptive text for meaningful images.',
    recommended: "warn",
  },

  run(context) {
    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (el.name !== "img") return;

        // alt="" is valid (decorative image), what is not valid is the total absence
        const hasStaticAlt =
          el.attributes?.some((a) => a.name === "alt") ?? false;
        const hasBoundAlt = hasBoundInput(el, "alt");

        if (!hasStaticAlt && !hasBoundAlt) {
          const loc = getSourceLocation(el);
          context.report({
            message:
              '<img> is missing an "alt" attribute. Use alt="" for decorative images or provide a descriptive text.',
            location: { file: template.filePath, ...loc },
          });
        }
      });
    }
  },
};
