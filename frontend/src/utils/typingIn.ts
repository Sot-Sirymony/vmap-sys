/** Inputs that take no text, so a letter pressed on them is a shortcut. */
const NO_TEXT = new Set(['checkbox', 'radio', 'button', 'submit', 'reset']);

/** Is a key press meant for a field rather than for the page's shortcuts? A tick circle is not a field. */
export function typingIn(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  if (element.tagName === 'INPUT') return !NO_TEXT.has((element as HTMLInputElement).type);
  return element.isContentEditable || ['TEXTAREA', 'SELECT'].includes(element.tagName);
}
