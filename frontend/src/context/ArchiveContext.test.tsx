import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import { Button } from '../components/common/Button';
import { ArchivedBelowNotice } from '../components/common/ArchivedBelowNotice';
import { anImpact, aRestore, counts, mockArchiveApi } from '../test/archive';
import { expectErrorInDialog } from '../test/dialogErrors';
import { currentLocation, renderPage } from '../test/render';
import { useArchive, type RestoreItem } from './ArchiveContext';

vi.mock('../api/archiveApi');

const goal: RestoreItem = { kind: 'GOAL', id: 10 };
const step: RestoreItem = { kind: 'STEP', id: 20 };

function Harness({ items, topItems, title, onChanged }: { items: RestoreItem[]; topItems?: RestoreItem[]; title?: string; onChanged: () => void }) {
  const archives = useArchive();
  return (
    <>
      <Button onClick={() => void archives.restore({ token: 'token', items, topItems, title, onChanged }).catch(() => undefined)}>restore</Button>
      <Button onClick={() => archives.announceArchived({ token: 'token', items, message: 'Archived.', onChanged })}>archived</Button>
    </>
  );
}

function open(props: Partial<Parameters<typeof Harness>[0]> = {}) {
  const onChanged = vi.fn();
  renderPage(<Harness items={[goal]} title="Learn AI tools" onChanged={onChanged} {...props} />);
  return onChanged;
}

const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }));

