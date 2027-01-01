import type { ComponentProps, ReactNode } from 'react';
import type { FormDraftConfig } from '../../hooks/useFormDraft';
import type { FormStore } from '../../hooks/useFormValues';
import { CrudModalForm } from './CrudModalForm';
import { FormWithValues } from './FormWithValues';

type WindowProps = ComponentProps<typeof CrudModalForm>;

/**
 * The create and edit window of a planning page. It follows the form's store, so a letter draws this window and not
 * the page; the page's own button opens it, and a parent that was missing is come back from (V99, FR-99-20).
 */
export function PlanFormWindow<T extends object>({ store, draft, crud, parentFirst, children, ...window }: Readonly<{
  store: FormStore<T>;
  draft: Omit<FormDraftConfig<T>, 'values' | 'onRestore'>;
  crud: { editingId: number | null; form: WindowProps['form'] };
  parentFirst: { comeBack: WindowProps['onCreated']; forget: WindowProps['onCancelCreate'] };
  children: (values: T) => ReactNode;
}> & Omit<WindowProps, 'editing' | 'form' | 'draft' | 'onCreated' | 'onCancelCreate' | 'hideTrigger' | 'children'>) {
  return (
    <FormWithValues store={store} draft={draft}>
      {(values, unsaved) => (
        <CrudModalForm {...window} editing={crud.editingId !== null} form={crud.form} draft={unsaved}
          onCreated={parentFirst.comeBack} onCancelCreate={parentFirst.forget} hideTrigger>
          {children(values)}
        </CrudModalForm>
      )}
    </FormWithValues>
  );
}
