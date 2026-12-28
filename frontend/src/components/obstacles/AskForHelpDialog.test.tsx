import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getHelperMatches, listHelpers } from '../../api/helperApi';
import { askForHelp, createObstacle, listObstacles } from '../../api/obstacleApi';
import { listPartners } from '../../api/partnerApi';
import { aPartner, aTask, anObstacle } from '../../test/builders';
import { pageOf } from '../../test/apiMocks';
import { renderPage } from '../../test/render';
import type { ObstacleHelperLink } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { formatDay } from '../../utils/formatDay';
import { localDateIso } from '../../utils/localDate';
import { AskForHelpDialog, composeMessage } from './AskForHelpDialog';

vi.mock('../../api/obstacleApi', () => ({ askForHelp: vi.fn(), createObstacle: vi.fn(), listObstacles: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ getHelperMatches: vi.fn(), listHelpers: vi.fn() }));
vi.mock('../../api/partnerApi', () => ({ listPartners: vi.fn() }));

const link = (overrides: Partial<ObstacleHelperLink>): ObstacleHelperLink => ({
  helperId: 8, code: 'H-008', name: 'Dara', kind: 'PERSON', category: 'KNOWLEDGE', partnerId: 3, helpStatus: 'TO_ASK',
  note: null, archived: false, ...overrides,
});
const taxes = anObstacle({
  id: 5, title: 'I don\'t know how to file taxes', obstacleType: 'KNOWLEDGE',
  helpers: [
    link({ helperId: 7, name: 'A tax book', kind: 'BOOK', partnerId: null }),
    link({ helperId: 8, name: 'Dara', helpStatus: 'ASKED' }),
    link({ helperId: 9, name: 'Lina', helpStatus: 'TO_ASK' }),
  ],
});

function renderDialog(props: Partial<Parameters<typeof AskForHelpDialog>[0]> = {}) {
  const onDone = vi.fn();
  const onClose = vi.fn();
  renderPage(<AskForHelpDialog token="token" obstacle={taxes} mode="ASK" stepTitle="File the return" goalTitle="Get my money in order"
    userName="Sok" onClose={onClose} onDone={onDone} {...props} />);
  return { onDone, onClose };
}

const message = () => screen.getByRole('textbox', { name: /^Message/ });
const messageText = () => (message() as HTMLTextAreaElement).value;

