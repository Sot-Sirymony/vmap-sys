import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tr as t } from '../../i18n/translate';
import { navItems } from './nav-items';
import { pageLabel } from './pageLabel';

/** The addresses inside the app's own frame: from Today on in App.tsx. */
const app = readFileSync(resolve(__dirname, '../../App.tsx'), 'utf8');
const addresses = [...app.matchAll(/path="(\/[^"]*)"/g)].map((match) => match[1].replace(/:\w+/g, '7'));
const inside = addresses.slice(addresses.indexOf('/today'));

describe('the name in the top bar (V98 FR-98-30)', () => {
  // V102: /dashboard only sends on to /, so it is the Dashboard. V118: /reports only sends on to the saved reports.
  it.each(inside.filter((path) => path !== '/' && !['/dashboard', '/reports'].includes(path)))('%s has a name of its own, never Dashboard', (path) => {
    expect(['Dashboard', 'Page not found']).not.toContain(pageLabel(t, path));
  });

  it.each(navItems.map((item) => [item.to, item.label]))('%s has the name of its menu entry', (to, label) => {
    const [path, query] = to.split('?');
    expect(pageLabel(t, path, query)).toBe(label);
  });

  it.each([
    ['/', '', 'Dashboard'],
    ['/dashboard', '', 'Dashboard'],
    ['/tasks', '', 'Tasks'],
    ['/tasks/12', '', 'Task'],
    ['/communication', '', 'Requests'],
    ['/who-can-help', '', 'Who can help'],
    ['/partners', '', 'Who can help'],
    ['/helpers', '?category=KNOWLEDGE', 'Who can help'],
    ['/partners/12', '', 'Partner'],
    ['/dreams/12', '', 'Vision Map'],
    ['/plan', '', 'Plan checklist'],
    ['/plan/new', '', 'Build my plan'],
    ['/dreams/4/build', '', 'Build my plan'],
    ['/vision-map/timeline', '', 'Timeline'],
    ['/vision-map/reports/3', '', 'Report'],
    ['/reviews', '?type=WEEKLY', 'Weekly Review'],
    ['/reviews', '?type=MONTHLY&edit=1', 'Monthly Review'],
    ['/reviews/history', '', 'Past reviews'],
    ['/modules/4', '', 'Module 4'],
    ['/nowhere', '', 'Page not found'],
  ])('%s%s is %s', (path, search, name) => {
    expect(pageLabel(t, path, search)).toBe(name);
  });
});
