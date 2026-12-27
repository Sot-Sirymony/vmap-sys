import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { serve } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import { aPartner } from '../../test/builders';
import { FollowUpDialog } from '../communication/FollowUpDialog';
import { MessageAbout } from '../communication/MessageAbout';
import { LogContactDialog } from '../partners/ContactLogCard';
import { DueRequestsLine } from '../today/DueRequestsLine';
import { WhoToAsk, type Asked } from '../obstacles/WhoToAsk';
import { SendButtons } from './SendButtons';
import { useState } from 'react';
import type { MessageForm } from '../communication/useMessageForm';
import type { TaskItem } from '../../types/vision';

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const row = (extra: object) => ({ type: 'MESSAGE', recordId: 4, messageId: 4, who: 'Dara', partnerId: 5, obstacleTitle: 'No budget', ...extra });

describe('the due line on Today (V106 FR-106-17)', () => {
  it('opens the one message that is due', async () => {
    serve({ 'follow-ups-due': [row({})] });
    renderPage(<DueRequestsLine token="token" />);
    expect(await screen.findByText('Follow up with Dara')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/communication?open=4&openKind=message');
  });

  it('opens the obstacle when there is no message', async () => {
    serve({ 'follow-ups-due': [row({ messageId: null, obstacleId: 44, who: '' })] });
    renderPage(<DueRequestsLine token="token" />);
    expect(await screen.findByText('Follow up with them')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/obstacles?open=44&openKind=obstacle');
  });

  it('counts several, and opens the list', async () => {
    serve({ 'follow-ups-due': [row({}), row({ recordId: 6, messageId: null }), row({ type: 'PARTNER' })] });
    renderPage(<DueRequestsLine token="token" />);
    expect(await screen.findByText('2 follow-ups are due')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/communication?tab=follow-ups');
  });
});

describe('the ways a message leaves (V106 FR-106-23, -24)', () => {
  function buttons(onLeft = vi.fn(), onError = vi.fn()) {
    renderPage(<SendButtons subject="Help" body="Please help" email="d@example.com" onLeft={onLeft} onError={onError} />);
    return { onLeft, onError };
  }

  it('copies, shares and opens email, and says when one of them fails', async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    const { onLeft, onError } = buttons();
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => expect(onLeft).toHaveBeenCalledWith('share'));
    share.mockRejectedValueOnce(new DOMException('closed', 'AbortError'));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    share.mockRejectedValueOnce(new Error('no'));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    writeText.mockRejectedValueOnce(new Error('no'));
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('link', { name: 'Open in email' })).toHaveAttribute('href', expect.stringContaining('mailto:'));
    Reflect.deleteProperty(navigator, 'share');
  });
});

