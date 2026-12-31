import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TodayHero } from './TodayHero';

const counts = { toDo: 3, late: 0, done: 1, stuck: 2, waiting: 1 };

describe('TodayHero (BRD 102.2, BRD 131 FR-131-08 to FR-131-10)', () => {
  const props = { banner: true, title: 'Today', date: 'Saturday', filter: null, onFilter: vi.fn(), onTomorrow: vi.fn() };

  it('shows the five indicators as a word and a number, a zero too, and filters on a press', async () => {
    const user = userEvent.setup();
    const onFilter = vi.fn();
    const onTomorrow = vi.fn();
    const onCloseDay = vi.fn();
    render(<TodayHero {...props} counts={counts} onFilter={onFilter} onTomorrow={onTomorrow} onCloseDay={onCloseDay} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('button', { name: '0 late' })).toBeEnabled();
    expect(screen.getByRole('progressbar', { name: '25% of today done' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '3 to do' }));
    expect(onFilter).toHaveBeenCalledWith('toDo');
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }));
    await user.click(screen.getByRole('button', { name: 'Close the day' }));
    expect(onTomorrow).toHaveBeenCalled();
    expect(onCloseDay).toHaveBeenCalled();
  });

  it('marks the pressed indicator, and a second press shows all again', async () => {
    const onFilter = vi.fn();
    render(<TodayHero {...props} counts={counts} filter="late" onFilter={onFilter} />);
    const late = screen.getByRole('button', { name: '0 late' });
    expect(late).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(late);
    expect(onFilter).toHaveBeenCalledWith(null);
  });

  it('has the same parts without the banner, and no counts until the plan is there', () => {
    render(<TodayHero {...props} banner={false} counts={null} />);
    expect(screen.getByTestId('today-hero')).toHaveClass('today-hero--plain');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('has a greeting as its heading on the open landscape, with Today and the time beside it (BRD V146, FR-146-23)', () => {
    render(<TodayHero {...props} banner={false} scene={{ greeting: 'Good morning, Sokha', time: '09:15' }} counts={counts} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Sokha' })).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Saturday · 09:15')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });
});
