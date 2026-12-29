import * as followUpApi from '../api/followUpApi';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as obstacleApi from '../api/obstacleApi';
import * as helperApi from '../api/helperApi';
import * as stepApi from '../api/stepApi';
import * as storyApi from '../api/storyApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as taskApi from '../api/taskApi';
import { setCurrentLanguage } from '../i18n/translate';
import { answerEmptyLists, pageOf } from '../test/apiMocks';
import { aDream, aGoal, anObstacle, aStep } from '../test/builders';
import type { Helper } from '../types/vision';
import { currentLocation, renderPage } from '../test/render';
import { ObstaclesPage } from './ObstaclesPage';
import * as recordChangeApi from '../api/recordChangeApi';
import { answerRecordChanges } from '../test/recordChanges';

vi.mock('../api/recordChangeApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/helperApi');
vi.mock('../api/stepApi');
vi.mock('../api/storyApi');
vi.mock('../api/followUpsDueApi');
vi.mock('../api/taskApi');
// V130: pickers ask for task names; here they come from the same made-up tasks.
vi.mock('../api/planNamesApi', () => ({
  listTaskLinks: async (token: string) => (await import('../api/taskApi')).listTasks(token),
  getPlanNames: async (token: string) => ({ tasks: await (await import('../api/taskApi')).listTasks(token) }),
}));
vi.mock('../api/followUpApi');
// V39: the Get help dialog has its own tests; here only that the page opens it, and for what.
vi.mock('../components/obstacles/GetHelpDialog', () => ({
  GetHelpDialog: ({ obstacle, onClose }: { obstacle?: { title: string } | null; onClose: () => void }) => (
    <div role="dialog" aria-label="Get help">
      <p>{obstacle ? `For: ${obstacle.title}` : 'For: a new obstacle'}</p>
      <button type="button" onClick={onClose}>Close get help</button>
    </div>
  ),
}));

const noTime = anObstacle({ id: 1, title: 'No time on weekdays', obstacleType: 'TIME', severity: 'HIGH', status: 'OPEN', relatedDreamId: 1, nextStep: 'FIND_HELP' });
const noBudget = anObstacle({ id: 2, title: 'No budget for the survey', obstacleType: 'MONEY', severity: 'CRITICAL', status: 'IN_PROGRESS', solution: 'Apply for a grant' });
const solvedTime = anObstacle({ id: 3, title: 'Evenings taken by meetings', obstacleType: 'TIME', severity: 'LOW', status: 'RESOLVED', rootCause: 'Said yes to every meeting' });
const coauthor = anObstacle({ id: 4, title: 'Co-author missed the deadline', obstacleType: 'PARTNER', severity: 'MEDIUM', status: 'OPEN', relatedStepId: 7 });

// V38: a helper of the Skill category, who stands for a partner.
const mentor: Helper = {
  id: 5, code: 'H-005', category: 'SKILL', kind: 'PERSON', name: 'Dr. Mentor', partnerId: 9, partnerName: 'Dr. Mentor',
  partnerArchived: false, archived: false, openObstacles: 0, toAsk: 0, asked: 0, helping: 0, done: 0,
};

const row = (title: string) => screen.getByText(title, { selector: 'td, td *' }).closest('tr') as HTMLElement;