describe('Ask for help (V80 FR-80-15 to FR-80-18)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    vi.mocked(listHelpers).mockResolvedValue(pageOf([]) as never);
    vi.mocked(listPartners).mockResolvedValue(pageOf([]) as never);
    vi.mocked(getHelperMatches).mockResolvedValue({ obstacleType: 'KNOWLEDGE', helpers: [], partners: [] });
    vi.mocked(listObstacles).mockResolvedValue([]);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('drafts a short message to the person still to ask, and marks it sent with a follow-up a week ahead', async () => {
    vi.mocked(askForHelp).mockResolvedValue({ obstacle: { ...taxes, nextStep: 'WAITING' }, message: {} as never });
    const { onDone } = renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Ask for help' });
    // People only, the one still to ask first.
    const who = within(within(dialog).getByRole('group', { name: 'Who will you ask?' }));
    expect(who.getAllByRole('button').map((button) => button.textContent)).toEqual(['Dara', 'Lina', 'Someone new']);
    expect(who.getByRole('button', { name: 'Lina' })).toHaveAttribute('aria-pressed', 'true');
    expect(message()).toHaveValue([
      'Hi Lina,', '',
      'I am stuck on this: I don\'t know how to file taxes. It is holding up "File the return", part of my goal "Get my money in order". '
        + 'Could you spare 15 minutes this week to show me how you would handle it?',
      '', 'Thank you,', 'Sok',
    ].join('\n'));
    const followUp = addDays(localDateIso(), 7);
    expect(within(dialog).getByRole('button', { name: new RegExp(`^Follow up on ${formatDay(followUp)}`) })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark as sent' }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ nextStep: 'WAITING' }), true));
    expect(askForHelp).toHaveBeenCalledWith('token', 5, {
      helperId: 9, subject: undefined, messageBody: messageText(), followUpDate: followUp, markSent: true,
    });
  });

  it('asks someone else by name, keeps an edited message until a part changes, and moves the follow-up', async () => {
    vi.mocked(askForHelp).mockResolvedValue({ obstacle: taxes, message: {} as never });
    renderDialog({ helperId: 8, stepTitle: 'File the return', goalTitle: undefined });
    expect(screen.getByRole('button', { name: 'Dara' })).toHaveAttribute('aria-pressed', 'true');
    expect(messageText()).toEqual(expect.stringContaining('It is holding up "File the return".'));

    await userEvent.click(screen.getByRole('button', { name: 'Someone new' }));
    const send = screen.getByRole('button', { name: 'Mark as sent' });
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: /Their name/ }), 'Sophea');
    expect(messageText()).toEqual(expect.stringMatching(/^Hi Sophea,/));

    await userEvent.clear(message());
    await userEvent.type(message(), 'Can we talk?');
    await userEvent.type(screen.getByRole('textbox', { name: 'The ask' }), '!');
    expect(messageText()).toEqual(expect.stringMatching(/^Hi Sophea,/));
    await userEvent.clear(message());
    await userEvent.type(message(), 'Can we talk?');

    await userEvent.click(screen.getByRole('button', { name: /^Follow up on/ }));
    const date = addDays(localDateIso(), 3);
    const picker = screen.getByDisplayValue(addDays(localDateIso(), 7));
    await userEvent.clear(picker);
    await userEvent.type(picker, date);
    await userEvent.click(send);
    await waitFor(() => expect(askForHelp).toHaveBeenCalledWith('token', 5, expect.objectContaining({
      personName: 'Sophea', messageBody: 'Can we talk?', followUpDate: date, markSent: true,
    })));
  });

  it('follows up with the person asked, without the why', async () => {
    vi.mocked(askForHelp).mockResolvedValue({ obstacle: taxes, message: {} as never });
    renderDialog({ mode: 'FOLLOW_UP', helperId: 8 });
    expect(screen.getByRole('dialog', { name: 'Follow up with Dara' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Why it matters' })).not.toBeInTheDocument();
    expect(messageText()).toEqual(expect.stringContaining('I wanted to follow up on my message about this: I don\'t know how to file taxes. '
      + 'Is there a good time this week to talk about it?'));
    await userEvent.click(screen.getByRole('button', { name: 'Mark as sent' }));
    await waitFor(() => expect(askForHelp).toHaveBeenCalledWith('token', 5, expect.objectContaining({
      helperId: 8, subject: 'Following up: I don\'t know how to file taxes',
    })));
  });

  it('copies the message, says what to do next, and shows a refusal', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    vi.mocked(askForHelp).mockRejectedValue(new Error('This obstacle is closed. Reopen it to ask for help.'));
    const { onClose, onDone } = renderDialog({ obstacle: anObstacle({ id: 6, title: 'No money' }) });
    // Nobody known: the name is asked for.
    expect(await screen.findByRole('textbox', { name: /Their name/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Why it matters' })).toHaveValue('It is holding up "File the return", part of my goal "Get my money in order".');
    await userEvent.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/Hi,\n\nI am stuck on this: No money\./));
    expect(await screen.findByText('Send it, then press Mark as sent.')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('textbox', { name: /Their name/ }), 'Lina');
    await userEvent.click(screen.getByRole('button', { name: 'Mark as sent' }));
    expect(await screen.findByText('This obstacle is closed. Reopen it to ask for help.')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('says when copying is not possible', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    renderDialog({ stepTitle: undefined, goalTitle: undefined });
    expect(screen.getByRole('textbox', { name: 'Why it matters' })).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(await screen.findByText('Unable to copy. Select the message and copy it yourself.')).toBeInTheDocument();
  });

  const blocked = aTask({ id: 12, stepId: 3, title: 'File the return', status: 'BLOCKED', blockerReason: 'No tax forms' });

  it('saves what is blocking a task with the request, once, and keeps it as a draft when asked (V106)', async () => {
    const made = anObstacle({ id: 30, title: 'No tax forms', relatedTaskId: 12 });
    vi.mocked(createObstacle).mockResolvedValue(made);
    vi.mocked(askForHelp).mockRejectedValueOnce(new Error('Try later.')).mockResolvedValue({ obstacle: made, message: {} as never });
    const { onDone } = renderDialog({ obstacle: undefined, task: blocked });
    expect(await screen.findByRole('textbox', { name: 'What is blocking you?' })).toHaveValue('No tax forms');
    await userEvent.type(await screen.findByRole('textbox', { name: /Their name/ }), 'Lina');
    await userEvent.click(screen.getByRole('button', { name: 'Save as draft' }));
    expect(await screen.findByText('Try later.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save as draft' }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(made, false));
    expect(createObstacle).toHaveBeenCalledTimes(1);
    expect(createObstacle).toHaveBeenCalledWith('token', { title: 'No tax forms', status: 'OPEN', relatedStepId: 3, relatedTaskId: 12 }, expect.any(String));
    expect(askForHelp).toHaveBeenLastCalledWith('token', 30, expect.objectContaining({ personName: 'Lina', markSent: false }));
  });

  it('asks which obstacle, proposes people, finds others and points out a similar name (V106)', async () => {
    vi.mocked(listObstacles).mockResolvedValue([
      anObstacle({ id: 30, title: 'No forms', relatedTaskId: 12, helpers: [link({ helperId: 8, name: 'Dara', helpStatus: 'CANNOT_HELP' })] }),
      anObstacle({ id: 31, title: 'No time', relatedTaskId: 12, helpers: [] }),
    ]);
    vi.mocked(listPartners).mockResolvedValue(pageOf([aPartner({ id: 4, name: 'Chan Dara', email: 'chan@example.org' })]) as never);
    renderDialog({ obstacle: undefined, task: blocked });
    await userEvent.click(await screen.findByRole('combobox', { name: 'About which one?' }));
    await userEvent.click(screen.getByRole('option', { name: 'No forms' }));
    // Dara cannot help, so is not proposed.
    await screen.findByRole('button', { name: 'Chan Dara' });
    expect(screen.queryByRole('button', { name: 'Dara' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Someone new' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Their name/ }), 'Dara Chan');
    await userEvent.click(screen.getByRole('button', { name: 'Do you mean Chan Dara?' }));
    expect(screen.getByRole('button', { name: 'Chan Dara' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Open in email' })).toHaveAttribute('href', expect.stringMatching(/^mailto:chan(@|%40)example\.org/));
  });

  it('keeps what was typed when closed, and offers it the next time (V106 FR-106-29)', async () => {
    renderDialog();
    await userEvent.type(screen.getByRole('textbox', { name: 'The ask' }), ' Friday?');
    cleanup();
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole('textbox', { name: 'The ask' })).toHaveValue(
      'Could you spare 15 minutes this week to show me how you would handle it? Friday?');
  });

  it('writes in Khmer when chosen, and asks before replacing a changed text (V106 FR-106-33)', async () => {
    renderDialog();
    await userEvent.type(message(), ' PS');
    await userEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep my text' }));
    expect(messageText()).toEqual(expect.stringContaining(' PS'));
    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep my text' }));
    await userEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));
    await userEvent.click(screen.getByRole('button', { name: 'Write it again' }));
    await waitFor(() => expect(messageText()).not.toContain('Thank you,'));
  });

  it('puts the three parts together, leaving out what is empty', () => {
    expect(composeMessage('  ', 'Need', '', 'Ask', 'Sok')).toBe('Hi,\n\nNeed Ask\n\nThank you,\nSok');
    expect(composeMessage('Dara', '', '', '', '')).toBe('Hi Dara,\n\n\n\nThank you,');
  });
});
