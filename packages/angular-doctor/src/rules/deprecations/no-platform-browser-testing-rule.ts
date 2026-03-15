import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-platform-browser-testing";

export const NoPlatformBrowserTestingRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid importing from '@angular/platform-browser/testing'",
    description:
      "Importing from '@angular/platform-browser/testing' is deprecated since Angular 12. Import BrowserDynamicTestingModule and platformBrowserDynamicTesting from '@angular/platform-browser-dynamic/testing' instead, and configure TestBed directly.",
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
        if (
          tsApi.isImportDeclaration(node) &&
          tsApi.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text === "@angular/platform-browser/testing"
        ) {
          context.report({
            message:
              "Importing from '@angular/platform-browser/testing' is deprecated. Use '@angular/platform-browser-dynamic/testing' instead.",
            location: getTsNodeLocation(
              tsApi,
              sourceFile,
              node.moduleSpecifier,
            ),
          });
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
