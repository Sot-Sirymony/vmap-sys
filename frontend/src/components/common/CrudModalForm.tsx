import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from './Button';
import { Modal, type RecordFrame } from './Modal';
import { FormError } from './FormError';
import { focusFirstField } from './focusFirstField';
import { StillSaving } from './StillSaving';
import { FormErrorScope } from './formErrorScope';
import type { DialogAction } from '../../hooks/useDialogAction';
import type { FormDraft } from '../../hooks/useFormDraft';
import { DraftRestoreBar } from './DraftRestoreBar';
import { tr } from '../../i18n/translate';

type CrudModalFormProps = {
  editing: boolean;
  createLabel: string;
  editTitle: string;
  /** The create dialog's title; by default the edit title with Create for Edit. */
  createTitle?: string;
  /** V94 (FR-94-09): the save's state and the reason it failed, from `useCrudEntity().form` or `useDialogAction()`. */
  form: DialogAction;
  disabled?: boolean;
  /**
   * Open the create modal on arrival, without a button click. Set by a page that
   * was linked to with "create the child now" intent (e.g. a dream's "Add goal"
   * shortcut lands on the Goals page with this true). It only fires the initial
   * open, so cancelling the modal doesn't immediately reopen it.
   */
  autoOpenCreate?: boolean;
  /**
   * FR-21.2 controlled mode: the parent owns the create-modal open state, so
   * other surfaces (an empty state's "Create your first…" button, a wizard's
   * "skip the guide") can open the same form. Leave undefined for the
   * original self-managed behavior.
   */
  creating?: boolean;
  onCreatingChange?: (creating: boolean) => void;
  /** Hide the built-in trigger button when the parent renders its own. */
  hideTrigger?: boolean;
  onSubmit: (event: FormEvent) => void | Promise<boolean>;
  /** FR-70-04: called after a successful create; keptOpen is true for "Save & add another". */
  onCreated?: (keptOpen: boolean) => void;
  /** Closes the edit form and empties the fields; also called when the create form is closed without saving. */
  onCancelEdit: () => void;
  /** V98 (FR-98-13, FR-98-14): from `useFormDraft`; offers the text of the last time and forgets it after a save. */
  draft?: FormDraft;
  /** V99 (FR-99-22): the create form was closed without saving. */
  onCancelCreate?: () => void;
  /** V135 (FR-135-15): edits in the two-column window of a record; the children are its columns. */
  record?: RecordFrame;
  /** V139 (FR-139-02): stands under the fields of a record that is edited, outside the form, as it saves by itself. */
  below?: ReactNode;
  /** V141 (FR-141-12): the way to the page of the record that is edited. */
  editLink?: ReactNode;
  children: ReactNode;
};

/**
 * The create-button/edit-modal scaffold repeated across every CRUD page:
 * a "Create X" button that opens the fields in a Modal, or the same fields
 * in a Modal with Save/Cancel when editing an existing record.
 *
 * `onSubmit` may return the save's success boolean (every page's handler
 * already gets this back from `crud.save()`) so the create modal can close
 * itself only once the record actually saved, instead of staying open on
 * a validation error. V94: a refused save is shown here, above the buttons and
 * beside the fields it names, and nothing closes the form while it saves.
 *
 * V99 (FR-99-01, FR-99-02): the buttons, with the error above them, stand in
 * the window's own bar under the scrolling fields, so Save is always in view.
 * They belong to the form by its id.
 */
