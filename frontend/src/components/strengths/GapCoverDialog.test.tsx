import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aGoal } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { SelfAssessmentItem } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';
import { GapCoverDialog } from './GapCoverDialog';

const gap: SelfAssessmentItem = {
  id: 7, dreamId: 2, kind: 'WEAKNESS', description: 'Bookkeeping', evidence: 'Missed a filing', relevance: 'HIGH',
  source: 'MANUAL', outsideMismatch: false, archived: false, createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z',
};

function open(overrides: Partial<Parameters<typeof GapCoverDialog>[0]> = {}) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();
  renderPage(
    <GapCoverDialog item={gap} goals={[aGoal({ id: 30, dreamId: 2, title: 'Find clients' })]} learnInUse={0} learnLimit={2}
      saving={false} error="" onSubmit={onSubmit} onClose={onClose} {...overrides} />,
  );
  const dialog = within(screen.getByRole('dialog'));
  return { dialog, onSubmit, onClose };
}

describe('GapCoverDialog (V8.1 FR-82)', () => {
  it('adds a partner by name only (V79 FR-79-16)', async () => {
    const { dialog, onSubmit } = open();
    const save = dialog.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    expect(dialog.getByText('A person who has this. They are added to your Partners, ready to ask.')).toBeInTheDocument();
    await userEvent.type(dialog.getByRole('textbox', { name: /Who can help/ }), 'A bookkeeper');
    await userEvent.click(save);
    expect(onSubmit).toHaveBeenCalledWith({ method: 'PARTNER', partnerName: 'A bookkeeper', partnerSupportType: 'OTHER', note: undefined });
  });

  it('adds a partner with a support type and note under More details', async () => {
    const { dialog, onSubmit } = open();
    const save = dialog.getByRole('button', { name: 'Save' });
    await userEvent.type(dialog.getByRole('textbox', { name: /Who can help/ }), 'A bookkeeper');
    expect(dialog.queryByRole('combobox', { name: 'Support type' })).not.toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: /More details/ }));
    await userEvent.click(dialog.getByRole('combobox', { name: 'Support type' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Technical' }));
    await userEvent.type(dialog.getByRole('textbox', { name: /What will they help with/ }), 'Monthly books');
    await userEvent.click(save);
    expect(onSubmit).toHaveBeenCalledWith({ method: 'PARTNER', partnerName: 'A bookkeeper', partnerSupportType: 'TECHNICAL', note: 'Monthly books' });
  });

  it('learns it under the first goal, due in 30 days unless changed (V79 FR-79-17)', async () => {
    const { dialog, onSubmit } = open();
    await userEvent.click(dialog.getByRole('radio', { name: /Learn it myself/ }));
    const save = dialog.getByRole('button', { name: 'Save' });
    expect(save).toBeEnabled();
    const date = screen.getByRole('dialog').querySelector('input[type="date"]') as HTMLInputElement;
    expect(date.value).toBe(addDays(localDateIso(), 30));
    fireEvent.change(date, { target: { value: '2026-12-31' } });
    await userEvent.click(save);
    expect(onSubmit).toHaveBeenCalledWith({ method: 'LEARN', goalId: 30, targetDate: '2026-12-31', note: undefined });
  });

  it('asks for a goal first when the dream has none', async () => {
    const { dialog } = open({ goals: [] });
    await userEvent.click(dialog.getByRole('radio', { name: /Learn it myself/ }));
    expect(dialog.getByText(/This dream has no goals yet/)).toBeInTheDocument();
  });

  it.each([
    ['Hand it off or automate', /Who or what will carry it/, 'DELEGATE'],
    ['Get a resource', /Who or what could supply it/, 'RESOURCE'],
  ])('%s needs a note before it can be saved', async (label, field, method) => {
    const { dialog, onSubmit } = open();
    await userEvent.click(dialog.getByRole('radio', { name: new RegExp(label) }));
    expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
    await userEvent.type(dialog.getByRole('textbox', { name: field }), 'A scheduling tool');
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ method, note: 'A scheduling tool' });
  });

  it('shows a server refusal and closes on Cancel', async () => {
    const { dialog, onClose } = open({ error: 'Choose one of this dream\'s goals.' });
    expect(dialog.getByText('Choose one of this dream\'s goals.')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('offers my own partners and helpers first, with the reason (V134 FR-134-23)', async () => {
    const { dialog, onSubmit } = open({ matches: [
      { partnerId: 4, helperId: null, name: 'Sok', kind: 'PERSON', matchedOn: ['bookkeeping'] },
      { partnerId: null, helperId: 9, name: 'Ledger course', kind: 'COURSE', matchedOn: [] },
    ] });
    expect(dialog.getByText('Fits because of: bookkeeping')).toBeInTheDocument();
    expect(dialog.getByText('Named in this gap')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('radio', { name: /Sok/ }));
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenLastCalledWith({ method: 'PARTNER', partnerId: 4, helperId: undefined });
    await userEvent.click(dialog.getByRole('radio', { name: /Ledger course/ }));
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenLastCalledWith({ method: 'RESOURCE', partnerId: undefined, helperId: 9 });
    await userEvent.click(dialog.getByRole('radio', { name: /does not matter|Accept/i }));
    expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
