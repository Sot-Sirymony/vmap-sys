import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getGetHelpAccuracy } from '../../api/getHelpAssistantApi';
import { GetHelpAccuracyCard } from './GetHelpAccuracyCard';

vi.mock('../../api/getHelpAssistantApi', () => ({ getGetHelpAccuracy: vi.fn() }));

describe('GetHelpAccuracyCard (BRD 40 section 6)', () => {
  it('shows each step\'s use counts and each rule\'s failures', async () => {
    vi.mocked(getGetHelpAccuracy).mockResolvedValue({
      days: 30,
      modes: [
        { mode: 'DESCRIBE', calls: 10, questions: 2, shown: 8, used: 4, edited: 2, dismissed: 2, useRate: 0.75 },
        { mode: 'MATCH', calls: 0, questions: 0, shown: 0, used: 0, edited: 0, dismissed: 0, useRate: null },
      ],
      rules: [{ rule: 'GA-R-05', answerFails: 3, checks: 12, checkFails: 1 }],
    });
    render(<GetHelpAccuracyCard token="token" />);

    const describe = await screen.findByRole('row', { name: /Step 1: what is blocking you/ });
    expect(within(describe).getByText('75%')).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /Step 2: who can help/ })).getByText('–')).toBeInTheDocument();
    const facts = screen.getByRole('row', { name: /GA-R-05/ });
    expect(within(facts).getByText('No invented names, numbers, dates or links', { exact: false })).toBeInTheDocument();
    expect(within(facts).getByText('1 of 12')).toBeInTheDocument();
    expect(getGetHelpAccuracy).toHaveBeenCalledWith('token', 30);
  });
});
