/** Puts the focus on the field a form starts with: the one marked by autoFocus, else the first. */
export function focusFirstField(container: HTMLElement | null | undefined) {
  const field = container?.querySelector<HTMLElement>('[data-autofocus]') ?? container?.querySelector<HTMLElement>('input, textarea');
  field?.focus();
}
