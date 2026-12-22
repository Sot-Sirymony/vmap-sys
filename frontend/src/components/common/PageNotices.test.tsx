import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { PageNotices } from './PageNotices';

describe('PageNotices (V78 FR-78-06)', () => {
  it('shows nothing when no notice applies', () => {
    const { container } = render(<PageNotices notices={[false, null, undefined]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('puts every notice that applies in one area, with its action and a close button', async () => {
    const close = vi.fn();
    render(
      <PageNotices notices={[
        { key: 'a', text: 'First note', onClose: close },
        false,
        { key: 'b', text: 'Second note', action: <Button variant="text">Open it</Button> },
      ]} />,
    );
    const area = screen.getByRole('region', { name: 'Needs your attention' });
    expect(area).toHaveClass('page-notices');
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByText('First note')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open it' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(close).toHaveBeenCalledOnce();
    expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1);
  });
});
