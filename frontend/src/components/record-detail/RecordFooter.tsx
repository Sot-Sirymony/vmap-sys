import { Check, CircleDot } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import type { DialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { StillSaving } from '../common/StillSaving';

/** V135 (FR-135-12): always in view under a record: whether something is not saved, Cancel and Save changes. */
export function RecordFooter({ dirty, action, onSave, onCancel }: Readonly<{
  dirty: boolean;
  action: DialogAction;
  onSave: () => void;
  onCancel?: () => void;
}>) {
  const { running, locked, slow, failure } = action;
  return (
    <footer className={`record-footer${dirty || running ? '' : ' record-footer--clean'}`}>
      <FormError failure={failure} slow={slow} />
      <span className={`record-footer-state${dirty ? ' record-footer-state--dirty' : ''}`} role="status">
        {dirty ? <CircleDot size={ICON_SIZE.inline} aria-hidden /> : <Check size={ICON_SIZE.inline} aria-hidden />}
        {dirty ? tr('Unsaved changes') : tr('All changes saved')}
      </span>
      <StillSaving running={running} />
      {onCancel && <Button type="button" variant="secondary" disabled={locked} onClick={onCancel}>{tr('Cancel')}</Button>}
      <Button type="button" busy={running} disabled={!dirty} onClick={onSave}>{running ? tr('Saving…') : tr('Save changes')}</Button>
    </footer>
  );
}
