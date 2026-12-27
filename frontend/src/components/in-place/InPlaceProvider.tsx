import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { lazyPart } from '../common/lazyPart';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { useFormLayer } from '../common/Modal';
import { InPlaceContext, type FormTarget, type InPlace } from './InPlaceContext';
import { announceRecordsChanged } from './recordsChanged';
import { DRAWER_KINDS, type DrawerKind } from './target';
import { useRecordStack } from './useRecordStack';

// Read only when the first record is opened: the app's frame stays light (V100).
const RecordDrawer = lazyPart(() => import('./RecordDrawer').then((module) => ({ default: module.RecordDrawer })));
const FormWindow = lazyPart(() => import('./FormWindow').then((module) => ({ default: module.FormWindow })));

/** A page with its own drawer says so, and the shared one then stays away. */
export const DrawerClaimContext = createContext<(() => () => void) | null>(null);

export function useDrawerClaim() {
  const claim = useContext(DrawerClaimContext);
  // A page shown only for its window has no drawer.
  const window = useFormLayer();
  useEffect(() => (window ? undefined : claim?.()), [claim, window]);
}

/** FR-121-18: a form, and one more over it. */
export const MAX_WINDOWS = 2;

/**
 * V121: gives every page of the signed-in app a way to show a record or a form without leaving: the record through the
 * drawer of the page, or the shared one on a page that has none; the form in a window over both.
 */
export function InPlaceProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const stack = useRecordStack();
  const [claims, setClaims] = useState(0);
  const claim = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => count - 1);
  }, []);
  const [windows, setWindows] = useState<{ key: number; target: FormTarget }[]>([]);
  const nextKey = useRef(0);
  // Another page: nothing of this one stays open.
  useEffect(() => setWindows([]), [pathname]);

  const { open } = stack;
  const show = useCallback((kind: DrawerKind, id: number, from?: string) => open(kind, id, { from }), [open]);
  const openForm = useCallback((target: FormTarget) => {
    nextKey.current += 1;
    const key = nextKey.current;
    setWindows((current) => (current.length < MAX_WINDOWS ? [...current, { key, target }] : current));
  }, []);
  const inPlace = useMemo<InPlace>(() => ({ show, openForm }), [show, openForm]);

  function done(key: number, target: FormTarget, created: number | undefined) {
    setWindows((current) => current.filter((item) => item.key !== key));
    announceRecordsChanged();
    const kind = DRAWER_KINDS.find((value) => value === target.form);
    // FR-121-24: what was added can be looked at, without the page changing.
    if (created !== undefined && target.onCreated) {
      target.onCreated(created);
    } else if (created !== undefined && kind) {
      showToast(tr('Added.'), { action: { label: tr('Show'), onClick: () => show(kind, created) }, duration: 8000 });
    }
  }

  return (
    <InPlaceContext.Provider value={inPlace}>
      <DrawerClaimContext.Provider value={claim}>
        {children}
        <Suspense fallback={null}>
          {claims === 0 && stack.openId !== null && <RecordDrawer stack={stack} options={{ onChanged: announceRecordsChanged }} />}
        </Suspense>
        {windows.map(({ key, target }) => (
          <Suspense key={key} fallback={null}>
            <FormWindow target={target} onDone={(created) => done(key, target, created)} />
          </Suspense>
        ))}
      </DrawerClaimContext.Provider>
    </InPlaceContext.Provider>
  );
}
