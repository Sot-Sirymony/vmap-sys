/**
 * V100 (FR-100-10, BR-100-2): whether something on the screen would be lost by
 * a reload. VMS never reloads by itself while this says yes, so each check is
 * on the safe side: a form that is only open counts as work.
 */

/** Fields the person changed, with what they held before; weak, so a closed form is forgotten. */
const before = new WeakMap<Element, string>();
const changed = new Set<WeakRef<Element>>();
/** Requests that write and have not been answered yet. */
let writing = 0;
/** Pages that know themselves that their text is not saved (useUnsavedChangesPrompt). */
const claims = new Set<() => boolean>();

const OPEN_FORM = ['input:not([type="hidden"])', 'textarea', 'select', '[contenteditable="true"]']
  .map((field) => `[role="dialog"] ${field}`).join(', ');

function valueOf(element: Element): string {
  const field = element as Partial<HTMLInputElement>;
  if (field.type === 'checkbox' || field.type === 'radio') return String(field.checked);
  return typeof field.value === 'string' ? field.value : element.textContent ?? '';
}

function rememberBefore(event: Event) {
  if (event.target instanceof Element && !before.has(event.target)) {
    before.set(event.target, valueOf(event.target));
  }
}

function rememberChange(event: Event) {
  const { target } = event;
  if (target instanceof Element && ![...changed].some((ref) => ref.deref() === target)) {
    changed.add(new WeakRef(target));
  }
}

/** Starts watching what is typed anywhere in the app. Returns a function that stops. */
export function watchTyping() {
  document.addEventListener('focusin', rememberBefore, true);
  document.addEventListener('input', rememberChange, true);
  return () => {
    document.removeEventListener('focusin', rememberBefore, true);
    document.removeEventListener('input', rememberChange, true);
  };
}

/** Lets a page say for itself that its text is not saved. Returns a function that ends the claim. */
export function claimUnsaved(isUnsaved: () => boolean) {
  claims.add(isUnsaved);
  return () => {
    claims.delete(isUnsaved);
  };
}

/** Counts a request that writes until it is answered: a reload would cut it off. */
export async function whileWriting<T>(request: () => Promise<T>): Promise<T> {
  writing += 1;
  try {
    return await request();
  } finally {
    writing -= 1;
  }
}

function hasTypedText() {
  for (const ref of changed) {
    const element = ref.deref();
    if (!element?.isConnected) {
      changed.delete(ref);
    } else if (valueOf(element) !== before.get(element)) {
      return true;
    }
  }
  return false;
}

export function hasUnsavedWork(): boolean {
  return writing > 0
    || [...claims].some((isUnsaved) => isUnsaved())
    || document.querySelector(OPEN_FORM) !== null
    || hasTypedText();
}

const backGuards = new Set<(event: PopStateEvent) => void>();

// Back and Forward are told to listeners in the order they were added, also to captured ones (Chrome). This one is added
// when the app is loaded, before the router's own, so that a page can stop a move the router must not hear of.
window.addEventListener('popstate', (event) => backGuards.forEach((guard) => guard(event)));

/** V119 (FR-119-01): `guard` hears of Back and Forward before the router does. Returns the way to stop it. */
export function guardBack(guard: (event: PopStateEvent) => void) {
  backGuards.add(guard);
  return () => {
    backGuards.delete(guard);
  };
}
