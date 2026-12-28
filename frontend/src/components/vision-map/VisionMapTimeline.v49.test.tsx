import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { DateChange } from '../../hooks/useTimelineReschedule';
import type { TimelineKind } from '../../utils/timeline';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import { buildDreamTimeline, toDay } from '../../utils/timeline';
import { barTone } from './timeline/barLook';
import { TimelineView, VisionMapTimeline } from './VisionMapTimeline';

// Sunday 15 Nov 2026.
const TODAY = toDay('2026-11-15');
const dream = aDream({ id: 1, code: 'D-001', title: 'Become a researcher', commitmentStartDate: '2026-10-01', targetDate: '2027-06-30' });
const goals = [
  aGoal({ id: 10, dreamId: 1, code: 'G-001', title: 'Prepare a concept note', targetDate: '2026-12-31', sortOrder: 1 }),
  aGoal({ id: 11, dreamId: 1, code: 'G-002', title: 'Second goal', targetDate: undefined, sortOrder: 2 }),
];
const steps = [
  // Ends 15 days after its goal.
  aStep({ id: 20, goalId: 10, code: 'S-001', title: 'Search literature', sequenceNumber: 1, targetDate: '2027-01-15' }),
  // Numbered after S-001 but ends before it.
  aStep({ id: 21, goalId: 10, code: 'S-002', title: 'Define the gap', sequenceNumber: 2, targetDate: '2026-12-20' }),
];
const tasks = [
  // Five days late.
  aTask({ id: 30, stepId: 20, code: 'T-001', title: 'Search PubMed', startDate: '2026-11-01', dueDate: '2026-11-10' }),
  aTask({ id: 31, stepId: 20, code: 'T-002', title: 'Summarise findings', dueDate: '2026-12-10' }),
];

function renderTimeline(props: { onReschedule?: Mock<(change: DateChange) => Promise<void>> } = {}) {
  const onOpen = vi.fn<(kind: TimelineKind, id: number) => void>();
  const onReschedule = props.onReschedule ?? vi.fn<(change: DateChange) => Promise<void>>().mockResolvedValue(undefined);
  const view = renderPage(<VisionMapTimeline dream={dream} goals={goals} steps={steps} tasks={tasks} onOpen={onOpen} onReschedule={onReschedule} today={TODAY} />);
  return { ...view, onOpen, onReschedule, region: () => within(screen.getByRole('region', { name: 'Timeline of Become a researcher' })) };
}

function stubPointerEvent() {
  vi.stubGlobal('PointerEvent', class extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  });
}

