import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-reflect-metadata";

export const NoReflectMetadataRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid importing 'reflect-metadata' directly",
    description:
      "Manually importing 'reflect-metadata' in Angular projects is unnecessary since Angular 15 because the Angular compiler no longer relies on it for decorator metadata. Remove the import to reduce bundle size.",
    recommended: "warn",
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
        // Side-effect import: import 'reflect-metadata'
        if (
          tsApi.isImportDeclaration(node) &&
          tsApi.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text === "reflect-metadata" &&
          !node.importClause
        ) {
          context.report({
            message:
              "Importing 'reflect-metadata' as a side effect is no longer needed since Angular 15. Remove this import to reduce bundle size.",
            location: getTsNodeLocation(tsApi, sourceFile, node),
          });
        }

        // Named/namespace import: import * as Reflect from 'reflect-metadata'
        if (
          tsApi.isImportDeclaration(node) &&
          tsApi.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text === "reflect-metadata" &&
          node.importClause
        ) {
          context.report({
            message:
              "Importing from 'reflect-metadata' is no longer needed since Angular 15. Remove this import to reduce bundle size.",
            location: getTsNodeLocation(tsApi, sourceFile, node),
          });
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
