import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLastPlanAdd, undoLastPlanAdd } from '../../api/aiPlanApi';
import { PageNotices } from '../common/PageNotices';
import { useLastPlanNotice } from './UndoLastAdd';

vi.mock('../../api/aiPlanApi', () => ({ getLastPlanAdd: vi.fn(), undoLastPlanAdd: vi.fn() }));

const last = { addedAt: '2027-01-10T09:00:00Z', undoUntil: '2027-01-17T09:00:00Z', goals: 1, steps: 2, tasks: 0, coachDream: false };

function Notice({ onUndone }: Readonly<{ onUndone: (dreamToo: boolean) => void }>) {
  return <PageNotices notices={[useLastPlanNotice({ dreamId: 5, dreamTitle: 'Own a home', token: 't', onUndone })]} />;
}

describe('Undo the last plan added (V76 FR-76-52, FR-76-53)', () => {
  beforeEach(() => {
    vi.mocked(getLastPlanAdd).mockReset();
    vi.mocked(undoLastPlanAdd).mockReset();
  });

  it('shows nothing when there is nothing to undo', async () => {
    vi.mocked(getLastPlanAdd).mockResolvedValue(null);
    render(<Notice onUndone={vi.fn()} />);
    await vi.waitFor(() => expect(getLastPlanAdd).toHaveBeenCalledWith('t', 5));
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('undoes at once, and says why when some of the plan has changed', async () => {
    vi.mocked(getLastPlanAdd).mockResolvedValue(last);
    const refusal = 'Some of this plan has changed since. Archive items one by one on the vision map.';
    vi.mocked(undoLastPlanAdd).mockRejectedValueOnce(new Error(refusal)).mockResolvedValueOnce(undefined);
    const onUndone = vi.fn();
    render(<Notice onUndone={onUndone} />);
    expect(await screen.findByText(/^Plan added Jan 10/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText(refusal)).toBeInTheDocument();
    expect(onUndone).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await vi.waitFor(() => expect(onUndone).toHaveBeenCalledWith(false));
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('asks whether a dream made by the Dream Coach goes too', async () => {
    vi.mocked(getLastPlanAdd).mockResolvedValue({ ...last, coachDream: true });
    vi.mocked(undoLastPlanAdd).mockResolvedValue(undefined);
    const onUndone = vi.fn();
    render(<Notice onUndone={onUndone} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Undo this plan?' }));
    expect(sheet.getByText('This also archives the dream "Own a home", made for this plan.')).toBeInTheDocument();
    await userEvent.click(sheet.getByRole('button', { name: 'Undo plan only' }));
    expect(undoLastPlanAdd).toHaveBeenCalledWith('t', 5, false);
    await vi.waitFor(() => expect(onUndone).toHaveBeenCalledWith(false));
  });
});
