import { useState } from 'react';
import { CalendarX } from 'lucide-react';
import Link from '@mui/material/Link';
import { Button } from '../../common/Button';
import { useI18n } from '../../../i18n/I18nContext';
import type { UndatedRow } from '../../../utils/timeline';
import { KIND_LABEL } from './timelineText';
import { ICON_SIZE } from '../../../design/sizes';

type Props = {
  undated: UndatedRow[];
  readOnly: boolean;
  onOpen: (item: UndatedRow) => void;
  /** Saves a target date for a dream, goal or step; throws with the reason when refused. */
  onSetDate?: (item: UndatedRow, date: string) => Promise<void>;
};

/**
 * V49 (FR-49-07): records with no date are named above the chart, not below
 * it. Show lists them, each with a date field saved in place through the
 * same update as the form, so it joins the chart at once.
 */
export function UndatedBanner({ undated, readOnly, onOpen, onSetDate }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (undated.length === 0) return null;
  return (
    <section className="vm-undated" aria-label={t('Items with no date')}>
      <div className="vm-undated__head">
        <CalendarX size={ICON_SIZE.control} aria-hidden="true" />
        <span>{t('{count} item(s) have no date, so they are not on the timeline.', { count: undated.length })}</span>
        <button type="button" className="map-link-button" aria-expanded={open} aria-controls="vm-undated-list" onClick={() => setOpen((value) => !value)}>
          {open ? t('Hide') : t('Show')}
        </button>
      </div>
      {open && (
        <ul id="vm-undated-list" className="vm-undated__list">
          {undated.map((item) => (
            <UndatedItem key={item.key} item={item} readOnly={readOnly} onOpen={onOpen} onSetDate={onSetDate} />
          ))}
        </ul>
      )}
    </section>
  );
}

function UndatedItem({ item, readOnly, onOpen, onSetDate }: { item: UndatedRow } & Omit<Props, 'undated'>) {
  const { t } = useI18n();
  const [date, setDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const name = `${t(KIND_LABEL[item.kind])} ${item.code} · ${item.title}`;
  const canDate = !readOnly && Boolean(onSetDate) && item.kind !== 'task';

  async function save() {
    if (!onSetDate || !date) return;
    setSaving(true);
    setError('');
    try {
      await onSetDate(item, date);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('That date could not be saved.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="vm-undated__item">
      {readOnly ? <span>{name}</span> : <Link component="button" type="button" onClick={() => onOpen(item)}>{name}</Link>}
      {canDate && (
        <span className="vm-undated__date">
          <input
            type="date"
            className="vm-undated__input"
            aria-label={t('Target date for {title}', { title: item.title })}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void save(); } }}
          />
          <Button variant="secondary" disabled={!date || saving} onClick={() => void save()}>
            {saving ? t('Saving...') : t('Save date')}
          </Button>
        </span>
      )}
      {error && <span className="vm-undated__error" role="alert">{error}</span>}
    </li>
  );
}
