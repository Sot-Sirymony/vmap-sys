import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { ProgressBar } from '../common/ProgressBar';
import { tr } from '../../i18n/translate';
import type { ProgressExplained } from '../progress/progressParts';
import { WorkedOutButton, workedOutLabel } from '../progress/WorkedOut';

type Props = {
  /** The progress to show, 0 to 100. */
  value: number;
  /** The row's title, for the box's label. */
  title: string;
  token: string;
  /**
   * V38.6, V115: says what the progress is worked out from, when the item has
   * children. Then the percentage is worked out, unless it is custom. Null
   * means the item has nothing under it and the user types it.
   */
  explain: (() => ProgressExplained | null) | null;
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
 * button opens the same box. A saved custom value replaces the worked-out one
 * until the person goes back to it.
 *
 * V115 (FR-115-25, FR-115-28): a worked-out percentage is a button that says
 * where it comes from. A typed one is marked "Typed", which says the same and
 * shows both numbers; "Use 45%" goes back to the worked-out one.
 */
export function ProgressCell({
  value, title, token, explain, custom = false, readOnly = false, inWords = false, onSave, onUseAuto,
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
  const isParent = explain !== null;
  const why = (className: string, text: string) => (
    <WorkedOutButton token={token} explain={() => explain?.() ?? null} onUse={readOnly ? undefined : onUseAuto} className={className} text={text} />
  );
  let mark: ReactNode = null;
  if (isParent && custom) mark = why('map-rail-words', tr('Typed'));
  else if (inWords) mark = <span className="map-rail-words">{isParent ? tr('Worked out') : tr('Typed')}</span>;
  // A row is too narrow for this button: there it stands in the window behind "Typed".
  const workedOut = inWords && isParent && custom ? explain() : null;
  const editing = !readOnly && (!isParent || custom || opening);

  if (!editing) {
    return (
      <div className={`map-rail${done}`}>
        <ProgressBar value={value} />
        <span className="map-rail-edit">
          {mark}
          {isParent && !custom ? why('map-rail-value', `${shown}%`) : <span className="map-rail-value">{shown}%</span>}
          {isParent && !readOnly && (
            <button type="button" className="map-rail-action"
              aria-label={tr('Type my own progress for {title}', { title })} title={tr('Type my own')}
              onClick={() => setOpening(true)}>
              {inWords && <span className="map-rail-action-words">{tr('Type my own')}</span>}
              <Pencil size={ICON_SIZE.inline} aria-hidden="true" />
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
        {workedOut && onUseAuto && (
          <button type="button" className="map-rail-action" disabled={saving}
            onMouseDown={(event) => event.preventDefault()}
            aria-label={tr('{use}, worked out for {title}', { use: workedOutLabel(workedOut), title })}
            onClick={() => void useAuto()}>
            {workedOutLabel(workedOut)}
          </button>
        )}
      </span>
    </div>
  );
}
