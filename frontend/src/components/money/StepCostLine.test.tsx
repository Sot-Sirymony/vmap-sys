import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDreamMoney, getStepCost, payStep, saveStepCost, undoStepPayment } from '../../api/moneyApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import { formatMoney, readAmount } from '../../utils/money';
import { GoalCostLine } from './GoalCostLine';
import { StepCostLine } from './StepCostLine';
import { aCost, aMoney } from '../../test/money';

vi.mock('../../api/moneyApi');

const show = (locked = false) => renderPage(<StepCostLine token="token" stepId={5} locked={locked} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getStepCost).mockResolvedValue(aCost());
});

describe('V134: what a step costs (FR-134-25, FR-134-26)', () => {
  it('saves an amount, tells 0 from not known, and refuses what is not an amount', async () => {
    vi.mocked(saveStepCost).mockResolvedValueOnce(aCost({ estimatedCost: 0 })).mockResolvedValueOnce(aCost());
    show();
    const field = await screen.findByLabelText('Estimated cost');
    expect(field).toHaveValue('');
    fireEvent.change(field, { target: { value: 'ten' } });
    fireEvent.blur(field);
    expect(screen.getByText('Use numbers, with at most two decimals.')).toBeInTheDocument();
    expect(saveStepCost).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: '0' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(saveStepCost).toHaveBeenCalledWith('token', 5, 0));
    await waitFor(() => expect(field).toHaveValue('0'));
    fireEvent.change(field, { target: { value: '' } });
    fireEvent.blur(field);
    await waitFor(() => expect(saveStepCost).toHaveBeenLastCalledWith('token', 5, null));
  });

  it('fills in the estimate when it is paid, and takes a payment back', async () => {
    vi.mocked(getStepCost).mockResolvedValue(aCost({ estimatedCost: 900 }));
    vi.mocked(payStep).mockRejectedValueOnce(new Error('Not now.')).mockResolvedValueOnce(aCost({ estimatedCost: 900, paidCost: 950.5, paidOn: '2026-12-01' }));
    vi.mocked(undoStepPayment).mockResolvedValue(aCost({ estimatedCost: 900 }));
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Paid' }));
    expect(screen.getByLabelText(/^Amount paid/)).toHaveValue('900');
    fireEvent.change(screen.getByLabelText(/^Amount paid/), { target: { value: '950.50' } });
    fireEvent.change(screen.getByLabelText(/^Paid on/), { target: { value: '2026-12-01' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await expectErrorInDialog('Not now.');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(payStep).toHaveBeenLastCalledWith('token', 5, 950.5, '2026-12-01');
    expect(await screen.findByText(/^Paid \$950\.50 on/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo the payment' }));
    expect(undoStepPayment).toHaveBeenCalledWith('token', 5);
    expect(await screen.findByRole('button', { name: 'Paid' })).toBeInTheDocument();
  });

  it('only shows the cost of an archived step', async () => {
    vi.mocked(getStepCost).mockResolvedValue(aCost({ currency: 'KHR', estimatedCost: 4000, paidCost: 4000, paidOn: '2026-12-01' }));
    show(true);
    expect(await screen.findByLabelText('Estimated cost')).toBeDisabled();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers to try again when the cost cannot be loaded', async () => {
    vi.mocked(getStepCost).mockRejectedValueOnce(new Error('down'));
    show();
    await userEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByLabelText('Estimated cost')).toBeInTheDocument();
  });

  it('shows the sum of a goal', async () => {
    vi.mocked(getDreamMoney).mockRejectedValueOnce(new Error('down')).mockResolvedValue(aMoney({ goals: [{ goalId: 3, total: 20, withoutCost: 2 }] }));
    const { unmount } = renderPage(<GoalCostLine token="token" dreamId={2} goalId={3} />);
    await userEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('$20 · 2 steps have no cost yet')).toBeInTheDocument();
    unmount();
    renderPage(<GoalCostLine token="token" dreamId={2} goalId={4} />);
    expect(await screen.findByText('—')).toBeInTheDocument();
  });

  it('reads and writes amounts of both currencies', () => {
    expect(readAmount(' 1,500.25 ', 'USD')).toBe(1500.25);
    expect(readAmount('1.255', 'USD')).toBeUndefined();
    expect(readAmount('-5', 'USD')).toBeUndefined();
    expect(readAmount('0.5', 'KHR')).toBeUndefined();
    expect(readAmount('', 'KHR')).toBeNull();
    expect(formatMoney(40000, 'KHR')).toContain('40,000');
    expect(formatMoney(12.5, 'USD')).toBe('$12.50');
  });
});
