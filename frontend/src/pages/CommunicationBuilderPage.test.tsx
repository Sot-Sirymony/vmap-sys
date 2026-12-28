import * as followUpApi from '../api/followUpApi';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiDailyApi from '../api/aiDailyApi';
import * as communicationApi from '../api/communicationApi';
import * as dreamApi from '../api/dreamApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as storyApi from '../api/storyApi';
import * as goalApi from '../api/goalApi';
import * as partnerApi from '../api/partnerApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { setCurrentLanguage } from '../i18n/translate';
import { answerEmptyLists, emptyPage, pageOf } from '../test/apiMocks';
import { aDream, aGoal, aPartner, aStep } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { showDay } from '../components/support/storyLine';
import type { CommunicationMessage, FollowUpDueRow, MessageSentResult } from '../types/vision';
import { CommunicationBuilderPage } from './CommunicationBuilderPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiDailyApi');
vi.mock('../api/communicationApi');
vi.mock('../api/followUpApi');
vi.mock('../api/dreamApi');
vi.mock('../api/followUpsDueApi');
vi.mock('../api/storyApi');
vi.mock('../api/goalApi');
vi.mock('../api/partnerApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');

const request: CommunicationMessage = {
  id: 1, partnerId: 5, relatedDreamId: 1, audience: 'Dr. Mentor', purpose: 'a concept note', subject: 'Request for guidance',
  request: 'Reviewing my draft', messageBody: 'Dear Dr. Mentor, ...', status: 'SENT', followUpDate: '2026-11-20', archived: false,
} as CommunicationMessage;
const thanks: CommunicationMessage = { id: 2, subject: '', audience: '', status: 'DRAFT', archived: false } as CommunicationMessage;

const row = (text: string) => screen.getByText(text, { selector: 'td, td *' }).closest('tr') as HTMLElement;
const field = (dialog: HTMLElement, name: RegExp) => within(dialog).getByRole('textbox', { name });

/** Fills a field the way pasting does: typing long text key by key re-renders this large form too often. */
async function fill(dialog: HTMLElement, name: RegExp, text: string) {
  await userEvent.click(field(dialog, name));
  await userEvent.paste(text);
}

async function openNewMessage() {
  await userEvent.click(screen.getAllByRole('button', { name: 'Write a message' })[0]);
  return screen.findByRole('dialog', { name: 'Write a message' });
}

/** V48 (FR-48-09): the method's other fields, and the links, wait behind a disclosure. */
async function openSection(dialog: HTMLElement, name: 'Make it stronger' | 'Plan links and follow-up') {
  await userEvent.click(within(dialog).getByRole('button', { name: new RegExp(`^${name}`) }));
}

