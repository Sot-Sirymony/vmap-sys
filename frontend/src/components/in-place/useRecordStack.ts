import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { DRAWER_KINDS, type DrawerKind } from './target';

/** Kept with each step of the browser history while the drawer is open. */
type Kept = {
  /** How many steps of the history the drawer has added. */
  drawerDepth?: number;
  /** The names of the records behind the one shown, the last one last. */
  drawerTrail?: string[];
  /** The page was opened by an address that already named a record. */
  drawerFromAddress?: boolean;
};

/**
 * FR-121-02 to FR-121-05: the record shown in the drawer is part of the address (`?open=&openKind=`). Another record
 * adds a step, so Back returns to the one before; Close goes back past all of them, so Back does not open it again.
 */
export function useRecordStack(defaultKind?: DrawerKind) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const opener = useRef<(() => HTMLElement | null | undefined) | null>(null);
  const clearAfterBack = useRef(false);

  const raw = searchParams.get('open');
  const rawKind = searchParams.get('openKind') as DrawerKind | null;
  const openId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  // An older link holds only ?open=; the page it is on says of which kind.
  const openKind = openId === null ? null : rawKind ? (DRAWER_KINDS.includes(rawKind) ? rawKind : null) : defaultKind ?? null;
  const kept = (location.state ?? {}) as Kept;
  const depth = kept.drawerDepth ?? 0;
  const trail = kept.drawerTrail ?? [];

  const without = useCallback((current: URLSearchParams) => {
    const next = new URLSearchParams(current);
    next.delete('open');
    next.delete('openKind');
    return next;
  }, []);

  const open = useCallback((kind: DrawerKind, id: number, options: {
    /** The name of the record now shown, for the drawer's Back. */
    from?: string;
    focusBack?: () => HTMLElement | null | undefined;
  } = {}) => {
    const first = openId === null;
    if (!first && openId === id && openKind === kind) return;
    if (first) {
      const element = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      opener.current = options.focusBack ?? (() => element);
    }
    const next = new URLSearchParams(searchParams);
    // A timeline link (?edit=goal-10, TL-FR-27) is used up once its record is open.
    if (next.has('edit') && first) {
      next.delete('edit');
      setSearchParams(next, { replace: true, state: location.state });
    }
    next.set('open', String(id));
    next.set('openKind', kind);
    const state: Kept = {
      ...kept,
      drawerDepth: first ? 1 : depth + 1,
      drawerTrail: first ? [] : [...trail, options.from ?? ''],
      drawerFromAddress: first ? false : kept.drawerFromAddress ?? depth === 0,
    };
    setSearchParams(next, { state });
  }, [openId, openKind, searchParams, setSearchParams, location.state, kept, depth, trail]);

  const back = useCallback(() => void navigate(-1), [navigate]);

  const close = useCallback(() => {
    if (depth > 0) {
      clearAfterBack.current = Boolean(kept.drawerFromAddress);
      void navigate(-depth);
    } else {
      setSearchParams(without, { replace: true });
    }
    const target = opener.current;
    opener.current = null;
    setTimeout(() => target?.()?.focus(), 0);
  }, [depth, kept.drawerFromAddress, navigate, setSearchParams, without]);

  useEffect(() => {
    if (clearAfterBack.current && depth === 0) {
      clearAfterBack.current = false;
      if (openId !== null) setSearchParams(without, { replace: true });
    }
  }, [location.key, depth, openId, setSearchParams, without]);

  return { openId, openKind, trail: depth > 0 ? trail : [], open, back, close };
}

export type RecordStack = ReturnType<typeof useRecordStack>;
