import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveStepCost } from '../../api/moneyApi';
import { archiveStep, getStep, updateStep } from '../../api/stepApi';
import { aStep } from '../../test/builders';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { currentLocation, renderPage } from '../../test/render';
import { movedDates } from './movedDates';
import { ShortageDialog } from './ShortageDialog';
import { aCost, aWarning } from '../../test/money';

vi.mock('../../api/moneyApi');
vi.mock('../../api/stepApi');

const onChanged = vi.fn(async () => undefined);
const onClose = vi.fn();
const show = (warning = aWarning()) => renderPage(<ShortageDialog token="token" dreamId={2} warning={warning} onChanged={onChanged} onClose={onClose} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getStep).mockResolvedValue(aStep({ id: 7, title: 'Course', startDate: '2027-02-10', targetDate: '2027-02-20' }));
  vi.mocked(updateStep).mockResolvedValue(aStep());
  vi.mocked(saveStepCost).mockResolvedValue(aCost());
  vi.mocked(archiveStep).mockResolvedValue(undefined);
});

describe('V134: what to do when the money runs short (FR-134-30)', () => {
  it('moves the step to the first month in which the money is enough', async () => {
    vi.mocked(updateStep).mockRejectedValueOnce(new Error('This step is locked.'));
    show();
    expect(screen.getByText('From Mar 2027 the money is enough for it.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^New date/)).toHaveValue('2027-03-01');
    await userEvent.click(screen.getByRole('button', { name: 'Move the step' }));
    await expectErrorInDialog('This step is locked.');
    expect(onChanged).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Move the step' }));
    expect(updateStep).toHaveBeenLastCalledWith('token', 7, expect.objectContaining({ title: 'Course', startDate: '2027-03-01', targetDate: '2027-03-11' }));
    expect(onChanged).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('changes the cost of another step', async () => {
    show();
    await userEvent.click(screen.getByRole('combobox', { name: 'Step' }));
    await userEvent.click(await screen.findByRole('option', { name: /Laptop/ }));
    await userEvent.click(screen.getByRole('radio', { name: 'Change what it costs' }));
    expect(screen.getByLabelText(/^Estimated cost/)).toHaveValue('500');
    fireEvent.change(screen.getByLabelText(/^Estimated cost/), { target: { value: '' } });
    expect(screen.getByRole('button', { name: 'Save the cost' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^Estimated cost/), { target: { value: '400' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save the cost' }));
    expect(saveStepCost).toHaveBeenCalledWith('token', 6, 400);
  });

  it('archives the step only on its own button', async () => {
    show(aWarning({ items: [{ id: 7, title: 'Course', cost: 900, date: '2027-02-10', fitsFrom: null }] }));
    expect(screen.getByText('Moving only this step does not solve it.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move the step' })).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: 'Archive this step' }));
    expect(archiveStep).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Archive the step' }));
    expect(archiveStep).toHaveBeenCalledWith('token', 7, false, 'The money was not enough.');
  });

  it('opens the form for a person who helps with money', async () => {
    show();
    await userEvent.click(screen.getByRole('radio', { name: 'Ask somebody to help with money' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add the person' }));
    expect(currentLocation()).toBe('/partners?create=partner&supportType=FINANCIAL&relatedDreamId=2&relatedStepId=7');
  });

  it('opens the form for an obstacle about money on that step', async () => {
    show();
    await userEvent.click(screen.getByRole('radio', { name: 'Make it an obstacle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add the obstacle' }));
    expect(currentLocation()).toBe('/obstacles?create=obstacle&stepId=7&title=Not+enough+money+for+Course&type=MONEY');
  });

  it('keeps the length of a step that has two dates', () => {
    expect(movedDates({ startDate: '2027-02-10', targetDate: '2027-03-12' }, '2027-04-01')).toEqual({ startDate: '2027-04-01', targetDate: '2027-05-01' });
    expect(movedDates({ startDate: null, targetDate: '2027-02-10' }, '2027-04-01')).toEqual({ startDate: null, targetDate: '2027-04-01' });
    expect(movedDates({ startDate: '2027-02-10', targetDate: undefined }, '2027-04-01')).toEqual({ startDate: '2027-04-01' });
  });
});
