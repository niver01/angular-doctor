import { RuleModule } from "../index.js";
import { NoComponentFactoryResolverRule } from "./no-component-factory-resolver-rule.js";
import { NoModuleWithProvidersTypeRule } from "./no-module-with-providers-type-rule.js";
import { NoNgFormSelectorRule } from "./no-ng-form-selector-rule.js";
import { NoNgModelReactiveRule } from "./no-ng-model-reactive-rule.js";
import { NoNgModuleRule } from "./no-ngmodule-rule.js";
import { NoPlatformBrowserTestingRule } from "./no-platform-browser-testing-rule.js";
import { NoReflectMetadataRule } from "./no-reflect-metadata-rule.js";
import { NoRendererRule } from "./no-renderer-rule.js";
import { NoTemplateRefSelectorRule } from "./no-template-ref-selector-rule.js";
import { NoTestBedGetRule } from "./no-test-bed-get-rule.js";

export const DEPRECATED_RULE_MODULES: RuleModule[] = [
  NoRendererRule,
  NoNgModelReactiveRule,
  NoModuleWithProvidersTypeRule,
  NoPlatformBrowserTestingRule,
  NoNgModuleRule,
  NoComponentFactoryResolverRule,
  NoReflectMetadataRule,
  NoTestBedGetRule,
  NoNgFormSelectorRule,
  NoTemplateRefSelectorRule,
];
