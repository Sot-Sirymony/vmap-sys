import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import { EMPTY_STRENGTH_FORM, StrengthItemForm } from './StrengthItemForm';

describe('StrengthItemForm (V8.1 FR-79, FR-83; V79 FR-79-07)', () => {
  it('needs only the text, starts as Matters a lot, and records an outside view when one is given', async () => {
    const onSubmit = vi.fn();
    renderPage(<StrengthItemForm dreamId={2} initial={EMPTY_STRENGTH_FORM} editing={false} saving={false} onSubmit={onSubmit} onCancel={vi.fn()} />);

    const add = screen.getByRole('button', { name: 'Add' });
    expect(add).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Gap to cover' }));
    await userEvent.type(screen.getByRole('textbox', { name: /What do you lack/ }), 'Public speaking');
    expect(add).toBeEnabled();
    const matters = screen.getByRole('checkbox', { name: 'Matters a lot to this dream' });
    expect(matters).toBeChecked();
    await userEvent.click(matters);

    expect(screen.queryByRole('textbox', { name: /Who said it/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Someone else's view/ }));
    expect(screen.queryByRole('group', { name: 'Do you agree with them?' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Who said it/ }), 'My manager');
    await userEvent.type(screen.getByRole('textbox', { name: /What did they say/ }), 'You present well');
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    await userEvent.click(add);

    expect(onSubmit).toHaveBeenCalledWith({
      dreamId: 2, kind: 'WEAKNESS', description: 'Public speaking', evidence: '', relevance: 'MEDIUM',
      source: 'MANUAL', outsideBy: 'My manager', outsideView: 'You present well', outsideAgrees: false,
    });
  });

  it('keeps an older Matters little when the tick is turned on and off again', async () => {
    const onSubmit = vi.fn();
    renderPage(<StrengthItemForm dreamId={2} editing saving={false} onSubmit={onSubmit} onCancel={vi.fn()}
      initial={{ ...EMPTY_STRENGTH_FORM, description: 'Patience', relevance: 'LOW' }} />);
    const matters = screen.getByRole('checkbox', { name: 'Matters a lot to this dream' });
    expect(matters).not.toBeChecked();
    await userEvent.click(matters);
    await userEvent.click(matters);
    await userEvent.type(screen.getByRole('textbox', { name: /One real example/ }), 'Waited a month for a reply');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ relevance: 'LOW', evidence: 'Waited a month for a reply' }));
  });

  it('leaves the outside view out when nothing was said, and can be cancelled while editing', async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    renderPage(
      <StrengthItemForm dreamId={2} editing saving={false} onSubmit={onSubmit} onCancel={onCancel}
        initial={{ ...EMPTY_STRENGTH_FORM, description: 'Sales', evidence: 'Top seller', relevance: 'HIGH', outsideBy: 'Someone' }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ outsideBy: undefined, outsideView: undefined, outsideAgrees: null }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
});
