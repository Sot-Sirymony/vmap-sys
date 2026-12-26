import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TodayHero } from './TodayHero';

const counts = { toDo: 3, late: 0, done: 1, stuck: 2, waiting: 1 };

describe('TodayHero (BRD 102.2, FR-102.2-13, FR-102.2-14)', () => {
  it('shows each count as a word and a number, and scrolls to its group', async () => {
    const user = userEvent.setup();
    const target = document.body.appendChild(document.createElement('div'));
    target.id = 'today-due';
    target.scrollIntoView = vi.fn();
    const onTomorrow = vi.fn();
    const onCloseDay = vi.fn();
    render(<TodayHero title="Today" date="Saturday" counts={counts} onTomorrow={onTomorrow} onCloseDay={onCloseDay} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '0 late' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '2 stuck' })).toBeEnabled();
    expect(screen.getByRole('progressbar', { name: '25% of today done' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '3 to do' }));
    expect(target.scrollIntoView).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }));
    await user.click(screen.getByRole('button', { name: 'Close the day' }));
    expect(onTomorrow).toHaveBeenCalled();
    expect(onCloseDay).toHaveBeenCalled();
    target.remove();
  });

  it('leaves stuck out when nothing is stuck, and counts out until the plan is there', () => {
    const { rerender } = render(<TodayHero title="Today" date="Saturday" counts={{ ...counts, stuck: 0 }} onTomorrow={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /stuck/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close the day' })).not.toBeInTheDocument();

    rerender(<TodayHero title="Today" date="Saturday" counts={null} onTomorrow={vi.fn()} />);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
