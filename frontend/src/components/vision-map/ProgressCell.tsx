import { useEffect, useState, type KeyboardEvent } from 'react';
import { ProgressBar } from '../common/ProgressBar';
import { tr } from '../../i18n/translate';
import { progressTone } from '../../utils/progressTone';

type Props = {
  /** The progress to show, 0 to 100. */
  value: number;
  /** The row's title, for the box's label. */
  title: string;
  /**
   * V38.6: what the progress is worked out from ("3 steps"), when the item has
   * children. Then the percentage is shown, not typed. Null means the user
   * types it.
   */
  workedOutFrom: string | null;
  /** Archived rows show their progress only. */
  readOnly?: boolean;
  onSave: (percent: number) => Promise<void>;
};

/**
 * V38.6: a row's progress in the Vision Map tree. With children, the bar and
 * percentage are worked out from them. Without, a small box takes the
 * percentage (0 to 100); Enter or leaving the box saves it, Escape undoes.
 */
export function ProgressCell({ value, title, workedOutFrom, readOnly = false, onSave }: Readonly<Props>) {
  const shown = Math.round(value);
  const [draft, setDraft] = useState(String(shown));
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(String(Math.round(value)));
    setInvalid(false);
  }, [value]);

  async function commit() {
    const text = draft.trim();
    const next = Number(text);
    if (text === '' || !Number.isFinite(next) || next < 0 || next > 100) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (next === shown) {
      setDraft(String(shown));
      return;
    }
    setSaving(true);
    try {
      await onSave(Math.round(next * 100) / 100);
    } catch {
      setDraft(String(shown));
    } finally {
      setSaving(false);
    }
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      setDraft(String(shown));
      setInvalid(false);
      event.currentTarget.blur();
    }
  }

  const tone = progressTone(value);
  if (workedOutFrom !== null || readOnly) {
    return (
      <div className="map-rail">
        <ProgressBar value={value} colored />
        <span className={`map-rail-value progress-text--${tone}`}
          title={workedOutFrom ? tr('Worked out from its {children}', { children: workedOutFrom }) : undefined}>
          {shown}%
        </span>
      </div>
    );
  }
  return (
    <div className="map-rail">
      <ProgressBar value={value} colored />
      <label className={`map-rail-edit progress-text--${tone}`}>
        <input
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
    </div>
  );
}
