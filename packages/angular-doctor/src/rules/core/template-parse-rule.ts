import { RuleModule } from '../index.js';

const ruleId = 'core/template-parse';

export const TemplateParseRule: RuleModule = {
  meta: {
    id: ruleId,
    title: 'Templates should parse without errors',
    description: 'Surface Angular template parse errors collected via @angular/compiler.',
    recommended: 'error'
  },
  run(context) {
    for (const template of context.templates) {
      if (!template.errors.length) {
        continue;
      }

      for (const error of template.errors) {
        const line = error.span?.start.line ?? 0;
        const column = error.span?.start.col ?? 0;
        context.report({
          message: `${error.msg} (${template.filePath})`,
          location: {
            file: template.filePath,
            line: line + 1,
            column: column + 1
          }
        });
      }
    }
  }
};
