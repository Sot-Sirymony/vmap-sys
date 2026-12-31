import { useRef } from 'react';

/**
 * V145 (FR-145-07): a column's + gives its status to this one form only. Closing without saving puts the form's usual
 * status back, so the next Create is as before.
 */
export function useColumnCreate<V extends { status: string }>(change: (values: Partial<V>) => void, usual: V['status']) {
  const given = useRef(false);
  return {
    give(status: V['status']) {
      given.current = true;
      change({ status } as Partial<V>);
    },
    /** The form was closed without saving. */
    takeBack() {
      if (!given.current) return;
      given.current = false;
      change({ status: usual } as Partial<V>);
    },
    /** It was saved: the form starts again by itself. */
    saved() {
      given.current = false;
    },
  };
}
