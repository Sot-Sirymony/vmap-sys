import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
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
 * it. V124 (FR-124-28): Set dates lists them in a window over the page,
 * each with a date field saved on its own through the same update as the form,
 * so it joins the calendar at once. The line goes away with the last item.
 */
export function UndatedBanner({ undated, readOnly, onOpen, onSetDate }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (undated.length === 0 && !open) return null;
  const canSet = !readOnly && Boolean(onSetDate);
  const close = () => {
    setOpen(false);
    // The button this window came from is gone with the last item.
    if (undated.length === 0) document.querySelector<HTMLElement>('.vm-calendar-tools button')?.focus();
  };
  return (
    <>
      {undated.length > 0 && (
        <section className="vm-undated" aria-label={t('Items with no date')}>
          <CalendarX size={ICON_SIZE.control} aria-hidden="true" />
          <span>{t('{count} item(s) have no date, so they are not on the timeline.', { count: undated.length })}</span>
          <button type="button" className="map-link-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            {canSet ? t('Set dates') : t('Show')}
          </button>
        </section>
      )}
      <Dialog open={open} onClose={close} fullWidth maxWidth="sm" aria-labelledby="vm-undated-title">
        <DialogTitle id="vm-undated-title">{t('Items with no date')}</DialogTitle>
        <DialogContent>
          {undated.length === 0
            ? <p role="status">{t('Every item has a date now.')}</p>
            : (
              <ul className="vm-undated__list">
                {undated.map((item) => (
                  <UndatedItem key={item.key} item={item} readOnly={readOnly} onSetDate={onSetDate}
                    onOpen={(target) => { setOpen(false); onOpen(target); }} />
                ))}
              </ul>
            )}
        </DialogContent>
        <DialogActions><Button variant="secondary" onClick={close}>{t('Close')}</Button></DialogActions>
      </Dialog>
    </>
  );
}

export function UndatedItem({ item, readOnly, onOpen, onSetDate }: { item: UndatedRow } & Omit<Props, 'undated'>) {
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
