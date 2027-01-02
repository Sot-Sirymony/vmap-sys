import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * The Khmer texts are 1.3 MB, and the app may not start before the texts it
 * builds while loading are there. So the build cuts km.ts in parts:
 * - km-start: the texts of the sign-in page;
 * - km-pages: those, the menu and Today, the texts built while the often opened
 *   pages load, and the texts that are in no file of the app, such as the
 *   messages of the server;
 * - km-often: the other texts of the often opened pages;
 * - km-rest: every other text.
 * V158 (FR-158-07): a part is fetched only when a page needs it.
 * src/i18n/khmerTexts.ts loads them. Outside a build the first part is all of km.ts.
 */
const PARTS = ['km-start', 'km-pages', 'km-often', 'km-rest'] as const;
type Part = (typeof PARTS)[number];

const START = ['start.tsx'];
/** The files that are drawn with the first part alone: `early: 'first'` in App.tsx. */
export const FIRST = ['components/layout/AppFrame.tsx', 'components/serenity/SerenityBackdrop.tsx', 'pages/TodayPage.tsx'];
/** The files that are drawn without waiting for km-rest: see `early` in lazyPart.tsx. */
export const EARLY = [
  ...FIRST,
  ...['Dashboard', 'TasksBoard', 'Goals', 'Steps', 'Dreams', 'DreamDetail', 'RecordDetail'].map((page) => `pages/${page}Page.tsx`),
];

type Read = { texts: Set<string>; atLoad: Set<string>; imports: string[]; later: string[] };

/** Sorts the texts by the files that hold their English words, directly or through a file they import. */
export async function cutKhmer(src: string, km: Record<string, string>): Promise<Record<Part, Record<string, string>>> {
  const { default: ts } = await import('typescript');
  const files = new Map<string, Read>();

  const fileOf = (from: string, name: string) => {
    const base = name.startsWith('@/') ? path.join(src, name.slice(2)) : name.startsWith('.') ? path.resolve(path.dirname(from), name) : null;
    return base && ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => base + end)
      .find((file) => /\.tsx?$/.test(file) && existsSync(file) && statSync(file).isFile());
  };
  const read = (file: string): Read => {
    const known = files.get(file);
    if (known) return known;
    const found: Read = { texts: new Set(), atLoad: new Set(), imports: [], later: [] };
    files.set(file, found);
    // `inside` a function, a text is read when it runs; outside, once, as the file loads.
    const visit = (node: import('typescript').Node, inside = false) => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const next = fileOf(file, node.moduleSpecifier.text);
        if (next) found.imports.push(next);
        return;
      }
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0])) {
        const next = fileOf(file, node.arguments[0].text);
        if (next) found.later.push(next);
        return;
      }
      const keep = (text: string) => {
        found.texts.add(text);
        if (!inside) found.atLoad.add(text);
      };
      if (ts.isStringLiteralLike(node)) keep(node.text);
      if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name)) keep(node.name.text);
      const within = inside || ts.isFunctionLike(node);
      ts.forEachChild(node, (child) => visit(child, within));
    };
    visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, false, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
    return found;
  };
  const textsOf = (entries: string[], withLater = false, which: 'texts' | 'atLoad' = 'texts') => {
    const seen = new Set<string>([path.join(src, 'i18n/km.ts')]);
    const waiting = entries.map((entry) => path.join(src, entry));
    const texts = new Set<string>();
    for (let file = waiting.pop(); file; file = waiting.pop()) {
      if (seen.has(file)) continue;
      seen.add(file);
      const { [which]: own, imports, later } = read(file);
      own.forEach((text) => texts.add(text));
      waiting.push(...imports, ...(withLater ? later : []));
    }
    return texts;
  };

  const start = textsOf(START);
  const shell = textsOf([...START, ...FIRST]);
  // A file shared with Today's may load with Today and build its labels then.
  const atLoad = textsOf([...START, ...EARLY], false, 'atLoad');
  const often = textsOf([...START, ...EARLY]);
  const app = textsOf(START, true);
  const first = (text: string) => shell.has(text) || atLoad.has(text) || !app.has(text);
  const pick = (wanted: (text: string) => boolean) => Object.fromEntries(Object.entries(km).filter(([text]) => wanted(text)));
  return {
    'km-start': pick((text) => start.has(text)),
    'km-pages': pick(first),
    'km-often': pick((text) => !first(text) && often.has(text)),
    'km-rest': pick((text) => !first(text) && !often.has(text)),
  };
}

export function khmerParts(src: string): Plugin {
  const own = 'virtual:';
  let building = false;
  let parts: ReturnType<typeof cutKhmer> | undefined;
  return {
    name: 'vms-khmer-parts',
    configResolved({ command }) {
      building = command === 'build';
    },
    resolveId(id) {
      return id.startsWith(own) && PARTS.includes(id.slice(own.length) as Part) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (!id.startsWith(`\0${own}km-`)) return undefined;
      const part = id.slice(own.length + 1) as Part;
      const kmFile = path.join(src, 'i18n/km.ts').replaceAll('\\', '/');
      if (!building) return part === 'km-rest' || part === 'km-often' ? 'export const texts = {};' : `export { km as texts } from ${JSON.stringify(kmFile)};`;
      parts ??= readKhmer(kmFile).then((km) => cutKhmer(src, km));
      // A browser reads JSON several times faster than the same object as code.
      return `export const texts = JSON.parse(${JSON.stringify(JSON.stringify((await parts)[part]))});`;
    },
  };
}

/** km.ts holds plain texts only, so its compiled form can be read as it is. */
async function readKhmer(file: string): Promise<Record<string, string>> {
  const { default: ts } = await import('typescript');
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  const { km } = (await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)) as { km: Record<string, string> };
  return km;
}
