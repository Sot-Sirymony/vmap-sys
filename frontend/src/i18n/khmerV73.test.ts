import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V73 (BRD V73.0.0, NFR-73-07): consent page, Connected apps, help page and coverage table in Khmer. */
const CHANGED = [
  'components/common/ConnectedAppsCard.tsx',
  'pages/ConnectClaudeHelpPage.tsx',
  'pages/ConnectPage.tsx',
];

/** Text in lists on the help page: the prompts and the ready-made conversations. */
function listed(source: string): string[] {
  const prompts = /const PROMPTS = \[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
  const readyMade = /const READY_MADE = \[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
  return [
    ...[...prompts.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((match) => match[1].replace(/\\'/g, "'")),
    ...[...readyMade.matchAll(/label: '((?:[^'\\]|\\.)*)'/g)].map((match) => match[1]),
  ];
}

/** Text the server sends for the coverage table (GET /connector/coverage), shown through tr(). */
function coverageText(): string[] {
  const root = resolve(__dirname, '..', '..', '..', 'backend', 'src', 'main', 'java', 'com', 'visionmapping', 'service', 'connector');
  const apps = readFileSync(resolve(root, 'ConnectedAppsService.java'), 'utf8');
  const lists = ['PLAN', 'NOT_REACHABLE'].map((name) => new RegExp(`${name} = List\\.of\\(([\\s\\S]*?)\\);`).exec(apps)?.[1] ?? '');
  const texts = lists.flatMap((list) => [...list.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1]));
  const kinds = ['McpCatalogDayKinds', 'McpCatalogDreamKinds', 'McpCatalogGuidedKinds', 'McpCatalogTaskKinds', 'McpCatalogReflectionKinds']
    .map((file) => readFileSync(resolve(root, 'mcp', `${file}.java`), 'utf8'));
  for (const source of kinds) {
    texts.push(...[...source.matchAll(/\.label\("([^"]+)"\)/g)].map((match) => match[1]));
    texts.push(...[...source.matchAll(/reflection\("[a-z_]+", "[A-Z]+", "([^"]+)"/g)].map((match) => match[1]));
  }
  return texts;
}

describe('V73 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = [...interfaceText(source), ...listed(source)].filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has a Khmer entry for every part of the coverage table the server sends', () => {
    const texts = coverageText();
    expect(texts.length).toBeGreaterThan(40);
    expect(texts.filter((text) => !(text in km))).toEqual([]);
  });
});
