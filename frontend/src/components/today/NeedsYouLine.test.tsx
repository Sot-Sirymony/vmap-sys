import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NeedsYouLine, needsYouParts } from './NeedsYouLine';

describe('NeedsYouLine (V71 FR-71-05)', () => {
  it('builds the sentence parts, most urgent first, singular and plural', () => {
    expect(needsYouParts({ stuck: 1, waiting: 0, notices: 0 })).toEqual(['1 is stuck']);
    expect(needsYouParts({ stuck: 2, waiting: 1, notices: 3 })).toEqual(['2 are stuck', '1 is waiting on others', '3 notices']);
    expect(needsYouParts({ stuck: 0, waiting: 2, notices: 1 })).toEqual(['2 are waiting on others', '1 notice']);
  });

  it('shows nothing when nothing needs the user', () => {
    const { container } = render(<NeedsYouLine stuck={0} waiting={0} notices={0}><p>List</p></NeedsYouLine>);
    expect(container).toBeEmptyDOMElement();
  });

  it('opens and hides the full list with Review them', async () => {
    render(<NeedsYouLine stuck={1} waiting={0} notices={2}><p>The list</p></NeedsYouLine>);
    expect(screen.getByTestId('needs-you')).toHaveTextContent('Needs you: 1 is stuck · 2 notices');
    expect(screen.queryByText('The list')).not.toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Review them' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByText('The list')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Hide' }));
    expect(screen.queryByText('The list')).not.toBeInTheDocument();
  });
});
