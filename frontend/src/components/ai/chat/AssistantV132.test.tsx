import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteAiConversation, getAiConversation, getAiStatus, listAiConversations, streamAiMessage } from '../../../api/aiApi';
import { ApiError } from '../../../api/apiClient';
import type { AiChatTurn, AiConversation, AiMessage, AiStatus } from '../../../types/vision';
import { DreamCoachChat } from '../DreamCoachChat';
import { DreamCoachLauncher } from '../DreamCoachLauncher';

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { id: 7 } }) }));
vi.mock('../../../api/aiApi', () => ({
  getAiConversation: vi.fn(), getAiStatus: vi.fn(), rateAiMessage: vi.fn(), streamAiMessage: vi.fn(), setAiConsent: vi.fn(),
  listAiConversations: vi.fn(), deleteAiConversation: vi.fn(),
}));
vi.mock('../../../api/planBatchApi', () => ({ listPlanBatches: vi.fn().mockResolvedValue([]), openPlanBatchEvents: vi.fn() }));

const status: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, assistantTools: true };
const message = (id: number, role: 'USER' | 'ASSISTANT', content: string, extra: Partial<AiMessage> = {}): AiMessage =>
  ({ id, role, content, createdAt: '2026-12-20T08:00:00Z', ...extra });
const conversation = (id: number, title: string, updatedAt: string, messages: AiMessage[] = []): AiConversation => ({ id, title, updatedAt, messages });
const turn = (reply: string, conversationId = 5): AiChatTurn => ({
  conversationId, title: 'Chat', participantMessage: message(1, 'USER', 'hi'), reply: message(2, 'ASSISTANT', reply),
});
const OPEN_KEY = 'vms-draft:7:assistant-conversation';

const summary = 'Good morning, Dara.\n\n### [late] Late (2)\n- **T-1** Call the bank\n- S-540 Prepare questions\n- [+4]\n\nWhich one first?';

type ChatProps = Partial<Parameters<typeof DreamCoachChat>[0]>;
const chat = (props: ChatProps = {}) => render(
  <MemoryRouter>
    <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={null} onConversationChange={vi.fn()}
      focus={{ page: '/today' }} quickActions={['What first?', 'Help me']} {...props} />
  </MemoryRouter>,
);
const box = () => screen.getByLabelText<HTMLTextAreaElement>('Your message');

/** What the browser says about the screen; jsdom has no matchMedia of its own. */
function screenIs(matches: (query: string) => boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  screenIs(() => false);
  vi.mocked(getAiStatus).mockResolvedValue(status);
  vi.mocked(listAiConversations).mockResolvedValue([]);
});
afterEach(() => vi.unstubAllGlobals());

describe('A formatted reply (WP3, WP5)', () => {
  it('shows a group as a card with the number the app counted, and links the codes (AC-132-01)', async () => {
    vi.mocked(getAiConversation).mockResolvedValue({
      ...conversation(5, 'Chat', '2026-12-20T08:00:00Z', [message(1, 'USER', 'hi **there**'), message(2, 'ASSISTANT', summary)]),
      assistant: { 2: { toolCalls: [], approvals: [], changes: [], stoppedAtLimit: false, needsPermission: null, links: { 'T-1': '/tasks/1' } } },
    });
    chat({ conversationId: 5 });
    const title = await screen.findByRole('heading', { name: 'Late 6' });
    expect(title).toHaveAttribute('data-tone', 'declined');
    expect(screen.getByRole('link', { name: 'T-1' })).toHaveAttribute('href', '/tasks/1');
    expect(screen.getByText('and 4 more')).toBeInTheDocument();
    // What the person wrote stays as they wrote it.
    expect(screen.getByText('hi **there**')).toBeInTheDocument();
    expect(title.closest('.ai-reply')).not.toHaveTextContent('**');
  });

  it('never reads HTML, pictures or web links from a reply (NFR-132-01)', async () => {
    vi.mocked(getAiConversation).mockResolvedValue(conversation(5, 'Chat', '2026-12-20T08:00:00Z', [
      message(2, 'ASSISTANT', '<img src=x onerror=alert(1)> [Win](https://example.com) ![a](https://example.com/a.png)'),
    ]));
    const { container } = chat({ conversationId: 5, toolsSwitch: false });
    await screen.findByText(/<img src=x/);
    expect(container.querySelectorAll('.ai-reply-text img, .ai-reply-text a')).toHaveLength(0);
  });

  it('keeps the crisis message as it is, before any formatting (BR-132-6)', async () => {
    vi.mocked(getAiConversation).mockResolvedValue(conversation(5, 'Chat', '2026-12-20T08:00:00Z', [
      message(2, 'ASSISTANT', 'Please call **now**', { safetyFlag: 'CRISIS' }),
    ]));
    chat({ conversationId: 5 });
    expect(await screen.findByRole('alert')).toHaveTextContent('Please call **now**');
    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument();
  });

  it('copies clean text, says so, and says when the browser refuses (AC-132-09)', async () => {
    vi.mocked(getAiConversation).mockResolvedValue(conversation(5, 'Chat', '2026-12-20T08:00:00Z', [
      message(2, 'ASSISTANT', summary, { contextSources: ['tasks'] }),
    ]));
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce().mockRejectedValueOnce(new Error('no'));
    chat({ conversationId: 5 });
    await user.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(write).toHaveBeenCalledWith(
      'Good morning, Dara.\n\nLate (6)\n- T-1 Call the bank\n- S-540 Prepare questions\n- and 4 more\n\nWhich one first?');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByText(/Your browser did not allow copying/)).toBeInTheDocument();

    const context = screen.getByRole('button', { name: 'Response context' });
    expect(context).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Based on your tasks')).not.toBeVisible();
    await user.click(context);
    expect(screen.getByText('Based on your tasks')).toBeVisible();
  });
});

