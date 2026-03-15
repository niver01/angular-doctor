import type * as ts from 'typescript';
import { getProjectSourceFiles } from '../../analyzer/project.js';
import type { RuleModule } from '../index.js';
import { getTsNodeLocation } from '@angular-doctor/analyzer/ast-utils.js';

const ruleId = 'deprecations/no-ngmodule';

export const NoNgModuleRule: RuleModule = {
  meta: {
    id: ruleId,
    title: 'Prefer standalone components over NgModule',
    description:
      'NgModule is soft-deprecated since Angular 19 in favour of standalone components, directives and pipes. New code should use standalone APIs. Existing NgModules are still supported but consider migrating with `ng generate @angular/core:standalone`.',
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
        if (!tsApi.isClassDeclaration(node) || !node.modifiers) {
          tsApi.forEachChild(node, visit);
          return;
        }

        for (const modifier of node.modifiers) {
          if (!tsApi.isDecorator(modifier)) continue;
          const expr = modifier.expression;
          if (!tsApi.isCallExpression(expr)) continue;

          const callee = tsApi.isIdentifier(expr.expression)
            ? expr.expression.text
            : tsApi.isPropertyAccessExpression(expr.expression)
            ? expr.expression.name.text
            : '';

          if (callee === 'NgModule') {
            context.report({
              message:
                `${node.name?.text ?? 'Class'} uses @NgModule, which is soft-deprecated since Angular 19. Consider migrating to standalone components using \`ng generate @angular/core:standalone\`.`,
              location: getTsNodeLocation(tsApi, sourceFile, modifier)
            });
          }
        }

        tsApi.forEachChild(node, visit);
      };

      visit(sourceFile);
    }
  }
};
