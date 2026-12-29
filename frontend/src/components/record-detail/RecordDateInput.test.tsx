import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RecordDateInput } from './RecordDateInput';

function open(value = '2027-01-10', required = false) {
  const onChange = vi.fn();
  render(<RecordDateInput label="Due date" value={value} disabled={false} required={required} onChange={onChange} />);
  return { onChange, field: screen.getByLabelText<HTMLInputElement>('Due date') };
}
/** The browser's field holds a new value, as after a key or a day of the calendar. */
const put = (field: HTMLInputElement, value: string) => fireEvent.change(field, { target: { value } });

describe('RecordDateInput (V112, FR-112-07; V135, FR-135-11)', () => {
  it('takes every whole date as a change of the record', () => {
    const { onChange, field } = open();
    put(field, '2027-02-01');
    put(field, '2027-02-15');
    expect(onChange.mock.calls).toEqual([['2027-02-01'], ['2027-02-15']]);
  });

  it('brings back the date from before on Escape, and keeps the window open', () => {
    const { onChange, field } = open();
    fireEvent.focus(field);
    put(field, '2027-02-02');
    expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
    expect(field).toHaveValue('2027-01-10');
    expect(onChange).toHaveBeenLastCalledWith('2027-01-10');
  });

  it('refuses a year that is a typing slip, in words', () => {
    const { onChange, field } = open();
    put(field, '0202-02-15');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.blur(field);
    expect(screen.getByRole('alert')).toHaveTextContent('Check the year.');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).not.toHaveBeenCalled();
    put(field, '2027-02-15');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps a required date that is emptied', () => {
    const { onChange, field } = open('2027-01-10', true);
    put(field, '');
    fireEvent.blur(field);
    expect(field).toHaveValue('2027-01-10');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves Escape to the window when nothing is changed', () => {
    const { field } = open();
    fireEvent.focus(field);
    expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(true);
  });

  it('follows a date that is changed elsewhere', () => {
    const view = render(<RecordDateInput label="Start date" value="2027-01-01" disabled={false} onChange={vi.fn()} />);
    view.rerender(<RecordDateInput label="Start date" value={null} disabled={false} onChange={vi.fn()} />);
    expect(screen.getByLabelText('Start date')).toHaveValue('');
  });
});
