import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFormLayer } from '../components/in-place/formLayer';
import { useLocation, useNavigate } from 'react-router';
import type { DataTableAddress, SortDirection } from '../components/common/DataTable';
import { isText, type FilterRule } from '../utils/listFilters';
import { useScrollMemory } from './useScrollMemory';

/** The parameters every list shares; the others are the page's own filters. */
const SEARCH = 'q';
const SORT = 'sort';
const PAGE = 'page';

/** How long after the last letter a typed word goes into the address. */
export const TYPING_PAUSE_MS = 250;

type Changes = Record<string, string>;

export type ListAddressOptions = {
  /**
   * V104 (FR-104-35, BR-104-4): the search is for a person, so the words never stand in the address. They are kept
   * with this step of the browser history instead: Back returns to them, the menu link does not.
   */
  privateSearch?: boolean;
};

const keptWords = (state: unknown): string => {
  const words = (state as { listSearch?: unknown } | null)?.listSearch;
  return typeof words === 'string' ? words : '';
};

/**
 * V98 (FR-98-07 to FR-98-12, BR-98-2): the shared memory of a list page. The search, the filters,
 * the sorting and the page are part of the page address, so Back, a reload, a bookmark and a link
 * from another page all open the same list, and the menu link opens the full one.
 *
 * `rules` names the page's filters and says which values each may have (`utils/listFilters.ts`).
 * "Show archived" stays what it was, a choice this browser remembers (FR-23.3); it has a chip too.
 *
 * - A change replaces the address instead of adding a step to the browser history (FR-98-10).
 * - What is typed shows at once and goes into the address after a short pause: a browser allows
 *   only so many changes of the address, and the router answers a change a moment later.
 * - Every change starts again from the first page, except changing the page itself.
 */
