import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

/**
 * BRD 41 §5.2 / D-41-15 — click-to-edit for one text field of the record
 * detail (title, description, next action, success criteria).
 *
 * Read mode is a button, so it is keyboard reachable: Tab focuses it, Enter
 * starts editing. In edit mode Enter saves a one-line field, Ctrl/Cmd+Enter
 * saves a multi-line one, and Esc cancels. A failed save keeps the typed text
 * and shows the server's message under the field. Saving uses the caller's
 * existing update request, so every server rule still runs.
 */
export function InlineEditText({
  label,
  value,
  onSave,
  multiline = false,
  required = false,
  maxLength,
  readOnly = false,
  placeholder,
  as: Tag = 'div',
}: {
  label: string;
  value: string;
  onSave: (next: string) => Promise<void>;
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
  readOnly?: boolean;
  placeholder?: string;
  as?: 'div' | 'h1';
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const readRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!editing) {
      setDraft(value);
    }
  }, [value, editing]);

  useEffect(() => {
    if (editing) {
      fieldRef.current?.focus();
    }
  }, [editing]);

  function cancel() {
    setDraft(value);
    setError(null);
    setEditing(false);
    setTimeout(() => readRef.current?.focus(), 0);
  }

  async function save() {
    const next = draft.trim();
    if (required && !next) {
      setError(tr('{label} cannot be empty.', { label }));
      return;
    }
    if (next === value.trim()) {
      cancel();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(next);
      setEditing(false);
      setTimeout(() => readRef.current?.focus(), 0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not save. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    } else if (event.key === 'Enter' && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void save();
    }
  }

  if (readOnly) {
    return (
      <Tag className={`inline-edit inline-edit--readonly${Tag === 'h1' ? ' inline-edit--title' : ''}`}>
        {value || <span className="inline-edit-empty">{placeholder ?? tr('None')}</span>}
      </Tag>
    );
  }

  if (!editing) {
    return (
      <Tag className={Tag === 'h1' ? 'inline-edit-heading' : undefined}>
        <button
          ref={readRef}
          type="button"
          className={`inline-edit${Tag === 'h1' ? ' inline-edit--title' : ''}${multiline ? ' inline-edit--multiline' : ''}`}
          onClick={() => setEditing(true)}
          aria-label={tr('Edit {label}', { label })}
        >
          <span className="inline-edit-value">{value || <span className="inline-edit-empty">{placeholder ?? tr('Add {label}', { label: label.toLowerCase() })}</span>}</span>
          <Pencil size={ICON_SIZE.inline} aria-hidden className="inline-edit-hint" />
        </button>
      </Tag>
    );
  }

  const fieldId = `inline-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="inline-edit-form">
      <label htmlFor={fieldId} className="sr-only">{label}</label>
      {multiline ? (
        <textarea
          id={fieldId}
          ref={fieldRef}
          className="inline-edit-input"
          value={draft}
          rows={4}
          maxLength={maxLength}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
        />
      ) : (
        <input
          id={fieldId}
          ref={fieldRef}
          className={`inline-edit-input${Tag === 'h1' ? ' inline-edit-input--title' : ''}`}
          value={draft}
          maxLength={maxLength}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
        />
      )}
      {error && <p id={`${fieldId}-error`} className="inline-edit-error" role="alert">{error}</p>}
      <div className="inline-edit-actions">
        <Button type="button" onClick={() => void save()} disabled={saving}>{saving ? tr('Saving…') : tr('Save')}</Button>
        <Button type="button" variant="secondary" onClick={cancel} disabled={saving}>{tr('Cancel')}</Button>
      </div>
    </div>
  );
}
