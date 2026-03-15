import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-component-factory-resolver";

export const NoComponentFactoryResolverRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "ComponentFactoryResolver is removed — use ViewContainerRef",
    description:
      "ComponentFactoryResolver was deprecated in Angular 13 and removed in Angular 15. Use ViewContainerRef.createComponent(ComponentClass) directly instead.",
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
        // Detect import: import { ComponentFactoryResolver } from '@angular/core'
        if (
          tsApi.isImportDeclaration(node) &&
          tsApi.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text === "@angular/core"
        ) {
          const bindings = node.importClause?.namedBindings;
          if (bindings && tsApi.isNamedImports(bindings)) {
            for (const element of bindings.elements) {
              if (element.name.text === "ComponentFactoryResolver") {
                context.report({
                  message:
                    "ComponentFactoryResolver has been removed since Angular 15. Inject ViewContainerRef and call viewContainerRef.createComponent(MyComponent) directly.",
                  location: getTsNodeLocation(tsApi, sourceFile, element),
                });
              }
            }
          }
        }

        // Detect type references: ComponentFactoryResolver (constructor params, properties, etc.)
        if (
          tsApi.isTypeReferenceNode(node) &&
          tsApi.isIdentifier(node.typeName) &&
          node.typeName.text === "ComponentFactoryResolver"
        ) {
          context.report({
            message:
              "ComponentFactoryResolver has been removed since Angular 15. Use ViewContainerRef.createComponent() instead.",
            location: getTsNodeLocation(tsApi, sourceFile, node),
          });
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
