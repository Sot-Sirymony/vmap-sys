import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus, streamAiMessage } from '../../../api/aiApi';
import type { AiChatTurn, AiStatus } from '../../../types/vision';
import { DreamCoachLauncher } from '../DreamCoachLauncher';
import { DreamCoachChat } from '../DreamCoachChat';
import { setWorkWithPlan } from './workWithPlan';

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
vi.mock('../../../api/aiApi', () => ({
  getAiStatus: vi.fn(),
  setAiConsent: vi.fn(),
  getAiConversation: vi.fn(),
  streamAiMessage: vi.fn(),
  rateAiMessage: vi.fn(),
}));

const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 5, assistantTools: true };
const turn: AiChatTurn = {
  conversationId: 5, title: 'Chat',
  participantMessage: { id: 1, role: 'USER', content: 'Hi', createdAt: '2026-12-22T08:00:00Z' },
  reply: { id: 2, role: 'ASSISTANT', content: 'Hello.', createdAt: '2026-12-22T08:00:01Z' },
} as AiChatTurn;

function chat(status: AiStatus, toolsSwitch?: boolean) {
  return render(
    <MemoryRouter><DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={null} onConversationChange={vi.fn()}
      focus={{ page: '/today' }} quickActions={[]} toolsSwitch={toolsSwitch} /></MemoryRouter>,
  );
}

async function sendHi() {
  await userEvent.type(screen.getByLabelText('Your message'), 'Hi');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  await vi.waitFor(() => expect(streamAiMessage).toHaveBeenCalled());
  return vi.mocked(streamAiMessage).mock.calls[0][4];
}

describe('Work with my plan (MCP) switch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(streamAiMessage).mockResolvedValue(turn);
  });
  afterEach(() => setWorkWithPlan(true));

  it('is on to start, says so in words, and sends the tools with each message', async () => {
    chat(ready);
    const toggle = screen.getByRole('switch', { name: 'Work with my plan (MCP)' });
    expect(toggle).toBeChecked();
    expect(screen.getByText('On: the Assistant can look things up and propose changes.')).toBeInTheDocument();
    expect(await sendHi()).toEqual(expect.objectContaining({ page: '/today', useTools: true }));
  });

  it('turned off, sends the message without tools and is remembered on this device', async () => {
    chat(ready);
    await userEvent.click(screen.getByRole('switch', { name: 'Work with my plan (MCP)' }));
    expect(screen.getByText('Off: just talking; your plan is not used.')).toBeInTheDocument();
    expect(window.localStorage.getItem('vms.assistant.workWithPlan')).toBe('off');
    expect(await sendHi()).toEqual(expect.objectContaining({ useTools: false }));
  });

  it('does not show without the tools, nor in the weekly review, and then sends nothing about it', async () => {
    const { unmount } = chat({ ...ready, assistantTools: false });
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(await sendHi()).not.toHaveProperty('useTools');
    unmount();
    vi.mocked(streamAiMessage).mockClear();
    chat(ready, false);
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(await sendHi()).not.toHaveProperty('useTools');
  });

  it('turned off, the launcher is the Dream Coach again', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    setWorkWithPlan(false);
    render(<MemoryRouter initialEntries={['/today']}><DreamCoachLauncher /></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Open the Dream Coach' })).toBeInTheDocument();
  });
});
