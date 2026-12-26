import { useCallback, useState } from 'react';

/** V99: the values of one form in one object, so its fields can live in a file of their own. */
export function useFormValues<T extends object>(initial: T) {
  const [values, replace] = useState<T>(initial);
  const change = useCallback((patch: Partial<T>) => replace((current) => ({ ...current, ...patch })), []);
  return { values, change, replace };
}

/** V99 (FR-99-05): true when one of the named fields holds something other than its starting value. */
export function holdsMoreThan<T extends object>(values: T, starting: T, names: readonly (keyof T)[]): boolean {
  return names.some((name) => {
    const value = values[name];
    return (typeof value === 'string' ? value.trim() : value) !== starting[name];
  });
}