describe('Timeline UX (BRD 49.0.0)', () => {
  beforeEach(() => {
    // Only the date: the year shows when it is not the present one.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 15) });
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('has one row to find and filter and one row of calendar tools; the rest is in View (FR-49-02, FR-124-05 to FR-124-08)', async () => {
    renderTimeline();
    const toolbar = within(screen.getByRole('toolbar', { name: 'Timeline tools' }));
    for (const name of ['Previous period', 'Today', 'Next period', 'Zoom: 2 weeks', 'Calendar', 'Table', 'Date problems (3)', 'Move dates', 'Fold']) {
      expect(toolbar.getByRole('button', { name })).toBeInTheDocument();
    }
    const filterRow = within(screen.getByRole('toolbar', { name: 'Find and filter' }));
    expect(filterRow.getByRole('searchbox', { name: 'Find in plan (title, code or owner)' })).toBeInTheDocument();
    for (const name of ['Needs attention', 'Due this week', 'Hide completed', 'View']) {
      expect(filterRow.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(toolbar.queryByRole('button', { name: 'Legend' })).not.toBeInTheDocument();
    expect(toolbar.queryByRole('button', { name: 'New dream' })).not.toBeInTheDocument();

    await userEvent.click(filterRow.getByRole('button', { name: 'View' }));
    expect(screen.getByRole('menuitem', { name: 'Legend' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Keys' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Busy band (Quarter and Year)' })).toBeChecked();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Keys' }));
    expect(within(screen.getByRole('region', { name: 'Timeline keys' })).getByText('Move dates on or off')).toBeInTheDocument();
  });

  it('offers Week to Year and Fit plan, and opens on 2 weeks (FR-49-03, FR-124-09)', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList?.contains('vm-timeline__scroll') ? 1200 : 0;
    });
    const { region } = renderTimeline();
    const canvas = () => screen.getByRole('region', { name: 'Timeline of Become a researcher' }).firstElementChild as HTMLElement;
    expect(screen.getByRole('button', { name: 'Zoom: 2 weeks' })).toBeInTheDocument();
    expect(region().getAllByText('Dec 1').length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: /^Zoom:/ }));
    expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual(['Week', '2 weeks', 'Month', 'Quarter', 'Year', 'Fit plan']);
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Fit plan' }));
    // Fit plan: the whole dream fits the visible width (AC-49-12).
    await waitFor(() => expect(Number.parseFloat(getComputedStyle(canvas()).width)).toBeLessThanOrEqual(1201));
    expect(screen.getByRole('button', { name: 'Zoom: Fit plan' })).toBeInTheDocument();
  });

  it('explains each bar in plain sentences, its accessible description too (FR-49-05)', async () => {
    const { region } = renderTimeline();
    const step = region().getByRole('button', { name: /^Step S-001 Search literature/ });
    expect(step).toHaveAccessibleDescription(/Runs 15 days past its goal/);
    expect(step).toHaveAccessibleDescription(/Start date worked out from its first task/);

    const late = region().getByRole('button', { name: /^Task T-001 Search PubMed/ });
    expect(late).toHaveAccessibleDescription(/5 days late/);
    expect(region().getByRole('button', { name: /^Task T-002 Summarise findings/ })).toHaveAccessibleDescription(/No start date, so shown on its due date/);

    await userEvent.hover(late);
    const tooltip = await screen.findByRole('tooltip');
    expect(within(tooltip).getByText('Task T-001 · Search PubMed')).toBeInTheDocument();
    expect(within(tooltip).getByText('5 days late')).toBeInTheDocument();
  });

  it('marks late work with "Late" and today with its own line and date (FR-49-06, FR-124-13)', async () => {
    renderTimeline();
    const row = screen.getByRole('region', { name: 'Timeline of Become a researcher' }).querySelector('[data-row-key="task-30"]') as HTMLElement;
    expect(within(row).getByText('Late')).toBeInTheDocument();
    const scroll = screen.getByRole('region', { name: 'Timeline of Become a researcher' });
    expect(scroll.querySelector('.vm-timeline__today-line')).not.toBeNull();
    expect(scroll.querySelector('[aria-current="date"]')).toHaveTextContent('15');
  });

  it('filters to what needs attention, keeping parents, and says when nothing matches (FR-49-04)', async () => {
    const { region } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Needs attention' }));
    expect(screen.getByRole('button', { name: 'Needs attention' })).toHaveAttribute('aria-pressed', 'true');
    expect(region().getByRole('button', { name: /^Step S-001 Search literature/ })).toBeInTheDocument();
    expect(region().queryByRole('button', { name: /^Step S-002/ })).not.toBeInTheDocument();
    expect(region().queryByRole('button', { name: /^Goal G-002/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Needs attention' }));
    await userEvent.click(screen.getByRole('button', { name: 'Due this week' }));
    expect(screen.getByText('Nothing matches these filters.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.queryByText('Nothing matches these filters.')).not.toBeInTheDocument();
    expect(region().getByRole('button', { name: /^Step S-002 Define the gap/ })).toBeInTheDocument();
  });

  it('prints the whole plan over the width of a page, then returns to the zoom (NFR-124-07)', () => {
    renderTimeline();
    const region = screen.getByRole('region', { name: 'Timeline of Become a researcher' });
    const width = () => Number.parseFloat((region.firstElementChild as HTMLElement).style.width);
    const before = width();
    fireEvent(window, new Event('beforeprint'));
    expect(width()).toBeLessThanOrEqual(1001);
    expect(region.scrollLeft).toBe(0);
    fireEvent(window, new Event('afterprint'));
    expect(width()).toBe(before);
  });

  it('names undated records above the chart and dates them in place (FR-49-07)', async () => {
    const onReschedule = vi.fn<(change: DateChange) => Promise<void>>().mockRejectedValueOnce(new Error('The goal must end by its dream.')).mockResolvedValue(undefined);
    renderTimeline({ onReschedule });
    const banner = within(screen.getByRole('region', { name: 'Items with no date' }));
    expect(banner.getByText('1 item has no date, so it is not on the timeline.')).toBeInTheDocument();
    await userEvent.click(banner.getByRole('button', { name: 'Set dates' }));

    // FR-124-28: in a window over the page, each item saved on its own.
    const list = within(screen.getByRole('dialog', { name: 'Items with no date' }));
    fireEvent.change(list.getByLabelText('Target date for Second goal'), { target: { value: '2027-02-01' } });
    await userEvent.click(list.getByRole('button', { name: 'Save date' }));
    expect(await list.findByRole('alert')).toHaveTextContent('The goal must end by its dream.');
    await userEvent.click(list.getByRole('button', { name: 'Save date' }));
    await waitFor(() => expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'goal', id: 11, targetDate: '2027-02-01' }));
    expect(list.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(list.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('lists date problems by rule with one-click fixes (FR-49-08)', async () => {
    const { onReschedule, onOpen } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Date problems (3)' }));
    const panel = within(screen.getByRole('region', { name: 'Date problems' }));
    expect(panel.getByRole('heading', { name: 'Late (1)' })).toBeInTheDocument();
    expect(panel.getByRole('heading', { name: 'Ends after what it belongs to (1)' })).toBeInTheDocument();
    expect(panel.getByRole('heading', { name: 'Steps out of order (1)' })).toBeInTheDocument();
    expect(panel.getByText('5 days late: it was due on Tue, Nov 10')).toBeInTheDocument();
    expect(panel.getByText('Ends 15 days after its goal, Prepare a concept note, ends on Thu, Dec 31')).toBeInTheDocument();
    expect(panel.getByText('Ends 26 days before the step before it, Search literature')).toBeInTheDocument();

    await userEvent.click(panel.getByRole('button', { name: 'Move to Thu, Dec 31' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'step', id: 20, targetDate: '2026-12-31' });
    await userEvent.click(panel.getByRole('button', { name: 'Extend Prepare a concept note to Fri, Jan 15, 2027' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'goal', id: 10, targetDate: '2027-01-15' });
    await userEvent.click(panel.getByRole('button', { name: 'Move to Fri, Jan 15, 2027 (15 days after its goal)' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'step', id: 21, targetDate: '2027-01-15' });

    // A late task moves to the day chosen, keeping its length.
    fireEvent.change(panel.getByLabelText('New date for Search PubMed'), { target: { value: '2026-11-20' } });
    await userEvent.click(panel.getByRole('button', { name: 'Move to Fri, Nov 20' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'task', id: 30, startDate: '2026-11-11', dueDate: '2026-11-20' });

    await userEvent.click(panel.getAllByRole('button', { name: 'Open' })[2]);
    expect(onOpen).toHaveBeenCalledWith('step', 21);
  });

  it('turns Move dates on with a bar that says how, and off again each time the page opens (FR-49-09, FR-124-24)', async () => {
    const { unmount } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
    expect(screen.getByText(/^Moving dates: drag a bar to move it/).closest('[role="status"]')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText(/Moving dates:/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
    unmount();

    renderTimeline();
    expect(screen.getByRole('button', { name: 'Move dates' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('moves a step whole after asking whether its tasks move too (FR-49-10)', async () => {
    stubPointerEvent();
    const { onReschedule, region } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
    const drag = (name: RegExp) => {
      const bar = region().getByRole('button', { name });
      // 2 weeks draws 48 px a day: 480 px is 10 days.
      fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(bar, { clientX: 580, pointerId: 1 });
      fireEvent.pointerUp(bar, { clientX: 580, pointerId: 1 });
    };

    drag(/^Step S-001 Search literature/);
    const dialog = within(await screen.findByRole('dialog', { name: 'Move Search literature' }));
    expect(dialog.getByText('Move Search literature and its 2 tasks 10 days later?')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Move all' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'shift', target: 'step', id: 20, days: 10, withChildren: true });

    drag(/^Step S-001 Search literature/);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Move only Search literature' }));
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'shift', target: 'step', id: 20, days: 10, withChildren: false });

    // A step with no tasks just moves.
    drag(/^Step S-002 Define the gap/);
    await waitFor(() => expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'shift', target: 'step', id: 21, days: 10, withChildren: false }));

    drag(/^Goal G-001 Prepare a concept note/);
    expect(within(await screen.findByRole('dialog')).getByText('Move Prepare a concept note and its 2 steps and 2 tasks 10 days later?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onReschedule).toHaveBeenCalledTimes(3);
  });

  it('V94: says in the question why a whole move was refused, and does not close it', async () => {
    stubPointerEvent();
    const { onReschedule, region } = renderTimeline();
    onReschedule.mockRejectedValueOnce(new Error('A step cannot end after its goal.'));
    await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
    const bar = region().getByRole('button', { name: /^Step S-001 Search literature/ });
    fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 580, pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: 580, pointerId: 1 });
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Move all' }));
    const refused = await expectErrorInDialog('A step cannot end after its goal.');
    await userEvent.click(refused.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('remembers each dream’s zoom and Table in this browser (FR-49-13)', async () => {
    const { unmount } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: /^Zoom:/ }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Quarter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Table' }));
    unmount();

    renderTimeline();
    expect(screen.getByRole('table', { name: 'Timeline of Become a researcher' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('button', { name: 'Zoom: Quarter' })).toBeInTheDocument();
  });

  it('answers T, + and -, M, F and / (FR-49-16, NFR-124-01)', async () => {
    const { region } = renderTimeline();
    region().getByRole('button', { name: /^Goal G-001/ }).focus();
    await userEvent.keyboard('+');
    expect(screen.getByRole('button', { name: 'Zoom: Week' })).toBeInTheDocument();
    await userEvent.keyboard('-');
    await userEvent.keyboard('-');
    expect(screen.getByRole('button', { name: 'Zoom: Month' })).toBeInTheDocument();
    await userEvent.keyboard('t');
    await userEvent.keyboard('m');
    expect(screen.getByRole('button', { name: 'Move dates' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('f');
    expect(screen.getByRole('button', { name: 'Needs attention' })).toHaveFocus();
    await userEvent.keyboard('/');
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });

  it('finds by title, code and owner, opens what leads to a match, and jumps to it (FR-124-05)', async () => {
    const { region } = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Fold' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Goals only' }));
    expect(region().queryByRole('button', { name: /^Step S-001/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'pubmed');
    expect(region().getByRole('button', { name: /^Task T-001 Search PubMed/ })).toBeInTheDocument();
    expect(region().queryByRole('button', { name: /^Task T-002/ })).not.toBeInTheDocument();
    expect(screen.getByText('1 match(es)')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(document.querySelector('.vm-timeline__row--current')).toHaveAttribute('data-row-key', 'task-30');
    // Folding while Find is on is for that view only.
    await userEvent.click(region().getByRole('button', { name: 'Collapse Search literature' }));
    expect(region().queryByRole('button', { name: /^Task T-001/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear find' }));
    expect(region().queryByRole('button', { name: /^Step S-001/ })).not.toBeInTheDocument();
  });

  it('colours a bar by its state, then its level, with a sign for the state (FR-124-16)', () => {
    expect(barTone({ kind: 'task', status: 'COMPLETED', blocked: true })).toBe('done');
    expect(barTone({ kind: 'step', status: 'IN_PROGRESS', blocked: true })).toBe('blocked');
    expect(barTone({ kind: 'goal', status: 'WAITING', blocked: false })).toBe('waiting');
    expect(barTone({ kind: 'dream', status: 'ACTIVE', blocked: false })).toBe('dream');
    renderTimeline();
    expect(screen.getByRole('list', { name: 'What the colours mean' })).toHaveTextContent('DreamGoalStepTaskCompletedWaitingBlockedLate');
  });

  it('has the density of the Map in View (FR-124-07)', async () => {
    renderTimeline();
    const row = () => document.querySelector('[data-row-key="goal-10"]') as HTMLElement;
    expect(row().style.height).toBe('42px');
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(row().style.height).toBe('34px');
    expect(localStorage.getItem('vms-map-density')).toBe('"compact"');
  });

  it('shows a view-only timeline its problems without fixes, and no way to change dates (AC-49-14)', async () => {
    const timeline = buildDreamTimeline(dream, goals, steps, tasks, TODAY);
    renderPage(<TimelineView timeline={timeline} label="Shared" initialExpanded={new Set(['dream-1', 'goal-10'])} onOpen={vi.fn()} readOnly today={TODAY} />);
    expect(screen.queryByRole('button', { name: 'Move dates' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Date problems (3)' }));
    const panel = within(screen.getByRole('region', { name: 'Date problems' }));
    expect(panel.getByText('Step S-001 · Search literature')).toBeInTheDocument();
    expect(panel.queryByRole('button', { name: /^Move to/ })).not.toBeInTheDocument();
    expect(panel.queryByRole('button', { name: 'Open' })).not.toBeInTheDocument();

    const banner = within(screen.getByRole('region', { name: 'Items with no date' }));
    await userEvent.click(banner.getByRole('button', { name: 'Show' }));
    expect(banner.queryByLabelText(/^Target date for/)).not.toBeInTheDocument();
  });
});
