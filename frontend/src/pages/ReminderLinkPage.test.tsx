import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../api/reminderLinkApi';
import type { ReminderLink } from '../api/reminderLinkApi';
import { currentLocation, renderPage } from '../test/render';
import { ReminderLinkPage } from './ReminderLinkPage';

vi.mock('../api/reminderLinkApi');

const READY: ReminderLink = {
  state: 'READY', action: 'DONE', title: 'Draft the title', reason: null, openPath: '/tasks/7', pastStepDate: false, canUndo: false, language: 'en',
};
const open = () => renderPage(<ReminderLinkPage />, { route: '/reminder#the-token', auth: { token: null, user: null } });

describe('ReminderLinkPage (V87)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getReminderLink).mockResolvedValue(READY);
  });
  afterEach(() => vi.useRealTimers());

  it('names the item and changes nothing until the one press, then offers Undo', async () => {
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...READY, state: 'DONE', canUndo: true });
    vi.mocked(api.undoReminderLink).mockResolvedValue({ ...READY, state: 'UNDONE' });
    open();
    expect(await screen.findByText('Draft the title')).toBeInTheDocument();
    expect(api.getReminderLink).toHaveBeenCalledWith('the-token');
    expect(api.pressReminderLink).not.toHaveBeenCalled();
    expect(document.head.querySelector('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');

    await userEvent.click(screen.getByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByText('Done: Draft the title')).toHaveAttribute('role', 'status');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Undone. Everything is as it was before.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open today' }));
    expect(currentLocation()).toBe('/today');
  });

  it('says that a moved task is now after its step date, and stops offering Undo after ten minutes', async () => {
    const move: ReminderLink = { ...READY, action: 'MOVE' };
    vi.mocked(api.getReminderLink).mockResolvedValue(move);
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...move, state: 'DONE', pastStepDate: true, canUndo: true });
    open();
    const button = await screen.findByRole('button', { name: 'Move to tomorrow' });
    vi.useFakeTimers();
    await act(async () => fireEvent.click(button));
    expect(screen.getByText("This is now after its step's date.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(10 * 60_000));
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('says why the app refused a change and opens the record', async () => {
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...READY, state: 'REFUSED', reason: 'A complex step needs tasks.' });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByText('A complex step needs tasks.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(currentLocation()).toBe('/tasks/7');
  });

  it('turns reminders off in the language of the person', async () => {
    const off: ReminderLink = { ...READY, action: 'TURN_OFF', title: null, openPath: null, language: 'km', kind: null };
    vi.mocked(api.getReminderLink).mockResolvedValue(off);
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...off, state: 'DONE', choice: 'ALL', canUndo: true });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'បិទទាំងអស់' }));
    expect(api.pressReminderLink).toHaveBeenCalledWith('the-token', 'ALL');
    expect(await screen.findByText(/ការរំលឹករបស់អ្នកបានបិទ/)).toBeInTheDocument();
  });

  it.each([
    ['Turn off only this kind: Evening message', 'KIND', 'Off: Evening message. Your other reminders still come.'],
    ['Pause for a week', 'PAUSE', 'Your reminders are paused until Jan 5, 2020. Then they start again by themselves.'],
  ] as const)('offers fewer reminders in one press: %s (V118 FR-118-27)', async (button, choice, text) => {
    const off: ReminderLink = { ...READY, action: 'TURN_OFF', title: null, openPath: null, kind: 'EVENING' };
    vi.mocked(api.getReminderLink).mockResolvedValue(off);
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...off, state: 'DONE', choice, pausedUntil: '2020-01-05', canUndo: true });
    open();
    await userEvent.click(await screen.findByRole('button', { name: button }));
    expect(api.pressReminderLink).toHaveBeenCalledWith('the-token', choice);
    expect(await screen.findByText(text)).toHaveAttribute('role', 'status');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it.each([
    ['EXPIRED', 'This link has ended. Links in a reminder work for 48 hours.'],
    ['USED', 'This link was already used.'],
    ['ITEM_DONE', 'This is already done.'],
    ['ITEM_MOVED', 'The date of this item changed after the reminder, so nothing was changed.'],
    ['ITEM_GONE', 'This item is archived, so nothing was changed.'],
    ['REMINDERS_OFF', 'Your reminders are off.'],
    ['TOO_LATE_TO_UNDO', 'This can no longer be undone here. Open the app to change it.'],
    ['UNKNOWN', 'This link does not work. Open the app instead.'],
  ] as const)('says why a link ended: %s', async (state, text) => {
    vi.mocked(api.getReminderLink).mockResolvedValue({ ...READY, state, title: null });
    open();
    expect(await screen.findByText(text)).toBeInTheDocument();
    // V114: besides the language switch, one way on.
    expect(document.querySelectorAll('.auth-card button:not(.language-switch button)')).toHaveLength(1);
  });

  it('offers another try when the server cannot be reached, and says when a press failed', async () => {
    vi.mocked(api.getReminderLink).mockRejectedValueOnce(new Error('Unable to reach the server.'));
    vi.mocked(api.pressReminderLink).mockRejectedValue(new Error('Too many tries. Wait a minute and open the link again.'));
    open();
    expect(await screen.findByText('Unable to reach the server.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByText('Too many tries. Wait a minute and open the link again.')).toBeInTheDocument();
  });
});

describe('Next Monday from a reminder (V112, FR-112-34)', () => {
  it('moves to next Monday on its own button and says so', async () => {
    const move: ReminderLink = { ...READY, action: 'MOVE' };
    vi.mocked(api.getReminderLink).mockResolvedValue(move);
    vi.mocked(api.pressReminderLink).mockResolvedValue({ ...move, state: 'DONE', canUndo: true });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Next Monday' }));
    expect(api.pressReminderLink).toHaveBeenCalledWith('the-token', undefined, true);
    expect(await screen.findByText(/Moved to next Monday/)).toBeInTheDocument();
  });
});
