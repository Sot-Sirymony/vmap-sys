import { render, screen } from '@testing-library/react';
import { type ReactElement, cloneElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import WeekChart from './WeekChart';

vi.mock('recharts', async (original) => ({
  ...(await original<typeof import('recharts')>()),
  ResponsiveContainer: ({ children }: { children: ReactElement<object> }) => cloneElement(children, { width: 600, height: 220 } as object),
}));
describe('the weekly chart (V76, FR-76-36)', () => {
  it('stacks new work on saved work, says which weeks are too full, and draws the hours a week', async () => {
    const { container } = render(<WeekChart hoursPerWeek={5} weeks={[
      { weekStart: '2027-01-04', saved: 2, draft: 6, full: true }, { weekStart: '2027-01-11', saved: 3, draft: 0, full: false }]} />);
    expect(await screen.findAllByText('Too full', {}, { timeout: 5000 })).toHaveLength(1);
    expect(container.querySelectorAll('.recharts-reference-line-line')).toHaveLength(1);
    expect(container.textContent).toContain('Jan 11');
  });
});
