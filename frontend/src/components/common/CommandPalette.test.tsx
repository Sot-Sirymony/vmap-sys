import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchRecords, type SearchKind, type SearchResult } from '../../api/searchApi';
import { CommandPalette } from './CommandPalette';

const session = vi.hoisted(() => ({ token: 'token', user: { role: 'USER' }, logout: vi.fn() }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => session }));
vi.mock('../../api/searchApi', () => ({ searchRecords: vi.fn() }));
vi.mock('../../api/navApi', () => ({
  getSidebarChoices: vi.fn(async () => ({ hiddenGroups: [], hiddenLinks: ['/journal'], pinned: [], signalsOff: [] })),
  saveSidebarChoices: vi.fn(),
}));
vi.mock('../../api/growthApi', () => ({ getGrowthSettings: vi.fn(async () => ({ hideWisdom: false })), saveGrowthSettings: vi.fn() }));

function Where() {
  const location = useLocation();
  return <p>At {location.pathname}{location.search}</p>;
}

function renderAgain(onClose = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={['/start']}>
      <Routes><Route path="*" element={<><Where /><CommandPalette open onClose={onClose} onShowShortcuts={vi.fn()} /></>} /></Routes>
    </MemoryRouter>,
  );
}

function renderPalette(onClose = vi.fn()) {
  renderAgain(onClose);
  return onClose;
}

