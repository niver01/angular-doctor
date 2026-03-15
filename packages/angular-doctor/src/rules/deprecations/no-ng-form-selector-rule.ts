import type { TmplAstElement } from '@angular/compiler';
import { getSourceLocation, walkAst } from '../../analyzer/ast-utils.js';
import type { RuleModule } from '../index.js';

const ruleId = 'deprecations/no-ng-form-selector';

export const NoNgFormSelectorRule: RuleModule = {
  meta: {
    id: ruleId,
    title: 'Use <ng-form> instead of <ngForm>',
    description:
      'The <ngForm> element selector was deprecated in Angular 17 in favour of the canonical <ng-form> syntax. Replace all <ngForm> occurrences with <ng-form>.',
    recommended: 'warn'
  },

  run(context) {
    for (const template of context.templates) {
      walkAst(template.ast, (node) => {
        const el = node as TmplAstElement;
        if (el.name === 'ngForm') {
          const loc = getSourceLocation(el);
          context.report({
            message:
              '<ngForm> is deprecated since Angular 17. Use <ng-form> instead.',
            location: { file: template.filePath, ...loc }
          });
        }
      });
    }
  }
};
