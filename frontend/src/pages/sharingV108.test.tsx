import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as partnerApi from '../api/partnerApi';
import * as planShareApi from '../api/planShareApi';
import * as savedReportApi from '../api/savedReportApi';
import * as situationApi from '../api/situationApi';
import { PlanShareCard } from '../components/vision-map/PlanShareCard';
import { expectErrorInDialog } from '../test/dialogErrors';
import type { Dream, PlanShare, SharedItem } from '../types/vision';
import { archiveQuestion } from '../utils/archiveTexts';
import { SharedByMePage } from './SharedByMePage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }));

const item = (over: Partial<SharedItem>): SharedItem => ({
  kind: 'PLAN', id: 1, recordId: 11, title: 'Open a bakery', createdAt: '2026-12-01T08:00:00Z', expiresAt: '2027-03-01T08:00:00Z',
  open: true, paused: false, viewCount: 3, lastViewedAt: '2026-12-20T08:00:00Z', ...over,
});

beforeEach(() => vi.restoreAllMocks());

describe('Shared by me (V108 FR-108-16 to 18, AC-108-10)', () => {
  const page = () => render(<MemoryRouter><SharedByMePage /></MemoryRouter>);

  it('lists what is open, folds what has ended, and stops one after a question', async () => {
    const list = vi.spyOn(planShareApi, 'listSharedByMe').mockResolvedValue([
      item({ sharedFor: 'Dara' }),
      item({ kind: 'REPORT', id: 1, recordId: 5, title: 'December report', viewCount: 0, lastViewedAt: null }),
      item({ kind: 'COACH', id: 1, recordId: 6, title: 'November report', sharedFor: 'Lina', expiresAt: null, viewCount: null, lastViewedAt: null, paused: true }),
      item({ id: 2, title: 'Old plan', open: false, revokedAt: '2026-12-10T08:00:00Z' }),
    ]);
    const revoke = vi.spyOn(savedReportApi, 'revokeReportShare').mockRejectedValueOnce(new Error('Not now')).mockResolvedValue({} as never);
    page();

    const open = within(await screen.findByRole('list', { name: 'Shared now' }));
    expect(open.getAllByRole('listitem')).toHaveLength(3);
    expect(open.getByRole('link', { name: 'Open a bakery' })).toHaveAttribute('href', '/dreams/11');
    expect(open.getByRole('link', { name: 'December report' })).toHaveAttribute('href', '/vision-map/reports/5');
    expect(open.getByText('Plan · For Dara')).toBeInTheDocument();
    expect(open.getByText('Shared since Dec 1, 2026 · Works until Mar 1, 2027 · Opened 3 times, by you or others · last on Dec 20, 2026')).toBeInTheDocument();
    expect(open.getByText(/Not opened yet/)).toBeInTheDocument();
    expect(open.getByText('It opens nothing while the report is archived.')).toBeInTheDocument();
    expect(screen.queryByText('Old plan')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show ended (1)' }));
    expect(within(screen.getByRole('list', { name: 'Ended and stopped' })).getByText('Stopped')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Stop: December report' }));
    expect(revoke).not.toHaveBeenCalled();
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('People who have it lose access at once. A new link has another address.')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Stop sharing' }));
    await expectErrorInDialog('Not now');
    expect(list).toHaveBeenCalledTimes(1);
    await userEvent.click(dialog.getByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(revoke).toHaveBeenLastCalledWith('t', 5, 1));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it('lists My situation when a coach reads it, and stops it (V134 FR-134-34)', async () => {
    vi.spyOn(planShareApi, 'listSharedByMe').mockResolvedValue([item({ kind: 'SITUATION', id: 3, recordId: 1, title: 'My situation', sharedFor: 'Lina', expiresAt: null, viewCount: null, lastViewedAt: null })]);
    const stop = vi.spyOn(situationApi, 'shareSituation').mockResolvedValue({} as never);
    page();
    expect(await screen.findByRole('link', { name: 'My situation' })).toHaveAttribute('href', '/my-situation');
    expect(screen.getByText('Your situation, strengths and gaps · For Lina')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop: My situation' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Your coach can no longer read your situation, strengths and gaps.')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(stop).toHaveBeenCalledWith('t', false));
  });

  it('says when nothing is shared, and lets a failed page be tried again', async () => {
    vi.spyOn(planShareApi, 'listSharedByMe').mockRejectedValueOnce(new Error('No connection')).mockResolvedValue([]);
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nothing is shared by a link now.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show ended/ })).not.toBeInTheDocument();
  });
});

