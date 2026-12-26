import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { REFRESH_LINE_AFTER, RefreshLine } from './RefreshLine';

describe('V120 loading standard', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the line only when reading again takes a second (D-120-2)', () => {
    vi.useFakeTimers();
    const view = render(<RefreshLine active />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(REFRESH_LINE_AFTER));
    expect(screen.getByRole('progressbar', { name: 'Updating' })).toBeInTheDocument();
    view.rerender(<RefreshLine active={false} />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('blocks a busy button and says so (FR-120-09)', () => {
    render(<Button busy>Saving...</Button>);
    const button = screen.getByRole('button', { name: /Saving/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
