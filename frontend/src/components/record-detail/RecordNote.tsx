import { useState } from 'react';
import { Send } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { useKeptText } from './useKeptText';

/** V135 (FR-135-08): a note on a task, kept in its activity. What is typed stays when the person goes on. */
export function RecordNote({ onPost }: Readonly<{ onPost: (note: string) => Promise<void> }>) {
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
      <textarea aria-label={tr('New note')} placeholder={tr('Write a note…')} rows={2} maxLength={2000} value={text}
        onChange={(event) => { setText(event.target.value); kept.keep(event.target.value); }} />
      <Button type="submit" variant="secondary" busy={action.running} disabled={!text.trim()} startIcon={<Send size={ICON_SIZE.inline} aria-hidden />}>
        {tr('Add note')}
      </Button>
      <FormError failure={action.failure} slow={action.slow} />
    </form>
  );
}