describe('archive and restore from every page (V102 WP1)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    mockArchiveApi();
  });

  it('says what came back, and Undo archives exactly those records again (FR-102-05, FR-102-27)', async () => {
    const records = [{ kind: 'GOAL' as const, id: 10, group: 'g', reason: 'why' }, { kind: 'TASK' as const, id: 30, group: 'g', reason: null }];
    vi.mocked(archiveApi.restoreRecords).mockResolvedValue(aRestore({ restored: counts({ goals: 1, steps: 2, tasks: 6 }), records }));
    const onChanged = open();
    await click('restore');
    expect(await screen.findByText('Restored: 1 goal, 2 steps, 6 tasks.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restore all' })).not.toBeInTheDocument();
    await click('Undo');
    expect(archiveApi.undoRestore).toHaveBeenCalledWith('token', records);
    expect(await screen.findByText('Archived again.')).toBeInTheDocument();
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it('offers Restore all when others of the group stay archived (FR-102-04)', async () => {
    vi.mocked(archiveApi.restoreRecords).mockResolvedValueOnce(aRestore({
      restored: counts({ goals: 1, steps: 1, tasks: 1 }), stillArchived: counts({ steps: 1, tasks: 5 }), openGroups: ['GOAL:10:x'],
    }));
    open({ items: [{ kind: 'TASK', id: 30 }] });
    await click('restore');
    expect(await screen.findByText('Restored: 1 goal, 1 step, 1 task. Archived with it and still archived: 1 step, 5 tasks.')).toBeInTheDocument();
    expect(archiveApi.getRestoreImpact).not.toHaveBeenCalled();
    await click('Restore all');
    expect(archiveApi.restoreRecords).toHaveBeenLastCalledWith('token', { groups: ['GOAL:10:x'] });
  });

  it('asks about records from before V102, and keeps a refusal in the question (D-102-3)', async () => {
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ steps: 2, tasks: 6 }), ask: true }));
    open();
    await click('restore');
    const dialog = within(await screen.findByRole('dialog', { name: /Restore "Learn AI tools"/ }));
    expect(dialog.getByText('2 steps and 6 tasks under this goal are archived too. Restore them as well?')).toBeInTheDocument();
    expect(archiveApi.restoreRecords).not.toHaveBeenCalled();
    vi.mocked(archiveApi.restoreRecords).mockRejectedValueOnce(new Error('Not now.'));
    await userEvent.click(dialog.getByRole('button', { name: 'Restore all' }));
    await expectErrorInDialog('Not now.');
    await userEvent.click(dialog.getByRole('button', { name: 'Restore all' }));
    expect(archiveApi.restoreRecords).toHaveBeenLastCalledWith('token', { items: [goal], includeBelow: true });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([
    ['VISION_AREA', 'Only the vision area', '1 task under this vision area is archived too. Restore it as well?'],
    ['DREAM', 'Only the dream', '1 task under this dream is archived too. Restore it as well?'],
    ['GOAL', 'Only the goal', '1 task under this goal is archived too. Restore it as well?'],
    ['STEP', 'Only the step', '1 task under this step is archived too. Restore it as well?'],
  ] as const)('restores only the %s when the person says so', async (kind, button, question) => {
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ tasks: 1 }), ask: true }));
    open({ items: [{ kind, id: 1 }] });
    await click('restore');
    expect(await screen.findByText(question)).toBeInTheDocument();
    await click(button);
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind, id: 1 }], includeBelow: false });
  });

  it('asks once for a selection, and not when everything below is ticked too', async () => {
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ steps: 1 }), ask: true }));
    open({ items: [goal, step], topItems: [goal], title: undefined });
    await click('restore');
    await waitFor(() => expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [goal, step] }));

    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ steps: 1, tasks: 3 }), ask: true }));
    await click('restore');
    const dialog = within(await screen.findByRole('dialog', { name: /Restore selected/ }));
    expect(dialog.getByText('1 step and 3 tasks under these records are archived too. Restore them as well?')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(archiveApi.restoreRecords).toHaveBeenCalledTimes(1);
  });

  it('undoes the archive of several records in one request (FR-102-29), and says why when it cannot', async () => {
    open({ items: [goal, step] });
    await click('archived');
    vi.mocked(archiveApi.restoreRecords).mockRejectedValueOnce(new Error('Server is down.'));
    await click('Undo');
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [goal, step] });
    expect(await screen.findByRole('alert')).toHaveTextContent('Server is down.');
  });

  it('says so when it is not archived any more', async () => {
    vi.mocked(archiveApi.restoreRecords).mockResolvedValue(aRestore({ restored: counts(), records: [] }));
    open();
    await click('archived');
    await click('Undo');
    expect(await screen.findByText('Nothing to restore. It is not archived any more.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });
});

describe('what an earlier Restore left behind (FR-102-08, AC-102-06)', () => {
  const show = (onChanged = vi.fn()) => renderPage(<ArchivedBelowNotice token="token" kind="STEP" id={20} dreamId={1} onChanged={onChanged} />);

  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    mockArchiveApi();
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ tasks: 6 }) }));
  });

  it('leads to them, and is offered once', async () => {
    const { unmount } = show();
    expect(await screen.findByText('6 tasks under this step are still archived.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Look at them' }));
    expect(currentLocation()).toBe('/dreams/1?archived=1');
    unmount();
    show();
    expect(screen.queryByText(/still archived/)).not.toBeInTheDocument();
    expect(archiveApi.getRestoreImpact).toHaveBeenCalledTimes(1);
  });

  it('restores all of them, or leaves them', async () => {
    const onChanged = vi.fn();
    const { unmount } = show(onChanged);
    vi.mocked(archiveApi.restoreRecords).mockRejectedValueOnce(new Error('Try later.'));
    await click('Restore all');
    expect(await screen.findByText('Try later.')).toBeInTheDocument();
    await click('Restore all');
    expect(archiveApi.restoreRecords).toHaveBeenLastCalledWith('token', { items: [{ kind: 'STEP', id: 20 }], includeBelow: true });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    unmount();
    localStorage.clear();
    show();
    await click('Leave them archived');
    expect(screen.queryByText(/still archived/)).not.toBeInTheDocument();
  });

  it('says nothing when nothing was left behind', async () => {
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact());
    show();
    await waitFor(() => expect(archiveApi.getRestoreImpact).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: 'Look at them' })).not.toBeInTheDocument();
  });
});
