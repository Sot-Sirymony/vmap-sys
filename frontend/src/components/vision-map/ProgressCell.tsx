import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ProgressBar } from '../common/ProgressBar';
import { tr } from '../../i18n/translate';

type Props = {
  /** The progress to show, 0 to 100. */
  value: number;
  /** The row's title, for the box's label. */
  title: string;
  /**
   * V38.6: what the progress is worked out from ("3 steps"), when the item has
   * children. Then the percentage is worked out, unless it is custom. Null
   * means the item has nothing under it and the user types it.
   */
  workedOutFrom: string | null;
  /** V38.13: true while a typed progress replaces the one worked out from the children. */
  custom?: boolean;
  /** Archived rows show their progress only. */
  readOnly?: boolean;
  /** V122 (FR-122-05): the dream card says in words whether it is worked out or typed. */
  inWords?: boolean;
  onSave: (percent: number) => Promise<void>;
  /** V38.13: removes the custom progress; the row follows its children again. */
  onUseAuto?: () => Promise<void>;
};

/**
 * V38.6: a row's progress in the Vision Map tree. Without children, a small
 * box takes the percentage (0 to 100); Enter or leaving the box saves it,
 * Escape undoes.
 *
 * V38.13: with children, the percentage is worked out from them, and a
 * "Custom" button opens the same box. A saved custom value is marked
 * "Custom" and replaces the worked-out one until "Auto" is pressed.
 */
export function ProgressCell({
  value, title, workedOutFrom, custom = false, readOnly = false, inWords = false, onSave, onUseAuto,
}: Readonly<Props>) {
  const shown = Math.round(value);
  const [draft, setDraft] = useState(String(shown));
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [opening, setOpening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const enterPressed = useRef(false);

  useEffect(() => {
    setDraft(String(Math.round(value)));
    setInvalid(false);
  }, [value]);

  useEffect(() => {
    if (opening) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [opening]);

  async function commit() {
    const confirmed = enterPressed.current;
    enterPressed.current = false;
    const text = draft.trim();
    const next = Number(text);
    if (text === '' || !Number.isFinite(next) || next < 0 || next > 100) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // On a parent, Enter saves even an unchanged number: that is how its current value becomes custom.
    if (next === shown && !(opening && confirmed)) {
      setDraft(String(shown));
      setOpening(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(Math.round(next * 100) / 100);
    } catch {
      setDraft(String(shown));
    } finally {
      setSaving(false);
      setOpening(false);
    }
  }

  async function useAuto() {
    if (!onUseAuto) {
      return;
    }
    setSaving(true);
    try {
      await onUseAuto();
    } catch {
      // The tree shows the error; the custom value stays.
    } finally {
      setSaving(false);
    }
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      enterPressed.current = true;
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      setDraft(String(shown));
      setInvalid(false);
      if (opening) {
        // Closing without saving: blur would save, so leave edit mode first.
        setOpening(false);
        return;
      }
      event.currentTarget.blur();
    }
  }

  // D-122-7: blue while under way, green when done. Lateness has its own word.
  const done = shown >= 100 ? ' map-rail--done' : '';
  const isParent = workedOutFrom !== null;
  let mark = custom ? <span className="map-rail-custom">{tr('Custom')}</span> : null;
  if (inWords) mark = <span className="map-rail-words">{isParent && !custom ? tr('Worked out') : tr('Typed')}</span>;
  const editing = !readOnly && (!isParent || custom || opening);

  if (!editing) {
    return (
      <div className={`map-rail${done}`}>
        <ProgressBar value={value} />
        <span className="map-rail-edit">
          {mark}
          <span className="map-rail-value"
            title={isParent && !custom ? tr('Worked out from its {children}', { children: workedOutFrom }) : undefined}>
            {shown}%
          </span>
          {isParent && !readOnly && (
            <button type="button" className="map-rail-action"
              aria-label={tr('Set a custom progress for {title}', { title })}
              title={tr('Type your own progress instead of the one worked out from its {children}', { children: workedOutFrom })}
              onClick={() => setOpening(true)}>
              {tr('Custom')}
            </button>
          )}
        </span>
      </div>
    );
  }
  return (
    <div className={`map-rail${done}`}>
      <ProgressBar value={value} />
      <span className="map-rail-edit">
        {mark}
        <label className="map-rail-edit">
          <input
            ref={inputRef}
            className="map-rail-input"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step={1}
            value={draft}
            disabled={saving}
            aria-label={tr('Progress of {title} (%)', { title })}
            aria-invalid={invalid || undefined}
            title={invalid ? tr('Enter a number from 0 to 100.') : tr('Type the progress, then press Enter.')}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => void commit()}
            onKeyDown={onKey}
          />
          %
        </label>
        {isParent && custom && onUseAuto && (
          <button type="button" className="map-rail-action" disabled={saving}
            onMouseDown={(event) => event.preventDefault()}
            aria-label={tr('Use the progress worked out for {title}', { title })}
            title={tr('Go back to the progress worked out from its {children}', { children: workedOutFrom })}
            onClick={() => void useAuto()}>
            {tr('Auto')}
          </button>
        )}
      </span>
    </div>
  );
}
