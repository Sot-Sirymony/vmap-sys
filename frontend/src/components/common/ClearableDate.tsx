import { useRef, type ReactNode } from 'react';
import IconButton from '@mui/material/IconButton';
import { X } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';

/**
 * V129 (FR-129-01, FR-129-02): an optional date field with a Clear button beside
 * it, because some browsers' calendars offer no way to empty a date. The button
 * shows only while there is a date to remove. Where the input sits inside its
 * <label>, give the input its own aria-label, or the button's words join its name.
 */
export function ClearableDate({ label, value, disabled = false, onClear, children }: Readonly<{
  /** The field's name, already translated: "Start Date". */
  label: string;
  value: string | null | undefined;
  disabled?: boolean;
  onClear: () => void;
  /** The date input. */
  children: ReactNode;
}>) {
  const field = useRef<HTMLSpanElement>(null);
  const name = tr('Clear {label}', { label });
  return (
    <span className="date-clear" ref={field}>
      {children}
      {value && !disabled && (
        <IconButton type="button" size="small" className="date-clear__button" aria-label={name} title={name}
          onClick={() => {
            // Focus first: the button goes away with the date.
            field.current?.querySelector('input')?.focus();
            onClear();
          }}>
          <X size={ICON_SIZE.inline} aria-hidden />
        </IconButton>
      )}
    </span>
  );
}
