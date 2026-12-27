import { createContext, useContext } from 'react';
import type { FromEntry } from '../common/Modal';
import type { DrawerKind, InPlaceTarget } from './target';

export type FormTarget = Extract<InPlaceTarget, { type: 'form' }> & {
  fromEntry?: FromEntry;
  /** V107: told about the record that was added, in place of the message "Added." */
  onCreated?: (id: number) => void;
};

/** What a link or button inside the app needs to act where the person is. */
export type InPlace = {
  /** Shows a record in the drawer; `from` names the record shown now. */
  show: (kind: DrawerKind, id: number, from?: string) => void;
  /** Opens a form in a window over what is on the screen. */
  openForm?: (target: FormTarget) => void;
};

export const InPlaceContext = createContext<InPlace | null>(null);

/** Null outside the signed-in app, where links are followed as usual. */
export const useInPlace = () => useContext(InPlaceContext);