describe('The message box (WP6)', () => {
  it('does not send while a word is being composed, and Shift + Enter starts a line (FR-132-25)', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(turn('Hello.'));
    chat();
    await userEvent.type(box(), 'one{Shift>}{Enter}{/Shift}two');
    expect(box()).toHaveValue('one\ntwo');
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(box(), { key: 'Enter', keyCode: 229 });
    expect(streamAiMessage).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(vi.mocked(streamAiMessage).mock.calls[0][2]).toBe('one\ntwo');
    expect(await screen.findByText('Hello.')).toBeInTheDocument();
  });

  it('keeps Send grey while empty, and counts from 3,500 characters (FR-132-26, FR-132-27)', () => {
    chat();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.change(box(), { target: { value: 'x'.repeat(3499) } });
    expect(screen.queryByText(/characters left/)).not.toBeInTheDocument();
    fireEvent.change(box(), { target: { value: 'x'.repeat(3500) } });
    expect(screen.getByText('500 characters left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('puts Stop in the place of Send, only where a reply can be stopped (FR-132-26)', async () => {
    vi.mocked(streamAiMessage).mockReturnValue(new Promise(() => undefined));
    const { unmount } = chat();
    await userEvent.type(box(), 'hi{Enter}');
    expect(await screen.findByRole('button', { name: 'Stop' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();
    unmount();
    chat({ status: { ...status, assistantTools: false } });
    await userEvent.type(box(), 'hi{Enter}');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument();
  });

  it('says once that a reply is written and holds the reading back until it is done (NFR-132-03)', async () => {
    let finish: (value: AiChatTurn) => void = () => undefined;
    vi.mocked(streamAiMessage).mockImplementation((_t, _c, _m, _l, _f, onText) => {
      onText('Good **mor');
      return new Promise((resolve) => { finish = resolve; });
    });
    const { container } = chat();
    await userEvent.type(box(), 'hi{Enter}');
    expect(await screen.findByText('mor')).toBeInTheDocument();
    expect(container).not.toHaveTextContent('**');
    const log = container.querySelector('.ai-chat-log');
    expect(log).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('The assistant is writing a reply.')).toBeInTheDocument();
    await act(async () => finish(turn('Good **morning**.')));
    expect(log).toHaveAttribute('aria-busy', 'false');
    expect(log).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByText('The assistant is writing a reply.')).not.toBeInTheDocument();
  });

  it('stays where the person reads, and offers the way to the end (FR-132-28, AC-132-04)', async () => {
    vi.mocked(getAiConversation).mockResolvedValue(conversation(5, 'Chat', '2026-12-20T08:00:00Z', [message(2, 'ASSISTANT', 'Long text')]));
    const { container } = chat({ conversationId: 5, layout: 'panel' });
    await screen.findByText('Long text');
    const scroller = container.querySelector<HTMLElement>('.ai-chat-box')!;
    const end = container.querySelector<HTMLElement>('.ai-chat-end')!;
    Object.defineProperty(scroller, 'scrollHeight', { value: 900, configurable: true });
    const endAt = (top: number) => vi.spyOn(end, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
    endAt(400);
    fireEvent.scroll(scroller);
    let write: (text: string) => void = () => undefined;
    vi.mocked(streamAiMessage).mockImplementation((_t, _c, _m, _l, _f, onText) => {
      write = onText;
      return new Promise(() => undefined);
    });
    await userEvent.type(box(), 'hi{Enter}');
    expect(scroller.scrollTop).toBe(900);

    scroller.scrollTop = 100;
    fireEvent.scroll(scroller);
    act(() => write('More'));
    expect(scroller.scrollTop).toBe(100);
    await userEvent.click(screen.getByRole('button', { name: 'Jump to latest' }));
    expect(scroller.scrollTop).toBe(900);
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).not.toBeInTheDocument();
  });
});

describe('Welcome and permissions (WP2)', () => {
  it('turns the card into a line with the state in words once they talk (FR-132-10, AC-132-08)', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(turn('Hello.'));
    chat();
    expect(screen.getByRole('link', { name: 'Choose what it may do' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'What first?' }));
    expect(vi.mocked(streamAiMessage).mock.calls[0][2]).toBe('What first?');
    await screen.findByText('Hello.');
    expect(screen.getByRole('link', { name: 'Permissions' })).toHaveAttribute('href', '/settings/account#assistant');
    await userEvent.click(screen.getByRole('switch', { name: 'Work with my plan (MCP)' }));
    expect(screen.getByText('Off')).toBeInTheDocument();
    // The questions stand once more, as chips under the last reply.
    expect(screen.getAllByRole('button', { name: 'What first?' })).toHaveLength(1);
  });

  it('shows why AI cannot help instead of the questions (FR-132-12)', () => {
    chat({ status: { ...status, available: false, reason: 'NO_CONSENT' }, notice: <p>Allow AI first</p> });
    expect(screen.getByText('Allow AI first')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'What first?' })).not.toBeInTheDocument();
  });
});

