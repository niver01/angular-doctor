import type * as ts from 'typescript';
import { getProjectSourceFiles } from '../../analyzer/project.js';
import { RuleModule } from '../index.js';

const ruleId = 'core/change-detection-on-push';

const isComponentDecorator = (
  tsApi: typeof import('typescript'),
  decorator: ts.Decorator
): decorator is ts.Decorator => {
  if (!tsApi.isCallExpression(decorator.expression)) {
    return false;
  }
  const called = decorator.expression.expression;
  return tsApi.isIdentifier(called) && called.text === 'Component';
};

const toLocation = (tsApi: typeof import('typescript'), sourceFile: ts.SourceFile, node: ts.Node) => {
  const { line, character } = tsApi.getLineAndCharacterOfPosition(sourceFile, node.getStart(sourceFile));
  return {
    file: sourceFile.fileName,
    line: line + 1,
    column: character + 1
  };
};

export const ChangeDetectionRule: RuleModule = {
  meta: {
    id: ruleId,
    title: 'Prefer OnPush change detection',
    description:
      'Components should explicitly set changeDetection to ChangeDetectionStrategy.OnPush to avoid excessive checks.',
    recommended: 'warn'
  },

  run(context) {
    if (!context.program) {
      context.logger.warn('Skipping rule because no TypeScript program was created.');
      return;
    }

    const tsApi = context.ts;

    for (const sourceFile of getProjectSourceFiles(context.program)) {

      const visit = (node: ts.Node): void => {
        if (tsApi.isClassDeclaration(node) && node.name && node.modifiers) {
          const decorators = node.modifiers?.filter(tsApi.isDecorator) || [];
          if (decorators.length === 0) {
            return;
          }
          for (const decorator of decorators as ts.Decorator[]) {
            if (!isComponentDecorator(tsApi, decorator)) {
              continue;
            }

            const expression = decorator.expression as ts.CallExpression;
            const [componentConfig] = expression.arguments;
            if (!componentConfig || !tsApi.isObjectLiteralExpression(componentConfig)) {
              context.report({
                message: `Component ${node.name.text} is missing metadata configuration.`,
                location: toLocation(tsApi, sourceFile, node)
              });
              continue;
            }

            const changeDetectionProperty = componentConfig.properties.find(
              (prop): prop is ts.PropertyAssignment =>
                tsApi.isPropertyAssignment(prop) &&
                tsApi.isIdentifier(prop.name) &&
                prop.name.text === 'changeDetection'
            );

            if (!changeDetectionProperty) {
              context.report({
                message: `Component ${node.name.text} does not set changeDetection. Prefer ChangeDetectionStrategy.OnPush.`,
                location: toLocation(tsApi, sourceFile, componentConfig)
              });
              continue;
            }

            const initializer = changeDetectionProperty.initializer;
            if (
              tsApi.isPropertyAccessExpression(initializer) &&
              initializer.name.text === 'Default'
            ) {
              context.report({
                message: `Component ${node.name.text} uses ChangeDetectionStrategy.Default. Consider OnPush for better performance.`,
                location: toLocation(tsApi, sourceFile, initializer)
              });
            }
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  }
};
