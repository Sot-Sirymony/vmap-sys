import { useRef } from 'react';

/** A one-line field of a record that cannot be empty: left empty, the text from before comes back. */
export function RequiredInput({ label, value, disabled, onChange }: Readonly<{
  label: string; value: string; disabled: boolean; onChange: (next: string) => void;
}>) {
  const before = useRef(value);
  return (
    <input className="record-field-input" aria-label={label} value={value} disabled={disabled}
      onFocus={() => { before.current = value; }}
      onChange={(event) => onChange(event.target.value)}
      onBlur={(event) => { if (!event.target.value.trim()) onChange(before.current); }} />
  );
}
