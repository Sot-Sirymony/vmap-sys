import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGratitudeEntry } from '../../api/gratitudeEntryApi';
import { getDailyLog, saveDailyLog } from '../../api/growthApi';
import { createReview } from '../../api/reviewApi';
import type { DailyLog } from '../../types/growth';
import type { Review } from '../../types/vision';
import { CloseDayDialog } from './CloseDayDialog';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 1 } }) }));
const wisdom = vi.hoisted(() => ({ hidden: false }));
vi.mock('../../hooks/useHideWisdom', () => ({ useHideWisdom: () => wisdom }));
vi.mock('../../api/gratitudeEntryApi', () => ({ createGratitudeEntry: vi.fn() }));
vi.mock('../../api/growthApi', () => ({ getDailyLog: vi.fn(), saveDailyLog: vi.fn() }));
vi.mock('../../api/reviewApi', () => ({ createReview: vi.fn(), getReview: vi.fn(), updateReview: vi.fn() }));

const DATE = '2026-12-19';
const day = { done: [], late: [], blocked: [], movedOrStarted: [], firstTomorrow: null };
const log = { date: DATE, today: DATE, chapter: 19, read: true, entry: null } as unknown as DailyLog;
const review = { id: 9, reviewType: 'DAILY', reviewDate: `${DATE}T20:00:00` } as Review;

function renderDialog() {
  const onSaved = vi.fn();
  render(<CloseDayDialog token="token" date={DATE} day={day} onClose={vi.fn()} onSaved={onSaved} />);
  return { onSaved, dialog: screen.getByRole('dialog', { name: 'Close the day' }) };
}

describe('Close the day in three parts (V71, FR-71-04, FR-71-05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    wisdom.hidden = false;
    vi.mocked(getDailyLog).mockResolvedValue(log);
    vi.mocked(createReview).mockResolvedValue(review);
    vi.mocked(saveDailyLog).mockResolvedValue(log);
    vi.mocked(createGratitudeEntry).mockResolvedValue({} as never);
  });

  it('saves the review, the reflection and the gratitude note to their own records', async () => {
    const { onSaved, dialog } = renderDialog();
    expect(await within(dialog).findByText('2. Reflect (Daily Log)')).toBeInTheDocument();
    expect(within(dialog).getByText('3. Gratitude (optional)')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Partly' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Lesson' }), 'Start earlier');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'One thing I am grateful for today' }), 'A quiet morning');
    await userEvent.click(screen.getByRole('button', { name: 'Save and close the day' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(review));
    expect(createReview).toHaveBeenCalledWith('token', expect.objectContaining({ reviewType: 'DAILY' }), expect.any(String));
    expect(saveDailyLog).toHaveBeenCalledWith('token', DATE, { applied: 'PARTLY', lesson: 'Start earlier', whatHappened: '' });
    expect(createGratitudeEntry).toHaveBeenCalledWith('token', { category: 'OTHER', description: 'A quiet morning' }, expect.any(String));
  });

  it('keeps what saved when one part fails, and retries only that part', async () => {
    vi.mocked(createGratitudeEntry).mockRejectedValueOnce(new Error('Server busy'));
    const { onSaved, dialog } = renderDialog();
    await within(dialog).findByText('2. Reflect (Daily Log)');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'One thing I am grateful for today' }), 'Family');
    await userEvent.click(screen.getByRole('button', { name: 'Save and close the day' }));

    expect(await within(dialog).findByText(/^Some of this was not saved\./)).toBeInTheDocument();
    expect(within(dialog).getByText(/Gratitude: Not saved\. Server busy/)).toBeInTheDocument();
    expect(within(dialog).getByText('Daily review: Saved')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close without the rest' })).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(review));
    expect(createReview).toHaveBeenCalledTimes(1);
    expect(createGratitudeEntry).toHaveBeenCalledTimes(2);
  });

  it('leaves the reflection out while the wisdom features are hidden', async () => {
    wisdom.hidden = true;
    const { dialog } = renderDialog();
    expect(await within(dialog).findByText('2. Gratitude (optional)')).toBeInTheDocument();
    expect(within(dialog).queryByTestId('close-day-reflection')).not.toBeInTheDocument();
    expect(getDailyLog).not.toHaveBeenCalled();
  });

  it('offers back text typed before a reload (FR-71-18)', async () => {
    sessionStorage.setItem('vms-draft:1:close-day:2026-12-19', JSON.stringify({
      answers: { completedTasks: 'x', summary: '', delayedTasks: '', blockedTasks: '', nextActions: '' },
      reflection: { applied: null, whatHappened: '', lesson: '' }, gratitude: 'Kept from before',
    }));
    const { dialog } = renderDialog();
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Restore what you typed' }));
    expect(within(dialog).getByRole('textbox', { name: 'One thing I am grateful for today' })).toHaveValue('Kept from before');
  });
});