export function useListAddress<K extends string>(rules: Record<K, FilterRule>, { privateSearch = false }: ListAddressOptions = {}) {
  const address = useLocation();
  // V121: a page shown for its window has no filters of its own, and leaves the address alone.
  const inWindow = useFormLayer() !== null;
  const location = useMemo(() => (inWindow ? { ...address, search: '', state: null } : address), [address, inWindow]);
  const navigate = useNavigate();
  useScrollMemory(!inWindow);

  // What the person has just chosen or typed, until the address says the same.
  const [ahead, setAhead] = useState<Changes>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The addresses this list asked for and has not seen yet. */
  const asked = useRef<string[]>([]);
  /** The newest address, also between two changes made in one go. */
  const newest = useRef(location.search);
  const waiting = useRef<Changes>({});
  const navigateRef = useRef(navigate);
  /** The private search: what is typed, and what the history step holds. */
  const [words, setWords] = useState(() => (privateSearch ? keptWords(location.state) : ''));
  const [settledWords, setSettledWords] = useState(words);
  const typedWords = useRef(words);
  const storedWords = useRef(words);

  useLayoutEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useLayoutEffect(() => {
    const own = asked.current.indexOf(location.search);
    if (own === -1) {
      // Opened from elsewhere, such as the menu or Back: only the address counts.
      clearTimeout(timer.current);
      asked.current = [];
      waiting.current = {};
      newest.current = location.search;
      if (privateSearch) {
        const kept = keptWords(location.state);
        typedWords.current = kept;
        storedWords.current = kept;
        setWords(kept);
        setSettledWords(kept);
      }
      setAhead((current) => (Object.keys(current).length === 0 ? current : {}));
      return;
    }
    asked.current = asked.current.slice(own + 1);
    const params = new URLSearchParams(location.search);
    setAhead((current) => {
      const left = Object.entries(current).filter(([key, value]) => (params.get(key) ?? '') !== value);
      return left.length === Object.keys(current).length ? current : Object.fromEntries(left);
    });
    // The key too: a change and a step back may arrive together, with the search as it was.
  }, [location.search, location.key]);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** Puts what waits into the address now. */
  const commit = useCallback(() => {
    clearTimeout(timer.current);
    if (inWindow) return;
    const changes = waiting.current;
    waiting.current = {};
    const params = new URLSearchParams(newest.current);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const text = params.toString();
    const search = text ? `?${text}` : '';
    if (search === newest.current && typedWords.current === storedWords.current) return;
    newest.current = search;
    storedWords.current = typedWords.current;
    setSettledWords(typedWords.current);
    asked.current.push(search);
    void navigateRef.current({ search }, typedWords.current
      ? { replace: true, state: { listSearch: typedWords.current } }
      : { replace: true });
  }, [inWindow]);

  const change = useCallback((changes: Changes, typed = false) => {
    const next = PAGE in changes ? changes : { ...changes, [PAGE]: '' };
    waiting.current = { ...waiting.current, ...next };
    setAhead((current) => ({ ...current, ...next }));
    clearTimeout(timer.current);
    if (typed) timer.current = setTimeout(commit, TYPING_PAUSE_MS);
    else commit();
  }, [commit]);

  const params = new URLSearchParams(location.search);
  const read = (key: string) => ahead[key] ?? params.get(key) ?? '';

  const keys = Object.keys(rules) as K[];
  const filters = {} as Record<K, string>;
  for (const key of keys) {
    const value = read(key);
    // A word being typed is kept as it is, spaces included.
    filters[key] = rules[key](value) || (rules[key] === isText && key in ahead) ? value : '';
  }

  const [sortKey = '', direction = ''] = read(SORT).split(',');
  const page = Number(read(PAGE));
  const table: DataTableAddress = {
    sortKey: sortKey || undefined,
    sortDirection: direction === 'desc' ? 'desc' : 'asc',
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
    onSort: (key: string, next: SortDirection) => change({ [SORT]: `${key},${next}` }),
    onPage: (next: number) => change({ [PAGE]: next > 0 ? String(next + 1) : '' }),
  };

  const none = (names: string[]): Changes => Object.fromEntries(names.map((name) => [name, '']));

  return {
    search: privateSearch ? words : read(SEARCH),
    /** The search after the typing pause: for a list the server searches, one request per word and not per letter. */
    settledSearch: privateSearch ? settledWords : params.get(SEARCH) ?? '',
    setSearch: (value: string) => {
      if (!privateSearch) {
        change({ [SEARCH]: value }, true);
        return;
      }
      typedWords.current = value;
      setWords(value);
      change({}, true);
    },
    /** Puts a half-typed word into the address now, as when the field is left. */
    settle: () => { if (Object.keys(waiting.current).length > 0 || typedWords.current !== storedWords.current) commit(); },
    filters,
    setFilters: (changes: Partial<Record<K, string>>) => change(changes as Changes),
    /** For a filter that is typed. */
    typeFilter: (key: K, value: string) => change({ [key]: value }, true),
    /** Sets the filter, or takes it away when it already has this value: the count chips. */
    toggleFilter: (key: K, value = 'true') => change({ [key]: filters[key] === value ? '' : value }),
    clearFilters: () => change(none(keys)),
    clearAll: () => {
      typedWords.current = '';
      setWords('');
      change(none([...keys, SEARCH]));
    },
    hasFilters: (privateSearch ? words : read(SEARCH)).trim() !== '' || keys.some((key) => filters[key] !== ''),
    table,
  };
}

/**
 * The sorting to ask a server-paged list for. A sort key the server does not know (not in `sortable`) is no
 * error: the list keeps its own order (FR-98-11).
 */
export function serverSort(table: DataTableAddress, sortable: string[], fallback = 'id,desc'): string {
  return table.sortKey && sortable.includes(table.sortKey) ? `${table.sortKey},${table.sortDirection}` : fallback;
}

/** After an answer: goes to the last page when the address names one past the end of the list. */
export function keepPageInList(table: DataTableAddress, totalRows: number, rowsPerPage: number) {
  const last = Math.max(0, Math.ceil(totalRows / rowsPerPage) - 1);
  if (table.page > last) table.onPage(last);
}

export type ListAddress<K extends string = string> = ReturnType<typeof useListAddress<K>>;
