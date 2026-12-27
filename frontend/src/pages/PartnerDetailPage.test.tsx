import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as contactLogApi from '../api/contactLogApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as partnerApi from '../api/partnerApi';
import * as stepApi from '../api/stepApi';
import * as storyApi from '../api/storyApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { setCurrentLanguage } from '../i18n/translate';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aPartner, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { ContactLog, Partner, Story } from '../types/vision';
import { PartnerDetailPage } from './PartnerDetailPage';

vi.mock('../api/followUpsDueApi');
vi.mock('../api/contactLogApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/partnerApi');
vi.mock('../api/stepApi');
vi.mock('../api/storyApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const story = (parts: Partial<Story> = {}): Story => ({
  kind: 'partner', id: 1, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [], ...parts,
});

const obstacle = (id: number, title: string) => ({ id, title, obstacleType: 'KNOWLEDGE' as const, status: 'OPEN' as const });

const contact = (id: number, occurredOn: string, summary: string, createdAt = `${occurredOn}T08:00:00`): ContactLog => ({
  id, partnerId: 1, channel: 'CALL', occurredOn, summary, createdAt, points: [],
});

const open = (partner: Partner, route = `/partners/${partner.id}`) => {
  vi.mocked(partnerApi.getPartner).mockResolvedValue(partner);
  return renderPage(<PartnerDetailPage />, { route, path: '/partners/:partnerId' });
};

/** The value shown next to a label in a profile or vetting list. */
const valueOf = (label: string) => screen.getByText(label).nextElementSibling;
const stageSelect = () => screen.findByRole('combobox', { name: 'Stage' });
const history = () => screen.getByRole('list', { name: 'What happened' });

