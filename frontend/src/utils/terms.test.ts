import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { km } from '../i18n/km';
import { STUCK_ACTIONS, TERMS, allTerms } from './terms';

/** V71 (FR-71-17): every screen names the stuck actions the same way. */
const STUCK_SCREENS = [
  'components/today/TodayRow.tsx',
  'components/vision-map/VisionMapTree.tsx',
  'components/record-detail/RecordDetail.tsx',
  'pages/TasksBoardPage.tsx',
  'components/tasks/TaskBoardCard.tsx',
];

describe('shared terms (FR-71-17)', () => {
  it('lists the stuck actions in the order screens show them', () => {
    expect(Object.values(STUCK_ACTIONS)).toEqual(['Get help', 'Break into smaller tasks', 'Unblock']);
  });

  it('has a Khmer entry for every term', () => {
    expect(TERMS.stuckAction).toBe(STUCK_ACTIONS);
    expect(allTerms().filter((term) => !(term in km))).toEqual([]);
  });

  it.each(STUCK_SCREENS)('%s takes the stuck-action labels from STUCK_ACTIONS', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(source).toContain('STUCK_ACTIONS');
    expect(source).not.toMatch(/['"]Get help['"]/);
    expect(source).not.toMatch(/['"]Break into smaller tasks['"]/);
  });
});