describe('writing a follow-up (V106 FR-106-14)', () => {
  const of = { messageId: 4, who: 'Dara', about: 'No budget', subject: 'Following up', messageBody: 'Hello', email: 'd@example.com' };
  const open = (onClose = vi.fn(), onOpenMessage = vi.fn()) => {
    renderPage(<FollowUpDialog token="token" of={of} onClose={onClose} onOpenMessage={onOpenMessage} onChanged={vi.fn()} />);
    return { dialog: within(screen.getByRole('dialog')), onClose, onOpenMessage };
  };

  it('saves a draft only when asked, then opens it', async () => {
    const server = serve({ 'POST communication-messages/4/follow-up-draft': { id: 8, subject: 'Following up', messageBody: 'Hello' } });
    const { dialog, onOpenMessage } = open();
    expect(server.sent).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole('button', { name: 'Save as draft' }));
    await waitFor(() => expect(onOpenMessage).toHaveBeenCalled());
    expect(server.sent).toHaveBeenCalledWith('POST', 'communication-messages/4/follow-up-draft');
  });

  it('keeps one draft when copied and then marked as sent', async () => {
    const user = userEvent.setup();
    const draft = { id: 8, subject: 'Following up', messageBody: 'Hello' };
    const server = serve({
      'POST communication-messages/4/follow-up-draft': draft, 'PUT communication-messages/8': draft,
      'POST communication-messages/8/sent': { changes: [], message: draft },
    });
    const { dialog, onClose } = open();
    await user.click(dialog.getByRole('button', { name: 'Copy message' }));
    expect(await dialog.findByText('Send it, then press Mark as sent.')).toBeInTheDocument();
    await user.type(dialog.getByRole('textbox', { name: 'Message' }), ' again');
    await user.click(dialog.getByRole('button', { name: 'Mark as sent' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(server.sent).toHaveBeenCalledWith('PUT', 'communication-messages/8');
    expect(server.sent).toHaveBeenCalledWith('POST', 'communication-messages/8/sent');
  });

  it('writes it again in Khmer when chosen', async () => {
    serve({});
    const { dialog } = open();
    await userEvent.click(dialog.getByRole('button', { name: 'ខ្មែរ' }));
    await waitFor(() => expect(dialog.getByRole('textbox', { name: 'Message' })).not.toHaveValue('Hello'));
  });
});

describe('what a message is about (V106 FR-106-26)', () => {
  const obstacle = (id: number, title: string) => ({
    id, title, status: 'OPEN', archived: false, obstacleType: 'MONEY', relatedTaskId: 3, helpers: [{ partnerId: 5, helperId: 20 + id }],
  });

  function About({ values }: Readonly<{ values: Record<string, string> }>) {
    const [state, setState] = useState(values);
    const form = { values: state, set: (name: string) => (value: string) => setState((old) => ({ ...old, [name]: value })) };
    return (
      <>
        <MessageAbout token="token" form={form as unknown as MessageForm} creating tasks={[{ id: 3, title: 'Call the bank' } as TaskItem]} />
        <output data-testid="chosen">{state.relatedObstacleId}/{state.relatedHelperId}</output>
      </>
    );
  }
  const empty = { relatedTaskId: '', relatedObstacleId: '', relatedHelperId: '', partnerId: '' };

  it('takes the only obstacle of the task', async () => {
    serve({ obstacles: [obstacle(1, 'No budget')] });
    renderPage(<About values={{ ...empty, relatedTaskId: '3', partnerId: '5' }} />);
    expect(await screen.findByText('About: Call the bank · No budget')).toBeInTheDocument();
    expect(screen.getByTestId('chosen')).toHaveTextContent('1/21');
  });

  it('asks which one when the person is on two, and takes none for an answer', async () => {
    serve({ obstacles: [obstacle(1, 'No budget'), obstacle(2, 'No time')] });
    renderPage(<About values={{ ...empty, partnerId: '5' }} />);
    await userEvent.click(await screen.findByRole('combobox', { name: 'About which one?' }));
    await userEvent.click(screen.getByRole('option', { name: 'No time' }));
    expect(screen.getByTestId('chosen')).toHaveTextContent('2/22');
    await userEvent.click(screen.getByRole('combobox', { name: 'About which one?' }));
    await userEvent.click(screen.getByRole('option', { name: 'None of these' }));
    expect(screen.getByTestId('chosen')).toHaveTextContent('/');
  });
});

describe('logging a contact that answered a request (V106 FR-106-08)', () => {
  it('saves the answer with the contact', async () => {
    const server = serve({
      'follow-ups-due/waiting': [row({}), row({ type: 'HELPER_LINK', recordId: 9, messageId: null, obstacleId: 44, helperId: 7, obstacleTitle: 'No time' })],
      'POST contact-logs': { id: 1, points: [] },
      'POST communication-messages/4/answer': { changes: [], undo: {} },
      'POST obstacles/44/helpers/7/answer': { changes: [], undo: {} },
    });
    const onSaved = vi.fn();
    renderPage(<LogContactDialog token="token" partner={aPartner({ id: 5, name: 'Dara', status: 'ACTIVE' })} goals={[]} steps={[]}
      defaultStepId={null} owner="Me" onClose={vi.fn()} onSaved={onSaved} />);
    await userEvent.click(await screen.findByRole('combobox', { name: 'Did this answer your request about No budget?' }));
    await userEvent.click(screen.getByRole('option', { name: 'Yes: will help' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Did this answer your request about No time?' }));
    await userEvent.click(screen.getByRole('option', { name: 'Yes: not now, remind me in 2 weeks' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(server.sent).toHaveBeenCalledWith('POST', 'communication-messages/4/answer');
    expect(server.sent).toHaveBeenCalledWith('POST', 'obstacles/44/helpers/7/answer');
  });
});

describe('who to ask (V106 FR-106-21, -22)', () => {
  function Who() {
    const [who, setWho] = useState<Asked | null>(null);
    return (
      <>
        <WhoToAsk token="token" obstacle={null} value={who} onChange={setWho} />
        <output data-testid="who">{who?.name}</output>
      </>
    );
  }
  const helper = (id: number, name: string) => ({ id, name, kind: 'PERSON', archived: false, partnerId: null });

  it('offers three, finds the rest and points at a similar name', async () => {
    serve({ helpers: ['Dara Chan', 'Bo', 'Sam', 'Vanna'].map((name, index) => helper(index + 1, name)), partners: [] });
    renderPage(<Who />);
    const search = await screen.findByRole('textbox', { name: 'Search your people' });
    await userEvent.type(search, 'zz');
    expect(screen.getByText('Nobody by that name. Use Someone new.')).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, 'Van');
    await userEvent.click(screen.getByRole('button', { name: 'Vanna' }));
    expect(screen.getByTestId('who')).toHaveTextContent('Vanna');
    await userEvent.click(screen.getByRole('button', { name: 'Someone new' }));
    await userEvent.type(screen.getByRole('textbox', { name: /^Their name/ }), 'Chan Dara');
    await userEvent.click(screen.getByRole('button', { name: 'Do you mean Dara Chan?' }));
    expect(screen.getByTestId('who')).toHaveTextContent('Dara Chan');
  });

  it('says when the people could not be loaded, and tries again', async () => {
    serve({});
    const network = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    renderPage(<Who />);
    expect(await screen.findByText('Could not load your people.', {}, { timeout: 8000 })).toBeInTheDocument();
    vi.mocked(fetch).mockImplementation(network);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('textbox', { name: /^Their name/ })).toBeInTheDocument();
  });
});
