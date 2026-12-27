import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus, setAiConsent } from '../../api/aiApi';
import { ApiError } from '../../api/apiClient';
import type { AiStatus } from '../../types/vision';
import { AiFailed, AiLeftLine, AiStateLine } from './AiStateLine';
import { aiFailureText, aiStateText, useAiState } from './aiState';

vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn(), setAiConsent: vi.fn() }));

const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20 };
const off = (reason: AiStatus['reason']): AiStatus => ({ ...ready, available: false, reason, consentGiven: reason !== 'NO_CONSENT' });
const state = (status: AiStatus | null, failed = false) => ({ status, failed, refresh: vi.fn(), setStatus: vi.fn() });

function Place({ name, draftLimit }: Readonly<{ name: string; draftLimit?: number }>) {
  const ai = useAiState('t');
  return (
    <section aria-label={name}>
      <AiStateLine token="t" state={ai} draftLimit={draftLimit} />
      <p>{ai.ready ? `${name}: ready` : `${name}: waiting`}</p>
    </section>
  );
}

const show = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('V113: why there is no AI, in the same words everywhere (FR-113-11)', () => {
  it('has one sentence for each state, and none while AI can be used', () => {
    expect(aiStateText(state(ready))).toBeNull();
    expect(aiStateText(state(null))).toBeNull();
    expect(aiStateText(state(off('NO_CONSENT')))).toBe('AI can suggest here if you allow it.');
    expect(aiStateText(state(off('DAILY_LIMIT')))).toBe("You have used today's AI requests. They come back tomorrow.");
    expect(aiStateText(state(off('BUDGET_REACHED')))).toMatch(/^AI is used up for this month\. It comes back on .+\.$/);
    expect(aiStateText(state(off('OFF')))).toBe('AI suggestions are off.');
    expect(aiStateText(state(ready), 15)).toBe('This draft has used its 15 AI requests. Go on with the questions here.');
    expect(aiStateText(state(null, true))).toBe('We could not check if AI is available.');
  });

  it('says that nothing in the plan changed after a failed request, and keeps a reason to act on (FR-113-15)', () => {
    expect(aiFailureText(new Error('fetch failed'))).toBe('AI could not answer. Nothing in your plan changed.');
    expect(aiFailureText(new ApiError('Down', 503))).toBe('AI could not answer. Nothing in your plan changed.');
    expect(aiFailureText(new ApiError('Slow', 408))).toBe('AI could not answer. Nothing in your plan changed.');
    expect(aiFailureText(new ApiError('Try rewording it.', 422))).toBe('Try rewording it. Nothing in your plan changed.');
  });

  it('sends a failed request again on Try again', async () => {
    const retry = vi.fn();
    show(<AiFailed message="No answer" onRetry={retry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe('V113: allow AI on the spot (FR-113-12)', () => {
  it('opens the consent card in place, and every AI place on the page hears of it', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off('NO_CONSENT'));
    vi.mocked(setAiConsent).mockResolvedValue(ready);
    show(<><Place name="Goals" /><Place name="Review" /></>);
    const [allow] = await screen.findAllByRole('button', { name: 'Allow AI' });
    expect(allow).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(allow);
    await userEvent.click(screen.getByRole('switch', { name: 'Allow AI to use my data' }));

    expect(await screen.findByText('Goals: ready')).toBeInTheDocument();
    expect(screen.getByText('Review: ready')).toBeInTheDocument();
    // The focus goes to what the press changed (NFR: focus is not lost).
    expect(screen.getByText('AI can suggest here now.')).toHaveFocus();
    expect(screen.queryByText('AI can suggest here if you allow it.')).not.toBeInTheDocument();
  });

  it('can be hidden on this device, and stays hidden', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off('NO_CONSENT'));
    const first = show(<Place name="Goals" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Hide this line about AI' }));
    expect(screen.queryByTestId('ai-state')).not.toBeInTheDocument();
    first.unmount();
    show(<Place name="Goals" />);
    await screen.findByText('Goals: waiting');
    await act(async () => undefined);
    expect(screen.queryByTestId('ai-state')).not.toBeInTheDocument();
  });

  it('does not hide a limit, only the offer', () => {
    localStorage.setItem('vms.aiLineHidden:me', '1');
    show(<AiStateLine token="t" state={state(off('DAILY_LIMIT'))} />);
    expect(screen.getByTestId('ai-state')).toHaveTextContent("You have used today's AI requests.");
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('V113: the state is read again (FR-113-14)', () => {
  it('when the person comes back to the tab, and on Try again after it could not be read', async () => {
    vi.mocked(getAiStatus).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(off('DAILY_LIMIT')).mockResolvedValue(ready);
    show(<Place name="Goals" />);
    expect(await screen.findByText('We could not check if AI is available.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText("You have used today's AI requests. They come back tomorrow.")).toBeInTheDocument();
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(await screen.findByText('Goals: ready')).toBeInTheDocument();
    expect(screen.queryByTestId('ai-state')).not.toBeInTheDocument();
  });
});

describe('V113: requests left (FR-113-19)', () => {
  it('shows the smaller number, and both on a press', async () => {
    show(<AiLeftLine status={{ ...ready, messagesLeftToday: 9 }} draft={{ used: 11, limit: 15 }} />);
    await userEvent.click(screen.getByRole('button', { name: 'AI requests left: 4' }));
    expect(screen.getByText('In this draft: 4 of 15. Today: 9.')).toBeInTheDocument();
  });

  it('shows the day alone outside a draft, and nothing without AI', () => {
    const { rerender } = show(<AiLeftLine status={{ ...ready, messagesLeftToday: 9 }} />);
    expect(screen.getByText('AI requests left: 9')).toBeInTheDocument();
    rerender(<MemoryRouter><AiLeftLine status={off('DAILY_LIMIT')} /></MemoryRouter>);
    expect(screen.queryByText(/AI requests left/)).not.toBeInTheDocument();
  });
});
