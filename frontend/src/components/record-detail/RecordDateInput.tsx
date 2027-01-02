import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { tr } from '../../i18n/translate';
import { ClearableDate } from '../common/ClearableDate';

/** V112 (FR-112-07): a year outside these is a typing slip, and is not taken. */
const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

const badYear = (date: string) => {
  const year = Number(date.split('-')[0]);
  return Boolean(date) && (year < FIRST_YEAR || year > LAST_YEAR);
};

/**
 * V112 (FR-112-06, FR-112-07): a date of the record window. V135 (FR-135-11): every whole date is a change of the
 * record, saved by Save changes. A half-typed date is not taken, Escape brings back the date from before, and a
 * required one cannot be emptied.
 */
export function RecordDateInput({ label, value, disabled, required = false, onChange }: Readonly<{
  label: string;
  value: string | null | undefined;
  disabled: boolean;
  required?: boolean;
  onChange: (next: string) => void;
}>) {
  const input = useRef<HTMLInputElement>(null);
  const shown = value ?? '';
  /** The date when the field got the focus. */
  const before = useRef(shown);
  const [error, setError] = useState('');

  // Not a controlled field: that would take away a date while it is being typed.
  useEffect(() => {
    if (input.current && input.current.value !== shown) input.current.value = shown;
  }, [shown]);

  const take = () => {
    const field = input.current;
    if (!field || field.validity.badInput || (required && !field.value) || badYear(field.value)) return;
    setError('');
    onChange(field.value);
  };

  const leave = () => {
    const field = input.current;
    if (!field) return;
    if (badYear(field.value)) setError(tr('Check the year.'));
    else if (field.value !== shown || field.validity.badInput) field.value = shown;
  };

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const field = input.current;
    // Only a changed date keeps Escape; otherwise it closes the window as before.
    if (event.key !== 'Escape' || !field || (field.value === before.current && !field.validity.badInput)) return;
    event.preventDefault();
    event.stopPropagation();
    setError('');
    field.value = before.current;
    onChange(before.current);
  };

  return (
    <>
      <ClearableDate label={label} value={shown} disabled={disabled || required} onClear={() => onChange('')}>
        <input ref={input} type="date" className="record-field-input" aria-label={label} aria-invalid={error ? true : undefined}
          defaultValue={shown} disabled={disabled} required={required}
          onFocus={() => { before.current = shown; }} onKeyDown={keyDown} onChange={take} onBlur={leave} />
      </ClearableDate>
      {error && <span className="record-hint" role="alert">{error}</span>}
    </>
  );
}
