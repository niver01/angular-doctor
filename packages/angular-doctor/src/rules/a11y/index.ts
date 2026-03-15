import { RuleModule } from "../index.js";
import { ButtonContentRule } from "./button-content-rule.js";
import { FormFieldLabelRule } from "./form-field-label-rule.js";
import { ImgAltRule } from "./img-alt-rule.js";

export const A11Y_RULE_MODULES: RuleModule[] = [
  ButtonContentRule,
  FormFieldLabelRule,
  ImgAltRule,
];