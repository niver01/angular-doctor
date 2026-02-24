import type { TmplAstElement } from "@angular/compiler";
import type { RuleModule } from "../index.js";
import {
  walkAst,
  hasBoundInput,
  getSourceLocation,
} from "../../analyzer/ast-utils.js";

const ruleId = "a11y/form-field-label";

/** Tipos de input que no necesitan label */
const SKIP_INPUT_TYPES = new Set([
  "hidden",
  "submit",
  "button",
  "reset",
  "image",
]);

/**
 * Returns true if a form element has an accessible label.
 * Covers: aria-label, aria-labelledby, title (static or bound).
 * Does not resolve the <label for="..."> relationship because it requires parsing the entire template.
 * This validation is delegated to the a11y/label-for rule.
 */
const hasAccessibleLabel = (el: TmplAstElement): boolean => {
  const checks = ["aria-label", "aria-labelledby", "title"];

  return checks.some(
    (attr) =>
      (el.attributes?.some((a) => a.name === attr && a.value?.trim()) ??
        false) ||
      hasBoundInput(el, attr),
  );
};

/** Detects if the input is of a type that does not require a label */
const isSkippableInput = (el: TmplAstElement): boolean => {
  const typeAttr = el.attributes
    ?.find((a) => a.name === "type")
    ?.value?.toLowerCase();
  return typeAttr != null && SKIP_INPUT_TYPES.has(typeAttr);
};

export const FormFieldLabelRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Form fields must have an accessible label",
    description:
      'Inputs, textareas and selects must have "aria-label", "aria-labelledby" or "title" so screen readers can identify them.',
    recommended: "warn",
  },

  run(context) {
    const FORM_CONTROLS = new Set(["input", "textarea", "select"]);

    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (!FORM_CONTROLS.has(el.name)) return;
        if (el.name === "input" && isSkippableInput(el)) return;

        if (!hasAccessibleLabel(el)) {
          const loc = getSourceLocation(el);
          context.report({
            message: `<${el.name}> is missing an accessible label. Add "aria-label", "aria-labelledby", or associate a <label> element using "for"/"id".`,
            location: { file: template.filePath, ...loc },
          });
        }
      });
    }
  },
};
