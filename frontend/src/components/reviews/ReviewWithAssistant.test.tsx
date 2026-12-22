import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { listAiConversations, streamAiMessage } from '../../api/aiApi';
import type { AiStatus } from '../../types/vision';
import userEvent from '@testing-library/user-event';
import { ReviewWithAssistant, patchFor, topFrom } from './ReviewWithAssistant';
import type { TopCandidate } from './weeklyReviewModel';

vi.mock('../../api/aiApi', () => ({
  listAiConversations: vi.fn(),
  getAiConversation: vi.fn().mockResolvedValue({ id: 5, title: 'Review', updatedAt: '', messages: [] }),
  getAiStatus: vi.fn().mockResolvedValue({}),
  rateAiMessage: vi.fn(),
  streamAiMessage: vi.fn(),
}));
vi.mock('../../api/assistantApi', () => ({}));
vi.mock('../../api/connectorApi', () => ({}));

const candidates: TopCandidate[] = [
  { kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank', priority: 'HIGH', overdue: true, dueSoon: false },
  { kind: 'STEP', id: 7, code: 'S-007', title: 'Open an account', priority: 'MEDIUM', overdue: false, dueSoon: true },
];
const status: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, assistantTools: true };

describe('Review my week with the assistant (V84 Phase 4)', () => {
  it('maps each filled field to the review form', () => {
    expect(patchFor({ field: 'moved', value: 'A' }, null)).toEqual({ extraMoved: 'A' });
    expect(patchFor({ field: 'stuck', value: 'B' }, null)).toEqual({ inTheWay: 'B' });
    expect(patchFor({ field: 'learned', value: 'C' }, null)).toEqual({ lessons: 'C' });
    expect(patchFor({ field: 'nextActions', value: 'D' }, null)).toEqual({ nextActions: 'D' });
    expect(patchFor({ field: 'summary', value: 'E' }, null)).toEqual({ summary: 'E' });
    expect(patchFor({ field: 'salary', value: 'F' }, null)).toBeNull();
    expect(patchFor({ field: 'top3', value: 'X-1' }, candidates)).toBeNull();
  });

  it("takes next week's top 3 from the codes the person agreed to, once each", () => {
    expect(topFrom('t-004, S-007, T-004, G-001', candidates)).toEqual([
      { kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank' },
      { kind: 'STEP', id: 7, code: 'S-007', title: 'Open an account' },
    ]);
  });

  it('continues the week\'s conversation and fills the form as the assistant asks', async () => {
    vi.mocked(listAiConversations).mockResolvedValue([{ id: 5, title: 'Review', updatedAt: '' }]);
    vi.mocked(streamAiMessage).mockImplementation(async (_t, _c, _m, _l, focus, _onText, onEvent) => {
      expect(focus).toEqual({ page: '/reviews', reviewWeek: '2026-12-21' });
      onEvent?.('field', { field: 'stuck', value: 'The bank is slow' });
      onEvent?.('field', { field: 'unknown', value: 'x' });
      return {
        conversationId: 5, title: 'Review',
        participantMessage: { id: 1, role: 'USER', content: 'Go', createdAt: '' },
        reply: { id: 2, role: 'ASSISTANT', content: 'What did you learn?', createdAt: '' },
      };
    });
    const update = vi.fn();
    const onSection = vi.fn();
    render(
      <MemoryRouter>
        <ReviewWithAssistant token="token" status={status} onStatusChange={vi.fn()} weekStart="2026-12-21" candidates={candidates}
          update={update} onSection={onSection} />
      </MemoryRouter>,
    );
    expect(listAiConversations).toHaveBeenCalledWith('token', { pageSection: 'REVIEW:WEEKLY:2026-12-21' });
    await userEvent.type(await screen.findByLabelText('Your message'), 'Go');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ inTheWay: 'The bank is slow' }));
    expect(update).toHaveBeenCalledTimes(1);
    expect(onSection).toHaveBeenCalledWith(1);
    expect(screen.getByRole('status')).toHaveTextContent('Filled in: What is stuck. Check it, then save when you are ready.');
  });
});
