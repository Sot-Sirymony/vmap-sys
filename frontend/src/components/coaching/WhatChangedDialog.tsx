import { useState, type FormEvent } from 'react';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';

/**
 * V17 BL-FR-27: when a task leaves Blocked, one optional line on what
 * changed, kept in its progress log so the lesson is not lost. Skipping still
 * makes the status change.
 */
export function WhatChangedDialog({ taskTitle, onSubmit, onCancel }: {
  taskTitle: string;
  /** V94: rejects with the reason, which the dialog shows; the caller closes it on success. */
  onSubmit: (note: string | undefined) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [note, setNote] = useState('');

  const action = useDialogAction();

  function submit(text: string | undefined) {
    void action.run(() => onSubmit(text), tr('Could not change the status.'));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(note.trim() || undefined);
  }

  return (
    <Modal title={tr('No longer blocked: {title}', { title: taskTitle })} onClose={onCancel} locked={action.locked}>
      <form className="stack-list" onSubmit={handleSubmit}>
        <label>
          {tr('What changed, or what will you do differently?')}
          <Input value={note} maxLength={1000} autoFocus placeholder={tr('Optional')} onChange={(event) => setNote(event.target.value)} />
        </label>
        <FormError failure={action.failure} slow={action.slow} />
        <div className="row-actions dialog-actions">
          <Button type="submit" disabled={action.running}>{action.running ? tr('Saving...') : tr('Save')}</Button>
          <Button type="button" variant="secondary" disabled={action.running} onClick={() => submit(undefined)}>{tr('Skip')}</Button>
        </div>
      </form>
    </Modal>
  );
}
