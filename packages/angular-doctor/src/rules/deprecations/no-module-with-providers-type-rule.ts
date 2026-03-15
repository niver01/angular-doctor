import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-module-with-providers-type";

export const NoModuleWithProvidersTypeRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "ModuleWithProviders requires a generic type parameter",
    description:
      "Since Angular 10, using ModuleWithProviders without a generic type argument (e.g. ModuleWithProviders<MyModule>) is an error. Always provide the module type to ensure proper type checking and AOT compilation.",
    recommended: "error",
  },

  run(context) {
    if (!context.program) {
      context.logger.warn(
        "Skipping rule because no TypeScript program was created.",
      );
      return;
    }

    const tsApi = context.ts;

    for (const sourceFile of getProjectSourceFiles(context.program)) {
      const visit = (node: ts.Node): void => {
        // Detect bare `ModuleWithProviders` used as a type reference without type arguments:
        // returnType, parameter type, variable type, etc.
        if (
          tsApi.isTypeReferenceNode(node) &&
          tsApi.isIdentifier(node.typeName) &&
          node.typeName.text === "ModuleWithProviders" &&
          !node.typeArguments
        ) {
          context.report({
            message:
              "ModuleWithProviders is used without a generic type parameter. Use ModuleWithProviders<YourModule> to satisfy the Angular compiler.",
            location: getTsNodeLocation(tsApi, sourceFile, node),
          });
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
