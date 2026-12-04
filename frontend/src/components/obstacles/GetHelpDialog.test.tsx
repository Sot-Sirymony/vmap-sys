import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { draftOutreach } from '../../api/aiDailyApi';
import { createCommunicationMessage } from '../../api/communicationApi';
import { listGoals } from '../../api/goalApi';
import { createHelper, getHelperMatches, listHelpers } from '../../api/helperApi';
import { createHelperAction, createObstacle, getObstacle, updateObstacle } from '../../api/obstacleApi';
import { getPartner, updatePartnerStatus } from '../../api/partnerApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { pageOf } from '../../test/apiMocks';
import { aGoal, anObstacle, aPartner, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { Helper, ObstacleHelperLink } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';
import { GetHelpDialog } from './GetHelpDialog';

vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../../api/aiDailyApi', () => ({ draftOutreach: vi.fn() }));
vi.mock('../../api/communicationApi', () => ({ createCommunicationMessage: vi.fn() }));
vi.mock('../../api/goalApi', () => ({ listGoals: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ createHelper: vi.fn(), getHelperMatches: vi.fn(), listHelpers: vi.fn() }));
vi.mock('../../api/obstacleApi', () => ({
  createHelperAction: vi.fn(), createObstacle: vi.fn(), getObstacle: vi.fn(), updateObstacle: vi.fn(),
}));
vi.mock('../../api/partnerApi', () => ({ getPartner: vi.fn(), updatePartnerStatus: vi.fn() }));
vi.mock('../../api/stepApi', () => ({ listSteps: vi.fn() }));
vi.mock('../../api/taskApi', () => ({ listTasks: vi.fn() }));

const person: ObstacleHelperLink = {
  helperId: 60, code: 'H-060', name: 'Dr Lina', kind: 'PERSON', category: 'KNOWLEDGE', partnerId: 9, helpStatus: 'TO_ASK', note: null, archived: false,
};
const book: ObstacleHelperLink = {
  helperId: 52, code: 'H-052', name: 'Research Design', kind: 'BOOK', category: 'KNOWLEDGE', partnerId: null, helpStatus: 'TO_ASK', note: null, archived: false,
};

function helper(overrides: Partial<Helper> = {}): Helper {
  return {
    id: 60, code: 'H-060', category: 'KNOWLEDGE', kind: 'PERSON', name: 'Dr Lina', partnerId: 9, partnerArchived: false, archived: false,
    openObstacles: 0, toAsk: 0, asked: 0, helping: 0, done: 0, ...overrides,
  };
}

function open(props: Partial<Parameters<typeof GetHelpDialog>[0]> = {}) {
  const onClose = vi.fn();
  const onChanged = vi.fn();
  renderPage(<GetHelpDialog token="token" defaultOwner="Sok Dara" onClose={onClose} onChanged={onChanged} {...props} />);
  return { onClose, onChanged };
}

async function choose(label: RegExp | string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

describe('GetHelpDialog (BRD 39)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAiStatus).mockRejectedValue(new Error('off'));
    vi.mocked(listSteps).mockResolvedValue([aStep({ id: 7, goalId: 3, title: 'Write methods' })]);
    vi.mocked(listTasks).mockResolvedValue([aTask({ id: 70, stepId: 7, title: 'Draft the sample size' })]);
    vi.mocked(listGoals).mockResolvedValue([aGoal({ id: 3, title: 'Concept note' })]);
    vi.mocked(listHelpers).mockResolvedValue(pageOf([helper()]));
    vi.mocked(getHelperMatches).mockResolvedValue({
      obstacleType: 'KNOWLEDGE',
      helpers: [
        { id: 60, code: 'H-060', name: 'Dr Lina', kind: 'PERSON', category: 'KNOWLEDGE', sameCategory: true, openObstacles: 0 },
        { id: 52, code: 'H-052', name: 'Research Design', kind: 'BOOK', category: 'KNOWLEDGE', sameCategory: true, openObstacles: 0 },
      ],
      partners: [
        { id: 9, name: 'Dr Lina', role: 'Mentor', supportType: 'MENTOR', status: 'TO_CONTACT' },
        { id: 11, name: 'Mr Dara', role: 'Statistician', supportType: 'EXPERT', status: 'TO_CONTACT' },
      ],
    });
    vi.mocked(getPartner).mockResolvedValue(aPartner({ id: 9, name: 'Dr Lina', status: 'TO_CONTACT' }));
  });

  it('asks for a title and the step it blocks before moving on, with a plain hint per type (GH-FR-02, D-39-3)', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'What is blocking you?' })).toBeInTheDocument();
    expect(screen.getByText("You don't know how, or what to do.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Write a short title.')).toBeInTheDocument();
    expect(screen.getByText('Choose the step it blocks.')).toBeInTheDocument();

    await choose(/What kind of blocker/, 'Partner');
    expect(screen.getByText("It's about someone you work with.")).toBeInTheDocument();
    expect(screen.getByText('Optional for a blocker about a partner.')).toBeInTheDocument();
  });

  it('records a new obstacle with a person helper, writes the message from the template and sends it (acceptance 1)', async () => {
    vi.mocked(createObstacle).mockResolvedValue(anObstacle({
      id: 44, title: 'Not sure how to write methods', obstacleType: 'KNOWLEDGE', relatedStepId: 7, relatedDreamId: 1, relatedGoalId: 3, helpers: [person],
    }));
    vi.mocked(createCommunicationMessage).mockResolvedValue({ id: 300, subject: 'Could you help with Not sure how to write methods?', status: 'SENT', archived: false });
    vi.mocked(getObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Not sure how to write methods', relatedStepId: 7, helpers: [person] }));
    vi.mocked(updateObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Not sure how to write methods', helpers: [{ ...person, helpStatus: 'ASKED' }] }));
    vi.mocked(updatePartnerStatus).mockResolvedValue(aPartner({ id: 9, status: 'CONTACTED' }));
    const { onChanged } = open();

    await userEvent.type(await screen.findByRole('textbox', { name: /What is blocking you\?/ }), 'Not sure how to write methods');
    await choose(/Which step does it block/, 'Concept note › Write methods');
    await choose(/Task \(optional\)/, 'Draft the sample size');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('heading', { name: 'Who or what can help?' })).toBeInTheDocument();
    // Mr Dara is a partner with no helper yet; Dr Lina already has one, so is listed once, as a helper.
    expect(await screen.findByRole('checkbox', { name: /Mr Dara · Statistician/ })).toBeInTheDocument();
    expect(screen.getAllByText(/Dr Lina/)).toHaveLength(1);
    await userEvent.click(screen.getByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));

    expect(createObstacle).toHaveBeenCalledWith('token', expect.objectContaining({
      title: 'Not sure how to write methods', obstacleType: 'KNOWLEDGE', severity: 'MEDIUM', status: 'OPEN', relatedStepId: 7, relatedTaskId: 70,
      helpers: [{ helperId: 60, helpStatus: 'TO_ASK', note: null }],
    }));
    expect(onChanged).toHaveBeenCalled();

    expect(await screen.findByRole('heading', { name: 'Ask for help' })).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'What are you asking for?' }), '30 minutes to review my draft');
    const body = screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;
    await waitFor(() => expect(body.value).toContain('30 minutes to review my draft'));
    expect(body.value).toContain('Dr Lina');
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Could you help with Not sure how to write methods?');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('heading', { name: 'When will you follow up?' })).toBeInTheDocument();
    const due = new Date();
    due.setDate(due.getDate() + 3);
    expect(screen.getByLabelText(/Follow up on/)).toHaveValue(localDateIso(due));
    await userEvent.click(screen.getByRole('radio', { name: 'I have sent it' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save message' }));

    await waitFor(() => expect(createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({
      partnerId: 9, relatedObstacleId: 44, relatedHelperId: 60, audience: 'Dr Lina',
      subject: 'Could you help with Not sure how to write methods?', request: '30 minutes to review my draft', status: 'SENT',
      followUpDate: localDateIso(due),
    })));
    expect(updateObstacle).toHaveBeenCalledWith('token', 44, expect.objectContaining({ helpers: [{ helperId: 60, helpStatus: 'ASKED', note: null }] }));
    expect(updatePartnerStatus).toHaveBeenCalledWith('token', 9, 'CONTACTED');

    const summary = await screen.findByRole('status');
    expect(within(summary).getByRole('link', { name: 'Obstacle: Not sure how to write methods' })).toHaveAttribute('href', '/obstacles?edit=44');
    expect(within(summary).getByRole('link', { name: '1 helper(s) on it' })).toHaveAttribute('href', '/helpers?obstacleId=44');
    expect(within(summary).getByText(/Message to Dr Lina: Could you help with Not sure how to write methods\?/)).toBeInTheDocument();
    expect(within(summary).getByRole('link', { name: 'Dr Lina is now Contacted' })).toBeInTheDocument();
  });

  it('starts at step 2 for an open obstacle, keeps its helpers, and leads a book to a task (D-39-2, acceptance 3)', async () => {
    const existing = anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', relatedStepId: 7, helpers: [] });
    const kept = { ...person, helperId: 61, name: 'Old mentor', partnerId: null, kind: 'BOOK' as const };
    vi.mocked(getObstacle).mockResolvedValue({ ...existing, helpers: [kept] });
    vi.mocked(updateObstacle).mockResolvedValue({ ...existing, helpers: [kept, book] });
    vi.mocked(createHelperAction).mockResolvedValue({ ...existing, helpers: [kept, { ...book, helpStatus: 'ASKED' }] });
    open({ obstacle: existing });

    expect(await screen.findByRole('heading', { name: 'Who or what can help?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('checkbox', { name: /Research Design · Book/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() => expect(updateObstacle).toHaveBeenCalledWith('token', 44, expect.objectContaining({
      title: 'Cannot define the gap',
      helpers: [{ helperId: 61, helpStatus: 'TO_ASK', note: null }, { helperId: 52, helpStatus: 'TO_ASK', note: null }],
    })));
    expect(listSteps).not.toHaveBeenCalled();

    expect(await screen.findByText(/A book cannot get a message/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add a task to use it' }));
    const action = await screen.findByRole('dialog', { name: 'Take action with Research Design' });
    expect(within(action).getByRole('textbox', { name: 'Title' })).toHaveValue('Read Research Design');
    await userEvent.click(within(action).getByRole('button', { name: 'Add task' }));
    expect(createHelperAction).toHaveBeenCalledWith('token', 44, 52, expect.objectContaining({ kind: 'TASK', owner: 'Sok Dara' }));
    expect(await screen.findByRole('link', { name: 'Task to use Research Design' })).toHaveAttribute('href', '/tasks');
  });

  it('fills step 1 from a Blocked task (GH-FR-03, acceptance 2)', async () => {
    open({ fromTask: aTask({ id: 70, stepId: 7, title: 'Draft the sample size', status: 'BLOCKED', blockerReason: 'No statistician' }) });
    expect(await screen.findByRole('textbox', { name: /What is blocking you\?/ })).toHaveValue('No statistician');
    await waitFor(() => expect(screen.getByRole('combobox', { name: /Which step does it block/ })).toHaveTextContent('Concept note › Write methods'));
    expect(screen.getByRole('combobox', { name: /Task \(optional\)/ })).toHaveTextContent('Draft the sample size');
  });

  it('adds a new helper in one line, also as a partner, and ticks it (GH-FR-05)', async () => {
    vi.mocked(createHelper).mockResolvedValue(helper({ id: 80, name: 'Ms Chan', partnerId: 12 }));
    open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await userEvent.click(await screen.findByRole('button', { name: 'Add a new helper' }));
    const group = screen.getByRole('group', { name: 'New helper' });
    await userEvent.type(within(group).getByRole('textbox', { name: 'Helper name' }), 'Ms Chan');
    await choose('Kind', 'Person');
    expect(within(group).getByRole('checkbox', { name: 'Also add as a partner' })).toBeChecked();
    await userEvent.click(within(group).getByRole('button', { name: 'Save helper' }));
    expect(createHelper).toHaveBeenCalledWith('token', { category: 'KNOWLEDGE', kind: 'PERSON', name: 'Ms Chan', alsoAddAsPartner: true });
    expect(await screen.findByRole('checkbox', { name: /Ms Chan · Person/ })).toBeChecked();
  });

  it('turns a ticked partner into a person helper that stands for them (D-39-4)', async () => {
    const dara = { ...person, helperId: 81, name: 'Mr Dara', partnerId: 11 };
    vi.mocked(createHelper).mockResolvedValue(helper({ id: 81, name: 'Mr Dara', partnerId: 11 }));
    vi.mocked(getObstacle).mockResolvedValue(anObstacle({ id: 44, helpers: [] }));
    vi.mocked(updateObstacle).mockResolvedValue(anObstacle({ id: 44, helpers: [dara] }));
    open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await userEvent.click(await screen.findByRole('checkbox', { name: /Mr Dara · Statistician/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() => expect(createHelper).toHaveBeenCalledWith('token', { category: 'KNOWLEDGE', kind: 'PERSON', name: 'Mr Dara', partnerId: 11 }));
    expect(updateObstacle).toHaveBeenCalledWith('token', 44, expect.objectContaining({ helpers: [{ helperId: 81, helpStatus: 'TO_ASK', note: null }] }));
  });

  it('stops ticking at 10 helpers on one obstacle (GH-FR-04)', async () => {
    const nine = Array.from({ length: 9 }, (_, index) => ({ ...book, helperId: 100 + index, name: `Book ${index}` }));
    open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: nine }) });
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    expect(screen.getByText('An obstacle can have at most 10 helpers.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Research Design · Book/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add a new helper' })).toBeDisabled();
  });

  it('keeps what was saved when closed part-way, and says so (GH-FR-11, acceptance 4)', async () => {
    vi.mocked(createObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Not sure how to write methods', helpers: [person] }));
    const { onClose } = open();
    await userEvent.type(await screen.findByRole('textbox', { name: /What is blocking you\?/ }), 'Not sure how to write methods');
    await choose(/Which step does it block/, 'Concept note › Write methods');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await screen.findByRole('heading', { name: 'Ask for help' });
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
    expect(await screen.findByText('Saved so far: the obstacle')).toBeInTheDocument();
  });

  it('saves an obstacle with no helper and goes straight to the summary', async () => {
    vi.mocked(createObstacle).mockResolvedValue(anObstacle({ id: 45, title: 'Too many meetings', helpers: [] }));
    open();
    await userEvent.type(await screen.findByRole('textbox', { name: /What is blocking you\?/ }), 'Too many meetings');
    await choose(/Which step does it block/, 'Concept note › Write methods');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save without a helper' }));
    expect(await screen.findByRole('link', { name: 'Obstacle: Too many meetings' })).toBeInTheDocument();
  });

  it('keeps a message as a draft without touching help status, and refuses a past follow-up date (GH-FR-09)', async () => {
    vi.mocked(createCommunicationMessage).mockResolvedValue({ id: 301, subject: 'Hello', status: 'DRAFT', archived: false });
    vi.mocked(getObstacle).mockResolvedValue(anObstacle({ id: 44, helpers: [] }));
    vi.mocked(updateObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Cannot define the gap', helpers: [person] }));
    open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await screen.findByRole('heading', { name: 'Ask for help' });
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    const date = await screen.findByLabelText(/Follow up on/);
    await userEvent.clear(date);
    await userEvent.type(date, '2020-01-01');
    await userEvent.click(screen.getByRole('button', { name: 'Save message' }));
    expect(screen.getByText('Choose a follow-up date from today on.')).toBeInTheDocument();
    expect(createCommunicationMessage).not.toHaveBeenCalled();

    await userEvent.clear(date);
    await userEvent.type(date, localDateIso());
    await userEvent.click(screen.getByRole('button', { name: 'Save message' }));
    await waitFor(() => expect(createCommunicationMessage).toHaveBeenCalledWith('token', expect.objectContaining({ status: 'DRAFT' })));
    expect(updateObstacle).toHaveBeenCalledTimes(1);
    expect(updatePartnerStatus).not.toHaveBeenCalled();
    expect(await screen.findByText(/Draft/)).toBeInTheDocument();
  });

  it('drafts the message with AI when AI is on, after the request is written (GH-FR-08)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ reason: 'ON' } as never);
    vi.mocked(draftOutreach).mockResolvedValue({ subject: 'A short favour', message: 'Dear Dr Lina, could you look at my draft?' } as never);
    vi.mocked(getObstacle).mockResolvedValue(anObstacle({ id: 44, helpers: [] }));
    vi.mocked(updateObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Cannot define the gap', relatedDreamId: 1, helpers: [person] }));
    open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Draft with AI' }));
    expect(screen.getByText('Write what you are asking for first.')).toBeInTheDocument();
    expect(draftOutreach).not.toHaveBeenCalled();

    await userEvent.type(screen.getByRole('textbox', { name: 'What are you asking for?' }), 'Feedback on my gap statement');
    await userEvent.click(screen.getByRole('button', { name: 'Draft with AI' }));
    expect(draftOutreach).toHaveBeenCalledWith('token', expect.objectContaining({
      partnerId: 9, relatedDreamId: 1, purpose: 'Help with: Cannot define the gap', request: 'Feedback on my gap statement',
    }), 'en');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Dear Dr Lina, could you look at my draft?'));
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('A short favour');
  });

  it('says why the obstacle could not be saved and stays on step 2 (GH-FR-06)', async () => {
    vi.mocked(createObstacle).mockRejectedValue(new Error('Put this obstacle on a step first.'));
    open();
    await userEvent.type(await screen.findByRole('textbox', { name: /What is blocking you\?/ }), 'Too many meetings');
    await choose(/Which step does it block/, 'Concept note › Write methods');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Dr Lina · Person/ }));
    expect(screen.getByRole('checkbox', { name: /Dr Lina · Person/ })).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Save without a helper' }));
    expect(await screen.findByText('Put this obstacle on a step first.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Who or what can help?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('textbox', { name: /What is blocking you\?/ })).toHaveValue('Too many meetings');
  });

  it('goes through several helpers one at a time, and each can be skipped (D-39-5)', async () => {
    vi.mocked(getObstacle).mockResolvedValue(anObstacle({ id: 44, helpers: [] }));
    vi.mocked(updateObstacle).mockResolvedValue(anObstacle({ id: 44, title: 'Cannot define the gap', helpers: [person, book] }));
    const { onClose } = open({ obstacle: anObstacle({ id: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await userEvent.click(await screen.findByRole('checkbox', { name: /Dr Lina · Person/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Research Design · Book/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(await screen.findByText('Helper 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dr Lina · Person' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Skip this helper' }));
    expect(screen.getByText('Helper 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Research Design · Book' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Skip this helper' }));
    expect(await screen.findByRole('link', { name: '2 helper(s) on it' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalled();
  });
});