const panel = (path = '/today') => render(
  <MemoryRouter initialEntries={[path]}>
    <DreamCoachLauncher />
    <Routes><Route path="*" element={null} /></Routes>
  </MemoryRouter>,
);
const openPanel = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Open the assistant' }));
  await screen.findByLabelText('Your message');
};
const paper = () => document.querySelector('.assistant-panel');

describe('The panel (WP1)', () => {
  it('takes the focus in the box, and gives it back on Esc (FR-132-04)', async () => {
    panel();
    await openPanel();
    await waitFor(() => expect(box()).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(paper()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Open the assistant' })).toHaveFocus();
  });

  it('puts the focus on the title on a touch screen, so no keyboard covers the reply', async () => {
    screenIs((query) => query.includes('coarse') || query.includes('max-width'));
    panel();
    await openPanel();
    expect(screen.getByRole('heading', { name: 'Assistant' })).toHaveFocus();
    // A phone has no Expand (FR-132-02).
    expect(screen.queryByRole('button', { name: 'Expand' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(paper()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Open the assistant' })).toHaveFocus();
  });

  it('stays wide after it was closed and opened again (AC-132-06)', async () => {
    const first = panel();
    await openPanel();
    expect(paper()).not.toHaveClass('assistant-panel--wide');
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(paper()).toHaveClass('assistant-panel--wide');
    first.unmount();
    panel();
    await openPanel();
    expect(paper()).toHaveClass('assistant-panel--wide');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(paper()).not.toHaveClass('assistant-panel--wide');
  });

  it('closes when Permissions leads to the settings page', async () => {
    panel();
    await openPanel();
    await userEvent.click(screen.getByRole('link', { name: 'Choose what it may do' }));
    await waitFor(() => expect(paper()).not.toBeInTheDocument());
  });

  it('on a phone, takes the height that the keyboard leaves (FR-132-03)', async () => {
    const view = Object.assign(new EventTarget(), { height: 420.4, offsetTop: 0 });
    vi.stubGlobal('visualViewport', view);
    screenIs((query) => query.includes('max-width'));
    const { unmount } = panel();
    await openPanel();
    const root = document.documentElement.style;
    expect(root.getPropertyValue('--assistant-view-height')).toBe('420px');
    view.height = 800;
    act(() => { view.dispatchEvent(new Event('resize')); });
    expect(root.getPropertyValue('--assistant-view-height')).toBe('800px');
    unmount();
    expect(root.getPropertyValue('--assistant-view-height')).toBe('');
  });
});

describe('Conversations in the panel (WP7)', () => {
  const old = conversation(3, 'Last week', '2026-12-13T08:00:00Z');
  const recent = conversation(4, 'Yesterday', '2026-12-19T08:00:00Z');
  const openHistory = () => userEvent.click(screen.getByRole('button', { name: 'All conversations' }));

  it('lists the saved ones, newest first, and opens one without leaving the page (AC-132-05)', async () => {
    vi.mocked(listAiConversations).mockResolvedValue([old, recent]);
    vi.mocked(getAiConversation).mockResolvedValue({ ...old, messages: [message(2, 'ASSISTANT', 'From last week')] });
    panel();
    await openPanel();
    expect(screen.queryByRole('button', { name: 'Clear this chat' })).not.toBeInTheDocument();
    await openHistory();
    const list = await screen.findByRole('list', { name: 'Conversations' });
    expect(within(list).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      expect.stringContaining('Yesterday'), expect.stringContaining('Last week'),
    ]);
    expect(screen.getByRole('link', { name: 'Open the Assistant page' })).toHaveAttribute('href', '/dream-coach');
    await userEvent.click(within(list).getByRole('button', { name: /^Last week/ }));
    expect(await screen.findByText('From last week')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Conversations' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear this chat' })).toBeInTheDocument();
    // FR-132-32: only its number is kept.
    expect(window.sessionStorage.getItem(OPEN_KEY)).toBe('3');
  });

  it('Esc goes back to the chat first, then closes (FR-132-04)', async () => {
    panel();
    await openPanel();
    await openHistory();
    expect(await screen.findByText('No conversations yet.')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('No conversations yet.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All conversations' })).toHaveFocus();
    expect(paper()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(paper()).not.toBeInTheDocument());
  });

  it('says when the list could not be loaded, and tries again (FR-132-31)', async () => {
    vi.mocked(listAiConversations).mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce([recent]);
    panel();
    await openPanel();
    await openHistory();
    expect(await screen.findByText('Your conversations could not be loaded.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Yesterday')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the chat' }));
    expect(box()).toBeInTheDocument();
  });

  it('deletes one after a question, and starts afresh when it was the open one', async () => {
    window.sessionStorage.setItem(OPEN_KEY, '4');
    vi.mocked(getAiConversation).mockResolvedValue({ ...recent, messages: [message(2, 'ASSISTANT', 'From yesterday')] });
    vi.mocked(listAiConversations).mockResolvedValue([recent, old]);
    vi.mocked(deleteAiConversation).mockResolvedValue(undefined);
    panel();
    await openPanel();
    expect(await screen.findByText('From yesterday')).toBeInTheDocument();
    await openHistory();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete conversation Yesterday' }));
    expect(deleteAiConversation).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete conversation' }));
    await waitFor(() => expect(deleteAiConversation).toHaveBeenCalledWith('token', 4));
    await waitFor(() => expect(screen.queryByText('Yesterday')).not.toBeInTheDocument());
    expect(screen.getByText('Last week')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(OPEN_KEY)).toBeNull();
  });

  it('clears the open chat after a question', async () => {
    window.sessionStorage.setItem(OPEN_KEY, '4');
    vi.mocked(getAiConversation).mockResolvedValue({ ...recent, messages: [message(2, 'ASSISTANT', 'From yesterday')] });
    vi.mocked(deleteAiConversation).mockResolvedValue(undefined);
    panel();
    await openPanel();
    await screen.findByText('From yesterday');
    await userEvent.click(screen.getByRole('button', { name: 'Clear this chat' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete conversation' }));
    expect(await screen.findByText('What would you like to work on?')).toBeInTheDocument();
    expect(deleteAiConversation).toHaveBeenCalledWith('token', 4);
  });

  it('shows the welcome screen when the remembered conversation is gone (FR-132-32)', async () => {
    window.sessionStorage.setItem(OPEN_KEY, '99');
    vi.mocked(getAiConversation).mockRejectedValue(new ApiError('Not found', 404));
    panel();
    await openPanel();
    expect(await screen.findByText('What would you like to work on?')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(OPEN_KEY)).toBeNull();
  });

  it('a reply that ends after New conversation does not bring the old chat back', async () => {
    let finish: (value: AiChatTurn) => void = () => undefined;
    vi.mocked(streamAiMessage).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    panel();
    await openPanel();
    await userEvent.type(box(), 'hi{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
    await act(async () => finish(turn('Late answer', 12)));
    expect(await screen.findByText('What would you like to work on?')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(OPEN_KEY)).toBeNull();
  });
});