describe('PartnerDetailPage (FR-15.4, FR-50.3, V109)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    answerEmptyLists([contactLogApi, dreamApi, goalApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(growthApi.getStageHistory).mockResolvedValue({ changes: [], since: '2026-12-17T00:00:00Z' });
    vi.mocked(storyApi.getStory).mockResolvedValue(story());
  });
  afterEach(() => setCurrentLanguage('en'));

  it('shows only the details that are filled in, with the actions at the top (FR-70-13)', async () => {
    open(aPartner({ id: 1, code: 'P-001', name: 'Dr. Mentor', role: 'Research lead', email: 'mentor@example.com', supportType: 'MENTOR', offerType: 'RECOGNITION', workStyleType: 'PLANNER' }));
    expect(await screen.findByRole('heading', { name: 'Dr. Mentor (P-001)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'About Dr. Mentor' })).toBeInTheDocument();
    expect(valueOf('Role')).toHaveTextContent('Research lead');
    expect(valueOf('Email')).toHaveTextContent('mentor@example.com');
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
    expect(screen.queryByText('Notes')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add details' })).not.toBeInTheDocument();
    expect(valueOf('Support Type')).toHaveTextContent('Mentor');
    expect(valueOf('Offer Type')).toHaveTextContent('Recognition');
    expect(valueOf('Work Style')).toHaveTextContent('Planner');
  });

  it('asks four things to draw the page, and reads the linked work only when it is opened (NFR-109-02)', async () => {
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, title: 'Become a researcher' })]);
    vi.mocked(goalApi.getGoal).mockResolvedValue(aGoal({ id: 3, title: 'Prepare one concept note' }));
    vi.mocked(stepApi.getStep).mockResolvedValue(aStep({ id: 4, title: 'Search literature' }));
    vi.mocked(taskApi.getTask).mockResolvedValue(aTask({ id: 5, stepId: 4, title: 'Search PubMed' }));
    open(aPartner({ relatedVisionAreaId: 1, relatedDreamId: 2, relatedGoalId: 3, relatedStepId: 4, relatedTaskId: 5 }));
    await screen.findByRole('heading', { name: /Dr\. Mentor \(/ });
    expect(partnerApi.getPartner).toHaveBeenCalledTimes(1);
    expect(storyApi.getStory).toHaveBeenCalledWith('token', 'partner', 1);
    expect(contactLogApi.listContactLogs).toHaveBeenCalledTimes(1);
    expect(growthApi.getStageHistory).toHaveBeenCalledTimes(1);
    for (const notYet of [visionAreaApi.listVisionAreas, dreamApi.listDreams, goalApi.getGoal, goalApi.listGoals, stepApi.getStep, taskApi.getTask]) {
      expect(notYet).not.toHaveBeenCalled();
    }

    await userEvent.click(screen.getByRole('button', { name: 'Linked work' }));
    expect(await screen.findByRole('link', { name: 'Career' })).toHaveAttribute('href', '/dreams?visionAreaId=1');
    expect(screen.getByRole('link', { name: 'Become a researcher' })).toHaveAttribute('href', '/dreams/2');
    expect(screen.getByRole('link', { name: 'Prepare one concept note' })).toHaveAttribute('href', '/steps?goalId=3');
    expect(screen.getByRole('link', { name: 'Search literature' })).toHaveAttribute('href', '/tasks?stepId=4');
    expect(screen.getByRole('link', { name: 'Search PubMed' })).toHaveAttribute('href', '/tasks?stepId=4');
  });

  it('says when the person is not linked to any work', async () => {
    open(aPartner());
    await userEvent.click(await screen.findByRole('button', { name: 'Linked work' }));
    expect(await screen.findByText('Not linked to any work item yet.')).toBeInTheDocument();
  });

  it.each([
    ['TO_CONTACT', 'Identified'],
    ['CONTACTED', 'Contacted'],
    ['IN_TALKS', 'In talks'],
    ['WAITING', 'In talks'],
    ['AGREED', 'Agreed'],
    ['ACTIVE', 'Agreed'],
    ['COMPLETED', 'Agreed'],
    ['DECLINED', 'Declined'],
  ] as const)('shows a %s person at the %s stage, the one the list shows (D-70-2)', async (status, stage) => {
    open(aPartner({ status }));
    expect(await stageSelect()).toHaveTextContent(stage);
  });

  it('changes the stage on the page, and Undo puts the finer status back (AC-109-09)', async () => {
    vi.mocked(partnerApi.updatePartnerStatus).mockResolvedValue(aPartner());
    open(aPartner({ status: 'WAITING', name: 'Dara' }));
    await userEvent.click(await stageSelect());
    await userEvent.click(screen.getByRole('option', { name: 'Agreed' }));
    expect(partnerApi.updatePartnerStatus).toHaveBeenCalledWith('token', 1, 'AGREED');
    expect(await screen.findByText('Dara is now Agreed.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(partnerApi.updatePartnerStatus).toHaveBeenLastCalledWith('token', 1, 'WAITING');
  });

  it('says why a stage could not be changed', async () => {
    vi.mocked(partnerApi.updatePartnerStatus).mockRejectedValue(new Error('Complete the integrity check first.'));
    open(aPartner());
    await userEvent.click(await stageSelect());
    await userEvent.click(screen.getByRole('option', { name: 'Agreed' }));
    expect(await screen.findByText('Complete the integrity check first.')).toBeInTheDocument();
  });

  it('says where the person stands on each open obstacle, and asks first where nothing was asked (AC-109-06, 07)', async () => {
    vi.mocked(storyApi.getStory).mockResolvedValue(story({
      obstacles: [obstacle(10, 'No dataset'), obstacle(11, 'No time'), { ...obstacle(12, 'Old one'), status: 'RESOLVED' as never }],
      helpers: [
        { helperId: 3, obstacleId: 10, name: 'Dara', kind: 'PERSON', helpStatus: 'ASKED', askedOn: '2026-12-14', partnerId: 1 },
        { helperId: 3, obstacleId: 11, name: 'Dara', kind: 'PERSON', helpStatus: 'TO_ASK', partnerId: 1 },
        { helperId: 3, obstacleId: 12, name: 'Dara', kind: 'PERSON', helpStatus: 'HELPING', partnerId: 1 },
      ],
      actions: [{ id: 1, sourceType: 'OBSTACLE_HELPER', sourceId: 3, kind: 'TASK', recordId: 9, title: 'Call Dara', status: 'NOT_STARTED', date: '2026-12-30', open: true, obstacleId: 10 }],
    }));
    open(aPartner({ name: 'Dara' }));
    const lines = await screen.findByRole('region', { name: 'Now' });
    const [first, second, ...rest] = within(lines).getAllByRole('listitem');
    expect(rest).toHaveLength(0);
    expect(first).toHaveTextContent('No time · To ask');
    expect(second).toHaveTextContent(/No dataset · Asked on .*14.* · Next: Call Dara/);
    await userEvent.click(screen.getByRole('button', { name: 'Ask Dara' }));
    expect(currentLocation()).toBe('/communication?create=message&partnerId=1&helperId=3&obstacleId=11');
  });

  it('offers Write a message when there is nothing to ask, and says there is no obstacle (AC-109-08)', async () => {
    open(aPartner());
    expect(await screen.findByText('Not linked to an obstacle yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Ask / })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Write a message' }));
    expect(currentLocation()).toBe('/communication?create=message&partnerId=1');
  });

  it('lists messages, contacts and stage changes as one list, newest first, with drafts apart (AC-109-10, 11)', async () => {
    vi.mocked(storyApi.getStory).mockResolvedValue(story({
      messages: [
        { id: 5, subject: 'Request for guidance', status: 'SENT', partnerId: 1, sentOn: '2026-12-20', createdAt: '2026-12-20T09:00:00' },
        { id: 6, subject: 'Next week', status: 'DRAFT', partnerId: 1, createdAt: '2026-12-22T09:00:00' },
        { id: 7, subject: 'For someone else', status: 'SENT', partnerId: 2, sentOn: '2026-12-21' },
      ],
    }));
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([
      contact(1, '2026-12-20', 'Morning call', '2026-12-20T08:00:00'), contact(2, '2026-12-20', 'Evening call', '2026-12-20T18:00:00'),
    ]);
    vi.mocked(growthApi.getStageHistory).mockResolvedValue({
      changes: [{ fromStage: 'IDENTIFIED', toStage: 'CONTACTED', changedAt: '2026-12-21T12:00:00' }], since: null,
    } as never);
    open(aPartner());
    await screen.findByRole('list', { name: 'What happened' });
    const texts = within(history()).getAllByRole('listitem').map((item) => item.textContent);
    expect(texts).toHaveLength(4);
    expect(texts[0]).toContain('Identified → Contacted');
    expect(texts[1]).toContain('Evening call');
    expect(texts[2]).toContain('Request for guidance');
    expect(texts[3]).toContain('Morning call');
    expect(within(screen.getByRole('list', { name: 'Drafts' })).getByRole('button', { name: 'Next week' })).toBeInTheDocument();
    expect(screen.queryByText('For someone else')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Messages' }));
    expect(within(history()).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Contacts' }));
    expect(within(history()).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('list', { name: 'Drafts' })).not.toBeInTheDocument();
  });

  it('shows ten entries, then more (AC-109-11)', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => contact(index + 1, `2026-12-${String(index + 1).padStart(2, '0')}`, `Call ${index + 1}`)));
    open(aPartner());
    await screen.findByRole('list', { name: 'What happened' });
    expect(within(history()).getAllByRole('listitem')).toHaveLength(10);
    await userEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(within(history()).getAllByRole('listitem')).toHaveLength(12);
  });

  it('says when nothing happened yet', async () => {
    open(aPartner());
    expect(await screen.findByText('Nothing yet. Write a message or log a contact.')).toBeInTheDocument();
    expect(screen.getByText('No stage changes since 2026-12-17.')).toBeInTheDocument();
  });

  it('keeps the page when a part of the history cannot be loaded', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockRejectedValue(new Error('Contacts are away'));
    open(aPartner());
    expect(await screen.findByText('Could not load the contacts.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Dr\. Mentor \(/ })).toBeInTheDocument();
  });

  it('archives a contact with Undo (AC-109-12)', async () => {
    vi.mocked(contactLogApi.restoreContactLog).mockResolvedValue(undefined as never);
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([contact(4, '2026-12-10', 'Lunch')]);
    open(aPartner());
    await userEvent.click(await screen.findByRole('button', { name: /^Archive the contact of/ }));
    expect(contactLogApi.archiveContactLog).toHaveBeenCalledWith('token', 4);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(contactLogApi.restoreContactLog).toHaveBeenCalledWith('token', 4));
  });

  it('says beside the contact why it was not archived', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([contact(4, '2026-12-10', 'Lunch')]);
    vi.mocked(contactLogApi.archiveContactLog).mockRejectedValue(new Error('Not now'));
    open(aPartner());
    await userEvent.click(await screen.findByRole('button', { name: /^Archive the contact of/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not now');
  });

  it('opens the contact window from ?log=1, reading the steps only then (FR-32)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3 })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, goalId: 3 })]);
    open(aPartner({ name: 'Dara' }), '/partners/1?log=1');
    expect(await screen.findByRole('dialog', { name: 'Log contact with Dara' })).toBeInTheDocument();
    expect(goalApi.listGoals).toHaveBeenCalled();
  });

  it('offers only Restore for an archived person (AC-109-13)', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([contact(4, '2026-12-10', 'Lunch')]);
    open(aPartner({ archived: true, name: 'Dara' }));
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    for (const name of ['Write a message', 'Log contact', 'Edit', /^Archive the contact/]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('combobox', { name: 'Stage' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(partnerApi.restorePartner).toHaveBeenCalledWith('token', 1);
  });

  it('offers Add details and Edit, which open the form (FR-70-13, FR-109-13)', async () => {
    open(aPartner({ id: 7, role: undefined, organization: undefined, email: undefined, phone: undefined, notes: undefined }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add details' }));
    expect(currentLocation()).toBe('/partners?edit=7');
  });

  it('keeps the integrity check of a financial partner closed until opened', async () => {
    open(aPartner({ supportType: 'FINANCIAL', vettedAt: '2026-10-01T08:00:00Z', flagGossip: true, flagAnger: true, riskOverrideNote: 'Known for ten years' }));
    const toggle = await screen.findByRole('button', { name: 'Integrity check' });
    expect(screen.queryByText('Vetted')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(valueOf('Vetted')).not.toHaveTextContent('Not yet vetted');
    expect(valueOf('Concerns flagged')).toHaveTextContent(/volatile anger.*; .*private information/);
    expect(valueOf('Why proceeded anyway')).toHaveTextContent('Known for ten years');
  });

  it('shows a technical partner as not yet vetted, and no check for a mentor', async () => {
    const { unmount } = open(aPartner({ supportType: 'TECHNICAL' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Integrity check' }));
    expect(valueOf('Vetted')).toHaveTextContent('Not yet vetted');
    expect(valueOf('Concerns flagged')).toHaveTextContent('None');
    expect(screen.queryByText('Why proceeded anyway')).not.toBeInTheDocument();
    unmount();

    open(aPartner({ supportType: 'MENTOR' }));
    await stageSelect();
    expect(screen.queryByRole('button', { name: 'Integrity check' })).not.toBeInTheDocument();
  });

  it('offers a way back when the person cannot be loaded', async () => {
    vi.mocked(partnerApi.getPartner).mockRejectedValue(new Error('Partner not found'));
    renderPage(<PartnerDetailPage />, { route: '/partners/99', path: '/partners/:partnerId' });
    expect(await screen.findByText('Partner not found')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to people' }));
    expect(currentLocation()).toBe('/partners');
  });

  it('says a missing or foreign person was not found, with a way to the list (V102, FR-102-23)', async () => {
    vi.mocked(partnerApi.getPartner).mockRejectedValue(new ApiError('Partner not found: 99', 404));
    renderPage(<PartnerDetailPage />, { route: '/partners/99', path: '/partners/:partnerId' });
    expect(await screen.findByText('This record was not found. It may belong to someone else or have been deleted.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Partners' }));
    expect(currentLocation()).toBe('/partners');
  });

  it('shows the stage and sections in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    open(aPartner({ status: 'TO_CONTACT' }));
    await screen.findByRole('heading', { name: /Dr\. Mentor \(/ });
    expect(screen.getByText('បានកំណត់')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ការងារដែលភ្ជាប់' })).toBeInTheDocument();
  });

  it('shows the phone as a call link, and offers They answered on a message that waits (V106)', async () => {
    vi.mocked(followUpsDueApi.listWaitingRequests).mockResolvedValue([{ type: 'MESSAGE', recordId: 3, messageId: 3, partnerId: 1 } as never]);
    vi.mocked(storyApi.getStory).mockResolvedValue(story({ messages: [{ id: 3, subject: 'Request for guidance', status: 'SENT', partnerId: 1, sentOn: '2026-11-13' }] }));
    open(aPartner({ id: 1, phone: '012 345 678' }));
    expect(await screen.findByRole('link', { name: '012 345 678' })).toHaveAttribute('href', 'tel:012345678');
    expect(within(history()).getByRole('button', { name: 'They answered' })).toBeInTheDocument();
  });

  it('says which part did not load, and tries again (V106 FR-106-30, FR-106-31)', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    open(aPartner());
    expect(await screen.findByText('Could not load the contacts.')).toBeInTheDocument();
    expect(screen.queryByText('Nothing yet. Write a message or log a contact.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nothing yet. Write a message or log a contact.')).toBeInTheDocument();
  });
});
