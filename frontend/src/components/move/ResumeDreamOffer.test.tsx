import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Dream } from '../../types/vision';
import { addDaysIso } from '../today/todayModel';
import { localDateIso } from '../../utils/localDate';
import { ResumeDreamOffer } from './ResumeDreamOffer';
import { announceResume, DREAM_RESUMED } from './resumeOffer';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

const paused = (days: number) => ({
  id: 1, title: 'Own a home', status: 'PAUSED', targetDate: '2099-01-10',
  updatedAt: new Date(`${addDaysIso(localDateIso(), -days)}T12:00:00`).toISOString(),
}) as Dream;

describe('the offer after a pause (V112, FR-112-33)', () => {
  const seen = vi.fn();
  afterEach(() => { window.removeEventListener(DREAM_RESUMED, seen); vi.clearAllMocks(); });

  it('offers once, with the length of the pause, and Keep them changes nothing', async () => {
    render(<ResumeDreamOffer />);
    act(() => announceResume(paused(41), { status: 'ACTIVE' }));
    expect(screen.getByText(/last changed 41 days ago. Move its open dates 41 days later\?/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Keep them' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('says nothing for a dream that was not paused, is not active, or was paused today', () => {
    window.addEventListener(DREAM_RESUMED, seen);
    announceResume({ ...paused(5), status: 'ACTIVE' }, { status: 'ACTIVE' });
    announceResume(paused(5), { status: 'COMPLETED' });
    announceResume(paused(0), { status: 'ACTIVE' });
    announceResume(undefined, { status: 'ACTIVE' });
    expect(seen).not.toHaveBeenCalled();
  });
});
