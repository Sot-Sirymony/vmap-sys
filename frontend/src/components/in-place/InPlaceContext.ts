import { createContext, useContext } from 'react';
import type { DrawerKind } from './target';

/** What a link or button inside the app needs to act where the person is. */
export type InPlace = {
  /** Shows a record in the drawer; `from` names the record shown now. */
  show: (kind: DrawerKind, id: number, from?: string) => void;
};

export const InPlaceContext = createContext<InPlace | null>(null);

/** Null outside the signed-in app, where links are followed as usual. */
export const useInPlace = () => useContext(InPlaceContext);
