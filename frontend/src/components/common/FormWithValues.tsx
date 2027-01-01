import type { ReactNode } from 'react';
import { useFormDraft, type FormDraft, type FormDraftConfig } from '../../hooks/useFormDraft';
import { useStoredValues, type FormStore } from '../../hooks/useFormValues';

/** The part of a page that follows what is typed in its form: the form and its unsaved text. The page around it is not drawn again. */
export function FormWithValues<T extends object>({ store, draft, children }: Readonly<{
  store: FormStore<T>;
  draft: Omit<FormDraftConfig<T>, 'values' | 'onRestore'>;
  children: (values: T, draft: FormDraft) => ReactNode;
}>) {
  const values = useStoredValues(store);
  return <>{children(values, useFormDraft({ ...draft, values, onRestore: store.replace }))}</>;
}
