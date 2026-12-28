import { showDay } from '../components/support/storyLine';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as communicationApi from '../api/communicationApi';
import * as contactLogApi from '../api/contactLogApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as partnerApi from '../api/partnerApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { setCurrentLanguage } from '../i18n/translate';
import { answerEmptyLists, emptyPage, pageOf } from '../test/apiMocks';
import { aDream, aGoal, aPartner, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { CommunicationMessage, Partner } from '../types/vision';
import { PartnerDetailPage } from './PartnerDetailPage';
import { ApiError } from '../api/apiClient';

vi.mock('../api/followUpsDueApi');
vi.mock('../api/communicationApi');
vi.mock('../api/contactLogApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/partnerApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const open = (partner: Partner) => {
  vi.mocked(partnerApi.getPartner).mockResolvedValue(partner);
  return renderPage(<PartnerDetailPage />, { route: `/partners/${partner.id}`, path: '/partners/:partnerId' });
};

/** The value shown next to a label in a profile or vetting list. */
const valueOf = (label: string) => screen.getByText(label).nextElementSibling;

// FR-70-13 (D-70-2): the one stage path marks its current stage.
const currentStage = () => within(screen.getByRole('list', { name: 'Stage' })).getAllByRole('listitem')
  .find((element) => element.getAttribute('aria-current') === 'step')?.textContent;

describe('PartnerDetailPage (FR-15.4, FR-50.3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    answerEmptyLists([dreamApi, goalApi, stepApi, taskApi, visionAreaApi]);
    // The Contacts card has its own Try again, so it must not ask a server that is not there.
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([]);
    // V68 GM-FR-07: the Stage history card.
    vi.mocked(growthApi.getStageHistory).mockResolvedValue({ changes: [], since: '2026-12-17T00:00:00Z' });
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(emptyPage());
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, title: 'Become a researcher' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, title: 'Search literature' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 5, stepId: 4, title: 'Search PubMed' })]);
  });
  afterEach(() => setCurrentLanguage('en'));

  it('shows only the profile details that are filled in, with Add details and the actions at the top (FR-70-13)', async () => {
    open(aPartner({ id: 1, code: 'P-001', name: 'Dr. Mentor', role: 'Research lead', email: 'mentor@example.com', supportType: 'MENTOR', offerType: 'RECOGNITION', workStyleType: 'PLANNER' }));
    expect(await screen.findByRole('heading', { name: 'Dr. Mentor (P-001)' })).toBeInTheDocument();
    expect(valueOf('Role')).toHaveTextContent('Research lead');
    expect(valueOf('Email')).toHaveTextContent('mentor@example.com');
    expect(screen.queryByText('Phone')).not.toBeInTheDocument();
    expect(screen.queryByText('Notes')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Write a message' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add details' })).not.toBeInTheDocument();
    expect(valueOf('Support Type')).toHaveTextContent('Mentor');
    expect(valueOf('Offer Type')).toHaveTextContent('Recognition');
    expect(valueOf('Work Style')).toHaveTextContent('Planner');
    expect(communicationApi.listCommunicationMessages).toHaveBeenCalledWith('token', 0, 100, false, 'id,desc', '', { partnerId: '1', status: '' });
  });

  it('links to every work item the partner helps with', async () => {
    open(aPartner({ relatedVisionAreaId: 1, relatedDreamId: 2, relatedGoalId: 3, relatedStepId: 4, relatedTaskId: 5 }));
    expect(await screen.findByRole('link', { name: 'Career' })).toHaveAttribute('href', '/dreams?visionAreaId=1');
    expect(screen.getByRole('link', { name: 'Become a researcher' })).toHaveAttribute('href', '/dreams/2');
    expect(screen.getByRole('link', { name: 'Prepare one concept note' })).toHaveAttribute('href', '/steps?goalId=3');
    expect(screen.getByRole('link', { name: 'Search literature' })).toHaveAttribute('href', '/tasks?stepId=4');
    expect(screen.getByRole('link', { name: 'Search PubMed' })).toHaveAttribute('href', '/tasks?stepId=4');
  });

  it('says when the partner is not linked to any work', async () => {
    open(aPartner());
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
  ] as const)('places a %s partner at the %s stage, the one the list shows (D-70-2)', async (status, stage) => {
    open(aPartner({ status }));
    await screen.findByRole('list', { name: 'Stage' });
    expect(currentStage()).toBe(stage);
    // The stage shows once: no separate status badge or "Stage:" line.
    expect(screen.queryByText(/^Stage: /)).not.toBeInTheDocument();
  });

  it('offers Add details when most of the profile is empty (FR-70-13)', async () => {
    open(aPartner({ id: 7, role: undefined, organization: undefined, email: undefined, phone: undefined, notes: undefined }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add details' }));
    expect(currentLocation()).toBe('/partners?edit=7');
  });

  it('shows the integrity vetting record for a financial partner, with flagged concerns and the reason to proceed', async () => {
    open(aPartner({ supportType: 'FINANCIAL', vettedAt: '2026-10-01T08:00:00Z', flagGossip: true, flagAnger: true, riskOverrideNote: 'Known for ten years' }));
    expect(await screen.findByText('Integrity vetting')).toBeInTheDocument();
    expect(valueOf('Vetted')).not.toHaveTextContent('Not yet vetted');
    expect(valueOf('Concerns flagged')).toHaveTextContent(/volatile anger.*; .*private information/);
    expect(valueOf('Why proceeded anyway')).toHaveTextContent('Known for ten years');
  });

  it('shows a technical partner as not yet vetted with nothing flagged, and no vetting for a mentor', async () => {
    const { unmount } = open(aPartner({ supportType: 'TECHNICAL' }));
    expect(await screen.findByText('Integrity vetting')).toBeInTheDocument();
    expect(valueOf('Vetted')).toHaveTextContent('Not yet vetted');
    expect(valueOf('Concerns flagged')).toHaveTextContent('None');
    expect(screen.queryByText('Why proceeded anyway')).not.toBeInTheDocument();
    unmount();

    open(aPartner({ supportType: 'MENTOR' }));
    await screen.findByRole('list', { name: 'Stage' });
    expect(screen.queryByText('Integrity vetting')).not.toBeInTheDocument();
  });

  it('lists every message prepared for the partner', async () => {
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue(pageOf([
      { id: 1, subject: 'Request for guidance', audience: 'Mentor', status: 'SENT', followUpDate: '2026-11-20' },
      { id: 2, subject: '', audience: '', status: 'DRAFT' },
    ] as CommunicationMessage[]));
    open(aPartner());
    const table = await screen.findByRole('region', { name: 'Messages to this partner' });
    const [, first, second] = within(table).getAllByRole('row');
    expect(within(first).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Request for guidance', 'Mentor', 'Sent', showDay('2026-11-20')]);
    expect(within(second).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['(No subject)', '-', 'Draft', '-']);
  });

  it('offers to write a message to them when there are none', async () => {
    const partner = aPartner();
    open(partner);
    expect(await screen.findByRole('link', { name: 'Write a message' })).toHaveAttribute('href', `/communication?create=message&partnerId=${partner.id}`);
  });

  it('says which part did not load, and shows the rest (V106 FR-106-31)', async () => {
    vi.mocked(communicationApi.listCommunicationMessages).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(pageOf([]) as never);
    open(aPartner({ phone: '012 345 678' }));
    expect(await screen.findByText('Could not load the messages.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '012 345 678' })).toHaveAttribute('href', 'tel:012345678');
    expect(screen.queryByText('No messages yet.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No messages yet.')).toBeInTheDocument();
  });

  it('offers a way back when the partner cannot be loaded', async () => {
    vi.mocked(partnerApi.getPartner).mockRejectedValue(new Error('Partner not found'));
    renderPage(<PartnerDetailPage />, { route: '/partners/99', path: '/partners/:partnerId' });
    expect(await screen.findByText('Partner not found')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to partners' }));
    expect(currentLocation()).toBe('/partners');
  });

  it('says a missing or foreign partner was not found, with a way to the list (V102, FR-102-23)', async () => {
    vi.mocked(partnerApi.getPartner).mockRejectedValue(new ApiError('Partner not found: 99', 404));
    renderPage(<PartnerDetailPage />, { route: '/partners/99', path: '/partners/:partnerId' });
    expect(await screen.findByText('This record was not found. It may belong to someone else or have been deleted.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Partners' }));
    expect(currentLocation()).toBe('/partners');
  });

  it('shows the stages in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    open(aPartner({ status: 'TO_CONTACT' }));
    await screen.findByRole('heading', { name: /Dr\. Mentor/ });
    expect(screen.getByText('បានកំណត់')).toBeInTheDocument();
    expect(screen.getByText('កំពុងពិភាក្សា')).toBeInTheDocument();
    expect(screen.getByText('ការងារដែលភ្ជាប់')).toBeInTheDocument();
  });
});
