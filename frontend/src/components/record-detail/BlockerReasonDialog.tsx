import { useState } from 'react';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { fieldFailure } from '../../utils/formErrors';
import { Button } from '../common/Button';
import { Field } from '../common/Field';
import { FormError } from '../common/FormError';
import { FormErrorScope } from '../common/formErrorScope';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';

/** Rule 6: a blocked task needs a blocker reason, asked before the status changes. */
export function BlockerReasonDialog({ initial, onCancel, onSave }: { initial: string; onCancel: () => void; onSave: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState(initial);
  const action = useDialogAction();
  return (
    <Modal title={tr('What is blocking this task?')} onClose={onCancel} locked={action.locked}>
      <FormErrorScope failure={action.failure}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!reason.trim()) {
            action.setFailure(fieldFailure({ blockerReason: tr('A blocked task needs a blocker reason.') }));
            return;
          }
          void action.run(() => onSave(reason.trim()), tr('Could not change the status.'));
        }}
      >
        <Field name="blockerReason">
          {tr('Blocker reason')}
          <Textarea value={reason} onChange={(event) => setReason(event.target.value)} autoFocus aria-label={tr('Blocker reason')} />
        </Field>
        <FormError failure={action.failure} slow={action.slow} />
        <div className="inline-edit-actions dialog-actions">
          <Button type="submit" disabled={action.running}>{action.running ? tr('Saving...') : tr('Mark blocked')}</Button>
          <Button type="button" variant="secondary" disabled={action.locked} onClick={onCancel}>{tr('Cancel')}</Button>
        </div>
      </form>
      </FormErrorScope>
    </Modal>
  );
}
