import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "security/no-direct-dom-access";

/**
 * Dangerous properties that can be written directly to DOM elements,
 * introducing XSS risk when assigned through nativeElement.
 */
const DANGEROUS_PROPS = new Set([
  "innerHTML",
  "outerHTML",
  "insertAdjacentHTML",
]);

/**
 * Returns true if the node is a property access of the form `<expr>.nativeElement`.
 */
const isNativeElementAccess = (
  tsApi: typeof import("typescript"),
  node: ts.Node,
): node is ts.PropertyAccessExpression =>
  tsApi.isPropertyAccessExpression(node) && node.name.text === "nativeElement";

export const NoDirectDomAccessRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid direct DOM manipulation via nativeElement",
    description: `Writing to nativeElement.innerHTML, nativeElement.outerHTML, nativeElement.insertAdjacentHTML or using nativeElement.setAttribute with event-handler attributes (on*) bypasses Angular's sanitization and can introduce XSS vulnerabilities. Use Angular templates or Renderer2 instead.`,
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
      console.log({ fileName: sourceFile.fileName });
      const visit = (node: ts.Node): void => {
        // Pattern 1: assignment to x.nativeElement.innerHTML / outerHTML
        // x.nativeElement.innerHTML = ...
        if (
          tsApi.isBinaryExpression(node) &&
          node.operatorToken.kind === tsApi.SyntaxKind.EqualsToken &&
          tsApi.isPropertyAccessExpression(node.left)
        ) {
          const propAccess = node.left;
          if (
            DANGEROUS_PROPS.has(propAccess.name.text) &&
            isNativeElementAccess(tsApi, propAccess.expression)
          ) {
            context.report({
              message:
                `Assigning to nativeElement.${propAccess.name.text} bypasses Angular's sanitization. ` +
                "Use Angular templates or Renderer2.setProperty() instead.",
              location: getTsNodeLocation(tsApi, sourceFile, node),
            });
          }
        }

        // Pattern 2: x.nativeElement.insertAdjacentHTML(...)
        if (
          tsApi.isCallExpression(node) &&
          tsApi.isPropertyAccessExpression(node.expression)
        ) {
          const propAccess = node.expression;

          if (
            propAccess.name.text === "insertAdjacentHTML" &&
            isNativeElementAccess(tsApi, propAccess.expression)
          ) {
            context.report({
              message: `Calling nativeElement.insertAdjacentHTML() bypasses Angular's sanitization. 
                Use Angular templates or Renderer2 instead.`,
              location: getTsNodeLocation(tsApi, sourceFile, node),
            });
          }

          // Pattern 3: x.nativeElement.setAttribute('on*', ...)
          if (
            propAccess.name.text === "setAttribute" &&
            isNativeElementAccess(tsApi, propAccess.expression) &&
            node.arguments.length >= 1
          ) {
            const firstArg = node.arguments[0];
            if (
              tsApi.isStringLiteral(firstArg) &&
              firstArg.text.toLowerCase().startsWith("on")
            ) {
              context.report({
                message: `Setting the attribute "${firstArg.text}" via nativeElement.setAttribute() registers an inline event handler, which is a potential XSS vector. Use Angular event bindings (e.g., (click)="handler()") instead.`,
                location: getTsNodeLocation(tsApi, sourceFile, node),
              });
            }
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
