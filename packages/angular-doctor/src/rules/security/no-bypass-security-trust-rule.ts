import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "security/no-bypass-security-trust";

const BYPASS_METHODS = new Set([
  "bypassSecurityTrustHtml",
  "bypassSecurityTrustScript",
  "bypassSecurityTrustStyle",
  "bypassSecurityTrustUrl",
  "bypassSecurityTrustResourceUrl",
]);

export const NoBypassSecurityTrustRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid bypassSecurityTrust* calls",
    description:
      "Calling DomSanitizer's bypassSecurityTrust* methods disables Angular's built-in XSS " +
      "protection for the given value. Only use them when the content is fully trusted and " +
      "cannot be supplied by untrusted sources.",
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
        if (tsApi.isCallExpression(node)) {
          const expr = node.expression;
          let methodName: string | undefined;

          if (tsApi.isPropertyAccessExpression(expr)) {
            methodName = expr.name.text;
          } else if (tsApi.isIdentifier(expr)) {
            methodName = expr.text;
          }

          if (methodName && BYPASS_METHODS.has(methodName)) {
            context.report({
              message:
                `Avoid using ${methodName}(). Bypassing Angular's sanitization can introduce XSS vulnerabilities. ` +
                "Ensure the content is fully trusted before using this method.",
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
