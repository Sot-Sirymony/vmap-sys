import { useState } from 'react';
import { Send } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { useKeptText } from './useKeptText';

/**
 * V135 (FR-135-08), V138 (FR-138-02): a note on a task, or a comment on a goal or step, kept in its activity. What is
 * typed stays when the person goes on.
 */
export function RecordNote({ comment = false, onPost }: Readonly<{ comment?: boolean; onPost: (note: string) => Promise<void> }>) {
  const kept = useKeptText('note');
  const [text, setText] = useState(kept.found ?? '');
  const action = useDialogAction();

  async function post() {
    const note = text.trim();
    if (note && await action.run(() => onPost(note), tr('Could not save. Please try again.'))) {
      setText('');
      kept.forget();
    }
  }

  return (
    <form className="record-note" onSubmit={(event) => { event.preventDefault(); void post(); }}>
      <textarea aria-label={comment ? tr('New comment') : tr('New note')} placeholder={comment ? tr('Write a comment…') : tr('Write a note…')} rows={2} maxLength={2000} value={text}
        onChange={(event) => { setText(event.target.value); kept.keep(event.target.value); }} />
      <Button type="submit" variant="secondary" busy={action.running} disabled={!text.trim()} startIcon={<Send size={ICON_SIZE.inline} aria-hidden />}>
        {comment ? tr('Add comment') : tr('Add note')}
      </Button>
      {comment && <p className="record-note-hint">{tr('Only you see your comments.')}</p>}
      <FormError failure={action.failure} slow={action.slow} />
    </form>
  );
}