async function chooseOption(dialog: HTMLElement, name: string, option: string) {
  await userEvent.click(within(dialog).getByRole('combobox', { name }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

// Long form pages: each test may take several seconds on a busy CI runner (COV-NFR-05).
describe('CommunicationBuilderPage (CLAUDE.md page 9)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, taskApi, stepApi]);
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([request, thanks]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 5, name: 'Dr. Mentor' })]));
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, title: 'Become a researcher' })]);
    vi.mocked(communicationApi.createCommunicationMessage).mockResolvedValue(request);
    vi.mocked(communicationApi.updateCommunicationMessage).mockResolvedValue(request);
    vi.mocked(communicationApi.archiveCommunicationMessage).mockResolvedValue(undefined as never);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
  });
  afterEach(() => setCurrentLanguage('en'));

  it('clears a follow-up date in the message window (V129)', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findAllByRole('button', { name: 'Write a message' });
    const dialog = await openNewMessage();
    await openSection(dialog, 'Plan links and follow-up');
    const date = within(dialog).getByLabelText('Follow up', { selector: 'input' });
    fireEvent.change(date, { target: { value: '2027-02-01' } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Clear Follow up' }));
    expect(date).toHaveValue('');
  });

  it('adds a task to send a draft, on a chosen step, and shows it as the next action (V38.10)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 4, dreamId: 1, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 7, goalId: 4, title: 'Search literature' })]);
    const withAction = { ...thanks, subject: 'Ask for data', partnerId: 5, action: { kind: 'TASK' as const, id: 90, title: 'Send "Ask for data" to Dr. Mentor',
      status: 'NOT_STARTED' as const, progressPercent: 0, archived: false, stepId: 7, goalId: 4, dreamId: 1 } };
    const draft = { ...thanks, subject: 'Ask for data', partnerId: 5 };
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([request, draft]));
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({ id: 300, recordId: 90, kind: 'TASK' } as never);
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Ask for data', { selector: 'td, td *' });
    await userEvent.click(within(row('Ask for data')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Add task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Take action on Ask for data' });
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Send "Ask for data" to Dr. Mentor');
    expect(within(dialog).getByRole('button', { name: 'Add task' })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'On step' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Search literature' }));
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([request, withAction]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'MESSAGE', sourceId: 2, kind: 'TASK', stepId: 7, goalId: null, title: 'Send "Ask for data" to Dr. Mentor',
    })));
    expect(await within(row('Ask for data')).findByRole('link', { name: 'Send "Ask for data" to Dr. Mentor' })).toHaveAttribute('href', '/dreams/1?edit=task-90');
  });

  it('suggests a follow-up for a sent message and a step in its goal (V38.10)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 4, dreamId: 1, title: 'Prepare one concept note' })]);
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({ id: 301, recordId: 91, kind: 'STEP' } as never);
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Add step' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Follow up "Request for guidance" with Dr. Mentor');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'In goal' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Prepare one concept note' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add step' }));
    await waitFor(() => expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'MESSAGE', sourceId: 1, kind: 'STEP', goalId: 4,
    })));
  });

  it('lists messages with their audience, status and follow-up date', async () => {
    renderPage(<CommunicationBuilderPage />);
    expect(await screen.findByText('Request for guidance', { selector: 'td, td *' })).toBeInTheDocument();
    expect(within(row('Request for guidance')).getAllByRole('cell').map((cell) => cell.textContent).slice(1, 5))
      .toEqual(['Request for guidance', 'Dr. Mentor', 'Sent', showDay('2026-11-20')]);
    expect(communicationApi.listCommunicationMessages).toHaveBeenCalledWith('token', 0, 10, false, 'id,desc', '', { partnerId: '', status: '' });
  });

  it('opens a new message filled from an obstacle link (V15, AH-FR-36)', async () => {
    renderPage(<CommunicationBuilderPage />, {
      route: '/communication?create=message&audience=Dr%20Lina&purpose=Help%20with%3A%20No%20access&problem=My%20access%20expired&request=Renew%20it',
    });
    const dialog = await screen.findByRole('dialog');
    expect(field(dialog, /^Audience/)).toHaveValue('Dr Lina');
    expect(field(dialog, /^Purpose/)).toHaveValue('Help with: No access');
    expect(field(dialog, /^Problem/)).toHaveValue('My access expired');
    expect(field(dialog, /^What you are asking for/)).toHaveValue('Renew it');
    expect(communicationApi.createCommunicationMessage).not.toHaveBeenCalled();
  });

  it('saves a message for an obstacle\'s helper with both links, then goes back to that obstacle (V38.12)', async () => {
    renderPage(<CommunicationBuilderPage />, {
      route: '/communication?create=message&partnerId=5&audience=Dr%20Sok&purpose=Help%20with%3A%20Sprint&obstacleId=44&helperId=61',
      path: '/communication',
    });
    const dialog = await screen.findByRole('dialog');
    await fill(dialog, /^Subject/, 'Review request');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));
    await waitFor(() => expect(communicationApi.createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({
      partnerId: 5, subject: 'Review request', relatedObstacleId: 44, relatedHelperId: 61,
    }), expect.any(String)));
    await waitFor(() => expect(currentLocation()).toBe('/obstacles?edit=44'));
  });

  it('keeps a plain new message on the Communication page, with no obstacle links (V38.12)', async () => {
    renderPage(<CommunicationBuilderPage />, { route: '/communication', path: '/communication' });
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await fill(dialog, /^Subject/, 'Hello');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));
    await waitFor(() => expect(communicationApi.createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({
      subject: 'Hello', relatedObstacleId: null, relatedHelperId: null,
    }), expect.any(String)));
    expect(currentLocation()).toBe('/communication');
  });

  it('builds the message from audience, purpose, request, outcome and benefit in the agreed format', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await openSection(dialog, 'Make it stronger');
    await fill(dialog, /^Audience/, 'Dr. Mentor');
    await fill(dialog, /^Purpose/, 'a concept note on maternal health');
    await fill(dialog, /^What you are asking for/, 'Reviewing my draft methods.');
    await fill(dialog, /^Expected outcome/, 'Me submit a stronger proposal.');
    await fill(dialog, /^Why it would help them/, 'Co-authorship on the paper.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Generate message' }));

    expect(field(dialog, /^Message/)).toHaveValue([
      'Dear Dr. Mentor,',
      'I am working on a concept note on maternal health.',
      'I would be grateful for your help with reviewing my draft methods.',
      'Your support would help me submit a stronger proposal. I also hope this could be worthwhile for you: co-authorship on the paper.',
      'Would you be open to a short conversation about this? No pressure either way, and thank you for considering it.',
      'Best regards',
    ].join('\n\n'));
  });

  it('opens with the hook, folds in the problem, and closes with the call to action when given', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await chooseOption(dialog, 'To', 'Dr. Mentor');
    await openSection(dialog, 'Make it stronger');
    await fill(dialog, /^Hook/, 'Your talk on stunting changed how I see the data.');
    await fill(dialog, /^Problem/, 'My sample is too small.');
    await fill(dialog, /^Call to action/, 'Could we meet for 20 minutes next week?');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Generate message' }));

    // With no audience, the partner's name is used.
    expect(field(dialog, /^Message/)).toHaveValue([
      'Dear Dr. Mentor,',
      'Your talk on stunting changed how I see the data.',
      'Right now, my sample is too small.',
      'Could we meet for 20 minutes next week?',
      'Best regards',
    ].join('\n\n'));
  });

  it('writes constructive feedback in its own tone', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await openSection(dialog, 'Make it stronger');
    await fill(dialog, /^Audience/, 'Dara');
    await fill(dialog, /^Hook/, 'Your charts were very clear.');
    await fill(dialog, /^What you are asking for/, 'Send the draft two days earlier.');
    await chooseOption(dialog, 'Tone', 'Constructive feedback');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Generate message' }));
    expect(field(dialog, /^Message/)).toHaveValue(
      "Dear Dara,\n\nYour charts were very clear.\n\nOne thing I'd love to see change: send the draft two days earlier.\n\nBest regards",
    );
  });

  it('saves a message linked to a partner and dream, with its follow-up date', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await chooseOption(dialog, 'To', 'Dr. Mentor');
    await openSection(dialog, 'Plan links and follow-up');
    await chooseOption(dialog, 'Dream', 'Become a researcher');
    await chooseOption(dialog, 'Status', 'Replied');
    await fill(dialog, /^Subject/, 'Quick question');
    await userEvent.type(within(dialog).getByLabelText(/^Follow up/), '2026-11-21');
    await fill(dialog, /^Message/, 'Hello');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));

    await waitFor(() => expect(communicationApi.createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({
      partnerId: 5, relatedDreamId: 1, subject: 'Quick question', status: 'REPLIED', followUpDate: '2026-11-21', messageBody: 'Hello',
    }), expect.any(String)));
  });

  it('records a follow-up by editing the status', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit message' });
    expect(field(dialog, /^Subject/)).toHaveValue('Request for guidance');
    await chooseOption(dialog, 'Status', 'Followed up');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(communicationApi.updateCommunicationMessage).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      status: 'FOLLOWED_UP', partnerId: 5, relatedDreamId: 1, request: 'Reviewing my draft',
    })));
  });

  it('moves a message on the board by sending the whole message with the new status', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByText('Dr. Mentor · Follow up 2026-11-20')).toBeInTheDocument();
    expect(screen.getByText('(No subject)')).toBeInTheDocument();
    expect(screen.getByText('No audience')).toBeInTheDocument();
    const card = screen.getByText('Request for guidance').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Replied' }));
    await waitFor(() => expect(communicationApi.updateCommunicationMessage).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      subject: 'Request for guidance', messageBody: 'Dear Dr. Mentor, ...', status: 'REPLIED',
    })));
  });

  it('keeps the obstacle and the helper of a message moved on the board', async () => {
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([{ ...request, relatedObstacleId: 44, relatedHelperId: 61 }]));
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Request for guidance').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Replied' }));
    await waitFor(() => expect(communicationApi.updateCommunicationMessage).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      status: 'REPLIED', relatedObstacleId: 44, relatedHelperId: 61,
    })));
  });

  describe('a draft set to Sent does what "I sent it" does (V106, FR-106-15)', () => {
    const draft: CommunicationMessage = { ...request, status: 'DRAFT', followUpDate: undefined, relatedObstacleId: 44, relatedHelperId: 61 };
    const undo: MessageSentResult['undo'] = { followUpDate: null, obstacleId: 44, helperId: 61, helpStatus: 'TO_ASK' };
    const note = 'Message marked Sent. Lina Chan is now Asked.';

    beforeEach(() => {
      vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([draft]));
      vi.mocked(communicationApi.markMessageSent).mockResolvedValue({
        message: { ...draft, status: 'SENT' }, undo,
        changes: [{ kind: 'MESSAGE', id: 1, from: 'DRAFT', to: 'SENT' }, { kind: 'HELPER', id: 61, name: 'Lina Chan', from: 'TO_ASK', to: 'ASKED' }],
      });
      vi.mocked(communicationApi.undoMessageSent).mockResolvedValue(draft);
    });

    async function moveToSent() {
      renderPage(<CommunicationBuilderPage />);
      await screen.findByText('Request for guidance', { selector: 'td, td *' });
      await userEvent.click(screen.getByRole('button', { name: 'Board' }));
      const card = screen.getByText('Request for guidance').closest('article') as HTMLElement;
      await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Sent' }));
    }

    it('on the board, with Undo', async () => {
      await moveToSent();
      expect(await screen.findByText(note)).toBeInTheDocument();
      expect(communicationApi.markMessageSent).toHaveBeenCalledWith('token', 1, undefined);
      expect(communicationApi.updateCommunicationMessage).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
      expect(communicationApi.undoMessageSent).toHaveBeenCalledWith('token', 1, undo);
      expect(await screen.findByText('Undone. The message is a draft again.')).toBeInTheDocument();
    });

    it.each([
      ['keeps a follow-up date that is still to come', '2999-01-31', '2999-01-31'],
      ['leaves out a follow-up date that has passed', '2020-01-31', undefined],
    ])('%s', async (_, followUpDate, expected) => {
      vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([{ ...draft, followUpDate }]));
      await moveToSent();
      await waitFor(() => expect(communicationApi.markMessageSent).toHaveBeenCalledWith('token', 1, expected));
    });

    async function writeAsSent() {
      vi.mocked(communicationApi.createCommunicationMessage).mockResolvedValue({ ...draft, id: 7 });
      renderPage(<CommunicationBuilderPage />, { route: '/communication?create=message&request=Please+help&subject=Hello' });
      const dialog = await screen.findByRole('dialog', { name: 'Write a message' });
      await openSection(dialog, 'Plan links and follow-up');
      await chooseOption(dialog, 'Status', 'Sent');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));
      return dialog;
    }

    it('for a new message', async () => {
      await writeAsSent();
      expect(await screen.findByText(note)).toBeInTheDocument();
      expect(communicationApi.createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({ subject: 'Hello', status: 'DRAFT' }), expect.any(String));
      expect(communicationApi.markMessageSent).toHaveBeenCalledWith('token', 7, undefined);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('makes no second message when marking a new one failed and it is saved again', async () => {
      vi.mocked(communicationApi.markMessageSent).mockRejectedValueOnce(new Error('No connection'));
      const dialog = await writeAsSent();
      expect(await within(dialog).findByText('No connection')).toBeInTheDocument();
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));
      expect(await screen.findByText(note)).toBeInTheDocument();
      expect(communicationApi.createCommunicationMessage).toHaveBeenCalledTimes(1);
      expect(communicationApi.updateCommunicationMessage).toHaveBeenCalledWith('token', 7, expect.objectContaining({ status: 'DRAFT' }));
    });

    it('shows a new message as a draft when marking it failed and the form is closed', async () => {
      vi.mocked(communicationApi.markMessageSent).mockRejectedValueOnce(new Error('No connection'));
      const dialog = await writeAsSent();
      await within(dialog).findByText('No connection');
      const loads = vi.mocked(communicationApi.listCommunicationMessages).mock.calls.length;
      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(vi.mocked(communicationApi.listCommunicationMessages).mock.calls.length).toBeGreaterThan(loads));
    });

    it('in the form, after saving the new text', async () => {
      renderPage(<CommunicationBuilderPage />);
      await screen.findByText('Request for guidance', { selector: 'td, td *' });
      await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit message' });
      await fill(dialog, /^Subject/, ' please');
      await chooseOption(dialog, 'Status', 'Sent');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
      expect(await screen.findByText(note)).toBeInTheDocument();
      expect(communicationApi.updateCommunicationMessage).toHaveBeenCalledWith('token', 1, expect.objectContaining({
        subject: 'Request for guidance please', status: 'DRAFT', relatedObstacleId: 44, relatedHelperId: 61,
      }));
      expect(communicationApi.markMessageSent).toHaveBeenCalledWith('token', 1, undefined);
    });
  });

  it('shows why a board move failed', async () => {
    vi.mocked(communicationApi.updateCommunicationMessage).mockRejectedValue(new Error('Message was archived'));
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Request for guidance').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Closed' }));
    expect(await screen.findByText('Message was archived')).toBeInTheDocument();
  });

  it('drafts the message with AI from the request, in the current language', async () => {
    vi.mocked(aiDailyApi.draftOutreach).mockResolvedValue({ subject: 'A short request', message: 'Dear Dr. Mentor, would you review my methods?' } as never);
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await chooseOption(dialog, 'To', 'Dr. Mentor');
    await fill(dialog, /^What you are asking for/, 'Review my methods');
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Draft with AI' }));

    expect(aiDailyApi.draftOutreach).toHaveBeenCalledWith('token', { partnerId: 5, relatedDreamId: null, purpose: '', request: 'Review my methods' }, 'en');
    await waitFor(() => expect(field(dialog, /^Message/)).toHaveValue('Dear Dr. Mentor, would you review my methods?'));
    expect(field(dialog, /^Subject/)).toHaveValue('A short request');
  });

  it('asks for the request before drafting with AI, and shows why a draft failed', async () => {
    vi.mocked(aiDailyApi.draftOutreach).mockRejectedValue(new Error('AI help is temporarily unavailable.'));
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Draft with AI' }));
    expect(within(dialog).getByText('Write what you are asking for first.')).toBeInTheDocument();
    expect(aiDailyApi.draftOutreach).not.toHaveBeenCalled();

    await fill(dialog, /^What you are asking for/, 'Review my methods');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Draft with AI' }));
    expect(await within(dialog).findByText('AI help is temporarily unavailable.')).toBeInTheDocument();
  });

  it('offers no AI drafting or pitch coach while AI is off (AI-NFR-02)', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    await waitFor(() => expect(aiApi.getAiStatus).toHaveBeenCalled());
    expect(within(dialog).getByRole('button', { name: 'Generate message' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Draft with AI' })).not.toBeInTheDocument();
    expect(screen.queryByText('Pitch coach')).not.toBeInTheDocument();
  });

  it('archives a message with a way to undo', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(communicationApi.archiveCommunicationMessage).toHaveBeenCalledWith('token', 1));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('filters on the server by status and search, and says when nothing matches', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(emptyPage());
    await userEvent.click(within(screen.getByText('Status', { selector: 'label' })).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Replied' }));
    await waitFor(() => expect(communicationApi.listCommunicationMessages).toHaveBeenLastCalledWith('token', 0, 10, false, 'id,desc', '', { partnerId: '', status: 'REPLIED' }));
    expect(await screen.findByText('No messages match these filters.')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search messages' }), 'mentor');
    await waitFor(() => expect(communicationApi.listCommunicationMessages).toHaveBeenLastCalledWith('token', 0, 10, false, 'id,desc', 'mentor', expect.anything()));
  });

  it('cancels an edit and starts the next message blank', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const editDialog = await screen.findByRole('dialog', { name: 'Edit message' });
    await userEvent.click(within(editDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit message' })).not.toBeInTheDocument());
    const dialog = await openNewMessage();
    expect(field(dialog, /^Subject/)).toHaveValue('');
    await openSection(dialog, 'Plan links and follow-up');
    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveTextContent('Draft');
    expect(communicationApi.updateCommunicationMessage).not.toHaveBeenCalled();
  });

  it('archives several messages at once, and restores an archived one', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Request for guidance' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select message' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(communicationApi.archiveCommunicationMessage).toHaveBeenCalledTimes(2));

    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([{ ...request, archived: true }]));
    vi.mocked(communicationApi.restoreCommunicationMessage).mockResolvedValue(undefined);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await waitFor(() => expect(communicationApi.listCommunicationMessages).toHaveBeenLastCalledWith('token', 0, 10, true, 'id,desc', '', expect.anything()));
    await userEvent.click(within(row('Request for guidance')).getByRole('button', { name: 'Message actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    await waitFor(() => expect(communicationApi.restoreCommunicationMessage).toHaveBeenCalledWith('token', 1));
  });

  it('says when there are no messages yet', async () => {
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(emptyPage());
    renderPage(<CommunicationBuilderPage />);
    // V48 (FR-48-17): the empty list says where messages come from, with the button.
    expect(await screen.findByText('No messages yet. Messages start from a person or a resource: Write a message.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Write a message' })).toHaveLength(2);
  });

  it('shows the builder in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    expect(screen.getByRole('button', { name: 'សរសេរសារ' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /ប្រធានបទ/ })).toBeInTheDocument();
  });

  it('writes the message from To, what you ask and why it helps them, with a suggested subject (V48, FR-48-09)', async () => {
    renderPage(<CommunicationBuilderPage />);
    await screen.findByText('Request for guidance', { selector: 'td, td *' });
    const dialog = await openNewMessage();
    const stronger = within(dialog).getByRole('button', { name: /^Make it stronger/ });
    expect(stronger).toHaveAttribute('aria-expanded', 'false');
    expect(within(dialog).queryByRole('textbox', { name: /^Hook/ })).not.toBeInTheDocument();
    await chooseOption(dialog, 'To', 'Dr. Mentor');
    await fill(dialog, /^What you are asking for/, 'A 20-minute review of my survey');
    await fill(dialog, /^Why it would help them/, 'An early look at the data');
    expect(field(dialog, /^Subject/)).toHaveValue('A 20-minute review of my survey');
    const body = (field(dialog, /^Message/) as HTMLTextAreaElement).value;
    expect(body).toContain('Dear Dr. Mentor,');
    expect(body).toContain('an early look at the data');

    // Typed by hand, the body is left alone until Generate message is chosen.
    await userEvent.clear(field(dialog, /^Message/));
    await fill(dialog, /^Message/, 'My own words');
    await fill(dialog, /^Why it would help them/, ' too');
    expect(field(dialog, /^Message/)).toHaveValue('My own words');

    // Make it stronger stays as this user left it.
    await userEvent.click(stronger);
    expect(within(dialog).getByRole('textbox', { name: /^Hook/ })).toBeInTheDocument();
    expect(within(dialog).getByText(/It feels like driving a new city without a map/)).toBeInTheDocument();
    expect(Object.entries(localStorage).some(([key, value]) => key.startsWith('vms.message.stronger.') && value === 'true')).toBe(true);
  });

  it('opens a message to edit from the address, loading it when it is not on this page (V48, FR-48-04)', async () => {
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue({ ...request, id: 99, subject: 'An older ask' });
    renderPage(<CommunicationBuilderPage />, { route: '/communication?edit=99', path: '/communication' });
    const dialog = await screen.findByRole('dialog', { name: 'Edit message' });
    expect(field(dialog, /^Subject/)).toHaveValue('An older ask');
    expect(communicationApi.getCommunicationMessage).toHaveBeenCalledWith('token', 99);
    expect(currentLocation()).toBe('/communication');
  });

  it('opens a message in the record drawer from its subject (V48, FR-48-04)', async () => {
    vi.mocked(communicationApi.getCommunicationMessage).mockResolvedValue(request);
    vi.mocked(storyApi.getStory).mockResolvedValue({ kind: 'message', id: 1, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [] });
    renderPage(<CommunicationBuilderPage />, { route: '/communication', path: '/communication' });
    await userEvent.click(await screen.findByRole('button', { name: 'Request for guidance' }));
    await waitFor(() => expect(currentLocation()).toBe('/communication?open=1&openKind=message'));
  });

  describe('Follow-ups due (V48, FR-48-13)', () => {
    const due: FollowUpDueRow[] = [
      { type: 'MESSAGE', recordId: 1, who: 'Dr. Mentor', about: 'Request for guidance', since: '2026-11-20', partnerId: 5, messageId: 1, askedOn: '2026-11-13', dueOn: '2026-11-20' },
      { type: 'HELPER_LINK', recordId: 7, who: 'Dr Sok', about: 'No budget', since: '2026-11-01', partnerId: 5, obstacleId: 44, helperId: 61, askedOn: '2026-11-01' },
      { type: 'PARTNER', recordId: 8, who: 'Ms Chan', about: null, since: '2026-10-30', partnerId: 8 },
    ];
    beforeEach(() => {
      vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
      vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue(due);
      vi.mocked(followUpsDueApi.snoozeFollowUp).mockResolvedValue(undefined);
      vi.mocked(followUpsDueApi.wakeFollowUp).mockResolvedValue(undefined);
    });

    it('lists who to follow up, since when, with Log contact for each partner', async () => {
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      const list = await screen.findByRole('region', { name: 'Follow-ups due' });
      expect(screen.getByRole('tab', { name: 'Follow-ups due' })).toHaveAttribute('aria-selected', 'true');
      expect(await screen.findByRole('link', { name: 'Follow-ups due (3)' })).toHaveAttribute('href', '/communication?tab=follow-ups');
      expect(await within(list).findByText(`Asked on ${showDay('2026-11-13')} · Follow-up was due ${showDay('2026-11-20')}`)).toBeInTheDocument();
      expect(within(list).getByText(`Asked on ${showDay('2026-11-01')}`)).toBeInTheDocument();
      expect(within(list).getByText(`Waiting since ${showDay('2026-10-30')}`)).toBeInTheDocument();
      expect(within(list).getAllByRole('link', { name: 'Log contact' })[2]).toHaveAttribute('href', '/partners/8?log=1');
      await userEvent.click(screen.getByRole('tab', { name: 'Messages' }));
      expect(currentLocation()).toBe('/communication');
    });

    it('writes a follow-up linked to the first message, saved only when asked, and opens it to edit', async () => {
      vi.mocked(communicationApi.createFollowUpDraft).mockResolvedValue({
        ...request, id: 9, status: 'DRAFT', subject: 'Following up on Request for guidance', replyToMessageId: 1,
      });
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      const list = await screen.findByRole('region', { name: 'Follow-ups due' });
      await within(list).findByText('Dr. Mentor');
      await userEvent.click(within(list).getAllByRole('button', { name: 'Write follow-up' })[0]);
      const followUp = await screen.findByRole('dialog', { name: 'Follow up with Dr. Mentor' });
      expect(communicationApi.createFollowUpDraft).not.toHaveBeenCalled();
      await userEvent.click(within(followUp).getByRole('button', { name: 'Save as draft' }));
      expect(communicationApi.createFollowUpDraft).toHaveBeenCalledWith('token', 1, expect.objectContaining({
        messageBody: expect.stringContaining('Dr. Mentor'),
      }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit message' });
      expect(field(dialog, /^Subject/)).toHaveValue('Following up on Request for guidance');
    });

    it('writes a first follow-up to an asked helper, keeping the obstacle and helper links', async () => {
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      const list = await screen.findByRole('region', { name: 'Follow-ups due' });
      await within(list).findByText('Dr Sok');
      await userEvent.click(within(list).getAllByRole('button', { name: 'Write follow-up' })[1]);
      const dialog = await screen.findByRole('dialog', { name: 'Write a message' });
      expect(field(dialog, /^Subject/)).toHaveValue('Following up on No budget');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save message' }));
      await waitFor(() => expect(communicationApi.createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({
        partnerId: 5, subject: 'Following up on No budget', relatedObstacleId: 44, relatedHelperId: 61,
      }), expect.any(String)));
    });

    it('snoozes a row for 3 days, with Undo', async () => {
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      const list = await screen.findByRole('region', { name: 'Follow-ups due' });
      await within(list).findByText('Ms Chan');
      await userEvent.click(within(list).getByRole('button', { name: 'Snooze Ms Chan' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: '3 days' }));
      const inThree = new Date();
      inThree.setDate(inThree.getDate() + 3);
      const until = `${inThree.getFullYear()}-${String(inThree.getMonth() + 1).padStart(2, '0')}-${String(inThree.getDate()).padStart(2, '0')}`;
      expect(followUpsDueApi.snoozeFollowUp).toHaveBeenCalledWith('token', 'PARTNER', 8, until);
      await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
      await waitFor(() => expect(followUpsDueApi.wakeFollowUp).toHaveBeenCalledWith('token', 'PARTNER', 8));
    });

    it('snoozes until a chosen date', async () => {
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      const list = await screen.findByRole('region', { name: 'Follow-ups due' });
      await within(list).findByText('Ms Chan');
      await userEvent.click(within(list).getByRole('button', { name: 'Snooze Ms Chan' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Choose a date' }));
      const date = screen.getByLabelText('Snooze until');
      await userEvent.clear(date);
      await userEvent.type(date, '2027-01-15');
      await userEvent.click(within(screen.getByRole('menu')).getByRole('button', { name: 'Snooze' }));
      expect(followUpsDueApi.snoozeFollowUp).toHaveBeenCalledWith('token', 'PARTNER', 8, '2027-01-15');
    });

    it('says when nothing is due', async () => {
      vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
      renderPage(<CommunicationBuilderPage />, { route: '/communication?tab=follow-ups', path: '/communication' });
      expect(await screen.findByText('Nothing to follow up today.')).toBeInTheDocument();
    });
  });
});
