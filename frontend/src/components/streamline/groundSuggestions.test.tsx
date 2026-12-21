import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type { StreamlineSuggestion } from '../../types/streamline';

vi.mock('../../api/streamlineApi');
vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
const api = await import('../../api/streamlineApi');
const { getAiStatus } = await import('../../api/aiApi');
const { GroundSuggestions } = await import('./GroundSuggestions');

function card(action: 'BELIEF' | 'PART', detail: string): StreamlineSuggestion {
  return { itemId: null as unknown as number, code: '', title: '', action, detail, reason: '', targetItemId: null, verdict: null, lever: null, cadence: null };
}

describe('Boil it down AI help (FR-82-28 to FR-82-30, AC-82-08)', () => {
  beforeEach(() => {
    vi.mocked(api.getSavedStreamlineSuggestions).mockResolvedValue(null);
  });

  it('adds nothing until the user picks, and every belief arrives as Not sure', async () => {
    const user = userEvent.setup();
    vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: null, consentGiven: true, dailyLimit: 20, messagesLeftToday: 20 } as never);
    vi.mocked(api.suggestStreamline).mockResolvedValue({ requestId: 1, stage: 0, suggestions: [card('BELIEF', 'A deposit must be 20%'), card('PART', 'Legal fees')], savedAt: null, draftedBeforeChanges: false });
    const onAdd = vi.fn().mockResolvedValue(true);
    renderPage(<GroundSuggestions token="t" reviewId={9} kind="BELIEF" onAdd={onAdd} />);
    await user.click(await screen.findByRole('button', { name: 'Suggest beliefs to check' }));
    expect(api.suggestStreamline).toHaveBeenCalledWith('t', 9, 0, 'en');
    const cards = await screen.findAllByTestId('ground-suggestion');
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveTextContent('A deposit must be 20% · Not sure');
    expect(onAdd).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Add "A deposit must be 20%"' }));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ detail: 'A deposit must be 20%' }));
    await waitFor(() => expect(screen.queryAllByTestId('ground-suggestion')).toHaveLength(0));
  });

  it('shows saved part cards at once', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: null, consentGiven: true, dailyLimit: 20, messagesLeftToday: 20 } as never);
    vi.mocked(api.getSavedStreamlineSuggestions).mockResolvedValue({ requestId: 1, stage: 0, suggestions: [card('PART', 'Legal fees')], savedAt: '2026-12-21T00:00:00Z', draftedBeforeChanges: false });
    renderPage(<GroundSuggestions token="t" reviewId={9} kind="PART" onAdd={vi.fn()} />);
    expect(await screen.findByTestId('ground-suggestion')).toHaveTextContent('Legal fees');
  });

  it('says why when AI cannot run', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 } as never);
    renderPage(<GroundSuggestions token="t" reviewId={9} kind="BELIEF" onAdd={vi.fn()} />);
    expect(await screen.findByTestId('ground-ai-off')).toHaveTextContent('AI suggestions need your AI consent.');
    expect(screen.queryByRole('button', { name: 'Suggest beliefs to check' })).not.toBeInTheDocument();
  });
});