describe('Sharing a dream (V108 FR-108-19 to 22)', () => {
  const dream = { id: 11, title: 'Open a bakery' } as Dream;
  const share = { id: 7, dreamId: 11, dreamTitle: 'Open a bakery', createdAt: '2026-12-01T08:00:00Z', open: true, viewCount: 1, token: 'abc' } as PlanShare;

  beforeEach(() => {
    vi.spyOn(partnerApi, 'listPartners').mockResolvedValue({ content: [] } as never);
    vi.spyOn(planShareApi, 'listPlanShares').mockResolvedValue([share]);
  });

  it('shows the page of the reader before there is a link (AC-108-11)', async () => {
    const create = vi.spyOn(planShareApi, 'createPlanShare');
    const preview = vi.spyOn(planShareApi, 'previewPlanShare').mockResolvedValue({
      ownerFirstName: 'Sokha', dreamTitle: 'Open a bakery', progressPercent: 0, message: 'Help me', asOf: '2026-12-24T03:15:00Z', goals: [],
    });
    render(<MemoryRouter><PlanShareCard dream={dream} token="t" /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Create a share link' }));
    expect(screen.getByText(/They always see the plan as it is on that day, also after you change it\./)).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox'), 'Help me');
    await userEvent.click(screen.getByRole('button', { name: 'What they will see' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Preview: nothing is shared yet.')).toBeInTheDocument();
    expect(dialog.getByRole('heading', { name: 'Open a bakery' })).toBeInTheDocument();
    expect(preview).toHaveBeenCalledWith('t', { dreamId: 11, partnerId: null, message: 'Help me', expiresInDays: 90 });
    expect(create).not.toHaveBeenCalled();
  });

  it('asks before a link stops, and keeps the question when it could not (FR-108-21)', async () => {
    const revoke = vi.spyOn(planShareApi, 'revokePlanShare').mockRejectedValueOnce(new Error('Not now')).mockResolvedValue(share);
    render(<MemoryRouter><PlanShareCard dream={dream} token="t" /></MemoryRouter>);
    expect(await screen.findByText(/Opened once, by you or others/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing' }));
    expect(revoke).not.toHaveBeenCalled();
    const confirm = () => within(screen.getByRole('dialog')).getByRole('button', { name: 'Stop sharing' });
    await userEvent.click(confirm());
    await expectErrorInDialog('Not now');
    await userEvent.click(confirm());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(revoke).toHaveBeenCalledTimes(2);
  });

  it('says when the link was not copied (S-1)', async () => {
    vi.spyOn(planShareApi, 'createPlanShare').mockResolvedValue(share);
    render(<MemoryRouter><PlanShareCard dream={dream} token="t" /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Create a share link' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create link' }));
    const copy = await screen.findByRole('button', { name: 'Copy link' });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    await userEvent.click(copy);
    expect(await screen.findByText(/^The link was not copied/)).toBeInTheDocument();
  });
});

describe('Archiving a dream with links (V108 FR-108-23, AC-108-12)', () => {
  const nothing = { dreams: 0, goals: 0, steps: 0, tasks: 0 };

  it('says that its open links stop, and stays usable when they cannot be read', async () => {
    vi.spyOn(dreamApi, 'getDreamArchiveImpact').mockResolvedValue(nothing as never);
    const list = vi.spyOn(planShareApi, 'listSharedByMe').mockResolvedValue([item({}), item({ id: 2 }), item({ id: 3, open: false }), item({ id: 4, recordId: 12 })]);
    const ask = () => archiveQuestion('t', 'DREAM', { id: 11, title: 'Open a bakery' });
    expect(await ask()).toMatch(/"Show archived"\. 2 share links stop working while the dream is archived\.$/);
    list.mockResolvedValue([item({})]);
    expect(await ask()).toMatch(/1 share link stops working while the dream is archived\.$/);
    list.mockRejectedValue(new Error('offline'));
    expect(await ask()).toMatch(/"Show archived"\.$/);
  });
});
