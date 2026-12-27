import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { navItems } from '../components/layout/nav-items';
import { km } from '../i18n/km';
import { browserName, pageFor, pageKey, pageNames, shortTitle } from './pageNames';

/** Every path in App.tsx. */
const ROUTES = [...readFileSync(resolve(__dirname, '../App.tsx'), 'utf8').matchAll(/<Route\s[^>]*?path="([^"]+)"/g)].map((match) => match[1]);

/** Only links that send on, to /helpers?category=…, to / (V102) and to the saved reports (V118): they share the name of that page. */
const SENDS_ON = ['/helpers/:category', '/dashboard', '/reports'];

const PRIVATE_PAGES = [
  '/partners/5', '/coach/participants/5', '/coach/participants/5/reports/6', '/coach/participants/5/streamline/6', '/journal',
  '/daily-log', '/verses', '/reviews', '/reviews/history', '/reviews/5', '/communication', '/assessment', '/profile-assessment', '/work-style',
  '/streamline/5', '/insights', '/character-log', '/relationship-log', '/criticism-log', '/setbacks', '/passion-check',
  '/vision-map/reports/5', '/shared/abc', '/shared-report/abc', '/dreams/5/build',
];

describe('the names of the pages (V101 FR-101-01, FR-101-03)', () => {
  it('gives every route in App.tsx a name (BR-101-2)', () => {
    expect(ROUTES.length).toBeGreaterThan(80);
    const named = new Set(pageNames.map((page) => page.path));
    expect(ROUTES.filter((path) => !named.has(path))).toEqual([]);
  });

  it('gives no two pages the same name (BR-101-2)', () => {
    const names = pageNames.filter((page) => !SENDS_ON.includes(page.path)).map((page) => page.name);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it('finds each page by its own address', () => {
    for (const page of pageNames.filter((entry) => entry.path !== '*')) {
      expect(pageFor(page.path.replace(/:\w+/g, '7')).path).toBe(page.path);
    }
  });

  it('uses the name in the menu', () => {
    for (const item of navItems) {
      const [path, query] = item.to.split('?');
      expect(pageFor(path, query).name).toBe(item.label);
    }
  });

  it('names an unknown address "Page not found"', () => {
    expect(pageFor('/no-such-page').name).toBe('Page not found');
    expect(pageFor('/goals/5/more').name).toBe('Page not found');
  });

  it('has a Khmer draft for every name (FR-101-04)', () => {
    expect(pageNames.map((page) => page.name).filter((name) => !(name in km))).toEqual([]);
  });
});

describe('private pages never show a title (V101 BR-101-1)', () => {
  it('allows a title only on the pages of a dream, goal, step and task (D-101-2)', () => {
    expect(pageNames.filter((page) => page.ownTitle).map((page) => page.path).sort())
      .toEqual(['/dreams/:dreamId', '/goals/:recordId', '/steps/:recordId', '/tasks/:recordId']);
  });

  it.each(PRIVATE_PAGES)('%s has a plain name', (path) => {
    expect(pageFor(path).name).not.toBe('Page not found');
    expect(pageFor(path).ownTitle).toBe(false);
  });
});

describe('pageKey: what is a change of page (V101 FR-101-06)', () => {
  it('is the same for a filter, a search word and a tab inside the page', () => {
    expect(pageKey('/goals', '?status=BLOCKED')).toBe(pageKey('/goals'));
    expect(pageKey('/goals/')).toBe(pageKey('/goals'));
    expect(pageKey('/helpers', '?category=BOOK')).toBe(pageKey('/partners'));
    expect(pageKey('/reviews', '?type=WEEKLY&week=2026-W50')).toBe(pageKey('/reviews', '?type=WEEKLY'));
  });

  it('differs for another page or another record', () => {
    expect(pageKey('/goals')).not.toBe(pageKey('/steps'));
    expect(pageKey('/goals/1')).not.toBe(pageKey('/goals/2'));
    expect(pageKey('/partners/1')).not.toBe(pageKey('/partners'));
    expect(pageKey('/reviews', '?type=WEEKLY')).not.toBe(pageKey('/reviews', '?type=MONTHLY'));
  });
});

describe('shortTitle and browserName (V101 FR-101-01, FR-101-02)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps 60 letters and cuts what is longer', () => {
    expect(shortTitle(`  ${'a'.repeat(60)} `)).toBe('a'.repeat(60));
    expect(shortTitle('b'.repeat(61))).toBe(`${'b'.repeat(60)}…`);
    expect(shortTitle('one\n two')).toBe('one two');
  });

  it('never cuts a Khmer letter from its signs', () => {
    expect(shortTitle('ខ្ញុំ'.repeat(61)).normalize()).toMatch(/^(ខ្ញុំ)+…$/);
  });

  it('works in a browser without Intl.Segmenter', () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    expect(shortTitle('b'.repeat(61))).toBe(`${'b'.repeat(60)}…`);
  });

  it('ends with the product, once', () => {
    expect(browserName('Tasks')).toBe('Tasks | Vision Map');
    expect(browserName('Vision Map')).toBe('Vision Map');
  });
});
