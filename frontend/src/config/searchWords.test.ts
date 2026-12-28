import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findable, searchPageAt, searchPages } from '../components/common/searchPages';
import { km } from '../i18n/km';
import { setCurrentLanguage } from '../i18n/translate';
import { loadKhmerTexts } from '../i18n/khmerTexts';
import type { AuthUser } from '../types/auth';
import { findCommands } from '../utils/searchRank';
import { pageFor } from './pageNames';
import { ACTION_WORDS, CREATE_WORDS, OTHER_PAGES, PAGE_WORDS, SETTING_WORDS, wordsOf } from './searchWords';

const user = (role: string) => ({ id: 1, fullName: 'A', email: 'a@example.com', role }) as AuthUser;

/** What a participant finds, by the address or the key of each line, the best first within its group. */
function results(typed: string): string[] {
  const groups = [
    searchPages(user('USER')).map((page) => ({ ...page, id: page.to })),
    CREATE_WORDS.map((one) => ({ ...findable(one), id: one.key })),
    Object.entries(ACTION_WORDS).map(([id, one]) => ({ ...findable(one), id })),
    SETTING_WORDS.map((one) => ({ ...findable(one), id: `setting-${one.id}` })),
  ];
  return groups.flatMap((group) => findCommands(group, typed).slice(0, 5).map(({ command }) => command.id));
}

/** The test list of BRD V117, section 7, each with a page or action that fits it. */
const LIST: [word: string, fits: string][] = [
  ['partner', '/who-can-help'], ['helper', '/who-can-help'], ['people', '/who-can-help'], ['review', '/reviews?type=WEEKLY'],
  ['report', '/vision-map/reports'], ['log', '/daily-log'], ['calendar', '/vision-map/timeline'], ['week', '/reviews?type=WEEKLY'],
  ['password', '/settings/security'], ['sign out', 'logout'], ['log out', 'logout'], ['settings', '/settings/account'],
  ['language', 'setting-language'], ['khmer', 'setting-language'], ['dark', 'setting-theme'], ['notifications', 'setting-reminders'],
  ['reminder', 'setting-reminders'], ['help', '/dream-coach'], ['guide', '/build-my-plan'], ['export', '/import-export'],
  ['excel', '/import-export'], ['print', '/vision-map/report'], ['share', '/shared-by-me'], ['progress', '/insights'],
  ['today', '/today'], ['to do', '/tasks'], ['habits', '/today'], ['checklist', '/plan'], ['undated', '/steps/undated'],
  ['no date', '/steps/undated'], ['past reviews', '/reviews/history'], ['module', '/modules'], ['session', '/modules'],
  ['strength', '/strengths'], ['blocked', 'blocked'], ['bible', '/verses'], ['verse', '/verses'], ['coach', '/dream-coach'],
  ['ask the coach', '/dream-coach'], ['ai', '/dream-coach'], ['map', '/vision-map'], ['follow up', '/communication'],
  ['archive', '/tasks'], ['customise', 'customise'], ['issue', '/issue-reports'], ['task', '/tasks'], ['plan', '/plan'], ['dream', '/dreams'],
];

describe('the words of Search (V117)', () => {
  afterEach(() => setCurrentLanguage('en'));

  it('has the 48 words of the test list', () => expect(LIST).toHaveLength(48));

  it.each(LIST)('"%s" shows %s (BO-117-1, AC-117-05)', (word, fits) => {
    expect(results(word)).toContain(fits);
  });

  it('"ai" shows the AI helper and not Daily Log; "task" shows Tasks first (AC-117-07)', () => {
    expect(results('ai')).not.toContain('/daily-log');
    expect(results('task')[0]).toBe('/tasks');
  });

  it('finds every page by its name in both languages, whatever language is on (FR-117-06, AC-117-06)', async () => {
    await loadKhmerTexts();
    for (const language of ['en', 'km'] as const) {
      setCurrentLanguage(language);
      for (const page of searchPages(user('ADMIN'))) {
        const [path, search] = page.to.split('?');
        const english = pageFor(path, search).name;
        for (const name of [english, km[english]]) {
          expect(findCommands(searchPages(user('ADMIN')), name).map(({ command }) => command.to), `${language}: ${name}`).toContain(page.to);
        }
      }
      expect(results('goals')).toContain('/goals');
      expect(results('today')).toContain('/today');
      expect(results('settings')).toContain('/settings/account');
    }
  });

  it('has the Khmer names of km.ts', () => {
    const named = [...Object.entries(PAGE_WORDS).map(([to, words]) => {
      const [path, search] = to.split('?');
      return { name: pageFor(path, search).name, km: words.km };
    }), ...OTHER_PAGES, ...CREATE_WORDS, ...Object.values(ACTION_WORDS), ...SETTING_WORDS];
    expect(named.filter((one) => km[one.name] !== one.km).map((one) => one.name)).toEqual([]);
    expect(OTHER_PAGES.filter((page) => pageFor(page.to).name !== page.name)).toEqual([]);
  });

  it('has at least two words, in each language, for every page that opens without a record (BR-117-3)', () => {
    const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
    const inFrame = app.slice(app.indexOf('<Route element={<AppFrame />}>'));
    const addresses = [...inFrame.matchAll(/path="(\/[^"]*)"/g)].map((match) => match[1]).filter((path) => !path.includes(':'));
    // Another address of a page that is listed, or the start of something in the group Create.
    const SAME = { '/reports': '/vision-map/reports', '/dashboard': '/', '/partners': '/who-can-help', '/helpers': '/who-can-help', '/reviews': '/reviews?type=WEEKLY',
      '/plan/new': '/build-my-plan' } as Record<string, string>;
    const words = { ...PAGE_WORDS, ...Object.fromEntries([...OTHER_PAGES, ...CREATE_WORDS].map((page) => [page.to, page])) };
    expect(addresses.length).toBeGreaterThan(50);
    expect(addresses.filter((path) => !words[SAME[path] ?? path])).toEqual([]);
    for (const [to, { en, kh }] of Object.entries(words)) {
      for (const list of [en, kh]) expect(wordsOf({ en: list, kh: 'x' }).filter(Boolean).length, to).toBeGreaterThanOrEqual(3);
    }
  });

  it('remembers pages, never a record or a filter (FR-117-12)', () => {
    expect(searchPageAt('/goals', '?q=secret')).toBe('/goals');
    expect(searchPageAt('/helpers', '')).toBe('/who-can-help');
    expect(searchPageAt('/reviews', '?type=MONTHLY&edit=1')).toBe('/reviews?type=MONTHLY');
    expect(searchPageAt('/dreams/7', '')).toBeNull();
    expect(searchPageAt('/tasks/7', '')).toBeNull();
  });
});
