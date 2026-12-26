import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { announceRecordsChanged } from './recordsChanged';
import { InPlaceContext, type InPlace } from './InPlaceContext';
import { RecordDrawer } from './RecordDrawer';
import { useRecordStack } from './useRecordStack';

/** A page with its own drawer says so, and the shared one then stays away. */
export const DrawerClaimContext = createContext<(() => () => void) | null>(null);

export function useDrawerClaim() {
  const claim = useContext(DrawerClaimContext);
  useEffect(() => claim?.(), [claim]);
}

/**
 * V121: gives every page of the signed-in app a way to show a record without leaving: through the drawer of the page,
 * or the shared one on a page that has none.
 */
export function InPlaceProvider({ children }: Readonly<{ children: ReactNode }>) {
  const stack = useRecordStack();
  const [claims, setClaims] = useState(0);
  const claim = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => count - 1);
  }, []);
  const { open } = stack;
  const inPlace = useMemo<InPlace>(() => ({ show: (kind, id, from) => open(kind, id, { from }) }), [open]);
  return (
    <InPlaceContext.Provider value={inPlace}>
      <DrawerClaimContext.Provider value={claim}>
        {children}
        {claims === 0 && <RecordDrawer stack={stack} options={{ onChanged: announceRecordsChanged }} />}
      </DrawerClaimContext.Provider>
    </InPlaceContext.Provider>
  );
}
