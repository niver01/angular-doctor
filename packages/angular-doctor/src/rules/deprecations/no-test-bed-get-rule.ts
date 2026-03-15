import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-test-bed-get";

export const NoTestBedGetRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "TestBed.get() is removed — use TestBed.inject()",
    description:
      "TestBed.get() was deprecated in Angular 9 and removed in Angular 12. Replace it with TestBed.inject() which is type-safe and supports injection tokens correctly.",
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
        // TestBed.get(...)
        if (
          tsApi.isCallExpression(node) &&
          tsApi.isPropertyAccessExpression(node.expression) &&
          node.expression.name.text === "get"
        ) {
          const obj = node.expression.expression;
          if (tsApi.isIdentifier(obj) && obj.text === "TestBed") {
            context.report({
              message:
                "TestBed.get() has been removed since Angular 12. Replace with TestBed.inject() for type-safe dependency injection in tests.",
              location: getTsNodeLocation(tsApi, sourceFile, node),
            });
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
