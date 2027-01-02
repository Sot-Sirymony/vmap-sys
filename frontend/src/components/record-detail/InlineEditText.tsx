import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Pencil } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

/**
 * One text of a record's window. V135 (FR-135-11): what is typed is a change of the record, saved with the others by
 * Save changes. The title (`as="h1"`) reads as a heading and is a field while it is edited: Enter or leaving it ends
 * the editing, Escape brings the text back. Every other text is a field that is always open, where Escape is for the
 * window, which asks before a text is lost. A required text cannot be
 * left empty: the one before comes back, with the reason.
 */
export function InlineEditText({ label, value, onChange, required = false, maxLength, readOnly = false, placeholder, rows = 3, as: Tag = 'div' }: Readonly<{
  label: string;
  value: string;
  onChange: (next: string) => void;
  required?: boolean;
  maxLength?: number;
  readOnly?: boolean;
  placeholder?: string;
  rows?: number;
  as?: 'div' | 'h1';
}>) {
  const title = Tag === 'h1';
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const read = useRef<HTMLButtonElement>(null);
  /** The text when the editing began. */
  const before = useRef(value);
  const errorId = useId();

  useEffect(() => {
    if (!editing) return;
    field.current?.focus();
    field.current?.setSelectionRange(field.current.value.length, field.current.value.length);
  }, [editing]);

  const missing = () => required && !field.current?.value.trim();

  function stop(focusBack: boolean) {
    setEditing(false);
    if (focusBack) setTimeout(() => read.current?.focus(), 0);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape' && title) {
      event.preventDefault();
      event.stopPropagation();
      setError(null);
      onChange(before.current);
      stop(true);
    } else if (event.key === 'Enter' && title && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (missing()) setError(tr('{label} cannot be empty.', { label }));
      else stop(true);
    }
  }

  function onBlur() {
    if (missing()) {
      onChange(before.current);
      setError(tr('{label} cannot be empty.', { label }));
    }
    if (title) setEditing(false);
  }

  if (readOnly) {
    return (
      <Tag className={`inline-edit inline-edit--readonly${title ? ' inline-edit--title' : ''}`}>
        {value || <span className="inline-edit-empty">{tr('None')}</span>}
      </Tag>
    );
  }

  const message = error && <p id={errorId} className="inline-edit-error" role="alert">{error}</p>;
  if (title && !editing) {
    return (
      <>
        <Tag className="inline-edit-heading">
          <button ref={read} type="button" className="inline-edit inline-edit--title" aria-label={tr('Edit {label}: {value}', { label, value })}
            onClick={() => { before.current = value; setError(null); setEditing(true); }}>
            <span className="inline-edit-value">{value}</span>
            <Pencil size={ICON_SIZE.inline} aria-hidden className="inline-edit-hint" />
          </button>
        </Tag>
        {message}
      </>
    );
  }
  return (
    <div className="inline-edit-form">
      <textarea ref={field} aria-label={label} className={`inline-edit-input${title ? ' inline-edit-input--title' : ''}`}
        value={value} rows={title ? 1 : rows} maxLength={maxLength} placeholder={placeholder}
        aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}
        onFocus={() => { if (!title) before.current = value; }}
        onChange={(event) => { setError(null); onChange(title ? event.target.value.replace(/\n/g, ' ') : event.target.value); }}
        onKeyDown={onKeyDown} onBlur={onBlur} />
      {message}
    </div>
  );
}
