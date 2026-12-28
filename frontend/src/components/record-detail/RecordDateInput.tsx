import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { ClearableDate } from '../common/ClearableDate';

/** V112 (FR-112-07): a year outside these is a typing slip, and is not sent. */
const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;
/** How long the Undo offer stays, as on the Timeline. */
const UNDO_MS = 10_000;

/** Keys that change a part of the date while it is typed. */
const editsDate = (key: string) => /^\d$/.test(key) || ['ArrowUp', 'ArrowDown', 'Backspace', 'Delete'].includes(key);

/**
 * V112 (FR-112-06, FR-112-07): a date of the record window. A typed date is
 * saved when the field is left or Enter is pressed, never while it is being
 * typed; a day chosen in the browser's calendar is saved at once. Escape brings
 * back the old date. A saved date is offered an Undo for ten seconds.
 */
export function RecordDateInput({ label, value, disabled, required = false, onSave }: Readonly<{
  label: string;
  value: string | null | undefined;
  disabled: boolean;
  required?: boolean;
  /** Rejects when the date is not saved; the field then shows the old one. */
  onSave: (next: string) => Promise<unknown>;
}>) {
  const input = useRef<HTMLInputElement>(null);
  const typing = useRef(false);
  const saved = value ?? '';
  /** What was last sent, so that Enter and then leaving the field send one change. */
  const sent = useRef(saved);
  const [error, setError] = useState('');
  const { showToast } = useOptionalToast();
  /** The save of the latest render, so that Undo works on the record as it is now. */
  const latestSave = useRef(onSave);
  useEffect(() => {
    latestSave.current = onSave;
  }, [onSave]);

  const reset = () => {
    typing.current = false;
    sent.current = saved;
    if (input.current) input.current.value = saved;
  };

  useEffect(() => {
    sent.current = saved;
    if (input.current && !typing.current) input.current.value = saved;
  }, [saved]);

  const commit = () => {
    const field = input.current;
    if (!field) return;
    typing.current = false;
    const next = field.value;
    // A half-typed date, or a required one left empty, keeps the old date.
    if (field.validity.badInput || (required && !next)) {
      setError('');
      reset();
      return;
    }
    const year = Number(next.split('-')[0]);
    if (next && (year < FIRST_YEAR || year > LAST_YEAR)) {
      setError(tr('Check the year.'));
      return;
    }
    setError('');
    if (next === sent.current) return;
    const previous = sent.current;
    sent.current = next;
    onSave(next).then(() => offerUndo(previous, next ? tr('New date saved.') : tr('Date cleared.')), reset);
  };

  /** V129 (FR-129-04): Clear saves at once, with the same Undo as a changed date. */
  const clear = () => {
    if (!input.current) return;
    input.current.value = '';
    commit();
  };

  const offerUndo = (previous: string, message: string) => showToast(message, {
    duration: UNDO_MS,
    key: `date-${label}`,
    action: {
      label: tr('Undo'),
      // A refusal is already reported by onSave.
      onClick: () => { latestSave.current(previous).catch(() => undefined); },
    },
  });

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape') {
      // Only an unsaved date keeps Escape; otherwise it closes the window as before.
      if (input.current && (input.current.value !== sent.current || input.current.validity.badInput)) {
        event.preventDefault();
        event.stopPropagation();
        setError('');
        reset();
      }
    } else if (editsDate(event.key)) {
      typing.current = true;
    }
  };

  return (
    <>
      <ClearableDate label={label} value={saved} disabled={disabled || required} onClear={clear}>
        <input
          ref={input}
          type="date"
          className="record-field-input"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          defaultValue={saved}
          disabled={disabled}
          required={required}
          onKeyDown={keyDown}
          onPointerDown={() => { typing.current = false; }}
          onChange={() => { if (!typing.current) commit(); }}
          onBlur={commit}
        />
      </ClearableDate>
      {error && <span className="record-hint" role="alert">{error}</span>}
    </>
  );
}
