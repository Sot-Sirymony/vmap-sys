import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { FormFailure } from '../../utils/formErrors';

type FormErrorScopeValue = {
  failure: FormFailure | null;
  /** The fields in the form now; a hidden field is not one of them. */
  shown: ReadonlySet<string>;
  /** The message to show beside a field, until the person changes it (FR-94-08). */
  messageFor: (field: string) => string | undefined;
  /** Called by a Field while it is in the form; returns how to take it out again. */
  register: (field: string) => () => void;
  clearField: (field: string) => void;
};

const NO_SCOPE: FormErrorScopeValue = {
  failure: null,
  shown: new Set(),
  messageFor: () => undefined,
  register: () => () => undefined,
  clearField: () => undefined,
};

const FormErrorContext = createContext<FormErrorScopeValue>(NO_SCOPE);

export function useFormErrorScope() {
  return useContext(FormErrorContext);
}

/**
 * V94 (FR-94-09, FR-94-13 to FR-94-15): shares one form's failure with its
 * fields, so each Field shows its own message and FormError shows the rest.
 */
export function FormErrorScope({ failure, children }: Readonly<{ failure: FormFailure | null; children: ReactNode }>) {
  const [counts, setCounts] = useState<Readonly<Record<string, number>>>({});
  // The fields changed since a failure, kept with that failure: a new one starts clean.
  const [changed, setChanged] = useState<{ failure: FormFailure | null; fields: readonly string[] }>({ failure: null, fields: [] });

  const register = useCallback((field: string) => {
    const add = (by: number) => setCounts((current) => ({ ...current, [field]: (current[field] ?? 0) + by }));
    add(1);
    return () => add(-1);
  }, []);
  const clearField = useCallback((field: string) => {
    setChanged((current) => ({ failure, fields: [...(current.failure === failure ? current.fields : []), field] }));
  }, [failure]);

  const value = useMemo<FormErrorScopeValue>(() => ({
    failure,
    shown: new Set(Object.keys(counts).filter((field) => counts[field] > 0)),
    messageFor: (field) => (changed.failure === failure && changed.fields.includes(field) ? undefined : failure?.fields[field]),
    register,
    clearField,
  }), [failure, counts, changed, register, clearField]);

  return <FormErrorContext.Provider value={value}>{children}</FormErrorContext.Provider>;
}
