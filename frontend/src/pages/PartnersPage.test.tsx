import * as followUpApi from '../api/followUpApi';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as helperApi from '../api/helperApi';
import * as partnerApi from '../api/partnerApi';
import * as storyApi from '../api/storyApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists, emptyPage, pageOf } from '../test/apiMocks';
import { aDream, aGoal, aPartner, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { PartnersPage } from './PartnersPage';
import * as recordChangeApi from '../api/recordChangeApi';
import { answerRecordChanges } from '../test/recordChanges';

vi.mock('../api/recordChangeApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/partnerApi');
vi.mock('../api/helperApi');
vi.mock('../api/storyApi');
vi.mock('../api/followUpsDueApi');

// V48: the page shows the journey header, which counts follow-ups due.
beforeEach(() => vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]));
vi.mock('../api/followUpApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
// V130: pickers ask for task names; here they come from the same made-up tasks.
vi.mock('../api/planNamesApi', () => ({
  listTaskLinks: async (token: string) => (await import('../api/taskApi')).listTasks(token),
  getPlanNames: async (token: string) => ({ tasks: await (await import('../api/taskApi')).listTasks(token) }),
}));
vi.mock('../api/visionAreaApi');

const mentor = aPartner({ id: 1, code: 'P-001', name: 'Dr. Mentor', role: 'Research lead', organization: 'NIPH', supportType: 'MENTOR', status: 'TO_CONTACT', relatedDreamId: 1 });
const funder = aPartner({ id: 2, code: 'P-002', name: 'Health Fund', supportType: 'FINANCIAL', status: 'CONTACTED' });
const coder = aPartner({ id: 3, code: 'P-003', name: 'Sok Dara', supportType: 'TECHNICAL', status: 'ACTIVE', vettedAt: '2026-10-01' });

const row = (name: string) => screen.getByText(name, { selector: 'td, td *' }).closest('tr') as HTMLElement;

async function chooseOption(dialog: HTMLElement, field: string, option: string) {
  await userEvent.click(within(dialog).getByRole('combobox', { name: field }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

// Long form pages: each test may take several seconds on a busy CI runner (COV-NFR-05).
describe('PartnersPage (CLAUDE.md page 8)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([mentor, funder, coder]));
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, title: 'Become a researcher' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 4, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 7, title: 'Search literature' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 9, title: 'Search PubMed' })]);
    vi.mocked(partnerApi.createPartner).mockResolvedValue(mentor);
    vi.mocked(partnerApi.updatePartner).mockResolvedValue(mentor);
    answerRecordChanges();
    vi.mocked(partnerApi.archivePartner).mockResolvedValue(undefined as never);
    vi.mocked(helperApi.listHelpers).mockResolvedValue(emptyPage());
  });

  it('adds a task to contact a partner on the step it is linked to, and shows it as the next action (V38.10)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 4, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 7, goalId: 4, title: 'Search literature' })]);
    const linked = { ...mentor, relatedStepId: 7 };
    const acted = { ...linked, action: { kind: 'TASK' as const, id: 90, title: 'Contact Dr. Mentor', status: 'IN_PROGRESS' as const,
      progressPercent: 40, archived: false, stepId: 7, goalId: 4, dreamId: 1 } };
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([linked, funder]));
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({ id: 300, recordId: 90, kind: 'TASK' } as never);
    vi.mocked(followUpApi.undoFollowUp).mockResolvedValue(undefined);
    renderPage(<PartnersPage />);
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(within(row('Dr. Mentor')).getByRole('button', { name: 'Person actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Add task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Take action with Dr. Mentor' });
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Contact Dr. Mentor');
    expect(within(dialog).getByRole('combobox', { name: 'On step' })).toHaveTextContent('Search literature');
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([acted, funder]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'PARTNER', sourceId: 1, kind: 'TASK', stepId: 7,
    })));
    expect(await within(row('Dr. Mentor')).findByText(/Task:/)).toHaveTextContent('Task: Contact Dr. Mentor · In progress · 40%');
    // V44 (FR-08): the flag offers Undo.
    expect(await screen.findByText('Task created from Dr. Mentor.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(followUpApi.undoFollowUp).toHaveBeenCalledWith('token', 300));

    // One live action at a time.
    await userEvent.click(within(row('Dr. Mentor')).getByRole('button', { name: 'Person actions' }));
    expect(screen.queryByRole('menuitem', { name: 'Add task' })).not.toBeInTheDocument();
  });

  it('lists partners with their support type and one stage column, and counts them by status (FR-70-12)', async () => {
    renderPage(<PartnersPage />);
    expect(await screen.findByText('Dr. Mentor', { selector: 'td, td *' })).toBeInTheDocument();
    expect(within(row('Dr. Mentor')).getByText('Mentor')).toBeInTheDocument();
    expect(within(row('Dr. Mentor')).getByText('Identified')).toBeInTheDocument();
    expect(within(row('Dr. Mentor')).queryByText('To contact')).not.toBeInTheDocument();
    expect(within(row('Health Fund')).getByText('Financial')).toBeInTheDocument();
    expect(partnerApi.listPartners).toHaveBeenCalledWith('token', 0, 10, false, 'id,desc', '', { supportType: '', status: '', dreamId: '' });
    expect(screen.getByRole('button', { name: 'Identified 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agreed 1' })).toBeInTheDocument();
  });

  it('adds a partner linked to a dream, goal, step and task, with support type and contact status', async () => {
    renderPage(<PartnersPage />);
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Prof. Chan');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Email/ }), 'chan@example.com');
    await chooseOption(dialog, 'Support type', 'Expert');
    await chooseOption(dialog, 'Stage', 'Contacted');
    // V48 (FR-48-07): seven fields first; the rest wait behind More about them.
    expect(within(dialog).getByRole('button', { name: /^More about them/ })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(within(dialog).getByRole('button', { name: /^More about them/ }));
    await chooseOption(dialog, 'Offer type', 'Recognition');
    await chooseOption(dialog, 'Vision Area', 'Career');
    await chooseOption(dialog, 'Dream', 'Become a researcher');
    await chooseOption(dialog, 'Goal', 'Prepare one concept note');
    await chooseOption(dialog, 'Step', 'Search literature');
    await chooseOption(dialog, 'Task', 'Search PubMed');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Add person' }).at(-1)!);

    await waitFor(() => expect(partnerApi.createPartner).toHaveBeenCalledWith('token', expect.objectContaining({
      name: 'Prof. Chan', email: 'chan@example.com', phone: undefined, supportType: 'EXPERT', status: 'CONTACTED', offerType: 'RECOGNITION',
      relatedVisionAreaId: 1, relatedDreamId: 1, relatedGoalId: 4, relatedStepId: 7, relatedTaskId: 9,
    }), expect.any(String)));
  });

  it('says what each person helps with: the first open obstacle, its state, then how many more (V109 FR-109-18)', async () => {
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([{ ...mentor, openObstacles: [
      { obstacleId: 10, title: 'No access to the survey data', helpStatus: 'ASKED', askedOn: '2026-12-14' },
      { obstacleId: 11, title: 'No time', helpStatus: 'HELPING' },
      { obstacleId: 12, title: 'No money', helpStatus: 'DONE' },
    ] }, funder]));
    renderPage(<PartnersPage />);
    await screen.findByText(mentor.name, { selector: 'td, td *' });
    expect(within(row(mentor.name)).getByRole('button', { name: 'No access to the survey data' })).toBeInTheDocument();
    expect(row(mentor.name)).toHaveTextContent('No access to the survey data · Asked on 14 Dec 2026 +2 more');
    expect(within(row(funder.name)).getByText('Not linked to an obstacle yet')).toBeInTheDocument();
  });

  it('is a section of Who can help without its own title or add (V80 FR-80-11), and takes a name from the link', async () => {
    renderPage(<PartnersPage embedded />, { route: '/partners?create=partner&name=Lina&status=TO_CONTACT' });
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: /^Name/ })).toHaveValue('Lina');
    expect(currentLocation()).toBe('/partners');
    expect(screen.queryByRole('heading', { level: 1, name: 'Partners' })).not.toBeInTheDocument();
    // The form's own submit button is the only "Add partner".
    expect(screen.queryAllByRole('button', { name: 'Add person' }).filter((button) => !dialog.contains(button))).toHaveLength(0);
  });

  it('opens a new partner already linked to a dream and goal from a link, then cleans the address', async () => {
    renderPage(<PartnersPage />, { route: '/partners?create=partner&relatedDreamId=1&relatedGoalId=4' });
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(within(dialog).getByRole('combobox', { name: 'Dream' })).toHaveTextContent('Become a researcher'));
    expect(within(dialog).getByRole('combobox', { name: 'Goal' })).toHaveTextContent('Prepare one concept note');
    expect(currentLocation()).toBe('/partners');
  });

  it('asks about integrity before a financial or technical partner first becomes Active, and needs a reason if anything is flagged', async () => {
    renderPage(<PartnersPage />);
    await screen.findByText('Health Fund', { selector: 'td, td *' });
    await userEvent.click(within(row('Health Fund')).getByRole('button', { name: 'Person actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit person' });
    expect(within(dialog).queryByText('Before you move this person to Active…')).not.toBeInTheDocument();
    await chooseOption(dialog, 'Stage', 'Agreed · Active now');
    expect(within(dialog).getByText('Before you move this person to Active…')).toBeInTheDocument();

    const honesty = within(dialog).getByRole('group', { name: /honesty or trustworthiness/ });
    await userEvent.click(within(honesty).getByRole('button', { name: 'Flag it' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/Record why you are proceeding anyway/)).toBeInTheDocument();
    expect(recordChangeApi.applyRecordChanges).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByRole('textbox', { name: /Why proceed anyway/ }), 'Known through my supervisor');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(partnerApi.updatePartner).toHaveBeenCalledWith('token', 2, expect.objectContaining({
      status: 'ACTIVE', flagDishonesty: true, riskOverrideNote: 'Known through my supervisor',
    })));
  });

  it('does not ask again for a partner who was already vetted', async () => {
    renderPage(<PartnersPage />);
    await screen.findByText('Sok Dara', { selector: 'td, td *' });
    await userEvent.click(within(row('Sok Dara')).getByRole('button', { name: 'Person actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit person' });
    expect(within(dialog).getByRole('combobox', { name: 'Stage' })).toHaveTextContent('Agreed · Active now');
    expect(within(dialog).queryByText('Before you move this person to Active…')).not.toBeInTheDocument();
  });

  it('moves a partner on the board, and opens the integrity check instead for an unvetted funder', async () => {
    renderPage(<PartnersPage />);
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));

    const mentorCard = screen.getByText('Dr. Mentor').closest('article') as HTMLElement;
    // BRD 41: the code is its own element (RecordCode), so match the whole line.
    expect(within(mentorCard).getByText((_, element) => element?.tagName === 'P' && element.textContent === 'P-001 · Research lead · NIPH')).toBeInTheDocument();
    await userEvent.click(within(mentorCard).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Contacted' }));
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token',
      [expect.objectContaining({ kind: 'PARTNER', id: 1, field: 'STATUS', to: 'CONTACTED' })], undefined));

    vi.mocked(recordChangeApi.applyRecordChanges).mockClear();
    const funderCard = screen.getByText('Health Fund').closest('article') as HTMLElement;
    // V109 (FR-109-25): the board has the five stages.
    await userEvent.click(within(funderCard).getByRole('combobox', { name: 'Move to status' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent))
      .toEqual(['Identified', 'Contacted', 'In talks', 'Agreed', 'Declined']);
    await userEvent.click(screen.getByRole('option', { name: 'Agreed' }));
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token',
      [expect.objectContaining({ id: 2, field: 'STATUS', to: 'AGREED' })], undefined));
    expect(partnerApi.updatePartner).not.toHaveBeenCalled();
  });

  it('shows why a board move failed', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockRejectedValue(new Error('Partner was changed elsewhere'));
    renderPage(<PartnersPage />);
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Dr. Mentor').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'In talks' }));
    expect(await screen.findByText('Partner was changed elsewhere')).toBeInTheDocument();
  });

  it('archives a partner and opens its details', async () => {
    renderPage(<PartnersPage />);
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(within(row('Dr. Mentor')).getByRole('button', { name: 'Person actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(partnerApi.archivePartner).toHaveBeenCalledWith('token', 1));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeInTheDocument();

    await userEvent.click(within(row('Dr. Mentor')).getByRole('button', { name: 'Person actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'View details' }));
    expect(currentLocation()).toBe('/partners/1');
  });

  it('filters on the server by status, support type and search', async () => {
    renderPage(<PartnersPage />, { route: '/partners?status=ACTIVE' });
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    expect(partnerApi.listPartners).toHaveBeenCalledWith('token', 0, 10, false, 'id,desc', '', { supportType: '', status: 'ACTIVE', dreamId: '' });

    await userEvent.click(within(screen.getByText('Support Type', { selector: 'label' })).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Financial' }));
    await waitFor(() => expect(partnerApi.listPartners).toHaveBeenCalledWith('token', 0, 10, false, 'id,desc', '', expect.objectContaining({ supportType: 'FINANCIAL' })));

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search people' }), 'fund');
    await waitFor(() => expect(partnerApi.listPartners).toHaveBeenCalledWith('token', 0, 10, false, 'id,desc', 'fund', expect.anything()));
  });

  it('filters by status from the summary chips', async () => {
    renderPage(<PartnersPage />, { route: '/partners' });
    await screen.findByText('Dr. Mentor', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'Identified 1' }));
    await waitFor(() => expect(currentLocation()).toBe('/partners?stage=IDENTIFIED'));
  });

  it('counts in the chips every partner that matches, not only those on this page (V106 FR-106-32)', async () => {
    const items = [aPartner({ id: 1, name: 'Dr. Mentor', status: 'TO_CONTACT' })];
    vi.mocked(partnerApi.listPartners).mockImplementation(async (_token, _page, size, _archived, _sort, _search, filters) => ({
      ...pageOf(items), totalElements: size === 1 ? (filters?.stage === 'IDENTIFIED' ? 14 : 3) : 40,
    }));
    renderPage(<PartnersPage />);
    expect(await screen.findByRole('button', { name: 'Identified 14' })).toBeInTheDocument();
  });

  it('says when no partners match the filters', async () => {
    vi.mocked(partnerApi.listPartners).mockResolvedValue(emptyPage());
    renderPage(<PartnersPage />, { route: '/partners?status=DECLINED' });
    expect(await screen.findByText('No people match these filters.')).toBeInTheDocument();
  });

  it('invites a first partner when there are none', async () => {
    vi.mocked(partnerApi.listPartners).mockResolvedValue(emptyPage());
    renderPage(<PartnersPage />);
    expect(await screen.findByText('No people yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add your first person' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('shows the partner profiles that steps still need', async () => {
    vi.mocked(idealPartnerProfileApi.listIdealPartnerProfiles).mockResolvedValue([
      { id: 1, stepId: 7, requiredExperience: 'Systematic reviews', characterTraits: 'Patient', motivation: 'Co-authorship', offerInReturn: 'Credit', archived: false },
      { id: 2, stepId: 99, archived: false },
    ]);
    renderPage(<PartnersPage />);
    expect(await screen.findByText('Ideal person profiles')).toBeInTheDocument();
    expect(screen.getByText('Search literature')).toBeInTheDocument();
    expect(screen.getByText('Experience: Systematic reviews')).toBeInTheDocument();
    expect(screen.getByText('Traits: Patient')).toBeInTheDocument();
    expect(screen.getByText('Motivation: Co-authorship')).toBeInTheDocument();
    expect(screen.getByText('In return: Credit')).toBeInTheDocument();
    expect(screen.getByText('Step #99')).toBeInTheDocument();
  });

  describe('getting unstuck (V48)', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('opens a partner in the drawer from its name, and edits it there in the page form (FR-48-04)', async () => {
      vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
      vi.mocked(partnerApi.getPartner).mockResolvedValue({ ...mentor, email: 'mentor@example.org' });
      vi.mocked(storyApi.getStory).mockResolvedValue({ kind: 'partner', id: 1, obstacles: [], helpers: [], partners: [{ id: 1, code: 'P-001', name: 'Dr. Mentor', status: 'TO_CONTACT' }], messages: [], contacts: [], actions: [] });
      renderPage(<PartnersPage />, { route: '/partners', path: '/partners' });
      await userEvent.click(await screen.findByRole('button', { name: 'Dr. Mentor' }));
      const drawer = await screen.findByRole('dialog', { name: 'Dr. Mentor' });
      expect(within(drawer).getByText('No message to Dr. Mentor yet.')).toBeInTheDocument();
      expect(within(drawer).getByText('mentor@example.org')).toBeInTheDocument();
      await userEvent.click(within(drawer).getByRole('button', { name: 'Edit' }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit person' });
      expect(within(dialog).getByRole('textbox', { name: /^Name/ })).toHaveValue('Dr. Mentor');
    });

    it('shows each partner as a card on a phone (FR-48-18)', async () => {
      vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: true, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
        addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      renderPage(<PartnersPage />);
      expect(await screen.findByRole('button', { name: 'Dr. Mentor' })).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.getByText('Mentor · Research lead · NIPH')).toBeInTheDocument();
      expect(screen.getAllByText('No next action').length).toBeGreaterThan(0);
    });
  });
});
