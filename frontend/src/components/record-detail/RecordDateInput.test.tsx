import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RecordDateInput } from './RecordDateInput';

function open(value = '2027-01-10', required = false) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<RecordDateInput label="Due date" value={value} disabled={false} required={required} onSave={onSave} />);
  return { onSave, field: screen.getByLabelText<HTMLInputElement>('Due date') };
}
/** One step of typing: a key, then the value the browser now holds. */
const type = (field: HTMLInputElement, key: string, value: string) => {
  fireEvent.keyDown(field, { key });
  fireEvent.change(field, { target: { value } });
};

describe('RecordDateInput (V112, FR-112-06, FR-112-07)', () => {
  it('sends a typed date once, when Enter is pressed and the field is left', () => {
    const { onSave, field } = open();
    type(field, '1', '2027-02-01');
    type(field, '5', '2027-02-15');
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.blur(field);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith('2027-02-15');
  });

  it('saves a day chosen in the calendar at once', () => {
    const { onSave, field } = open();
    fireEvent.pointerDown(field);
    fireEvent.change(field, { target: { value: '2027-03-04' } });
    expect(onSave).toHaveBeenCalledWith('2027-03-04');
  });

  it('brings back the old date on Escape', () => {
    const { onSave, field } = open();
    type(field, '2', '2027-02-02');
    fireEvent.keyDown(field, { key: 'Escape' });
    fireEvent.blur(field);
    expect(field).toHaveValue('2027-01-10');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('refuses a year that is a typing slip, in words', () => {
    const { onSave, field } = open();
    type(field, '2', '0202-02-15');
    fireEvent.blur(field);
    expect(screen.getByRole('alert')).toHaveTextContent('Check the year.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps a required date that is emptied', () => {
    const { onSave, field } = open('2027-01-10', true);
    fireEvent.change(field, { target: { value: '' } });
    expect(field).toHaveValue('2027-01-10');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('leaves Escape to the window when nothing is unsaved', () => {
    const { field } = open();
    expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(true);
  });

  it('follows a date that is changed elsewhere', () => {
    const onSave = vi.fn();
    const view = render(<RecordDateInput label="Start date" value="2027-01-01" disabled={false} onSave={onSave} />);
    view.rerender(<RecordDateInput label="Start date" value={null} disabled={false} onSave={onSave} />);
    expect(screen.getByLabelText('Start date')).toHaveValue('');
  });
});
