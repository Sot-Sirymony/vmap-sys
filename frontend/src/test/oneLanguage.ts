import ts from 'typescript';

/**
 * V114 (FR-114-13): reads a page or a component and finds what a person with Khmer would see in English: text written
 * straight into the page, a text without a Khmer entry, and a date that goes around i18n/formatDate.ts.
 */
export type LanguageProblem = { line: number; kind: 'written into the page' | 'no Khmer entry' | 'date around formatDate'; text: string };

/** Attributes a person sees or hears. */
const SHOWN = new Set(['placeholder', 'aria-label', 'title', 'label', 'alt', 'helperText', 'subtitle', 'description', 'editTitle', 'createTitle']);
/** Components that translate the text they are given. */
const TRANSLATES = new Set(['DateField', 'Sentence']);
const DATES = /\.(toLocaleDateString|toLocaleTimeString|toLocaleString)$/;
/** Two words and more, starting like a sentence: English for people, wherever it stands. */
const PROSE = /^["“(]?[A-Z][a-z']*[ ,.].*[a-z]{2,}/;

const hasWords = (text: string) => /[A-Za-z]{2,}/.test(text);

/** The texts an expression can become: 'a', x ? 'a' : 'b', x ?? 'a', `Step ${n}`. */
function texts(node: ts.Expression): string[] {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return texts(node.expression);
  if (ts.isConditionalExpression(node)) return [...texts(node.whenTrue), ...texts(node.whenFalse)];
  if (ts.isBinaryExpression(node)) {
    return ['??', '||', '&&', '+'].includes(node.operatorToken.getText()) ? [...texts(node.left), ...texts(node.right)] : [];
  }
  return ts.isTemplateExpression(node) ? [[node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join('…')] : [];
}

/** The words of an error that no page shows as they are, and of a comparison. */
function forPrograms(node: ts.Node) {
  const { parent } = node;
  return (ts.isNewExpression(parent) && /Error$/.test(parent.expression.getText()))
    || (ts.isCallExpression(parent) && /(^super|\.startsWith|\.includes)$/.test(parent.expression.getText()));
}

export function languageProblems(source: string, hasKhmer: (text: string) => boolean): LanguageProblem[] {
  const file = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: LanguageProblem[] = [];
  const report = (node: ts.Node, kind: LanguageProblem['kind'], text: string) => {
    const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    const clean = text.trim().replaceAll(/\s+/g, ' ');
    if (!found.some((problem) => problem.line === line && problem.text === clean)) found.push({ line, kind, text: clean });
  };
  const written = (node: ts.Node, expression: ts.Expression | undefined) =>
    expression && texts(expression).filter(hasWords).forEach((text) => report(node, 'written into the page', text));

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isJsxText(node) && hasWords(node.text)) report(node, 'written into the page', node.text);
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) written(node, node.expression);
    if (ts.isJsxAttribute(node) && node.initializer && SHOWN.has(node.name.getText())
      && !TRANSLATES.has(node.parent.parent.tagName.getText())) {
      written(node, ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer as ts.Expression);
    }
    if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name) && node.name.text === 'aria-label') written(node, node.initializer);
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText();
      if (name === 'showToast') written(node, node.arguments[0]);
      if (name === 'tr' || name === 't') {
        (node.arguments[0] ? texts(node.arguments[0]) : []).filter((text) => hasWords(text) && !text.includes('…') && !hasKhmer(text))
          .forEach((text) => report(node, 'no Khmer entry', text));
      }
      if (DATES.test(name)) report(node, 'date around formatDate', node.getText());
    }
    if (ts.isPropertyAccessExpression(node) && node.getText() === 'Intl.DateTimeFormat') report(node, 'date around formatDate', node.parent.getText());
    if (ts.isStringLiteralLike(node) && !forPrograms(node) && PROSE.test(node.text) && !hasKhmer(node.text)) report(node, 'no Khmer entry', node.text);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}
