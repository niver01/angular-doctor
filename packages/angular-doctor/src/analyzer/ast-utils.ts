import type { TmplAstNode, TmplAstElement } from '@angular/compiler';
import type * as ts from 'typescript';

export type AstVisitorFn = (node: TmplAstNode) => void;

/**
 * Recursively traverses the template's AST, applying the visitor to each node.
 */
export const walkAst = (nodes: TmplAstNode[], visitor: AstVisitorFn): void => {
  for (const node of nodes) {
    visitor(node);
    const el = node as TmplAstElement;
    if (el.children?.length) walkAst(el.children, visitor);
  }
};

/**
 * Returns the value of a static attribute of an element, or null if it doesn't exist.
 */
export const getAttrValue = (el: TmplAstElement, name: string): string | null =>
  el.attributes?.find((a) => a.name === name)?.value ?? null;

/**
 * Returns true if the element has a bound input with the given name.
 */
export const hasBoundInput = (el: TmplAstElement, name: string): boolean =>
  el.inputs?.some((i) => i.name === name) ?? false;

/**
 * Returns the line and column (1-based) of the start of the element.
 */
export const getSourceLocation = (el: TmplAstElement): { line: number; column: number } => ({
  line: ((el.sourceSpan?.start as any)?.line ?? 0) + 1,
  column: ((el.sourceSpan?.start as any)?.col ?? 0) + 1
});


/**
 * Returns the file, line and column (1-based) of the start of a TypeScript node.
 */
export const getTsNodeLocation = (
  tsApi: typeof import('typescript'),
  sourceFile: ts.SourceFile,
  node: ts.Node
) => {
  const { line, character } = tsApi.getLineAndCharacterOfPosition(
    sourceFile,
    node.getStart(sourceFile)
  );
  return { file: sourceFile.fileName, line: line + 1, column: character + 1 };
};
