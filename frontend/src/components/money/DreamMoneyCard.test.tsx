import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDreamMoney, hideEarlyWarning, listEarlyWarnings, saveDreamMoney } from '../../api/moneyApi';
import { aGoal } from '../../test/builders';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { EarlyWarning } from '../../types/money';
import type { VisionStep } from '../../types/vision';
import { DreamMoneyCard } from './DreamMoneyCard';
import { aMoney, aWarning } from '../../test/money';

vi.mock('../../api/moneyApi');

const goals = [aGoal({ id: 30, title: 'Find work' }), aGoal({ id: 31, title: 'Learn' }), aGoal({ id: 32, title: 'Rest' })];
const steps: VisionStep[] = [];
const onPlanChanged = vi.fn(async () => undefined);
const show = () => renderPage(<DreamMoneyCard token="token" dreamId={2} goals={goals} steps={steps} onPlanChanged={onPlanChanged} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDreamMoney).mockResolvedValue(aMoney());
  vi.mocked(listEarlyWarnings).mockResolvedValue([]);
  vi.mocked(hideEarlyWarning).mockResolvedValue(undefined);
});

describe('V134: the money of a dream (FR-134-27, FR-134-28)', () => {
  it('shows the sums, what is not known, and no warnings when there are none', async () => {
    vi.mocked(getDreamMoney).mockResolvedValue(aMoney({
      total: 2100.5, paid: 300, withoutDate: 75, withoutCost: 2, leftNow: 1200, moneyLeft: 1500, moneyMonthly: 100,
      goals: [{ goalId: 30, total: 1200, withoutCost: 1 }, { goalId: 31, total: 900.5, withoutCost: 0 }, { goalId: 32, total: 0, withoutCost: 0 }],
    }));
    show();
    expect(await screen.findByText(/\$2,100\.50 · 2 steps have no cost yet/)).toBeInTheDocument();
    expect(screen.getByText(/\$300 paid/)).toBeInTheDocument();
    expect(screen.getByText(/\$75 of this is for steps without a date/)).toBeInTheDocument();
    expect(screen.getByText(/Left now: \$1,200 · \$100 added each month/)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cost of each goal' })).toHaveTextContent('Find work: $1,200 · 1 step has no cost yetLearn: $900.50');
    expect(screen.queryByText('Rest')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Early warnings' })).not.toBeInTheDocument();
  });

  it('saves what is left today, and keeps the window when it is refused', async () => {
    vi.mocked(getDreamMoney).mockResolvedValue(aMoney({ steps: [{ stepId: 1, currency: 'USD', estimatedCost: 5, paidCost: null, paidOn: null }] }));
    vi.mocked(saveDreamMoney).mockRejectedValueOnce(new Error('Not now.')).mockResolvedValueOnce(aMoney({ currency: 'KHR', leftNow: 40000 }));
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Add the money' }));
    fireEvent.change(screen.getByLabelText(/^Amount added each month/), { target: { value: '100' } });
    // A monthly amount alone says nothing.
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^Amount left today/), { target: { value: '40,000.5' } });
    await userEvent.selectOptions(screen.getByLabelText(/^Currency/), 'KHR');
    expect(screen.getByText('Use whole numbers.')).toBeInTheDocument();
    expect(screen.getByText(/They are not converted/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Amount left today/), { target: { value: '40,000' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await expectErrorInDialog('Not now.');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(saveDreamMoney).toHaveBeenLastCalledWith('token', 2, { currency: 'KHR', moneyLeft: 40000, moneyMonthly: 100 });
    expect(await screen.findByText(/Left now:/)).toHaveTextContent('40,000');
    // New money can solve a warning, or make one.
    expect(listEarlyWarnings).toHaveBeenCalledTimes(2);
  });

  it('offers to try again when it cannot be loaded', async () => {
    vi.mocked(getDreamMoney).mockRejectedValueOnce(new Error('down'));
    vi.mocked(listEarlyWarnings).mockRejectedValueOnce(new Error('down'));
    show();
    expect(await screen.findByText('The money of this dream could not be loaded.')).toBeInTheDocument();
    expect(screen.getByText('The early warnings could not be loaded.')).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /try again/i })) await userEvent.click(button);
    expect(await screen.findByRole('button', { name: 'Add the money' })).toBeInTheDocument();
  });
});

describe('V134: early warnings (FR-134-29, FR-134-31)', () => {
  const item = { id: 9, title: 'SQL', cost: null, date: null, fitsFrom: null };
  const one = (overrides: Partial<EarlyWarning>) => aWarning({ on: null, amount: null, currency: null, count: 1, items: [item], ...overrides });

  it('says the reason of each kind and one way to act', async () => {
    vi.mocked(listEarlyWarnings).mockResolvedValue([
      aWarning({ items: [] }), one({ kind: 'HOURS', on: '2027-01-04', items: [] }), one({ kind: 'COSTS_MISSING' }), one({ kind: 'TOP_GAP' }),
      one({ kind: 'NO_HELPER' }), one({ kind: 'SITUATION_OLD', on: '2026-11-01' }),
    ]);
    show();
    expect(await screen.findByText('Money runs short in Feb 2027: short by $100')).toBeInTheDocument();
    expect(screen.getByText('What you paid is more than the money you set aside.')).toBeInTheDocument();
    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(links).toEqual(['/dreams/2', '/vision-map/timeline', '/steps/9', '/strengths?dreamId=2', '/obstacles?getHelp=9', '/my-situation']);
    expect(screen.getByText('In 1 week your plans ask for more hours than you have')).toBeInTheDocument();
    expect(screen.getByText('1 of your top gaps waits')).toBeInTheDocument();
  });

  it('counts more than one, and names at most three', async () => {
    const items = [1, 2, 3, 4].map((id) => ({ ...item, id, title: `Thing ${id}` }));
    vi.mocked(listEarlyWarnings).mockResolvedValue((['HOURS', 'COSTS_MISSING', 'TOP_GAP', 'NO_HELPER'] as const).map((kind) => one({ kind, count: 4, items, on: '2027-01-04' })));
    show();
    expect(await screen.findByText('In 4 weeks your plans ask for more hours than you have')).toBeInTheDocument();
    expect(screen.getByText('4 steps have no cost yet')).toBeInTheDocument();
    expect(screen.getByText('4 of your top gaps wait')).toBeInTheDocument();
    expect(screen.getByText('4 open obstacles have no helper')).toBeInTheDocument();
    expect(screen.getByText('Thing 1, Thing 2, Thing 3 and 1 more')).toBeInTheDocument();
  });

  it('hides a warning, and shows it again on request', async () => {
    const warning = aWarning();
    vi.mocked(listEarlyWarnings).mockResolvedValueOnce([warning]).mockResolvedValue([{ ...warning, hidden: true }]);
    show();
    const title = 'Money runs short in Feb 2027: short by $100';
    await userEvent.click(await screen.findByRole('button', { name: `Hide until it changes: ${title}` }));
    expect(hideEarlyWarning).toHaveBeenCalledWith('token', 2, warning, true);
    await waitFor(() => expect(screen.queryByText(title)).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Show hidden warnings (1)' }));
    vi.mocked(hideEarlyWarning).mockRejectedValueOnce(new Error('Not now.'));
    await userEvent.click(screen.getByRole('button', { name: `Show again: ${title}` }));
    expect(await screen.findByText('Not now.')).toBeInTheDocument();
  });
});
