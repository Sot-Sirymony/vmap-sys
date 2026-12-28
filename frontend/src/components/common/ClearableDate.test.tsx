import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ClearableDate } from './ClearableDate';
import { RecordDateInput } from '../record-detail/RecordDateInput';

function Start({ value = '2027-01-10', disabled = false }: Readonly<{ value?: string; disabled?: boolean }>) {
  const [date, setDate] = useState(value);
  return (
    <label>
      Start Date
      <ClearableDate label="Start Date" value={date} disabled={disabled} onClear={() => setDate('')}>
        <input type="date" aria-label="Start Date" value={date} onChange={(event) => setDate(event.target.value)} />
      </ClearableDate>
    </label>
  );
}

describe('ClearableDate (BRD V129)', () => {
  it('empties the field, keeps the focus there and then goes away', () => {
    render(<Start />);
    const field = screen.getByLabelText('Start Date', { selector: 'input' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear Start Date' }));
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear Start Date' })).not.toBeInTheDocument();
  });

  it('shows no button for an empty or a locked field', () => {
    const { unmount } = render(<Start value="" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmount();
    render(<Start disabled />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('clearing a date in the record window (FR-129-04, FR-129-06)', () => {
  it('saves the empty date at once', () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RecordDateInput label="Start date" value="2027-01-10" disabled={false} onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear Start date' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith('');
  });

  it('offers no Clear for a required date', () => {
    render(<RecordDateInput label="Due date" value="2027-01-10" disabled={false} required onSave={vi.fn()} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