describe('CommandPalette (FR-29.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(searchRecords).mockResolvedValue([]);
  });

  it('still finds pages that moved out of the sidebar (V37 D-37-6)', async () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'Command palette search' });
    for (const name of ['Appearance', 'Timeline', 'Assistant', 'Issue Reports']) {
      await userEvent.clear(search);
      await userEvent.type(search, name);
      // V105: a settings page's topics are listed too, so the page is matched by its own name.
      expect(screen.getByRole('option', { name: new RegExp(`^${name}\\s*(Hidden from sidebar)?$`) })).toBeInTheDocument();
    }
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('At /issue-reports')).toBeInTheDocument();
  });

  it('marks a page the person hid from the sidebar (V77 FR-77-11)', async () => {
    renderPalette();
    const search = screen.getByRole('combobox', { name: 'Command palette search' });
    await userEvent.type(search, 'Journal');
    expect(await screen.findByRole('option', { name: /Journal.*Hidden from sidebar/ })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, 'Insights');
    expect(screen.getByRole('option', { name: /Insights/ })).not.toHaveTextContent('Hidden from sidebar');
  });

  it('moves through matches with the arrow keys in the search box and runs the chosen one with Enter', async () => {
    const onClose = renderPalette();
    const search = screen.getByRole('combobox', { name: 'Command palette search' });
    expect(search).toHaveFocus();

    await userEvent.type(search, 'new');
    const first = screen.getByRole('option', { name: /New vision area/ });
    expect(first).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: /New dream/ })).toHaveAttribute('aria-selected', 'true');
    expect(search).toHaveAttribute('aria-activedescendant', 'palette-option-new-dream');
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(first).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByText('At /dreams?create=dream')).toBeInTheDocument();
  });

  describe('pages by one’s own words (V117)', () => {
    const box = () => screen.getByRole('combobox', { name: 'Command palette search' });
    const options = () => screen.queryAllByRole('option').map((option) => option.textContent);

    beforeEach(() => {
      sessionStorage.clear();
      session.user = { role: 'USER' };
    });

    it('says by which word a page was found, and opens it (FR-117-07)', async () => {
      renderPalette();
      await userEvent.type(box(), 'calendar');
      await userEvent.click(screen.getByRole('option', { name: 'Timeline · calendar' }));
      expect(screen.getByText('At /vision-map/timeline')).toBeInTheDocument();
    });

    it('shows five pages, then all of them in the window (FR-117-11)', async () => {
      const onClose = renderPalette();
      await userEvent.type(box(), 're');
      const pages = screen.getByRole('group', { name: 'Go to' });
      const more = within(pages).getByRole('option', { name: /^Show all pages \(\d+\)$/ });
      const count = Number(/\d+/.exec(more.textContent ?? '')?.[0]);
      expect(within(pages).getAllByRole('option')).toHaveLength(6);
      await userEvent.click(more);
      expect(onClose).not.toHaveBeenCalled();
      expect(within(pages).getAllByRole('option')).toHaveLength(count);
      // The sixth page now stands where the line was.
      expect(within(pages).getAllByRole('option')[5]).toHaveAttribute('aria-selected', 'true');
    });

    it('offers every page when nothing fits (FR-117-14)', async () => {
      renderPalette();
      await userEvent.type(box(), 'zzz');
      expect(await screen.findByText('Nothing found for "zzz".')).toBeInTheDocument();
      expect(options()).toEqual(['Show all pages']);
      await userEvent.keyboard('{Enter}');
      expect(options().length).toBeGreaterThan(40);
      await userEvent.type(box(), 'z');
      await waitFor(() => expect(options()).toEqual(['Show all pages']));
    });

    it('shows the last pages first, without the open one and without repeating them (FR-117-12)', () => {
      sessionStorage.setItem('vms.search.lastPages', JSON.stringify(['/insights', '/tasks', '/settings/users', '/gone']));
      renderPalette();
      const last = within(screen.getByRole('group', { name: 'Last opened' })).getAllByRole('option').map((option) => option.textContent);
      // No admin page, though it stands in the list (FR-117-13).
      expect(last).toEqual(['Insights', 'Tasks']);
      expect(options().filter((name) => name === 'Tasks')).toHaveLength(1);
      expect(options()).toContain('Today');
    });

    it('never offers an admin page to a participant, and does to an admin (FR-117-13)', async () => {
      const { unmount } = renderAgain();
      for (const word of ['users', 'roles', 'permissions', 'audit', 'edit lessons', 'translations', 'cohorts']) {
        await userEvent.clear(box());
        await userEvent.type(box(), word);
        expect(options().filter((name) => /^(Users|Roles|Cohorts|Security log|Module content|Interface text)/.test(name ?? ''))).toEqual([]);
      }
      unmount();
      session.user = { role: 'ADMIN' };
      renderAgain();
      await userEvent.type(box(), 'edit lessons');
      expect(options()).toContain('Module content · edit lessons');
    });

    it('logs out only when that line is chosen, and opens the blocked tasks (FR-117-10)', async () => {
      const onClose = renderPalette();
      await userEvent.type(box(), 'blocked');
      await userEvent.click(screen.getByRole('option', { name: 'Blocked tasks' }));
      expect(screen.getByText('At /tasks?status=BLOCKED')).toBeInTheDocument();
      await userEvent.clear(box());
      await userEvent.type(box(), 'sign out');
      expect(session.logout).not.toHaveBeenCalled();
      expect(screen.getByRole('option', { name: 'Log out · sign out' })).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{Enter}');
      expect(session.logout).toHaveBeenCalledOnce();
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('records of the plan (V98)', () => {
    const box = () => screen.getByRole('combobox', { name: 'Command palette search' });
    const found = (kind: SearchKind, id: number, title: string, parentTitle: string | null = null, code: string | null = null): SearchResult =>
      ({ kind, id, code, title, parentTitle });

    it.each([
      ['VISION_AREA', 'Vision Areas', '/dreams?visionAreaId=7', '/vision-areas'],
      ['DREAM', 'Dreams', '/dreams/7', '/dreams'],
      ['GOAL', 'Goals', '/goals?open=7&openKind=goal', '/goals'],
      ['STEP', 'Steps', '/steps?open=7&openKind=step', '/steps'],
      ['TASK', 'Tasks', '/tasks?open=7&openKind=task', '/tasks'],
      ['OBSTACLE', 'Obstacles', '/obstacles?open=7&openKind=obstacle', '/obstacles'],
      ['PARTNER', 'People', '/partners?open=7&openKind=partner', '/partners'],
      ['RESOURCE', 'Resources', '/helpers?open=7&openKind=helper', '/helpers'],
      ['MESSAGE', 'Requests', '/communication?open=7&openKind=message', '/communication'],
    ] as const)('groups %s under %s, opens the record, and Show all opens the list (FR-98-20, FR-98-22)', async (kind, label, address, list) => {
      vi.mocked(searchRecords).mockResolvedValue([found(kind, 7, 'Quiet lantern', 'Where it belongs', 'X-007')]);
      const { unmount } = renderAgain();
      await userEvent.type(box(), 'lantern & 50%');
      const group = await screen.findByRole('group', { name: label });
      await userEvent.click(within(group).getByRole('option', { name: 'X-007 Quiet lantern Where it belongs' }));
      expect(screen.getByText(`At ${address}`)).toBeInTheDocument();
      unmount();

      renderAgain();
      await userEvent.type(box(), 'lantern & 50%');
      await userEvent.click(await screen.findByRole('option', { name: `Show all in ${label}` }));
      expect(screen.getByText(`At ${list}?q=lantern+%26+50%25`)).toBeInTheDocument();
    });

    it('asks from two letters on, says it is searching, and announces the number of results (FR-98-23, NFR-98-04)', async () => {
      let answer: (results: SearchResult[]) => void = () => undefined;
      vi.mocked(searchRecords).mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
      renderPalette();
      await userEvent.type(box(), 'z');
      expect(screen.getByRole('status')).toHaveTextContent('0 results');
      await new Promise((resolve) => { setTimeout(resolve, 300); });
      expect(searchRecords).not.toHaveBeenCalled();

      await userEvent.type(box(), 'zx');
      expect(screen.getByRole('status')).toHaveTextContent('Searching…');
      expect(screen.queryByText(/^Nothing found/)).not.toBeInTheDocument();
      await waitFor(() => expect(searchRecords).toHaveBeenCalledExactlyOnceWith('token', 'zzx'));
      act(() => answer([found('TASK', 1, 'Zzx one'), found('TASK', 2, 'Zzx two')]));
      expect(await screen.findByText('2 results')).toHaveAttribute('role', 'status');
    });

    it('reaches the records with the keyboard', async () => {
      vi.mocked(searchRecords).mockResolvedValue([found('GOAL', 3, 'Lantern'), found('TASK', 5, 'Lantern oil')]);
      renderPalette();
      await userEvent.type(box(), 'lantern');
      await screen.findByRole('option', { name: 'Lantern oil' });
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      expect(box()).toHaveAttribute('aria-activedescendant', 'palette-option-TASK-5');
      await userEvent.keyboard('{Enter}');
      expect(screen.getByText('At /tasks?open=5&openKind=task')).toBeInTheDocument();
    });

    it('says when the search failed; pages still work and Try again asks once more (FR-98-24)', async () => {
      vi.mocked(searchRecords).mockRejectedValueOnce(new Error('down'));
      renderPalette();
      await userEvent.type(box(), 'goals');
      expect(await screen.findByRole('alert')).toHaveTextContent('Your records could not be searched. Pages and actions still work.');
      expect(screen.getByRole('option', { name: 'Goals' })).toBeInTheDocument();

      vi.mocked(searchRecords).mockResolvedValue([found('STEP', 9, 'Write the goals down')]);
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByRole('option', { name: 'Write the goals down' })).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('never shows a slow answer for older text', async () => {
      const answers: Record<string, (results: SearchResult[]) => void> = {};
      vi.mocked(searchRecords).mockImplementation((_token, text) => new Promise((resolve) => { answers[text] = resolve; }));
      renderPalette();
      await userEvent.type(box(), 'zqa');
      await waitFor(() => expect(answers.zqa).toBeDefined());
      await userEvent.type(box(), 'b');
      await waitFor(() => expect(answers.zqab).toBeDefined());
      act(() => answers.zqab([]));
      expect(await screen.findByText('Nothing found for "zqab".')).toBeInTheDocument();
      await act(async () => answers.zqa([found('TASK', 1, 'Old answer')]));
      expect(screen.queryByText('Old answer')).not.toBeInTheDocument();
    });
  });
});
