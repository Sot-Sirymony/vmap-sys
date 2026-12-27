import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as communicationApi from '../api/communicationApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as planApi from '../api/planApi';
import * as reviewApi from '../api/reviewApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { VisionTimelinePage } from './VisionTimelinePage';

vi.mock('../api/communicationApi');
vi.mock('../api/dreamApi');
vi.mock('../api/planApi');
vi.mock('../api/reviewApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

async function chooseZoom(name: string) {
  await userEvent.click(screen.getByRole('button', { name: /^Zoom:/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name }));
}

function renderTimeline(route = '/vision-map/timeline') {
  return renderPage(<VisionTimelinePage />, { route, path: '/vision-map/timeline' });
}

describe('VisionTimelinePage (BRD 16.0.0: the full timeline)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([
      aVisionArea({ id: 1, name: 'Career', priority: 'HIGH' }),
      aVisionArea({ id: 2, name: 'Health', priority: 'MEDIUM' }),
    ]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, code: 'D-001', visionAreaId: 1, title: 'Become a researcher', createdAt: '2026-10-01T00:00:00Z' }),
      aDream({ id: 2, code: 'D-002', visionAreaId: 2, title: 'Run a marathon', createdAt: '2026-10-01T00:00:00Z' }),
    ]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 20, goalId: 10, title: 'Search literature' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 30, stepId: 20, title: 'Search PubMed' })]);
    vi.mocked(planApi.listMilestones).mockImplementation(async (_token, dreamId) => (dreamId === 1
      ? [{ id: 1, dreamId: 1, title: 'First draft done', achievedOn: '2026-12-01' } as never]
      : []));
    vi.mocked(reviewApi.listReviews).mockResolvedValue([
      { id: 5, reviewType: 'WEEKLY', reviewDate: '2026-11-20T09:00:00', relatedDreamId: 1, archived: false } as never,
    ]);
    vi.mocked(communicationApi.listCommunicationMessages).mockResolvedValue({
      content: [{ id: 7, relatedTaskId: 30, subject: 'Ask for data', status: 'SENT', followUpDate: '2026-11-25', archived: false } as never],
      totalElements: 1, totalPages: 1, number: 0, size: 500, first: true, last: true,
    } as never);
  });

  it('shows every dream folded to one bar under its vision area (TL-FR-32 to TL-FR-34)', async () => {
    renderTimeline();
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    const headings = timeline.getAllByRole('heading').map((heading) => heading.textContent);
    expect(headings).toEqual(['Career', 'Health']);
    expect(timeline.getByRole('button', { name: /^Dream D-001 Become a researcher/ })).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Dream D-002 Run a marathon/ })).toBeInTheDocument();
    expect(timeline.queryByRole('button', { name: /^Goal G-001/ })).not.toBeInTheDocument();
  });

  it('opens focused on the dream it was opened from', async () => {
    renderTimeline('/vision-map/timeline?focus=1');
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    expect(timeline.getByRole('button', { name: /^Goal G-001 Prepare one concept note/ })).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Step S-001 Search literature/ })).toBeInTheDocument();
  });

  it('keeps zoom, expanded rows and filters in the link (TL-FR-36)', async () => {
    renderTimeline();
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));

    await chooseZoom('Quarter');
    expect(currentLocation()).toContain('zoom=3m');

    await userEvent.click(timeline.getByRole('button', { name: 'Expand Become a researcher' }));
    expect(currentLocation()).toContain('rows=dream-1');

    await userEvent.click(screen.getByRole('button', { name: 'Fold' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Expand all' }));
    expect(currentLocation()).toContain('rows=all');
    expect(timeline.getByRole('button', { name: /^Task T-001 Search PubMed/ })).toBeInTheDocument();
  });

  it('reopens the view a link describes', async () => {
    renderTimeline('/vision-map/timeline?visionAreaId=2&open=all');
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    expect(timeline.getByRole('button', { name: /^Dream D-002 Run a marathon/ })).toBeInTheDocument();
    expect(timeline.queryByRole('button', { name: /^Dream D-001/ })).not.toBeInTheDocument();
  });

  it('opens a step in the record drawer, here on the Timeline (FR-49-12)', async () => {
    renderTimeline('/vision-map/timeline?rows=all');
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    await userEvent.click(timeline.getByRole('button', { name: /^Step S-001 Search literature/ }));
    expect(currentLocation()).toBe('/vision-map/timeline?rows=all&open=20&openKind=step');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    // The open rows are kept while the drawer is open (the modal drawer hides the page behind it).
    expect(timeline.getByRole('button', { name: /^Task T-001 Search PubMed/, hidden: true })).toBeInTheDocument();
  });

  it('opens a dream bar on its map, where the dream is edited (TL-FR-27)', async () => {
    renderTimeline();
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    await userEvent.click(timeline.getByRole('button', { name: /^Dream D-001 Become a researcher/ }));
    expect(currentLocation()).toBe('/dreams/1?view=timeline&edit=dream-1');
  });

  it('keeps the quick filters and Table in the link, and offers New dream on the card (FR-49-04, FR-124-04)', async () => {
    renderTimeline();
    await screen.findByRole('region', { name: 'Timeline of all dreams' });
    await userEvent.click(screen.getByRole('button', { name: 'Needs attention' }));
    expect(currentLocation()).toContain('quick=attention');
    await userEvent.click(screen.getByRole('button', { name: 'Hide completed' }));
    expect(currentLocation()).toContain('done=hide');
    await userEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(currentLocation()).toContain('as=table');
    expect(screen.getByRole('table', { name: 'Timeline of all dreams' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'New dream' }));
    expect(currentLocation()).toBe('/dreams?create=dream');
  });

  it('has a card that adds up the dreams, and turns a filter on from it (FR-124-02)', async () => {
    renderTimeline();
    const card = within(await screen.findByRole('group', { name: 'All dreams' }));
    expect(document.querySelector('.map-card-counts')).toHaveTextContent('2 dreams · 1 goal · 1 step · 0 of 1 task done');
    expect(card.queryByText(/%/)).not.toBeInTheDocument();
  });

  it('changes to one dream and takes zoom, Find and filters along (FR-124-03)', async () => {
    renderTimeline('/vision-map/timeline?zoom=1m&quick=attention&find=pubmed&priority=HIGH');
    await userEvent.click(await screen.findByRole('button', { name: 'All dreams: choose another dream' }));
    expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual(['All dreams', 'Become a researcher', 'Run a marathon']);
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Run a marathon' }));
    expect(currentLocation()).toBe('/dreams/2?view=timeline&priority=HIGH');
    expect(JSON.parse(localStorage.getItem('vision-map:timeline-view:2') ?? '{}')).toEqual({ zoom: '1m' });
    expect(JSON.parse(localStorage.getItem('vms-map-view-2') ?? '{}')).toEqual({ quick: ['attention'] });
  });

  it('keeps the filters behind one button, shows what is on as chips, and clears them at once (FR-124-06)', async () => {
    renderTimeline('/vision-map/timeline?visionAreaId=2&dreamId=2&status=BLOCKED');
    await screen.findByRole('button', { name: 'All dreams: choose another dream' });
    const chips = within(screen.getByRole('group', { name: 'Choices that are on' }));
    expect(chips.getByRole('button', { name: 'Turn off: Dream: Run a marathon' })).toBeInTheDocument();
    expect(chips.getByRole('button', { name: 'Turn off: Vision Area: Health' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Filters (2)' }));
    expect(within(screen.getByRole('dialog', { name: 'Filters' })).getByRole('combobox', { name: 'Vision Area' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(chips.getByRole('button', { name: 'Clear all' }));
    expect(currentLocation()).toBe('/vision-map/timeline');
  });

  it('clears Find and the quick filters in one press', async () => {
    renderTimeline('/vision-map/timeline?find=nothing-like-this&quick=week');
    await userEvent.click(await screen.findByRole('button', { name: 'Clear filters' }));
    expect(currentLocation()).toBe('/vision-map/timeline');
  });

  it('offers to create a dream when there are none (TL-FR-06)', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    renderTimeline();
    expect(await screen.findByText('No dreams on the map yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create your first dream' }));
    expect(currentLocation()).toBe('/plan/new');
  });

  it('marks milestones, reviews and follow-ups on the dream, and can hide each kind (TL-FR-13)', async () => {
    renderTimeline();
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of all dreams' }));
    expect(await timeline.findByRole('button', { name: /^Milestone on 1 Dec 2026: First draft done/ })).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Weekly review on 20 Nov 2026/ })).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Follow up on 25 Nov 2026: Ask for data/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Reviews' }));
    await userEvent.keyboard('{Escape}');
    expect(currentLocation()).toContain('hide=review');
    expect(timeline.queryByRole('button', { name: /review on/ })).not.toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Milestone on/ })).toBeInTheDocument();
  });

  it('explains the colours and marks in a legend (TL-FR-22)', async () => {
    renderTimeline();
    await screen.findByRole('region', { name: 'Timeline of all dreams' });
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Legend' }));
    expect(screen.getByText('Dashed end: date worked out, not entered')).toBeInTheDocument();
    // FR-49-06: red means late only; today has its own mark.
    expect(screen.getByText('Red end and "Late": past its date, not completed')).toBeInTheDocument();
    expect(screen.getByText('Line through all rows: today')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Hide legend' }));
    await waitFor(() => expect(screen.queryByText('Dashed end: date worked out, not entered')).not.toBeInTheDocument());
  });

  it('shows how busy each period is in the long zooms (TL-FR-35)', async () => {
    renderTimeline('/vision-map/timeline?rows=all');
    await screen.findByRole('region', { name: 'Timeline of all dreams' });
    expect(screen.queryByText('Busy (unfinished work)')).not.toBeInTheDocument();
    await chooseZoom('Quarter');
    expect(screen.getByText('Busy (unfinished work)')).toBeInTheDocument();
    // FR-49-02: the busy band can be turned off in View options.
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Busy band (Quarter and Year)' }));
    expect(screen.queryByText('Busy (unfinished work)')).not.toBeInTheDocument();
    localStorage.removeItem('vision-map:timeline-busy');
  });

  it('prints the timeline (TL-FR-38)', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    renderTimeline();
    await screen.findByRole('region', { name: 'Timeline of all dreams' });
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Print' }));
    expect(print).toHaveBeenCalled();
    print.mockRestore();
  });
});

