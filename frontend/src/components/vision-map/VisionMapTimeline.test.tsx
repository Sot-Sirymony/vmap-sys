import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import { toDay } from '../../utils/timeline';
import { TimelineView, VisionMapTimeline } from './VisionMapTimeline';
import { buildDreamTimeline } from '../../utils/timeline';
import { pinToday } from '../../test/pinnedDay';

const TODAY = toDay('2026-11-15');
const dream = aDream({ id: 1, code: 'D-001', title: 'Become a researcher', commitmentStartDate: '2026-10-01', targetDate: '2027-06-30' });
const goals = [aGoal({ id: 10, dreamId: 1, code: 'G-001', title: 'Prepare a concept note', targetDate: '2027-03-31' })];
const steps = [aStep({ id: 20, goalId: 10, code: 'S-001', title: 'Search literature', targetDate: '2027-01-31' })];
const tasks = [
  aTask({ id: 30, stepId: 20, code: 'T-001', title: 'Search PubMed', startDate: '2026-10-05', dueDate: '2026-10-20', status: 'COMPLETED', progressPercent: 100 }),
  aTask({ id: 31, stepId: 20, code: 'T-002', title: 'Summarise findings', dueDate: '2026-12-10' }),
];

function renderTimeline(onOpen = vi.fn()) {
  renderPage(<VisionMapTimeline dream={dream} goals={goals} steps={steps} tasks={tasks} onOpen={onOpen} today={TODAY} />);
  return onOpen;
}

function asPhone() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width:600px'), media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
}

pinToday('2026-12-30T09:00:00');

