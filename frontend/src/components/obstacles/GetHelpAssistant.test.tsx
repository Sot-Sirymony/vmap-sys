import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { createCommunicationMessage } from '../../api/communicationApi';
import { assistGetHelp, recordGetHelpOutcome } from '../../api/getHelpAssistantApi';
import { listGoals } from '../../api/goalApi';
import { createHelper, getHelperMatches, listHelpers } from '../../api/helperApi';
import { createObstacle, getObstacle, updateObstacle } from '../../api/obstacleApi';
import { getPartner } from '../../api/partnerApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { pageOf } from '../../test/apiMocks';
import { aGoal, anObstacle, aPartner, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { GetHelpAnswer, GetHelpRuleResult, Helper, ObstacleHelperLink } from '../../types/vision';
import { GetHelpDialog } from './GetHelpDialog';

vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../../api/getHelpAssistantApi', () => ({ assistGetHelp: vi.fn(), recordGetHelpOutcome: vi.fn() }));
vi.mock('../../api/communicationApi', () => ({ createCommunicationMessage: vi.fn() }));
vi.mock('../../api/goalApi', () => ({ listGoals: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ createHelper: vi.fn(), getHelperMatches: vi.fn(), listHelpers: vi.fn() }));
vi.mock('../../api/obstacleApi', () => ({
  createHelperAction: vi.fn(), createObstacle: vi.fn(), getObstacle: vi.fn(), updateObstacle: vi.fn(),
}));
vi.mock('../../api/partnerApi', () => ({ getPartner: vi.fn(), updatePartnerStatus: vi.fn() }));
vi.mock('../../api/stepApi', () => ({ listSteps: vi.fn() }));
vi.mock('../../api/taskApi', () => ({ listTasks: vi.fn() }));
// V42 (D-42-6): step 4 turns the follow-up date into a task.
vi.mock('../../api/followUpApi', () => ({ createFollowUp: vi.fn().mockResolvedValue({ title: 'Follow up: Help', recordId: 77 }) }));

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

function answer(overrides: Partial<GetHelpAnswer>): GetHelpAnswer {
  return {
    requestId: 1, mode: 'DESCRIBE', questions: [], describe: null, match: null, message: null, task: null, followUp: null, rules: [],
    note: '', ...overrides,
  };
}

const fail = (rule: string, level: 'MUST' | 'SHOULD', message: string, field = 'body'): GetHelpRuleResult =>
  ({ rule, level, passed: false, message, params: {}, field });

function open(props: Partial<Parameters<typeof GetHelpDialog>[0]> = {}) {
  const onClose = vi.fn();
  renderPage(<GetHelpDialog token="token" defaultOwner="Sok Dara" onClose={onClose} {...props} />);
  return { onClose };
}

/** Starts at step 2 with a saved obstacle, ticks Dr Lina, and saves, so the test is at step 3 for her. */
async function toStepThree(links: ObstacleHelperLink[] = [person]) {
  const obstacle = anObstacle({ id: 44, title: 'Not sure how to write methods', obstacleType: 'KNOWLEDGE', relatedStepId: 7, helpers: [] });
  vi.mocked(getObstacle).mockResolvedValue(obstacle);
  vi.mocked(updateObstacle).mockResolvedValue({ ...obstacle, helpers: links });
  open({ obstacle });
  for (const link of links) {
    await userEvent.click(await screen.findByRole('checkbox', { name: new RegExp(`${link.name} · `) }));
  }
  await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
  expect(await screen.findByRole('heading', { name: 'Ask for help' })).toBeInTheDocument();
}

describe('Get help assistant (BRD 40)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, pagesOff: [] } as never);
    vi.mocked(recordGetHelpOutcome).mockResolvedValue(undefined);
    vi.mocked(listSteps).mockResolvedValue([aStep({ id: 7, goalId: 3, title: 'Write methods' })]);
    vi.mocked(listTasks).mockResolvedValue([aTask({ id: 70, stepId: 7, title: 'Draft the sample size' })]);
    vi.mocked(listGoals).mockResolvedValue([aGoal({ id: 3, title: 'Concept note' })]);
    vi.mocked(listHelpers).mockResolvedValue(pageOf([helper(), helper({ id: 52, name: 'Research Design', kind: 'BOOK', partnerId: null })]));
    vi.mocked(getHelperMatches).mockResolvedValue({
      obstacleType: 'KNOWLEDGE',
      helpers: [
        { id: 52, code: 'H-052', name: 'Research Design', kind: 'BOOK', category: 'KNOWLEDGE', sameCategory: true, openObstacles: 0, named: false, matchedOn: [] },
        { id: 60, code: 'H-060', name: 'Dr Lina', kind: 'PERSON', category: 'KNOWLEDGE', sameCategory: true, openObstacles: 0, named: false, matchedOn: [] },
      ],
      partners: [{ id: 11, name: 'Mr Dara', role: 'Statistician', supportType: 'EXPERT', status: 'TO_CONTACT' }],
    });
    vi.mocked(getPartner).mockResolvedValue(aPartner({ id: 9, name: 'Dr Lina', status: 'TO_CONTACT' }));
    vi.mocked(assistGetHelp).mockImplementation(async (_token, _language, request) => answer({ mode: request.mode }));
  });

  it('suggests the step 1 fields from the participant\'s words, and Use all fills them (GA-FR-01)', async () => {
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({
      describe: {
        title: 'Not sure how to write methods', obstacleType: 'SKILL', typeReason: 'They know what is needed but have not done it',
        severity: 'HIGH', severityReason: 'The step is due soon', stepId: 7, taskId: 70, placementReason: 'The sample size task',
      },
    }));
    open();
    const describe = await screen.findByRole('textbox', { name: 'Describe what is stopping you, in your own words' });
    await userEvent.type(describe, 'I have never written a methods section and do not know where to start');
    await userEvent.click(screen.getByRole('button', { name: 'Suggest' }));

    expect(assistGetHelp).toHaveBeenCalledWith('token', 'en', expect.objectContaining({
      mode: 'DESCRIBE', description: 'I have never written a methods section and do not know where to start', flowKey: expect.any(String),
    }));
    const card = await screen.findByRole('region', { name: 'Suggested by the assistant' });
    expect(within(card).getByText('They know what is needed but have not done it')).toBeInTheDocument();
    expect(within(card).getByText(/Write methods › Draft the sample size/)).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Use all' }));

    expect(screen.getByRole('textbox', { name: /What is blocking you\?/ })).toHaveValue('Not sure how to write methods');
    expect(screen.getByRole('combobox', { name: /What kind of blocker/ })).toHaveTextContent('Skill');
    expect(screen.getByRole('combobox', { name: /How serious is it/ })).toHaveTextContent('High');
    expect(screen.getByRole('combobox', { name: /Task \(optional\)/ })).toHaveTextContent('Draft the sample size');
    expect(recordGetHelpOutcome).toHaveBeenCalledWith('token', 'DESCRIBE', 'USED', expect.any(String));
  });

  it('asks questions instead of guessing, sends the answers back, and Dismiss is counted (GA-FR-02, GA-FR-10)', async () => {
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ requestId: null, questions: ['What exactly stops you?'] }));
    open();
    await userEvent.type(await screen.findByRole('textbox', { name: /Describe what is stopping you/ }), 'stuck');
    await userEvent.click(screen.getByRole('button', { name: 'Suggest' }));
    const questions = await screen.findByRole('region', { name: 'A few questions first' });
    await userEvent.type(within(questions).getByRole('textbox', { name: 'What exactly stops you?' }), 'I do not know the structure');
    await userEvent.click(within(questions).getByRole('button', { name: 'Suggest again' }));
    expect(assistGetHelp).toHaveBeenLastCalledWith('token', 'en', expect.objectContaining({
      mode: 'DESCRIBE', answers: [{ question: 'What exactly stops you?', answer: 'I do not know the structure' }],
    }));

    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ requestId: null, questions: ['What exactly stops you?'] }));
    await userEvent.click(screen.getByRole('button', { name: 'Suggest' }));
    await userEvent.click(within(await screen.findByRole('region', { name: 'A few questions first' })).getByRole('button', { name: 'Dismiss' }));
    expect(recordGetHelpOutcome).toHaveBeenCalledWith('token', 'DESCRIBE', 'DISMISSED', expect.any(String));
  });

  it('shows nothing of the assistant when it is switched off for Get help (GA-FR-11)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20,
      pagesOff: ['GET_HELP'] } as never);
    open();
    expect(await screen.findByRole('heading', { name: 'What is blocking you?' })).toBeInTheDocument();
    await waitFor(() => expect(getAiStatus).toHaveBeenCalled());
    expect(screen.queryByRole('textbox', { name: /Describe what is stopping you/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suggest' })).not.toBeInTheDocument();
  });

  it('shows the safety reply instead of a suggestion when the words suggest a crisis (GA-FR-12)', async () => {
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ mode: 'CRISIS', requestId: null, note: 'You are not alone. Call 1294.' }));
    open();
    await userEvent.type(await screen.findByRole('textbox', { name: /Describe what is stopping you/ }), 'I want to give up on everything');
    await userEvent.click(screen.getByRole('button', { name: 'Suggest' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You are not alone. Call 1294.');
    expect(screen.queryByRole('region', { name: 'Suggested by the assistant' })).not.toBeInTheDocument();
  });

  it('ranks the helpers with a reason each, keeps poor fits, and turns an idea into a new helper (GA-FR-04, GA-FR-05)', async () => {
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({
      mode: 'MATCH',
      match: {
        ranked: [
          { helperId: 60, partnerId: null, fit: 'GOOD', reason: 'Has written many methods sections' },
          { helperId: 52, partnerId: null, fit: 'POOR', reason: 'Too general for this' },
        ],
        ideas: [{ kind: 'COURSE', description: 'a short online course on research methods', reason: 'Teaches the structure' }],
      },
    }));
    vi.mocked(createHelper).mockResolvedValue(helper({ id: 77, kind: 'COURSE', name: 'Methods 101', partnerId: null }));
    open({ obstacle: anObstacle({ id: 44, title: 'Not sure how to write methods', obstacleType: 'KNOWLEDGE', helpers: [] }) });
    await screen.findByRole('checkbox', { name: /Research Design · Book/ });
    await userEvent.click(screen.getByRole('button', { name: 'Rank with AI' }));

    await screen.findByRole('region', { name: 'Ranked by the assistant' });
    const labels = screen.getAllByRole('checkbox').map((box) => box.closest('label')?.textContent ?? '');
    expect(labels[0]).toContain('Dr Lina');
    expect(labels[0]).toContain('Has written many methods sections');
    expect(labels[1]).toContain('Less likely to help with this · Too general for this');

    await userEvent.click(screen.getByRole('button', { name: 'Add this' }));
    expect(screen.getByText('Idea: a short online course on research methods. Type the real name.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveTextContent('Course');
    await userEvent.type(screen.getByRole('textbox', { name: 'Helper name' }), 'Methods 101');
    await userEvent.click(screen.getByRole('button', { name: 'Save helper' }));
    expect(createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ kind: 'COURSE', name: 'Methods 101' }), expect.any(String));
  });

  it('writes the message, then the check blocks a Must failure and asks for "Keep as is" on a warning (GA-FR-06, GA-FR-09)', async () => {
    await toStepThree();
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({
      mode: 'REQUEST_MESSAGE',
      message: {
        subject: 'Could you look at my methods?', purpose: 'Help with the methods section', request: '30 minutes to review my outline',
        benefitToPartner: 'You may enjoy seeing the study grow', expectedOutcome: 'I can finish the draft this month',
        body: 'Dear Lina,\nCould you spare 30 minutes to review my outline? Professor Kim said you might.\nBest, Sok', flagged: ['Professor', 'Kim'],
      },
      rules: [fail('GA-R-05', 'MUST', 'Not in your records: {items}. Check or remove them before you use this.')],
    }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What are you asking for?' }), '30 minutes to review my outline');
    await userEvent.click(screen.getByRole('button', { name: 'Suggest a message' }));
    const card = await screen.findByRole('region', { name: 'A message from the assistant' });
    expect(within(card).getByText('You may enjoy seeing the study grow')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Use' }));
    expect((screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement).value).toContain('Professor Kim');
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Could you look at my methods?');

    // Next runs the check with the flagged facts; a Must failure keeps the participant on step 3.
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ mode: 'CHECK', requestId: null,
      rules: [fail('GA-R-05', 'MUST', 'Not in your records: {items}. Check or remove them before you use this.')] }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(assistGetHelp).toHaveBeenLastCalledWith('token', 'en', expect.objectContaining({
      mode: 'CHECK', obstacleId: 44, helperId: 60, flagged: ['Professor', 'Kim'],
    }));
    expect(screen.getByRole('heading', { name: 'Ask for help' })).toBeInTheDocument();

    // A Should warning needs "Keep as is" before moving on.
    vi.mocked(assistGetHelp).mockResolvedValue(answer({ mode: 'CHECK', requestId: null,
      rules: [fail('GA-R-08', 'SHOULD', 'The message is very short. Add why it matters and what you are asking for.')] }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText(/The message is very short/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ask for help' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Keep as is' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'When will you follow up?' })).toBeInTheDocument();
  });

  it('suggests a follow-up date and note, checks the date before saving, and checks the request at the end (GA-FR-08, GA-FR-09)', async () => {
    await toStepThree();
    await userEvent.type(screen.getByRole('textbox', { name: 'What are you asking for?' }), '30 minutes to review my outline');
    await waitFor(() => expect((screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement).value).toContain('30 minutes'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'When will you follow up?' })).toBeInTheDocument();

    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({
      mode: 'FOLLOW_UP',
      followUp: { followUpDate: '2099-01-02', dateReason: 'Two days before the step is due', followUpNote: 'Dear Lina, just checking in.', flagged: [] },
    }));
    await userEvent.click(screen.getByRole('button', { name: 'Suggest a date' }));
    const card = await screen.findByRole('region', { name: 'When to follow up' });
    expect(within(card).getByText('Two days before the step is due')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Use' }));
    expect(screen.getByLabelText(/Follow up on/)).toHaveValue('2099-01-02');
    expect(screen.getByRole('textbox', { name: 'Note to send if there is no reply' })).toHaveValue('Dear Lina, just checking in.');

    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ mode: 'CHECK', requestId: null,
      rules: [fail('GA-R-03', 'MUST', "Choose a date on or before the dream's target date ({date}).", 'followUpDate')] }));
    await userEvent.click(screen.getByRole('button', { name: 'Save message' }));
    expect(await screen.findByRole('alert', { name: 'Check the follow-up date' })).toBeInTheDocument();
    expect(createCommunicationMessage).not.toHaveBeenCalled();

    vi.mocked(createCommunicationMessage).mockResolvedValue({ id: 300, subject: 'S', status: 'DRAFT', archived: false });
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ mode: 'CHECK', requestId: null, rules: [] }));
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({ mode: 'CHECK', requestId: null,
      rules: [fail('GA-R-10', 'MUST', 'Add at least one helper who could help.', 'helpers')] }));
    await userEvent.click(screen.getByRole('button', { name: 'Save message' }));
    expect(await screen.findByText('Done. Here is what was saved')).toBeInTheDocument();
    expect(assistGetHelp).toHaveBeenLastCalledWith('token', 'en', expect.objectContaining({
      mode: 'CHECK', obstacleId: 44, handled: [{ helperId: 60, outcome: 'MESSAGE' }],
    }));
    expect(await screen.findByText('Add at least one helper who could help.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Fix: add a helper' }));
    expect(await screen.findByRole('heading', { name: 'Who or what can help?' })).toBeInTheDocument();
  });

  it('suggests a task for a resource and opens the task form with it (GA-FR-07)', async () => {
    await toStepThree([book]);
    vi.mocked(assistGetHelp).mockResolvedValueOnce(answer({
      mode: 'REQUEST_TASK',
      task: { title: 'Read chapter 4 of Research Design', dueDate: '2099-01-05', estimatedHours: 2, dateReason: 'A week before the step',
        stepId: 7, latestDate: '2099-01-12', flagged: [] },
    }));
    await userEvent.click(screen.getByRole('button', { name: 'Suggest a task' }));
    const card = await screen.findByRole('region', { name: 'A task from the assistant' });
    expect(within(card).getByText('2 hours')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Use' }));
    expect(await screen.findByDisplayValue('Read chapter 4 of Research Design')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2099-01-05')).toBeInTheDocument();
    expect(recordGetHelpOutcome).toHaveBeenCalledWith('token', 'REQUEST_TASK', 'USED', expect.any(String));
  });
});

// The new obstacle path is covered by GetHelpDialog.test.tsx; this file keeps createObstacle mocked for the step 1 tests.
void createObstacle;
