import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V74 (BRD V74.0.0, FR-74-30): the new consent boxes, switches, prompts and coverage sections in Khmer. */
const CHANGED = [
  'components/common/ConnectedAppsCard.tsx',
  'pages/ConnectClaudeHelpPage.tsx',
  'pages/ConnectPage.tsx',
];

const SERVICE = resolve(__dirname, '..', '..', '..', 'backend', 'src', 'main', 'java', 'com', 'visionmapping', 'service', 'connector');

/** Text the server sends for the V74 parts of the coverage table: growth sections, rows and new kinds. */
function coverageText(): string[] {
  const apps = readFileSync(resolve(SERVICE, 'ConnectedAppsService.java'), 'utf8');
  const texts = [
    ...[...apps.matchAll(/new GrowthSystem\("([^"]+)"/g)].map((match) => match[1]),
    ...[...apps.matchAll(/new Source\("[^"]+", "([^"]+)"/g)].map((match) => match[1]),
    ...[...apps.matchAll(/reason = "([^"]+)"/g)].map((match) => match[1]),
  ];
  const notReachable = /NOT_REACHABLE = List\.of\(([\s\S]*?)\);/.exec(apps)?.[1] ?? '';
  texts.push(...[...notReachable.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1].replace(/\\"/g, '"')));
  const growth = readFileSync(resolve(SERVICE, 'mcp', 'McpCatalogGrowthKinds.java'), 'utf8');
  texts.push(...[...growth.matchAll(/\.label\("([^"]+)"\)/g)].map((match) => match[1]));
  return texts;
}

describe('V74 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const prompts = /const PROMPTS = \[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
    const readyMade = /const READY_MADE = \[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
    const reach = /const REACH_TEXT[^=]*= \{([\s\S]*?)\};/.exec(source)?.[1] ?? '';
    const listed = [
      ...[...prompts.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((match) => match[1]),
      ...[...readyMade.matchAll(/label: '((?:[^'\\]|\\.)*)'/g)].map((match) => match[1]),
      ...[...reach.matchAll(/: '([^']+)'/g)].map((match) => match[1]),
    ];
    const missing = [...interfaceText(source), ...listed].filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has a Khmer entry for every V74 part of the coverage table', () => {
    const texts = coverageText();
    expect(texts.length).toBeGreaterThan(40);
    expect(texts.filter((text) => !(text in km))).toEqual([]);
  });
});
