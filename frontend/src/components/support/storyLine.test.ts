import { describe, expect, it } from 'vitest';
import type { Story } from '../../types/vision';
import { storyLine } from './storyLine';
import { pinToday } from '../../test/pinnedDay';

const TODAY = '2026-12-10';

function story(change: Partial<Story> = {}): Story {
  return { kind: 'obstacle', id: 1, obstacles: [{ id: 1, title: 'No statistics', obstacleType: 'KNOWLEDGE', status: 'OPEN' }],
    helpers: [], partners: [], messages: [], contacts: [], actions: [], ...change };
}

const sentMessage = { id: 7, status: 'SENT' as const, partnerName: 'Dr Lina Chan', sentOn: '2026-12-09', followUpDate: '2026-12-13' };

/** BRD 48 §8.1: the first rule that matches. */
pinToday('2026-12-30T09:00:00');

describe('storyLine (FR-48-03)', () => {
  it('says when the obstacle was resolved, with its root cause', () => {
    expect(storyLine(story({ obstacles: [{ id: 1, title: 'X', obstacleType: 'SKILL', status: 'RESOLVED', closedOn: '2026-12-11', rootCause: 'No course.' }] }), TODAY))
      .toBe('Resolved on Dec 11: No course.');
    expect(storyLine(story({ obstacles: [{ id: 1, title: 'X', obstacleType: 'SKILL', status: 'RESOLVED', closedOn: '2026-12-11' }] }), TODAY))
      .toBe('Resolved on Dec 11.');
    expect(storyLine(story({ obstacles: [{ id: 1, title: 'X', obstacleType: 'SKILL', status: 'ACCEPTED', closedOn: '2026-12-11' }] }), TODAY))
      .toBe('Accepted on Dec 11: you decided to live with it.');
  });

  it('puts a helper who is helping before any message', () => {
    expect(storyLine(story({ helpers: [{ helperId: 2, name: 'Dr Lina Chan', kind: 'PERSON', helpStatus: 'HELPING' }], messages: [sentMessage] }), TODAY))
      .toBe('Dr Lina Chan is helping.');
  });

  it('says who was asked and when to follow up, or that the follow-up is due', () => {
    expect(storyLine(story({ messages: [sentMessage] }), TODAY)).toBe('You asked Dr Lina Chan on Dec 9. Follow up on Sunday, December 13.');
    expect(storyLine(story({ messages: [{ ...sentMessage, followUpDate: TODAY }] }), TODAY)).toBe('You asked Dr Lina Chan on Dec 9. Follow-up is due.');
    expect(storyLine(story({ messages: [{ ...sentMessage, followUpDate: null }] }), TODAY)).toBe('You asked Dr Lina Chan on Dec 9.');
  });

  it('falls back to an asked helper, a draft, a helper who has helped, helpers to ask and no helpers', () => {
    expect(storyLine(story({ helpers: [{ helperId: 2, name: 'Sok', kind: 'PERSON', helpStatus: 'ASKED', askedOn: '2026-12-01' }] }), TODAY))
      .toBe('You asked Sok on Dec 1.');
    expect(storyLine(story({ helpers: [{ helperId: 2, name: 'Sok', kind: 'PERSON', helpStatus: 'ASKED' }] }), TODAY)).toBe('You asked Sok.');
    expect(storyLine(story({ messages: [{ id: 8, status: 'DRAFT', partnerName: 'Sok' }] }), TODAY)).toBe('A message to Sok is ready to send.');
    expect(storyLine(story({ helpers: [{ helperId: 2, name: 'Sok', kind: 'PERSON', helpStatus: 'DONE' }] }), TODAY)).toBe('Sok has helped.');
    const toAsk = (helperId: number) => ({ helperId, name: 'A book', kind: 'BOOK' as const, helpStatus: 'TO_ASK' as const });
    expect(storyLine(story({ helpers: [toAsk(2), toAsk(3)] }), TODAY)).toBe('2 people or resources could help. Ask one.');
    expect(storyLine(story({ helpers: [toAsk(2)] }), TODAY)).toBe('1 person or resource could help. Ask them.');
    expect(storyLine(story(), TODAY)).toBe('No one is lined up to help yet. Use Get help.');
    expect(storyLine(story({ kind: 'partner', obstacles: [], partners: [{ id: 3, code: 'P-003', name: 'Vanna', status: 'ACTIVE' }] }), TODAY))
      .toBe('No message to Vanna yet.');
  });

  it("speaks about the helper on a helper's own story (FR-70-02)", () => {
    const own = { helperId: 5, name: 'Bank adviser', kind: 'PERSON' as const };
    expect(storyLine(story({ kind: 'helper', id: 5, obstacles: [], helpers: [{ ...own, helpStatus: null }] }), TODAY))
      .toBe('Not on any obstacle yet.');
    expect(storyLine(story({ kind: 'helper', id: 5, helpers: [{ ...own, obstacleId: 1, helpStatus: 'TO_ASK' }] }), TODAY))
      .toBe('Not asked yet.');
    expect(storyLine(story({ kind: 'helper', id: 5, helpers: [{ ...own, obstacleId: 1, helpStatus: 'HELPING' }] }), TODAY))
      .toBe('Bank adviser is helping.');
  });
});