export function CrudModalForm({
  editing,
  createLabel,
  editTitle,
  createTitle,
  form,
  disabled,
  autoOpenCreate = false,
  creating: creatingProp,
  onCreatingChange,
  hideTrigger = false,
  onSubmit,
  onCreated,
  onCancelEdit,
  draft,
  onCancelCreate,
  record,
  below,
  editLink,
  children,
}: CrudModalFormProps) {
  const [creatingInternal, setCreatingInternal] = useState(false);
  // FR-22.3 "Save & add another": remounting the form after a kept-open save
  // re-fires the first field's autoFocus for the next entry.
  const [formKey, setFormKey] = useState(0);
  const addAnotherRef = useRef(false);
  // V120 (FR-120-10): which of the two create buttons was pressed, so that one shows it is saving.
  const [viaAnother, setViaAnother] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const formId = useId();
  const creating = creatingProp ?? creatingInternal;
  const { running, locked, slow, failure } = form;
  // V118 (FR-118-15): without an answer in time, the button says what a second press does.
  const again = failure?.slow ? tr('Try again') : undefined;
  // FR-94-31: a second press or Enter before the first is answered is ignored.
  const submitting = useRef(false);
  const resetForm = form.reset;

  // FR-94-07: a form opens without the error, or the unfinished save, of the last one.
  useEffect(() => {
    submitting.current = false;
    if (creating) {
      resetForm();
    }
  }, [creating, editing, resetForm]);

  // After a kept-open save the form remounts; hand focus back to the first
  // field so the next entry can start typing immediately.
  useEffect(() => {
    if (formKey === 0) {
      return;
    }
    const timer = setTimeout(() => {
      focusFirstField(formRef.current);
    }, 80);
    return () => clearTimeout(timer);
  }, [formKey]);

  function setCreating(next: boolean) {
    onCreatingChange?.(next);
    if (creatingProp === undefined) {
      setCreatingInternal(next);
    }
  }

  // Open once when arriving with create intent; the flag going false again
  // (after the page clears its URL param) must not slam the modal shut.
  useEffect(() => {
    if (autoOpenCreate) {
      setCreating(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreate]);

  async function submitOnce(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || running) {
      return false;
    }
    submitting.current = true;
    const forgetDraft = draft?.saving();
    try {
      const result = onSubmit(event);
      const saved = result instanceof Promise ? await result : true;
      if (saved) {
        forgetDraft?.();
      }
      return saved;
    } finally {
      submitting.current = false;
    }
  }

  function closeCreate() {
    form.close();
    onCancelEdit();
    setCreating(false);
    onCancelCreate?.();
  }

  /** The form starts again, so its closed sections open when the restored text fills them. */
  function restoreDraft() {
    draft?.restore();
    setFormKey((key) => key + 1);
  }

  const draftBar = draft?.offered && (
    <div className="field-full"><DraftRestoreBar onRestore={restoreDraft} onDiscard={draft.discard} /></div>
  );

  async function handleCreateSubmit(event: FormEvent) {
    const keepOpen = addAnotherRef.current;
    addAnotherRef.current = false;
    if (await submitOnce(event)) {
      onCreated?.(keepOpen);
      if (keepOpen) {
        setFormKey((key) => key + 1);
      } else {
        setCreating(false);
      }
    }
  }

  if (editing) {
    const cancel = <Button type="button" variant="secondary" disabled={locked} onClick={onCancelEdit}>{tr('Cancel')}</Button>;
    return (
      <FormErrorScope failure={failure}>
        <Modal title={editTitle} onClose={onCancelEdit} locked={locked} fullScreenOnPhone record={record} link={editLink} footer={(
          <FormActions failure={failure} slow={slow} running={running}>
            {record && cancel}
            <Button type="submit" form={formId} busy={running}>{running ? tr('Saving...') : again ?? tr('Save changes')}</Button>
            {!record && cancel}
          </FormActions>
        )}>
          <form className={record ? 'record-form' : 'form-grid'} id={formId} key={formKey} ref={formRef} onSubmit={(event) => void submitOnce(event)}>
            {draftBar}
            {children}
          </form>
          {below}
        </Modal>
      </FormErrorScope>
    );
  }

  return (
    <>
      {!hideTrigger && (
        <Button type="button" className="create-trigger" onClick={() => setCreating(true)} disabled={disabled}>{createLabel}</Button>
      )}
      {creating && (
        <FormErrorScope failure={failure}>
          <Modal title={createTitle ?? editTitle.replace('Edit', 'Create')} onClose={closeCreate} locked={locked} fullScreenOnPhone footer={(
            <FormActions failure={failure} slow={slow} running={running}>
              <Button type="submit" form={formId} disabled={running} busy={running && !viaAnother}
                onClick={() => { addAnotherRef.current = false; setViaAnother(false); }}>{running && !viaAnother ? tr('Saving...') : again ?? createLabel}</Button>
              <Button type="submit" form={formId} variant="secondary" disabled={running} busy={running && viaAnother}
                onClick={() => { addAnotherRef.current = true; setViaAnother(true); }}>
                {running && viaAnother ? tr('Saving...') : tr('Save & add another')}
              </Button>
              <Button type="button" variant="secondary" disabled={locked} onClick={closeCreate}>{tr('Cancel')}</Button>
            </FormActions>
          )}>
            <form className="form-grid" id={formId} key={formKey} ref={formRef} onSubmit={(event) => void handleCreateSubmit(event)}>
              {draftBar}
              {children}
            </form>
          </Modal>
        </FormErrorScope>
      )}
    </>
  );
}

function FormActions({ failure, slow, running, children }: Readonly<{ failure: DialogAction['failure']; slow: boolean; running: boolean; children: ReactNode }>) {
  return (
    <div className="form-actions">
      <FormError failure={failure} slow={slow} />
      <div className="row-actions">{children}<StillSaving running={running} /></div>
    </div>
  );
}
