import { createContext, useContext, useEffect } from 'react';
import type { FixField, FixTarget } from './problems';
import { fieldId } from './problems';
import { scrollToPart } from '../../utils/scroll';

/**
 * V53 (FR-53-05, NFR-53-02): Show me opens the stage and goal, then asks the
 * item it points at to open (an Edit form or More details) and moves focus to
 * the field. The request carries a number, so asking for the same field twice
 * still works.
 */
export type FocusRequest = { target: FixTarget; seq: number };

export const FocusContext = createContext<FocusRequest | null>(null);

/** The open request for this item, if any: an item opens its form when asked. */
export function useFocusRequest(itemKey: string | undefined): { field?: FixField; seq: number } | null {
  const request = useContext(FocusContext);
  if (!request || !itemKey || request.target.itemKey !== itemKey) {
    return null;
  }
  return { field: request.target.field, seq: request.seq };
}

const answered = new WeakMap<FocusRequest, Set<string>>();

/** Calls open once for each new request aimed at this item (and, when given, one of these fields). */
export function useOpenOnFocus(itemKey: string | undefined, open: (field?: FixField) => void, fields?: FixField[]) {
  const whole = useContext(FocusContext);
  const request = useFocusRequest(itemKey);
  const seq = request?.seq ?? 0;
  const field = request?.field;
  useEffect(() => {
    const id = `${itemKey}:${(fields ?? []).join()}`;
    // V76: answered once, so coming back to the stage does not open the same form or sheet again.
    if (whole && seq > 0 && !answered.get(whole)?.has(id) && (!fields || (field && fields.includes(field)))) {
      answered.set(whole, new Set([...(answered.get(whole) ?? []), id]));
      open(field);
    }
    // open and fields are recreated each render; the request number decides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq, field]);
}

/**
 * Moves focus to the requested field once it is on screen. The stage, goal or
 * form may still be opening, so it looks again for a short while.
 */
export function useFocusField(request: FocusRequest | null) {
  useEffect(() => {
    if (!request) {
      return undefined;
    }
    const id = fieldId(request.target.itemKey, request.target.field);
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      const element = document.getElementById(id);
      if (element) {
        scrollToPart(element, 'center');
        element.focus({ preventScroll: true });
        return;
      }
      tries += 1;
      if (tries < 40) {
        timer = window.setTimeout(attempt, 50);
      }
    };
    timer = window.setTimeout(attempt, 0);
    return () => window.clearTimeout(timer);
  }, [request]);
}
