import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchRecords, type SearchKind, type SearchResult } from '../../api/searchApi';
import { CommandPalette } from './CommandPalette';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { role: 'USER' } }) }));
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
    for (const name of ['Appearance', 'Timeline', 'Dream Coach', 'Issue Reports']) {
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
      expect(screen.queryByText('No matches.')).not.toBeInTheDocument();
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
      expect(await screen.findByText('No matches.')).toBeInTheDocument();
      await act(async () => answers.zqa([found('TASK', 1, 'Old answer')]));
      expect(screen.queryByText('Old answer')).not.toBeInTheDocument();
    });
  });
});
