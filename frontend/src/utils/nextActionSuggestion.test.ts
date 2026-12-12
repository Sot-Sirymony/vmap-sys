import { describe, expect, it } from 'vitest';
import { anObstacle, aPartner } from '../test/builders';
import { followUpDueDate, suggestForObstacle, suggestForPartner } from './nextActionSuggestion';

/** BRD 44 (FR-10 to FR-16) — rule-based next-action suggestions. */
const today = new Date(2026, 11, 12);

describe('next action suggestions', () => {
  it('suggests by obstacle type with the BRD due dates (FR-10 to FR-13, AC-01)', () => {
    expect(suggestForObstacle(anObstacle({ title: 'Statistics', obstacleType: 'SKILL', solution: undefined }), null, today))
      .toEqual({ title: 'Book one session to learn statistics', dueDate: '2026-12-19' });
    expect(suggestForObstacle(anObstacle({ title: 'Write a grant', obstacleType: 'KNOWLEDGE', solution: undefined }), null, today))
      .toEqual({ title: 'Find out how to write a grant', dueDate: '2026-12-15' });
    expect(suggestForObstacle(anObstacle({ title: 'No time', obstacleType: 'TIME', solution: undefined }), 'Concept note', today))
      .toEqual({ title: 'Block 30 minutes in your calendar for Concept note', dueDate: '2026-12-14' });
    expect(suggestForObstacle(anObstacle({ title: 'Survey licence', obstacleType: 'MONEY', solution: undefined }), null, today).title)
      .toBe('Price survey licence and add it to the budget');
  });

  it('prefers the solution the user already wrote', () => {
    expect(suggestForObstacle(anObstacle({ obstacleType: 'SKILL', solution: 'Ask Dr Lina for an hour' }), null, today).title)
      .toBe('Ask Dr Lina for an hour');
  });

  it('suggests by partner stage (FR-14, FR-15)', () => {
    expect(suggestForPartner(aPartner({ name: 'Dr Lina', status: 'TO_CONTACT' }), 'Concept note', today))
      .toEqual({ title: 'Contact Dr Lina about Concept note', dueDate: '2026-12-14' });
    expect(suggestForPartner(aPartner({ name: 'Dr Lina', status: 'WAITING' }), null, today))
      .toEqual({ title: 'Follow up with Dr Lina', dueDate: '2026-12-15' });
    expect(suggestForPartner(aPartner({ name: 'Dr Lina', status: 'ACTIVE' }), null, today).dueDate).toBe('2026-12-19');
  });

  it('uses a follow-up date still ahead, else three days (FR-15, FR-16)', () => {
    expect(followUpDueDate('2026-12-20', today)).toBe('2026-12-20');
    expect(followUpDueDate('2026-12-01', today)).toBe('2026-12-15');
    expect(followUpDueDate(null, today)).toBe('2026-12-15');
  });
});
