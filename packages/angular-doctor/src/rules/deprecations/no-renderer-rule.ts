import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-renderer";

export const NoRendererRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Renderer is removed — use Renderer2",
    description:
      "The Renderer class was removed in Angular 9. Use Renderer2 from @angular/core instead. Renderer2 has the same capabilities with a cleaner API.",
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
        // import { Renderer } from '@angular/core'
        // import { Renderer, ... } from '@angular/core'
        if (
          tsApi.isImportDeclaration(node) &&
          tsApi.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text === "@angular/core"
        ) {
          const bindings = node.importClause?.namedBindings;
          if (bindings && tsApi.isNamedImports(bindings)) {
            for (const element of bindings.elements) {
              // Match "Renderer" but not "Renderer2"
              if (element.name.text === "Renderer") {
                context.report({
                  message:
                    "Renderer has been removed since Angular 9. Replace it with Renderer2 from @angular/core.",
                  location: getTsNodeLocation(tsApi, sourceFile, element),
                });
              }
            }
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
