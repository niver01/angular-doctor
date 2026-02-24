import type { TmplAstElement } from "@angular/compiler";
import {
  getSourceLocation,
  hasBoundInput,
  walkAst,
} from "../../analyzer/ast-utils.js";
import type { RuleModule } from "../index.js";

const ruleId = "a11y/button-has-content";

/**
 * Check if the button has accessible content:
 * - Visible text between the labels
 * - A child element (icon, image, etc.)
 * - aria-label or aria-labelledby (static or bound)
 * If none of these are present, report an accessibility issue.
 */
const buttonHasAccessibleLabel = (el: TmplAstElement): boolean => {
  // aria-label / aria-labelledby como atributo estático o binding
  const hasAriaLabel =
    (el.attributes?.some((a) => a.name === "aria-label" && a.value?.trim()) ??
      false) ||
    hasBoundInput(el, "aria-label") ||
    hasBoundInput(el, "ariaLabel");

  const hasAriaLabelledBy =
    (el.attributes?.some((a) => a.name === "aria-labelledby") ?? false) ||
    hasBoundInput(el, "aria-labelledby");

  if (hasAriaLabel || hasAriaLabelledBy) return true;

  // Review children: visible text, interpolations, or child elements (icons, etc.)
  const hasContent =
    el.children?.some((child) => {
      const c = child as any;
      // TmplAstText: value is string
      if (typeof c.value === "string") return c.value.trim().length > 0;
      // TmplAstBoundText: value is ASTWithSource (interpolation {{...}})
      if (c.value && typeof c.value === "object") return true;
      // TmplAstElement child (e.g. <mat-icon>, <i>, <svg>)
      if (c.name) return true;
      return false;
    }) ?? false;

  return hasContent;
};

export const ButtonContentRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Buttons must have accessible content",
    description:
      'Buttons without visible text must have an "aria-label" or "aria-labelledby" attribute so screen readers can identify them.',
    recommended: "warn",
  },

  run(context) {
    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (el.name !== "button") return;

        if (!buttonHasAccessibleLabel(el)) {
          const loc = getSourceLocation(el);
          context.report({
            message:
              "<button> has no accessible label. Add visible text content, aria-label, or aria-labelledby.",
            location: { file: template.filePath, ...loc },
          });
        }
      });
    }
  },
};
