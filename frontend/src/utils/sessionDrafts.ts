/**
 * V71 (FR-71-18, FR-71-19, D-71-03): unsaved form text, kept only in this
 * tab's sessionStorage so a reload or a wrong tap does not lose it. Never in
 * localStorage, never sent to the server or to AI (NFR-71-03).
 */
export const DRAFT_PREFIX = 'vms-draft:';

export function draftKey(userId: number | string | undefined | null, form: string): string | null {
  return userId == null ? null : `${DRAFT_PREFIX}${userId}:${form}`;
}

export function readDraft<T>(key: string | null): T | null {
  if (!key) return null;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeDraft(key: string | null, value: unknown) {
  if (!key) return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the form still works, only without recovery.
  }
}

export function removeDraft(key: string | null) {
  if (!key) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Nothing to remove.
  }
}

/** FR-71-19: every draft goes on sign-out and when the session ends. */
export function clearAllDrafts() {
  try {
    const keys: string[] = [];
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(DRAFT_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Storage unavailable: there is nothing kept.
  }
}
