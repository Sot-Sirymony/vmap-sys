import { useCallback, useEffect, useState, type SetStateAction } from 'react';

/**
 * V158 (FR-158-06): what a list showed, kept in memory while the app is open, so that going back to it shows it again
 * while it is read anew. Kept under the sign-in token it was read with, so nobody else is ever shown it.
 */
const kept = new Map<string, { token: string; value: unknown }>();

export function keptList<T>(token: string | null | undefined, name: string): T | undefined {
  const found = kept.get(name);
  return token && found?.token === token ? found.value as T : undefined;
}

export function keepList(token: string | null | undefined, name: string, value: unknown) {
  if (token) kept.set(name, { token, value });
}

/** On sign-out, and between tests. */
export function forgetKeptLists() {
  kept.clear();
}

/**
 * A list a page reads beside its own records, such as the steps its rows name. It starts with what it showed last time.
 */
export function useKeptList<T>(token: string | null | undefined, name: string) {
  const [items, setItems] = useState<T[]>(() => keptList<T[]>(token, name) ?? []);
  const [read, setRead] = useState(() => keptList(token, name) !== undefined);
  useEffect(() => {
    if (read) keepList(token, name, items);
  }, [token, name, items, read]);
  const set = useCallback((next: SetStateAction<T[]>) => {
    setItems(next);
    setRead(true);
  }, []);
  return [items, set] as const;
}