describe('VisionMapTimeline (BRD 16.0.0 phase 4)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    // V49 (FR-49-13): each dream's view is kept in this browser; start every test fresh.
    localStorage.clear();
    sessionStorage.clear();
  });

  it('moves between rows with the keyboard and folds with left and right (TL-FR-29)', async () => {
    const onOpen = renderTimeline();
    const region = within(screen.getByRole('region', { name: 'Timeline of Become a researcher' }));
    const bar = (name: RegExp) => region.getByRole('button', { name });

    bar(/^Dream D-001/).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(bar(/^Goal G-001/)).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(bar(/^Step S-001/)).toHaveFocus();

    // V124 (FR-124-10): the tasks start open; left folds them, right opens them, down moves into them.
    expect(bar(/^Task T-001/)).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}');
    expect(region.queryByRole('button', { name: /^Task T-001/ })).not.toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowDown}');
    expect(bar(/^Task T-001/)).toHaveFocus();

    // Left on a task goes back to its step; left again folds the step.
    await userEvent.keyboard('{ArrowLeft}');
    expect(bar(/^Step S-001/)).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(region.queryByRole('button', { name: /^Task T-001/ })).not.toBeInTheDocument();

    await userEvent.keyboard('{Home}');
    expect(bar(/^Dream D-001/)).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(bar(/^Step S-001/)).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledWith('step', 20);
  });

  it('lists every row as a table, with worked-out dates marked (TL-FR-47)', async () => {
    const onOpen = renderTimeline();
    await userEvent.click(screen.getByRole('button', { name: 'Table' }));

    const table = within(screen.getByRole('table', { name: 'Timeline of Become a researcher' }));
    const rows = table.getAllByRole('row').slice(1);
    expect(rows.map((row) => /[DGST]-\d+/.exec(within(row).getByRole('rowheader').textContent ?? '')?.[0])).toEqual(['D-001', 'G-001', 'S-001', 'T-001', 'T-002']);
    const summarise = rows[4];
    expect(within(summarise).getByText('10 Dec 2026 (worked out)')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Timeline of Become a researcher' })).not.toBeInTheDocument();

    await userEvent.click(table.getByRole('button', { name: 'Search literature' }));
    expect(onOpen).toHaveBeenCalledWith('step', 20);

    await userEvent.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('region', { name: 'Timeline of Become a researcher' })).toBeInTheDocument();
  });

  it('shows a phone an agenda by when things are due, and opens a row (FR-49-14)', async () => {
    asPhone();
    const onOpen = renderTimeline();

    expect(screen.queryByRole('region', { name: 'Timeline of Become a researcher' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Zoom/ })).not.toBeInTheDocument();
    const later = within(screen.getByRole('region', { name: 'Later (4)' }));
    expect(later.getByRole('button', { name: 'Task T-002 · Summarise findings' })).toBeInTheDocument();
    expect(later.getByText('Due Thu, Dec 10')).toBeInTheDocument();
    // The completed task ended in October: folded under Show earlier.
    expect(screen.queryByRole('button', { name: 'Task T-001 · Search PubMed' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show earlier (1)' }));
    expect(within(screen.getByRole('region', { name: 'Earlier' })).getByRole('button', { name: 'Task T-001 · Search PubMed' })).toBeInTheDocument();

    await userEvent.click(later.getByRole('button', { name: 'Task T-002 · Summarise findings' }));
    expect(onOpen).toHaveBeenCalledWith('task', 31);
  });

  describe('phase 5: changing dates and adding from the timeline', () => {
    function renderEditable(onReschedule = vi.fn().mockResolvedValue(undefined), onQuickAdd = vi.fn()) {
      renderPage(
        <VisionMapTimeline dream={dream} goals={goals} steps={steps} tasks={tasks} onOpen={vi.fn()} today={TODAY}
          onReschedule={onReschedule} onQuickAdd={onQuickAdd} />,
      );
      return { onReschedule, onQuickAdd, region: within(screen.getByRole('region', { name: 'Timeline of Become a researcher' })) };
    }

    it('offers Move dates only where dates can be saved, and keeps it off at first (TL-FR-42, FR-49-09)', () => {
      const { unmount } = renderPage(<VisionMapTimeline dream={dream} goals={goals} steps={steps} tasks={tasks} onOpen={vi.fn()} today={TODAY} />);
      expect(screen.queryByRole('button', { name: 'Move dates' })).not.toBeInTheDocument();
      unmount();
      renderEditable();
      expect(screen.getByRole('button', { name: 'Move dates' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('moves a task a day at a time with Shift and the arrows, then saves on Enter (TL-FR-43)', async () => {
      const { onReschedule, region } = renderEditable();
      await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
      const bar = region.getByRole('button', { name: /^Task T-002 Summarise findings/ });
      bar.focus();

      await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
      expect(bar).toHaveAccessibleName(/moving to 12 Dec 2026 – 12 Dec 2026, Enter saves/);
      await userEvent.keyboard('{Enter}');
      // T-002 has no start date of its own, so it keeps none; only the due date moves.
      await waitFor(() => expect(onReschedule).toHaveBeenCalledWith({ kind: 'task', id: 31, startDate: null, dueDate: '2026-12-12' }));

      await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}{Escape}');
      expect(onReschedule).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['end', 480, { targetDate: '2027-02-10' }, 'Mon, Oct 5 – Wed, Feb 10, 2027'],
      ['start', 96, { startDate: '2026-10-07' }, 'Wed, Oct 7 – Sun, Jan 31, 2027'],
    ])('drags the %s of a step to change that date, and shows the new dates (TL-FR-39, FR-124-24, FR-124-25)', async (edge, distance, dates, shown) => {
      const { onReschedule, region } = renderEditable();
      await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
      const bar = region.getByRole('button', { name: /^Step S-001 Search literature/ });
      const handle = bar.querySelector(`[data-handle="${edge}"]`) as HTMLElement;
      // jsdom has no PointerEvent; a MouseEvent with a pointer id is enough here.
      vi.stubGlobal('PointerEvent', class extends MouseEvent {
        pointerId: number;
        constructor(type: string, init: PointerEventInit = {}) {
          super(type, init);
          this.pointerId = init.pointerId ?? 1;
        }
      });
      // 2 weeks draws 48 px a day.
      fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(bar, { clientX: 100 + distance, pointerId: 1 });
      expect(region.getByText(shown)).toBeInTheDocument();
      fireEvent.pointerUp(bar, { clientX: 100 + distance, pointerId: 1 });
      await waitFor(() => expect(onReschedule).toHaveBeenCalledWith({ kind: 'step', id: 20, ...dates }));
    });

    it('puts a refused change back and says why (TL-FR-40)', async () => {
      const refuse = vi.fn().mockRejectedValue(new Error('The step must end on or before its goal (31 Mar 2027).'));
      const { region } = renderEditable(refuse);
      await userEvent.click(screen.getByRole('button', { name: 'Move dates' }));
      const bar = region.getByRole('button', { name: /^Step S-001 Search literature/ });
      bar.focus();
      await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}{Enter}');
      // V124 (FR-124-26): the keyboard moves a step whole, so it asks about its tasks, as a drag does.
      await userEvent.click(await screen.findByRole('button', { name: 'Move only Search literature' }));
      expect(refuse).toHaveBeenCalledWith({ kind: 'shift', target: 'step', id: 20, days: 1, withChildren: false });
      expect(await screen.findByRole('alert')).toHaveTextContent('The step must end on or before its goal (31 Mar 2027).');
      expect(bar).toHaveAccessibleName(/^Step S-001 Search literature, 5 Oct 2026 – 31 Jan 2027/);
    });

    it('offers to add a child on dream, goal and step rows (TL-FR-31)', async () => {
      const { onQuickAdd, region } = renderEditable();
      await userEvent.click(region.getByRole('button', { name: 'Add a step to Prepare a concept note' }));
      expect(onQuickAdd).toHaveBeenCalledWith(expect.objectContaining({ kind: 'goal', id: 10, dreamId: 1 }));
      expect(region.getByRole('button', { name: 'Add a goal to Become a researcher' })).toBeInTheDocument();
      expect(region.getByRole('button', { name: 'Add a task to Search literature' })).toBeInTheDocument();
    });

    it('shows a view-only timeline with nothing to press (TL-FR-48)', () => {
      const timeline = buildDreamTimeline(dream, goals, steps, tasks, TODAY);
      renderPage(<TimelineView timeline={timeline} label="Shared" initialExpanded={new Set(['dream-1'])} onOpen={vi.fn()} readOnly today={TODAY} />);
      const region = within(screen.getByRole('region', { name: 'Shared' }));
      expect(region.getByRole('img', { name: /^Goal G-001 Prepare a concept note/ })).toBeInTheDocument();
      expect(region.queryByRole('button', { name: /^Goal G-001/ })).not.toBeInTheDocument();
      expect(region.queryByRole('button', { name: 'Prepare a concept note' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Move dates' })).not.toBeInTheDocument();
    });
  });

  describe('row actions: add, edit, archive and restore', () => {
    function renderWithActions(rowTasks = tasks) {
      const handlers = { onOpen: vi.fn(), onQuickAdd: vi.fn(), onArchive: vi.fn(), onRestore: vi.fn() };
      renderPage(<VisionMapTimeline dream={dream} goals={goals} steps={steps} tasks={rowTasks} today={TODAY} {...handlers} />);
      return { ...handlers, region: within(screen.getByRole('region', { name: 'Timeline of Become a researcher' })) };
    }

    it('offers Add, Edit and Archive on every live level, and no Add on a task', async () => {
      const { onQuickAdd, onOpen, onArchive, region } = renderWithActions();

      await userEvent.click(region.getByRole('button', { name: 'Actions for Become a researcher' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Add goal' }));
      expect(onQuickAdd).toHaveBeenCalledWith(expect.objectContaining({ kind: 'dream', id: 1, title: 'Become a researcher' }));

      await userEvent.click(region.getByRole('button', { name: 'Actions for Prepare a concept note' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
      expect(onOpen).toHaveBeenCalledWith('goal', 10);

      await userEvent.click(region.getByRole('button', { name: 'Actions for Search literature' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
      expect(onArchive).toHaveBeenCalledWith(expect.objectContaining({ kind: 'step', id: 20 }));

      await userEvent.click(region.getByRole('button', { name: 'Actions for Summarise findings' }));
      expect(screen.queryByRole('menuitem', { name: /^Add/ })).not.toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    });

    it('offers only Restore on an archived row', async () => {
      const archivedTasks = [tasks[0], { ...tasks[1], archived: true }];
      const { onRestore, region } = renderWithActions(archivedTasks);
      await userEvent.click(region.getByRole('button', { name: 'Actions for Summarise findings' }));
      expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
      expect(onRestore).toHaveBeenCalledWith(expect.objectContaining({ kind: 'task', id: 31 }));
    });

    it('keeps New dream off the timeline toolbar (FR-49-02)', () => {
      renderWithActions();
      expect(screen.queryByRole('button', { name: 'New dream' })).not.toBeInTheDocument();
    });
  });

  describe('full-width calendar across zoom levels', () => {
    const shortDream = aDream({
      id: 2,
      code: 'D-002',
      title: 'One-month sprint',
      commitmentStartDate: '2026-11-01',
      targetDate: '2026-11-30',
    });
    const shortGoal = aGoal({ id: 11, dreamId: 2, code: 'G-002', title: 'Ship draft', targetDate: '2026-11-30' });

    /** These tests start at a fixed zoom; a dream's Timeline opens on 2 weeks otherwise (FR-124-10). */
    function startAt(zoom: string, dreamId = 2) {
      localStorage.setItem(`vision-map:timeline-view:${dreamId}`, JSON.stringify({ zoom, quick: [], table: false, expanded: null, hidden: [] }));
    }

    async function chooseZoom(name: string) {
      await userEvent.click(screen.getByRole('button', { name: /^Zoom:/ }));
      await userEvent.click(screen.getByRole('menuitemradio', { name }));
    }

    function mockTimelineWidth(width = 1200) {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList?.contains('vm-timeline__scroll') ? width : 0;
      });
    }

    afterEach(() => {
      vi.restoreAllMocks();
      localStorage.removeItem('vision-map:timeline-label-width');
    });

    it('shows its period in the width of the calendar, and Previous and Next move by it (FR-124-08, FR-124-09, AC-124-03)', async () => {
      mockTimelineWidth(1200);
      const shortStep = aStep({ id: 21, goalId: 11, code: 'S-002', title: 'Outline', targetDate: '2026-11-20' });
      const shortTask = aTask({ id: 32, stepId: 21, code: 'T-003', title: 'Write bullets', startDate: '2026-11-10', dueDate: '2026-11-20' });
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[shortStep]} tasks={[shortTask]} onOpen={vi.fn()} today={TODAY} />);
      const region = screen.getByRole('region', { name: 'Timeline of One-month sprint' });
      const inView = () => document.querySelector('.vm-days-in-view')?.textContent;

      // Two weeks, with today (15 November) after about a third.
      expect(inView()).toBe('Nov 11 – Nov 24, 2026');
      expect(region.querySelectorAll('.vm-timeline__grid-tick--weekend').length).toBeGreaterThan(0);
      await userEvent.click(screen.getByRole('button', { name: 'Next period' }));
      expect(inView()).toBe('Nov 25 – Dec 8, 2026');
      expect(document.querySelector('[data-paged]')).toHaveTextContent('Nov 25 – Dec 8, 2026');
      await userEvent.click(screen.getByRole('button', { name: 'Previous period' }));
      expect(inView()).toBe('Nov 11 – Nov 24, 2026');

      await chooseZoom('Week');
      expect(inView()).toBe('Nov 13 – Nov 19, 2026');
      await chooseZoom('Month');
      expect(inView()).toBe('Nov 5 – Dec 4, 2026');
      await chooseZoom('Quarter');
      expect(inView()).toBe('Oct 12, 2026 – Jan 10, 2027');
      expect(within(region).getByText('November 2026')).toBeInTheDocument();
      await chooseZoom('Year');
      expect(inView()).toBe('Jul 1, 2026 – Jun 30, 2027');
      expect(within(region).getAllByText('Nov').length).toBeGreaterThan(0);
      await userEvent.click(screen.getByRole('button', { name: 'Next period' }));
      expect(inView()).toBe('Jul 1, 2027 – Jun 29, 2028');
      await userEvent.click(screen.getByRole('button', { name: 'Today' }));
      expect(inView()).toBe('Jul 1, 2026 – Jun 30, 2027');
    });

    it('opens a view saved before V124 on the zoom nearest to it (FR-124-10)', () => {
      startAt('month');
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[]} tasks={[]} onOpen={vi.fn()} today={TODAY} />);
      expect(screen.getByRole('button', { name: 'Zoom: Quarter' })).toBeInTheDocument();
    });

    it('writes the title in a bar only when there is room, and always the percentage (FR-124-15)', () => {
      mockTimelineWidth(1200);
      const shortStep = aStep({ id: 21, goalId: 11, code: 'S-002', title: 'Outline', targetDate: '2026-11-20' });
      const oneDay = aTask({ id: 32, stepId: 21, code: 'T-003', title: 'Write bullets', startDate: '2026-11-16', dueDate: '2026-11-16', progressPercent: 40 });
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[shortStep]} tasks={[oneDay]} onOpen={vi.fn()} today={TODAY} />);
      const region = screen.getByRole('region', { name: 'Timeline of One-month sprint' });
      const row = (key: string) => region.querySelector(`[data-row-key="${key}"]`) as HTMLElement;
      expect(within(row('goal-11')).getAllByText('Ship draft')).toHaveLength(2);
      expect(within(row('task-32')).getAllByText('Write bullets')).toHaveLength(1);
      expect(within(row('task-32')).getByText('40%')).toBeInTheDocument();
    });

    it('has a button with the date of a bar out of view, which brings it there (FR-124-19, AC-124-10)', async () => {
      mockTimelineWidth(1200);
      const farStep = aStep({ id: 21, goalId: 11, code: 'S-002', title: 'Outline', startDate: '2027-01-14', targetDate: '2027-01-20' });
      const past = aStep({ id: 22, goalId: 11, code: 'S-003', title: 'Look back', startDate: '2026-10-01', targetDate: '2026-10-20' });
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[farStep, past]} tasks={[]} onOpen={vi.fn()} today={TODAY} />);
      expect(screen.getByRole('button', { name: 'Oct 20: show the bar of Look back' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Jan 14, 2027: show the bar of Outline' }));
      expect(screen.queryByRole('button', { name: /show the bar of Outline/ })).not.toBeInTheDocument();
      await waitFor(() => expect(screen.getByRole('button', { name: /^Step S-002 Outline/ })).toHaveFocus());
    });

    it('draws only the rows near the screen in a long plan, and moves on to the others (NFR-124-04)', async () => {
      mockTimelineWidth(1200);
      const step = aStep({ id: 21, goalId: 11, code: 'S-002', title: 'Outline', targetDate: '2026-11-20' });
      const many = Array.from({ length: 200 }, (_, at) => aTask({ id: 100 + at, stepId: 21, title: `Piece ${at + 1}`, dueDate: '2026-11-20' }));
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[step]} tasks={many} onOpen={vi.fn()} today={TODAY} />);
      await userEvent.click(screen.getByRole('button', { name: 'Fold' }));
      await userEvent.click(screen.getByRole('menuitem', { name: 'Expand all' }));
      const region = screen.getByRole('region', { name: 'Timeline of One-month sprint' });
      expect(region.querySelectorAll('[data-row-key]').length).toBeLessThan(80);
      screen.getByRole('button', { name: /^Dream D-002/ }).focus();
      await userEvent.keyboard('{End}');
      await waitFor(() => expect(screen.getByRole('button', { name: /^Task .* Piece 200,/ })).toHaveFocus());
    });

    it('lets the user drag or arrow-resize the middle divider to see full row titles', async () => {
      localStorage.removeItem('vision-map:timeline-label-width');
      mockTimelineWidth(1200);
      vi.stubGlobal('PointerEvent', class extends MouseEvent {
        pointerId: number;
        constructor(type: string, init: PointerEventInit = {}) {
          super(type, init);
          this.pointerId = init.pointerId ?? 1;
        }
      });
      renderPage(<VisionMapTimeline dream={shortDream} goals={[shortGoal]} steps={[]} tasks={[]} onOpen={vi.fn()} today={TODAY} />);
      const region = screen.getByRole('region', { name: 'Timeline of One-month sprint' });
      const resizer = within(region).getByRole('button', { name: 'Resize title column' });
      const stickyFrame = resizer.parentElement as HTMLElement;
      expect(Number.parseFloat(getComputedStyle(stickyFrame).width)).toBe(360);

      // Drag right by 180 px to reveal longer titles.
      fireEvent.pointerDown(resizer, { button: 0, clientX: 300 });
      fireEvent.pointerMove(window, { clientX: 480 });
      fireEvent.pointerUp(window);
      expect(Number.parseFloat(getComputedStyle(stickyFrame).width)).toBe(540);

      // Keyboard arrows adjust width; double-clicking resets to the default 360 px.
      resizer.focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(Number.parseFloat(getComputedStyle(stickyFrame).width)).toBe(520);

      fireEvent.doubleClick(resizer);
      expect(Number.parseFloat(getComputedStyle(stickyFrame).width)).toBe(360);
    });
  });
});
