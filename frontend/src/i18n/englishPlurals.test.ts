import { afterEach, describe, expect, it } from 'vitest';
import { englishFor } from './englishPlurals';
import { km } from './km';
import { setCurrentLanguage, setOverrides, tr } from './translate';

const placeholders = (key: string) => [...key.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);

describe('numbers with the right word (V102, FR-102-24, AC-102-13)', () => {
  afterEach(() => {
    setOverrides({});
    setCurrentLanguage('en');
  });

  it.each(Object.keys(km).filter((key) => key.includes('(s)') && key.includes('{')))('%s never shows "(s)"', (key) => {
    for (const count of [0, 1, 3]) {
      expect(tr(key, Object.fromEntries(placeholders(key).map((name) => [name, count])))).not.toContain('(s)');
    }
  });

  it('follows each number on its own, and the verb with it', () => {
    expect(tr('Added {goals} goal(s), {steps} step(s) and {tasks} task(s).', { goals: 1, steps: 3, tasks: 0 }))
      .toBe('Added 1 goal, 3 steps and 0 tasks.');
    expect(tr('{count} item(s) have no date, so they are not on the timeline.', { count: 1 })).toBe('1 item has no date, so it is not on the timeline.');
    expect(tr('{count} item(s) have no date, so they are not on the timeline.', { count: 2 })).toBe('2 items have no date, so they are not on the timeline.');
    expect(tr('{count} open step(s) of your current dream have no backup path.', { count: 1 })).toBe('1 open step of your current dream has no backup path.');
  });

  it('keeps the number over a word that stands between', () => {
    expect(tr('You have resolved {count} {kind} obstacle(s) before', { count: 1, kind: 'time' })).toBe('You have resolved 1 time obstacle before');
    expect(tr('You have resolved {count} {kind} obstacle(s) before', { count: 2, kind: 'time' })).toBe('You have resolved 2 time obstacles before');
  });

  it('also mends a text written as a plain plural', () => {
    expect(tr('{n} tasks due this week', { n: 1 })).toBe('1 task due this week');
    expect(tr('{n} tasks due this week', { n: '1,200' })).toBe('1,200 tasks due this week');
    expect(tr('{n} partners need a follow-up', { n: 1 })).toBe('1 partner needs a follow-up');
    expect(englishFor('{count} people have this role. Choose the role they move to.', { count: 1 })).toBe('{count} person has this role. Choose the role they move to.');
    expect(englishFor('{count} of your goals are moonshots.', { count: 1 })).toBe('{count} of your goals are moonshots.');
  });

  it('never changes what the person wrote', () => {
    expect(tr('Restore "{title}"', { title: '1 goal(s) they need' })).toBe('Restore "1 goal(s) they need"');
    expect(tr('Moved {title} {days} day(s) later.', { title: 'Write 2 pages(s)', days: 1 })).toBe('Moved Write 2 pages(s) 1 day later.');
  });

  it('works on a text an admin changed, and leaves Khmer alone', () => {
    setOverrides({ '{count} helper(s) archived.': '{count} helper(s) put away.' });
    expect(tr('{count} helper(s) archived.', { count: 1 })).toBe('1 helper put away.');
    setCurrentLanguage('km');
    expect(tr('{count} step(s)', { count: 1 })).toBe(km['{count} step(s)'].replace('{count}', '1'));
  });

  it('mends the "(s)" texts an older server or a saved record still holds', () => {
    expect(tr('1 step(s) overdue again after being given a new date.')).toBe('1 step overdue again after being given a new date.');
    expect(tr('Finished 2 items this week, down from 5 the week before.')).toBe('Finished 2 items this week, down from 5 the week before.');
  });
});
