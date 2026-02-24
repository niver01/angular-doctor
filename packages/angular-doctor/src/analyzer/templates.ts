import { promises as fs } from "node:fs";
import fg from "fast-glob";
import {
  parseTemplate,
  type ParseError,
  type TmplAstNode,
  type TmplAstElement,
  type TmplAstBoundEvent,
  AST,
  ASTWithSource,
  Binary,
  PropertyWrite,
  BindingPipe,
} from "@angular/compiler";

export interface TemplateInfo {
  filePath: string;
  content: string;
  ast: TmplAstNode[];
  errors: ParseError[];
}


export interface TemplateSemanticError {
  msg: string;
  span?: {
    start: { line: number; col: number };
    end: { line: number; col: number };
  };
}

const DEFAULT_IGNORE = ["**/node_modules/**", "**/dist/**"];

type VisitorFn = (node: TmplAstNode) => void;


const walkAst = (nodes: TmplAstNode[], visitor: VisitorFn): void => {
  for (const node of nodes) {
    visitor(node);
    const el = node as TmplAstElement;
    if (el.children?.length) walkAst(el.children, visitor);
  }
};


/**
 * Collects all template references (#var) declared in the template.
 */
const collectTemplateRefNames = (nodes: TmplAstNode[]): Set<string> => {
  const refs = new Set<string>();
  walkAst(nodes, (node) => {
    const el = node as TmplAstElement;
    if (el.references?.length) {
      for (const ref of el.references) {
        refs.add(ref.name);
      }
    }
  });
  return refs;
};

/**
 * Checks if an AST expression contains an assignment (PropertyWrite or Binary with '=')
 * to a template reference variable.
 */
const expressionWritesToRef = (ast: AST, refs: Set<string>): string | null => {
  if (ast instanceof ASTWithSource) {
    return expressionWritesToRef(ast.ast, refs);
  }

  if (ast instanceof PropertyWrite) {
    if (refs.has(ast.name)) {
      return ast.name;
    }
  }

  // Detect direct assignments: myInput = 'value'
  if (ast instanceof Binary && ast.operation === "=") {
    const left = ast.left;
    if (left instanceof PropertyWrite && refs.has(left.name)) {
      return left.name;
    }
    // Also check the right side recursively
  }

  // Walk child expressions
  const children: AST[] = [];

  if ((ast as Binary).left) children.push((ast as Binary).left);
  if ((ast as Binary).right) children.push((ast as Binary).right);
  if ((ast as PropertyWrite).receiver)
    children.push((ast as PropertyWrite).receiver);
  if ((ast as BindingPipe).exp) children.push((ast as BindingPipe).exp);

  for (const child of children) {
    const found = expressionWritesToRef(child, refs);
    if (found) return found;
  }

  return null;
};

/**
* Validates that events (clicks, etc.) do not attempt to assign template references.
* Returns any semantic errors found.
 */
const validateNoAssignToRef = (
  nodes: TmplAstNode[],
  refs: Set<string>,
): TemplateSemanticError[] => {
  const errors: TemplateSemanticError[] = [];

  walkAst(nodes, (node) => {
    const el = node as TmplAstElement;
    if (!el.outputs?.length) return;

    for (const output of el.outputs as TmplAstBoundEvent[]) {
      const handler = output.handler;
      if (!handler) continue;

      const refName = expressionWritesToRef(handler, refs);
      if (refName) {
        errors.push({
          msg: `Cannot assign to template reference variable "#${refName}". Template references are read-only.`,
          span: {
            start: {
              line: (output.sourceSpan?.start as any)?.line ?? 0,
              col: (output.sourceSpan?.start as any)?.col ?? 0,
            },
            end: {
              line: (output.sourceSpan?.end as any)?.line ?? 0,
              col: (output.sourceSpan?.end as any)?.col ?? 0,
            },
          },
        });
      }
    }
  });

  return errors;
};

type SemanticValidator = (
  nodes: TmplAstNode[],
  content: string,
) => TemplateSemanticError[];

const SEMANTIC_VALIDATORS: SemanticValidator[] = [
  (nodes) => {
    const refs = collectTemplateRefNames(nodes);
    if (refs.size === 0) return [];
    return validateNoAssignToRef(nodes, refs);
  },
];

const runSemanticValidations = (
  nodes: TmplAstNode[],
  content: string,
): TemplateSemanticError[] => {
  return SEMANTIC_VALIDATORS.flatMap((validator) => validator(nodes, content));
};


export const loadTemplates = async (
  projectRoot: string,
  patterns: string[],
): Promise<TemplateInfo[]> => {
  if (!patterns.length) {
    return [];
  }

  const matches = await fg(patterns, {
    cwd: projectRoot,
    absolute: true,
    dot: false,
    ignore: DEFAULT_IGNORE,
  });

  const templates: TemplateInfo[] = [];

  for (const filePath of matches) {
    const content = await fs.readFile(filePath, "utf8");
    const parsed = parseTemplate(content, filePath);

    // Only semantic errors detected by our validators.
    // Syntactic errors (unclosed tags, etc.) are detected by Angular at compile time.
    const semanticErrors = runSemanticValidations(parsed.nodes, content);

    const errors = semanticErrors.map((e) => ({
      msg: e.msg,
      span: e.span,
    })) as ParseError[];

    templates.push({
      filePath,
      content,
      ast: parsed.nodes,
      errors,
    });
  }

  return templates;
};
