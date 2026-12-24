import type { ReactNode } from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { Field } from './Field';

/** V99: a labelled choice in a form, with an optional hint below it. */
export function SelectField<T extends string>({ name, label, value, options, onChange, required, className, placeholder, children }: Readonly<{
  name: string;
  label: string;
  value: T;
  options: readonly { value: string; label: string }[];
  onChange: (value: T) => void;
  required?: boolean;
  className?: string;
  /** Shown while nothing is chosen; it cannot be chosen itself. */
  placeholder?: string;
  children?: ReactNode;
}>) {
  return (
    <Field name={name} className={className}>
      {label}
      <FormControl fullWidth size="small" required={required}>
        <Select SelectDisplayProps={{ 'aria-label': label }} displayEmpty value={value} onChange={(event) => onChange(event.target.value as T)}>
          {placeholder && <MenuItem value="" disabled><em>{placeholder}</em></MenuItem>}
          {options.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
        </Select>
      </FormControl>
      {children}
    </Field>
  );
}
