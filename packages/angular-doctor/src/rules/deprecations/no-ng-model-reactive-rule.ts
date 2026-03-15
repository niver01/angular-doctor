import type * as ts from "typescript";
import { getProjectSourceFiles } from "../../analyzer/project.js";
import type { RuleModule } from "../index.js";
import { getTsNodeLocation } from "@angular-doctor/analyzer/ast-utils.js";

const ruleId = "deprecations/no-ng-model-reactive";

/**
 * Collects all identifiers referenced inside an array literal expression.
 */
const collectArrayIdentifiers = (
  tsApi: typeof import("typescript"),
  node: ts.Expression,
): Set<string> => {
  const names = new Set<string>();
  if (!tsApi.isArrayLiteralExpression(node)) return names;
  const collect = (n: ts.Node) => {
    if (tsApi.isIdentifier(n)) names.add(n.text);
    tsApi.forEachChild(n, collect);
  };
  collect(node);
  return names;
};

export const NoNgModelReactiveRule: RuleModule = {
  meta: {
    id: ruleId,
    title: "Avoid mixing FormsModule and ReactiveFormsModule",
    description:
      "Importing both FormsModule and ReactiveFormsModule in the same component/NgModule is a deprecated pattern. Use ReactiveFormsModule exclusively for reactive forms, or FormsModule for template-driven forms. Mixing both can lead to unpredictable [(ngModel)] behaviour.",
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
        if (!tsApi.isClassDeclaration(node) || !node.modifiers) {
          tsApi.forEachChild(node, visit);
          return;
        }

        const decorators = node.modifiers.filter(tsApi.isDecorator);
        for (const decorator of decorators as ts.Decorator[]) {
          if (!tsApi.isCallExpression(decorator.expression)) continue;

          const expr = decorator.expression;
          const decoratorName = tsApi.isPropertyAccessExpression(
            expr.expression,
          )
            ? expr.expression.name.text
            : tsApi.isIdentifier(expr.expression)
              ? expr.expression.text
              : "";

          // Works for both @NgModule({ imports: [...] }) and @Component({ imports: [...] })
          if (decoratorName !== "NgModule" && decoratorName !== "Component")
            continue;

          const [config] = expr.arguments;
          if (!config || !tsApi.isObjectLiteralExpression(config)) continue;

          const importsProp = config.properties.find(
            (p): p is ts.PropertyAssignment =>
              tsApi.isPropertyAssignment(p) &&
              tsApi.isIdentifier(p.name) &&
              p.name.text === "imports",
          );

          if (!importsProp) continue;

          const ids = collectArrayIdentifiers(tsApi, importsProp.initializer);

          if (ids.has("FormsModule") && ids.has("ReactiveFormsModule")) {
            context.report({
              message: `${node.name?.text ?? "Class"} imports both FormsModule and ReactiveFormsModule. This is a deprecated pattern — use ReactiveFormsModule for reactive forms or FormsModule for template-driven forms, not both.`,
              location: getTsNodeLocation(tsApi, sourceFile, importsProp),
            });
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  },
};
