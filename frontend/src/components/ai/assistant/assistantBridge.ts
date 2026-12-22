import { useSyncExternalStore } from 'react';
import type { AssistantPage } from '../../../types/vision';

/** V84 (FR-84-21): the form on screen, as a page gives it: what is typed now, and how to fill one field. */
export type BridgeForm = {
  read: () => Record<string, string>;
  apply: (field: string, value: string) => void;
};

/**
 * V84 (FR-84-19, FR-84-20, D-84-6): what a page tells the one Assistant: the
 * page, the record on screen, and the open form, read when a message is sent.
 */
export type AssistantFocusSource = {
  page: AssistantPage | 'PLAN';
  itemId?: number | null;
  form: { current: BridgeForm | null };
};

const FIELD = /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;
let source: AssistantFocusSource | null = null;
let openCount = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A page with its own assistant registers here while tools are on; the returned function unregisters it. */
export function registerAssistantFocus(next: AssistantFocusSource): () => void {
  source = next;
  emit();
  return () => {
    if (source === next) {
      source = null;
      emit();
    }
  };
}

/** The page's Help and "Help with this" buttons open the one Assistant (FR-84-19). */
export function openAssistant() {
  openCount += 1;
  emit();
}

export function useAssistantFocus(): AssistantFocusSource | null {
  return useSyncExternalStore(subscribe, () => source, () => null);
}

/** Goes up by one each time a page asks the Assistant to open. */
export function useAssistantOpenRequests(): number {
  return useSyncExternalStore(subscribe, () => openCount, () => 0);
}

/** What the Assistant sends with a message from a page: the page, the record, and the form as it is now. */
export function focusFields(focus: AssistantFocusSource | null) {
  if (!focus) {
    return {};
  }
  const form = focus.form.current?.read() ?? null;
  return {
    focusPage: focus.page,
    focusItemId: focus.itemId ?? null,
    form: form && focus.page !== 'PLAN' ? form : null,
    // The server takes field names of letters, digits and _ only; the rest stay data the assistant reads.
    formFields: form ? Object.keys(form).filter((field) => FIELD.test(field)).slice(0, 30) : [],
  };
}