async function chooseOption(dialog: HTMLElement, field: string, option: string) {
  await userEvent.click(within(dialog).getByRole('combobox', { name: field }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

async function openEdit(title: string) {
  await userEvent.click(within(row(title)).getByRole('button', { name: 'Obstacle actions' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
  return screen.findByRole('dialog', { name: 'Edit obstacle' });
}

async function openCreate() {
  // V80 (FR-80-01): the quick add line comes first; the full form is "Add with details".
  await userEvent.click(screen.getByRole('button', { name: 'Add with details' }));
  return screen.findByRole('dialog');
}

// V48 (FR-48-05): the longer fields wait behind a disclosure.
async function openSection(dialog: HTMLElement, name: 'More details' | 'Questions for a conflict with a person') {
  await userEvent.click(within(dialog).getByRole('button', { name: new RegExp(`^${name}`) }));
}

// V80 (FR-80-09): the status waits in More details.
async function chooseStatus(dialog: HTMLElement, option: string) {
  const toggle = within(dialog).getByText('More details').closest('button') as HTMLElement;
  if (toggle.getAttribute('aria-expanded') !== 'true') {
    await userEvent.click(toggle);
  }
  await chooseOption(dialog, 'Status', option);
}

// Long form pages: each test may take several seconds on a busy CI runner (COV-NFR-05).
describe('ObstaclesPage (CLAUDE.md data model 10)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, obstacleApi, stepApi, taskApi]);
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([noTime, noBudget, solvedTime, coauthor]);
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([mentor]));
    vi.mocked(helperApi.getHelperFitCounts).mockResolvedValue([]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, title: 'Become a researcher' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 7, title: 'Write the paper' })]);
    vi.mocked(obstacleApi.createObstacle).mockResolvedValue(noTime);
    vi.mocked(obstacleApi.updateObstacle).mockResolvedValue(noTime);
    answerRecordChanges();
    vi.mocked(obstacleApi.archiveObstacle).mockResolvedValue(undefined as never);
    vi.mocked(obstacleApi.listRelatedObstacles).mockResolvedValue([]);
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
  });
  afterEach(() => setCurrentLanguage('en'));

  it('links the helper count to the Helpers page for that obstacle and leaves 0 plain (V38.3)', async () => {
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([
      { ...noTime, helpers: [{ helperId: 1, code: 'H-001', name: 'Helper 1', kind: 'BOOK', category: 'TIME', partnerId: null, helpStatus: 'TO_ASK', note: null, archived: false }, { helperId: 2, code: 'H-002', name: 'Helper 2', kind: 'BOOK', category: 'TIME', partnerId: null, helpStatus: 'HELPING', note: null, archived: false }, { helperId: 3, code: 'H-003', name: 'Helper 3', kind: 'BOOK', category: 'TIME', partnerId: null, helpStatus: 'DONE', note: null, archived: false }] },
      noBudget,
    ]);
    renderPage(<ObstaclesPage />);
    const count = await within(await waitFor(() => row('No time on weekdays'))).findByRole('link', { name: 'Show the 3 helpers of No time on weekdays' });
    // V48 (FR-48-15): the link reads how far each helper has got.
    expect(count).toHaveTextContent(/^1 to ask · 1 helping · 1 done$/);
    expect(count).toHaveAttribute('href', '/helpers?obstacleId=1');
    const budgetHelpers = within(row('No budget for the survey')).getAllByRole('cell').find((cell) => cell.textContent === 'None yet');
    expect(budgetHelpers).toBeDefined();
    expect(within(budgetHelpers as HTMLElement).queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(count);
    await waitFor(() => expect(currentLocation()).toBe('/helpers?obstacleId=1'));
  });

  it('lists obstacles, most severe first, with who could help for each', async () => {
    renderPage(<ObstaclesPage />);
    expect(await screen.findByText('No time on weekdays', { selector: 'td, td *' })).toBeInTheDocument();
    const titles = screen.getAllByRole('row').slice(1).map((tableRow) => within(tableRow).queryAllByRole('cell')[1]?.textContent);
    expect(titles).toEqual(['No budget for the survey', 'No time on weekdays', 'Co-author missed the deadline', 'Evenings taken by meetings']);
    // V48 (FR-48-15): six columns by default; who could help and solution are chosen.
    expect(screen.queryByRole('columnheader', { name: /Who could help/ })).not.toBeInTheDocument();
    // V17 BL-FR-05: where each blocker sits.
    expect(within(row('Co-author missed the deadline')).getByText('Step: Write the paper')).toBeInTheDocument();
    expect(within(row('No time on weekdays')).getByText('Not on a step yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Who could help' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Solution' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Columns (2)' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('vms.obstacles.columns') ?? '[]')).toEqual(['suggestedPartner', 'solution']);
    expect(within(row('No budget for the survey')).getByText('Financial partner or sponsor')).toBeInTheDocument();
    expect(within(row('No time on weekdays')).getByText('Delegate / Assistant')).toBeInTheDocument();
    // V38 (D-38-6): a partner conflict gets a who could help label too.
    expect(within(row('Co-author missed the deadline')).getAllByText(/^Partner$/)).toHaveLength(2);
    expect(within(row('No budget for the survey')).getByText('Apply for a grant')).toBeInTheDocument();
  });

  it.each([
    ['Knowledge', 'Mentor / Expert / Book / Course'],
    ['Skill', 'Technical expert or trainer'],
    ['Time', 'Delegate / Assistant'],
    ['Money', 'Financial partner or sponsor'],
    ['Motivation', 'Accountability partner'],
    ['Decision', 'Advisor'],
  ])('suggests the right support for a %s gap while the obstacle is written', async (type, suggestion) => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openCreate();
    await chooseOption(dialog, 'What kind of blocker is it?', type);
    expect(within(dialog).getByText(`Suggested support: ${suggestion}`)).toBeInTheDocument();
  });

  it('suggests no partner type for a system gap', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openCreate();
    await chooseOption(dialog, 'What kind of blocker is it?', 'System');
    expect(within(dialog).queryByText(/^Suggested support:/)).not.toBeInTheDocument();
  });

  it('creates an obstacle with its severity, rank, links and the helpers it needs', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openCreate();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ }), 'Cannot read Stata output');
    await chooseOption(dialog, 'What kind of blocker is it?', 'Skill');
    await chooseOption(dialog, 'How serious is it?', 'Critical');
    await openSection(dialog, 'More details');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Order to tackle/ }), 'b');
    // V17 BL-FR-03: one step picker; the server works out the goal and dream.
    await chooseOption(dialog, 'Which step does it block?', 'Write the paper');
    // V38 (D-38-4): helpers of the obstacle's own category are offered first.
    await chooseOption(dialog, 'Add a helper', 'Dr. Mentor · Person');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add obstacle' }));

    await waitFor(() => expect(obstacleApi.createObstacle).toHaveBeenCalledWith('token', expect.objectContaining({
      title: 'Cannot read Stata output', obstacleType: 'SKILL', severity: 'CRITICAL', letterRank: 'B', relatedStepId: 7,
      relatedDreamId: undefined, relatedGoalId: undefined, status: 'OPEN',
      helpers: [{ helperId: 5, helpStatus: 'TO_ASK', note: null }],
    }), expect.any(String)));
  });

  it('shows how a past obstacle of the same type was solved', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openCreate();
    await chooseOption(dialog, 'What kind of blocker is it?', 'Time');
    await openSection(dialog, 'More details');
    expect(within(dialog).getByText(/You have resolved 1 time obstacle before/)).toBeInTheDocument();
    expect(within(dialog).getByText('Said yes to every meeting')).toBeInTheDocument();
  });

  it('resolves an obstacle with its root cause, after asking the server for related ones', async () => {
    vi.mocked(obstacleApi.listRelatedObstacles).mockResolvedValue([solvedTime]);
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openEdit('No time on weekdays');
    expect(obstacleApi.listRelatedObstacles).toHaveBeenCalledWith('token', 1);
    expect(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ })).toHaveValue('No time on weekdays');
    await chooseStatus(dialog, 'Resolved');
    expect(within(dialog).getByRole('textbox', { name: /^Real cause/ })).toBeRequired();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Real cause/ }), 'Weekends were never protected');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(obstacleApi.updateObstacle).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      status: 'RESOLVED', rootCause: 'Weekends were never protected', relatedDreamId: 1,
    })));
  });

  it('needs creative alternatives to accept an obstacle, and counts them as they are typed', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openEdit('No budget for the survey');
    await chooseStatus(dialog, 'Accepted');
    const alternatives = within(dialog).getByRole('textbox', { name: /^Other ways forward/ });
    expect(alternatives).toBeRequired();
    await userEvent.type(alternatives, 'Smaller sample{Enter}Online survey');
    expect(within(dialog).getByText(/2 of 3 so far/)).toBeInTheDocument();
  });

  it('offers the conflict worksheet for a partner obstacle, and turns kept criticism into a task', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('Co-author missed the deadline', { selector: 'td, td *' });
    const dialog = await openEdit('Co-author missed the deadline');
    await openSection(dialog, 'Questions for a conflict with a person');
    expect(within(dialog).getByText('Conflict worksheet')).toBeInTheDocument();
    expect(within(dialog).getByText('0 of 4 answered.')).toBeInTheDocument();

    for (const question of [/attacking character/, /specific incident/, /threats, ultimatums/]) {
      await userEvent.click(within(within(dialog).getByRole('group', { name: question })).getByRole('button', { name: 'Yes' }));
    }
    await userEvent.click(within(within(dialog).getByRole('group', { name: /works for both sides/ })).getByRole('button', { name: 'No' }));
    expect(within(dialog).getByText('All four answered — Resolved is unblocked.')).toBeInTheDocument();
    await userEvent.click(within(within(dialog).getByRole('group', { name: /actually agree/ })).getByRole('button', { name: 'Unsure' }));

    const turnIntoTask = within(dialog).getByRole('button', { name: 'Turn this into a task' });
    expect(turnIntoTask).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Substance/ }), 'Share drafts a week earlier');
    await userEvent.click(turnIntoTask);
    expect(currentLocation()).toBe('/tasks?create=task&title=Share+drafts+a+week+earlier&parent=7');
  });

  it('saves the worksheet answers with the obstacle', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('Co-author missed the deadline', { selector: 'td, td *' });
    const dialog = await openEdit('Co-author missed the deadline');
    await openSection(dialog, 'Questions for a conflict with a person');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^What happened/ }), 'Draft came two weeks late');
    await userEvent.click(within(within(dialog).getByRole('group', { name: /attacking character/ })).getByRole('button', { name: 'Yes' }));
    await userEvent.click(within(within(dialog).getByRole('group', { name: /actually agree/ })).getByRole('button', { name: 'No' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(obstacleApi.updateObstacle).toHaveBeenCalledWith('token', 4, expect.objectContaining({
      conflictIncident: 'Draft came two weeks late', conflictNoCharacterAttacks: true, conflictStayedOnIncident: undefined, conflictExpectationAgreed: 'NO',
    })));
  });

  it('releases an expectation once, then shows it was released', async () => {
    vi.mocked(obstacleApi.releaseExpectation).mockResolvedValue({ ...coauthor, expectationReleasedAt: '2026-11-07T10:00:00Z' });
    renderPage(<ObstaclesPage />);
    await screen.findByText('Co-author missed the deadline', { selector: 'td, td *' });
    const dialog = await openEdit('Co-author missed the deadline');
    await openSection(dialog, 'Questions for a conflict with a person');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Release this expectation' }));
    expect(obstacleApi.releaseExpectation).toHaveBeenCalledWith('token', 4);
    expect(await within(dialog).findByText(/Expectation released/)).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Release this expectation' })).not.toBeInTheDocument();
  });

  it('shows why releasing an expectation failed', async () => {
    vi.mocked(obstacleApi.releaseExpectation).mockRejectedValue(new Error('Obstacle is archived'));
    renderPage(<ObstaclesPage />);
    await screen.findByText('Co-author missed the deadline', { selector: 'td, td *' });
    const dialog = await openEdit('Co-author missed the deadline');
    await openSection(dialog, 'Questions for a conflict with a person');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Release this expectation' }));
    expect(await screen.findByText('Obstacle is archived')).toBeInTheDocument();
  });

  it('moves an obstacle on the board by sending only its new status (V103)', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('No time on weekdays').closest('article') as HTMLElement;
    expect(within(card).getByText('Time · Who could help: Delegate / Assistant')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'In progress' }));
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token',
      [expect.objectContaining({ kind: 'OBSTACLE', id: 1, field: 'STATUS', to: 'IN_PROGRESS' })], undefined));
  });

  it('shows why a board move failed', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockRejectedValue(new Error('Root cause is required to resolve'));
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('No time on weekdays').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Resolved' }));
    const ask = await screen.findByRole('dialog', { name: 'Root cause' });
    await userEvent.type(within(ask).getByRole('textbox', { name: 'What was the root cause?' }), 'No plan');
    await userEvent.click(within(ask).getByRole('button', { name: 'Mark resolved' }));
    expect(await screen.findByText('Root cause is required to resolve')).toBeInTheDocument();
  });

  it('archives an obstacle with a way to undo', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(obstacleApi.archiveObstacle).toHaveBeenCalledWith('token', 1));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('filters by type from the address, by the summary chips, and by search', async () => {
    const { unmount } = renderPage(<ObstaclesPage />, { route: '/obstacles?type=MONEY' });
    expect(await screen.findByText('No budget for the survey', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.queryByText('No time on weekdays', { selector: 'td, td *' })).not.toBeInTheDocument();
    unmount();

    renderPage(<ObstaclesPage />, { route: '/obstacles' });
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: /1 critical/ }));
    expect(screen.queryByText('No time on weekdays', { selector: 'td, td *' })).not.toBeInTheDocument();
    expect(currentLocation()).toBe('/obstacles?severity=CRITICAL');
    await userEvent.click(screen.getByRole('button', { name: /1 critical/ }));

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search obstacles' }), 'grant');
    expect(screen.getByText('No budget for the survey', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.queryByText('No time on weekdays', { selector: 'td, td *' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByRole('searchbox', { name: 'Search obstacles' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search obstacles' }), 'zzz');
    expect(screen.getByText('No obstacles match these filters.')).toBeInTheDocument();
  });

  it('cancels an edit and starts the next obstacle blank', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const editDialog = await openEdit('No budget for the survey');
    await userEvent.click(within(editDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit obstacle' })).not.toBeInTheDocument());
    const dialog = await openCreate();
    expect(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ })).toHaveValue('');
    expect(within(dialog).getByRole('combobox', { name: 'What kind of blocker is it?' })).toHaveTextContent('Knowledge');
    expect(within(dialog).getByRole('combobox', { name: 'How serious is it?' })).toHaveTextContent('Medium');
  });

  it('archives several obstacles at once, and restores an archived one', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select No time on weekdays' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select No budget for the survey' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(obstacleApi.archiveObstacle).toHaveBeenCalledTimes(2));

    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([{ ...noTime, archived: true }]);
    vi.mocked(obstacleApi.restoreObstacle).mockResolvedValue(undefined);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await waitFor(() => expect(obstacleApi.listObstacles).toHaveBeenLastCalledWith('token', true));
    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    await waitFor(() => expect(obstacleApi.restoreObstacle).toHaveBeenCalledWith('token', 1));
  });

  it('opens an obstacle with its links and checkup answers when editing', async () => {
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([{
      ...coauthor, relatedDreamId: 1, letterRank: 'C',
      helpers: [{ helperId: 5, code: 'H-005', name: 'Dr. Mentor', kind: 'PERSON', category: 'SKILL', partnerId: 9, helpStatus: 'ASKED', note: 'Emailed', archived: false }], conflictNoCharacterAttacks: true, conflictStayedOnIncident: false,
      conflictExpectationAgreed: 'YES', expectationReleasedAt: '2026-11-01T10:00:00Z', criticismSubstance: 'Agree dates in writing',
    }]);
    renderPage(<ObstaclesPage />);
    await screen.findByText('Co-author missed the deadline', { selector: 'td, td *' });
    const dialog = await openEdit('Co-author missed the deadline');
    expect(within(dialog).getByRole('combobox', { name: 'Which step does it block?' })).toHaveTextContent('Write the paper');
    expect(within(dialog).getByRole('combobox', { name: 'Help status for Dr. Mentor' })).toHaveTextContent('Asked');
    expect(within(dialog).getByRole('textbox', { name: 'Note' })).toHaveValue('Emailed');
    expect(within(dialog).getByRole('textbox', { name: /^Order to tackle/ })).toHaveValue('C');
    expect(within(dialog).getByText('2 of 4 answered.')).toBeInTheDocument();
    expect(within(dialog).getByText(/Expectation released/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Turn this into a task' })).toBeEnabled();
  });

  it('lists the blockers that are not on a step yet and moves one to a step (V17 BL-FR-05)', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    // The resolved one and the one on a step are not counted.
    expect(screen.getByText(/2 blockers are not on a step yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show them' }));
    expect(currentLocation()).toContain('placement=unplaced');
    expect(screen.queryByText('Co-author missed the deadline', { selector: 'td, td *' })).not.toBeInTheDocument();
    expect(screen.queryByText('Evenings taken by meetings', { selector: 'td, td *' })).not.toBeInTheDocument();

    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to a step' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit obstacle' });
    expect(within(dialog).getByText(/Now on: Become a researcher/)).toBeInTheDocument();
    await chooseOption(dialog, 'Which step does it block?', 'Write the paper');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Save/ }));

    await waitFor(() => expect(obstacleApi.updateObstacle).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      relatedStepId: 7, relatedDreamId: undefined, relatedGoalId: undefined,
    })));
  });

  it('keeps an older dream-level blocker where it is when other fields change (V17 BL-FR-06)', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openEdit('No time on weekdays');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ }), '!');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Save/ }));

    await waitFor(() => expect(obstacleApi.updateObstacle).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      relatedDreamId: 1, relatedStepId: undefined, relatedTaskId: undefined,
    })));
  });

  it('offers a dream for a partner conflict only while it is off the steps (V17 BL-FR-04)', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    const dialog = await openCreate();
    expect(within(dialog).queryByRole('combobox', { name: 'Dream (for a partner conflict)' })).not.toBeInTheDocument();
    await chooseOption(dialog, 'What kind of blocker is it?', 'Partner');
    expect(within(dialog).getByRole('combobox', { name: 'Dream (for a partner conflict)' })).toBeInTheDocument();
    await chooseOption(dialog, 'Which step does it block?', 'Write the paper');
    expect(within(dialog).queryByRole('combobox', { name: 'Dream (for a partner conflict)' })).not.toBeInTheDocument();
  });

  it('opens a new obstacle from a link, then cleans the address', async () => {
    renderPage(<ObstaclesPage />, { route: '/obstacles?create=obstacle' });
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(currentLocation()).toBe('/obstacles');
  });

  it('says when there are no obstacles yet', async () => {
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([]);
    renderPage(<ObstaclesPage />);
    // V48 (FR-48-17): an empty list says what to do next.
    expect(await screen.findByText('Nothing in your way right now. When something blocks a step, use Get help.')).toBeInTheDocument();
  });

  it('shows the page in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    renderPage(<ObstaclesPage />);
    expect(await screen.findByText('No time on weekdays', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'បន្ថែមព័ត៌មានលម្អិត' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: /ប្រភេទ/ })).toBeInTheDocument();
  });

  it('adds a next action to the obstacle itself, starting from its solution (V42, D-42-5)', async () => {
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({} as never);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, title: 'Publish the study' })]);
    renderPage(<ObstaclesPage />);
    await screen.findByText('No budget for the survey');
    await userEvent.click(within(row('No budget for the survey')).getByRole('button', { name: 'Obstacle actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Add next action as a task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Next action for No budget for the survey' });
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Apply for a grant');
    await chooseOption(dialog, 'On step', 'Write the paper');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Add/ }));
    expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'OBSTACLE', sourceId: 2, kind: 'TASK', title: 'Apply for a grant', priority: 'CRITICAL', stepId: 7,
    }));
  });

  it('suggests by type, adds a task with steps, flags obstacles with no next action and filters them (V44)', async () => {
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({ id: 5, recordId: 9, kind: 'TASK' } as never);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, title: 'Publish the study' })]);
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays');
    // FR-33: open obstacles with nothing acting on them say so.
    expect(within(row('No time on weekdays')).getByText('No next action')).toBeInTheDocument();
    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Add next action as a task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Next action for No time on weekdays' });
    // FR-12: a Time obstacle suggests blocking time for its goal.
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Block 30 minutes in your calendar for No time on weekdays');
    await chooseOption(dialog, 'On step', 'Write the paper');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Task with steps' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Step 1' }), 'Pick two evenings');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Step 2' }), 'Put them in the calendar');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Add task/ }));
    expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'OBSTACLE', sourceId: 1, checklist: ['Pick two evenings', 'Put them in the calendar'],
    }));
    expect(await screen.findByText('Task created from No time on weekdays.')).toBeInTheDocument();
  });

  it('shows the obstacle\'s next action and offers no second one while it is open (V42, D-42-3)', async () => {
    const action = { kind: 'TASK' as const, id: 31, title: 'Call the grants office', status: 'IN_PROGRESS' as const, progressPercent: 20,
      archived: false, stepId: 7, goalId: 1, dreamId: 1 };
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([{ ...noTime, action }]);
    renderPage(<ObstaclesPage />);
    expect(await screen.findByRole('link', { name: 'Call the grants office' })).toBeInTheDocument();
    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
    expect(screen.queryByRole('menuitem', { name: 'Add next action as a task' })).not.toBeInTheDocument();
  });

  it('opens Get help empty from the header, and on an open obstacle from its actions (V39, D-39-2)', async () => {
    renderPage(<ObstaclesPage />);
    await screen.findByText('No time on weekdays', { selector: 'td, td *' });
    // The journey header's Get help comes first on the page.
    await userEvent.click(screen.getAllByRole('button', { name: 'Get help' })[0]);
    expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('For: a new obstacle')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close get help' }));

    // V80 (FR-80-03): an open obstacle with no helper shows Find help on its row.
    await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Find help for No time on weekdays' }));
    expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('For: No time on weekdays')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close get help' }));

    // A resolved obstacle needs no help.
    expect(within(row('Evenings taken by meetings')).queryByRole('button', { name: /Find help/ })).not.toBeInTheDocument();
  });

  describe('getting unstuck (V48)', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('opens an obstacle in the drawer from its title, with Get help for an open one (FR-48-04)', async () => {
      vi.mocked(obstacleApi.getObstacle).mockResolvedValue(noTime);
      vi.mocked(storyApi.getStory).mockResolvedValue({ kind: 'obstacle', id: 1, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [] });
      renderPage(<ObstaclesPage />, { route: '/obstacles', path: '/obstacles' });
      await userEvent.click(await screen.findByRole('button', { name: 'No time on weekdays' }));
      const drawer = await screen.findByRole('dialog', { name: 'No time on weekdays' });
      expect(within(drawer).getByText('No one is lined up to help yet. Use Get help.')).toBeInTheDocument();
      await userEvent.click(within(drawer).getByRole('button', { name: 'Get help' }));
      expect(within(await screen.findByRole('dialog', { name: 'Get help' })).getByText('For: No time on weekdays')).toBeInTheDocument();
    });

    it('edits an obstacle from the drawer in the page form', async () => {
      vi.mocked(obstacleApi.getObstacle).mockResolvedValue(noBudget);
      vi.mocked(storyApi.getStory).mockResolvedValue({ kind: 'obstacle', id: 2, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [] });
      renderPage(<ObstaclesPage />, { route: '/obstacles?open=2&openKind=obstacle', path: '/obstacles' });
      const drawer = await screen.findByRole('dialog', { name: 'No budget for the survey' });
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      await userEvent.click(within(drawer).getByRole('button', { name: 'Edit' }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit obstacle' });
      expect(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ })).toHaveValue('No budget for the survey');
    });

    it('opens Get help from another page\'s link, and an obstacle to edit from ?edit (FR-48-01)', async () => {
      const { unmount } = renderPage(<ObstaclesPage />, { route: '/obstacles?getHelp=new', path: '/obstacles' });
      expect(within(await screen.findByRole('dialog', { name: 'Get help' })).getByText('For: a new obstacle')).toBeInTheDocument();
      expect(currentLocation()).toBe('/obstacles');
      unmount();

      renderPage(<ObstaclesPage />, { route: '/obstacles?getHelp=1', path: '/obstacles' });
      expect(within(await screen.findByRole('dialog', { name: 'Get help' })).getByText('For: No time on weekdays')).toBeInTheDocument();
    });

    it('shows Get help and the follow-ups due beside the title, with no intro strip (V78 FR-78-05)', async () => {
      vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([{ type: 'MESSAGE', recordId: 3 }]);
      renderPage(<ObstaclesPage />);
      expect(await screen.findByRole('link', { name: 'Follow-ups due (1)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Get help' })).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Getting unstuck' })).not.toBeInTheDocument();
    });

    it('shows each obstacle as a card on a phone (FR-48-18)', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: true, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
        addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      vi.mocked(obstacleApi.listObstacles).mockResolvedValue([
        { ...noTime, helpers: [{ helperId: 1, code: 'H-001', name: 'Helper 1', kind: 'BOOK', category: 'TIME', partnerId: null, helpStatus: 'ASKED', note: null, archived: false }] },
        noBudget,
      ]);
      renderPage(<ObstaclesPage />);
      expect(await screen.findByRole('button', { name: 'No time on weekdays' })).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      // V86 (FR-86-06): kind and severity on one line, the helpers on the next.
      expect(screen.getByText('1 asked')).toBeInTheDocument();
      expect(screen.getByText('No one is lined up to help yet.')).toBeInTheDocument();
    });
  });

  describe('easy to use (V70)', () => {
    async function addNoBudget(dialog: HTMLElement) {
      await userEvent.type(within(dialog).getByRole('textbox', { name: /^What is blocking you\?/ }), 'No budget for the survey');
      await chooseOption(dialog, 'Which step does it block?', 'Write the paper');
    }

    it('has one primary add in the header and no "Add without help" (FR-70-03)', async () => {
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      expect(screen.getAllByRole('button', { name: 'Add with details' })).toHaveLength(1);
      expect(screen.queryByRole('button', { name: 'Add without help' })).not.toBeInTheDocument();
    });

    it('offers to find who can help after adding, and opens Get help for the new obstacle (FR-70-04)', async () => {
      vi.mocked(obstacleApi.createObstacle).mockResolvedValue(noBudget);
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      const dialog = await openCreate();
      await addNoBudget(dialog);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Add obstacle' }));
      expect(await screen.findByText('Added "No budget for the survey". Who or what could help with it?')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Find who can help' }));
      expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('For: No budget for the survey')).toBeInTheDocument();
      // The offer is used once.
      expect(screen.queryByRole('button', { name: 'Find who can help' })).not.toBeInTheDocument();
    });

    it('does not offer help after "Save & add another", and Not now dismisses the offer (FR-70-04)', async () => {
      vi.mocked(obstacleApi.createObstacle).mockResolvedValue(noBudget);
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      let dialog = await openCreate();
      await addNoBudget(dialog);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save & add another' }));
      await waitFor(() => expect(obstacleApi.createObstacle).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('button', { name: 'Find who can help' })).not.toBeInTheDocument();

      dialog = screen.getByRole('dialog');
      await addNoBudget(dialog);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Add obstacle' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Not now' }));
      expect(screen.queryByRole('button', { name: 'Find who can help' })).not.toBeInTheDocument();
    });

    it('points an open obstacle with no helpers to the helpers that fit it (FR-70-10, V133)', async () => {
      vi.mocked(helperApi.getHelperFitCounts).mockResolvedValue([{ obstacleId: noTime.id, fits: 1 }, { obstacleId: solvedTime.id, fits: 1 }]);
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      // A resolved obstacle of the same kind is not offered helpers.
      expect(within(row('Evenings taken by meetings')).queryByRole('button', { name: '1 helper fits' })).not.toBeInTheDocument();
      // The server counts none for No budget, so it has none to offer.
      expect(within(row('No budget for the survey')).queryByRole('button', { name: /helpers? fits?/ })).not.toBeInTheDocument();
      await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: '1 helper fits' }));
      expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('For: No time on weekdays')).toBeInTheDocument();
    });
  });
  describe('getting unstuck made easy (V80)', () => {
    it('adds an obstacle in one line, says what it guessed, and offers Find help or Change (FR-80-01, FR-80-06)', async () => {
      const taxes = anObstacle({ id: 9, title: 'No tax know-how', obstacleType: 'KNOWLEDGE', severity: 'MEDIUM', status: 'OPEN', relatedStepId: 7 });
      vi.mocked(obstacleApi.createObstacle).mockResolvedValue(taxes);
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      const form = screen.getByRole('form', { name: 'Add an obstacle' });
      await userEvent.click(within(form).getByRole('combobox', { name: 'Which step does it block?' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Write the paper' }));
      await userEvent.type(within(form).getByRole('textbox', { name: 'What is blocking you?' }), 'No tax know-how{Enter}');
      expect(obstacleApi.createObstacle).toHaveBeenCalledWith('token', { title: 'No tax know-how', relatedStepId: 7 }, expect.any(String));
      expect(await screen.findByText('Added. Looks like a knowledge blocker, medium.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Find help' }));
      expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('For: No tax know-how')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Close get help' }));
      expect(screen.queryByText('Added. Looks like a knowledge blocker, medium.')).not.toBeInTheDocument();

      await userEvent.type(within(form).getByRole('textbox', { name: 'What is blocking you?' }), 'No tax know-how{Enter}');
      await userEvent.click(await screen.findByRole('button', { name: 'Change' }));
      expect(await screen.findByRole('dialog', { name: 'Edit obstacle' })).toBeInTheDocument();
    });

    it('shows why a quick add failed', async () => {
      vi.mocked(obstacleApi.createObstacle).mockRejectedValue(new Error('Choose a step.'));
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      const form = screen.getByRole('form', { name: 'Add an obstacle' });
      await userEvent.click(within(form).getByRole('combobox', { name: 'Which step does it block?' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Write the paper' }));
      await userEvent.type(within(form).getByRole('textbox', { name: 'What is blocking you?' }), 'No money{Enter}');
      expect(await screen.findByText('Choose a step.')).toBeInTheDocument();
      expect(within(form).getByRole('textbox', { name: 'What is blocking you?' })).toHaveValue('No money');
    });

    it('closes an obstacle from its next step and says so (FR-80-20)', async () => {
      const ready = { ...noTime, nextStep: 'CLOSE' as const };
      vi.mocked(obstacleApi.listObstacles).mockResolvedValue([ready, solvedTime]);
      vi.mocked(obstacleApi.updateObstacle).mockResolvedValue({ ...ready, status: 'RESOLVED', nextStep: null });
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Close No time on weekdays' }));
      const dialog = await screen.findByRole('dialog', { name: 'Close: No time on weekdays' });
      await userEvent.type(within(dialog).getByRole('textbox', { name: /What was the real cause\?/ }), 'Weekends were never protected');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Mark solved' }));
      expect(await screen.findByText('Marked solved.')).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'Close: No time on weekdays' })).not.toBeInTheDocument();
    });

    it('asks the person on the row, then follows up with them when it is due (FR-80-15 to FR-80-18, AC-80-03, AC-80-04)', async () => {
      const dara = { helperId: 8, code: 'H-008', name: 'Dara', kind: 'PERSON' as const, category: 'TIME' as const, partnerId: 3,
        helpStatus: 'TO_ASK' as const, note: null, archived: false };
      const toAsk = { ...noTime, helpers: [dara], nextStep: 'ASK' as const, nextStepHelperId: 8 };
      vi.mocked(obstacleApi.listObstacles).mockResolvedValue([toAsk]);
      vi.mocked(obstacleApi.askForHelp).mockResolvedValue({ obstacle: { ...toAsk, nextStep: 'WAITING' }, message: {} as never });
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      const askButton = within(row('No time on weekdays')).getByRole('button', { name: 'Ask for help with No time on weekdays' });
      expect(askButton).toHaveTextContent('Ask Dara');
      await userEvent.click(askButton);
      const dialog = await screen.findByRole('dialog', { name: 'Ask for help' });
      expect(within(dialog).getByRole('button', { name: 'Dara' })).toHaveAttribute('aria-pressed', 'true');
      vi.mocked(obstacleApi.listObstacles).mockResolvedValue([{ ...toAsk, helpers: [{ ...dara, helpStatus: 'ASKED' }], nextStep: 'FOLLOW_UP' }]);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Mark as sent' }));
      expect(await screen.findByText('Saved as sent. You will be reminded to follow up.')).toBeInTheDocument();
      expect(obstacleApi.askForHelp).toHaveBeenCalledWith('token', 1, expect.objectContaining({ helperId: 8, markSent: true }));

      const followUp = await within(row('No time on weekdays')).findByRole('button', { name: 'Follow up on No time on weekdays' });
      expect(followUp).toHaveTextContent('Follow up with Dara');
      await userEvent.click(followUp);
      expect(await screen.findByRole('dialog', { name: 'Follow up with Dara' })).toBeInTheDocument();
    });

    it('opens Ask for help and Close from the row menu of an open obstacle', async () => {
      renderPage(<ObstaclesPage />);
      await screen.findByText('No time on weekdays', { selector: 'td, td *' });
      await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Ask for help' }));
      expect(await screen.findByRole('dialog', { name: 'Ask for help' })).toBeInTheDocument();
      await userEvent.click(within(screen.getByRole('dialog', { name: 'Ask for help' })).getByRole('button', { name: 'Cancel' }));

      await userEvent.click(within(row('No time on weekdays')).getByRole('button', { name: 'Obstacle actions' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Close' }));
      const dialog = await screen.findByRole('dialog', { name: 'Close: No time on weekdays' });
      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByRole('dialog', { name: 'Close: No time on weekdays' })).not.toBeInTheDocument();
    });
  });
});
