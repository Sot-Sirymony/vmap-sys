import { useCallback, useLayoutEffect, useState } from 'react';

/** V99: the values of one form in one object, so its fields can live in a file of their own. */
export function useFormValues<T extends object>(initial: T) {
  const [values, replace] = useState<T>(initial);
  const change = useCallback((patch: Partial<T>) => replace((current) => ({ ...current, ...patch })), []);
  return { values, change, replace };
}

/** The values of one form, apart from the page that holds the form, so that typing does not draw the whole page again. */
export type FormStore<T extends object> = {
  /** The values of this moment, for what the page does when asked, such as saving. */
  get: () => T;
  change: (patch: Partial<T>) => void;
  replace: (next: T | ((current: T) => T)) => void;
  subscribe: (listener: (values: T) => void) => () => void;
};

function createFormStore<T extends object>(initial: T): FormStore<T> {
  let values = initial;
  const listeners = new Set<(values: T) => void>();
  const replace: FormStore<T>['replace'] = (next) => {
    values = typeof next === 'function' ? next(values) : next;
    listeners.forEach((listener) => listener(values));
  };
  return {
    get: () => values,
    change: (patch) => replace((current) => ({ ...current, ...patch })),
    replace,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/** As useFormValues, for a page that is costly to draw. Only what uses `useStoredValues` (FormWithValues) is drawn for each letter. */
export function useFormStore<T extends object>(initial: T): FormStore<T> {
  const [store] = useState(() => createFormStore(initial));
  return store;
}

/** The values as they change. Kept in React state, so they are drawn together with what the page changes at the same moment. */
export function useStoredValues<T extends object>(store: FormStore<T>): T {
  const [values, setValues] = useState(store.get);
  useLayoutEffect(() => {
    setValues(store.get());
    return store.subscribe(setValues);
  }, [store]);
  return values;
}

/** V99 (FR-99-05): true when one of the named fields holds something other than its starting value. */
export function holdsMoreThan<T extends object>(values: T, starting: T, names: readonly (keyof T)[]): boolean {
  return names.some((name) => {
    const value = values[name];
    return (typeof value === 'string' ? value.trim() : value) !== starting[name];
  });
}
