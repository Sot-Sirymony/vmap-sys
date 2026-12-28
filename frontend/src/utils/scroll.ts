/** V116 (FR-116-25): less motion was asked for on the device, or on the Appearance page. */
export function wantsLessMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced'
    || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

/** Brings part of a page into view: smoothly, or at once for a person who wants less motion. */
export function scrollToPart(element: Element | null | undefined, block: ScrollLogicalPosition = 'start') {
  element?.scrollIntoView?.({ behavior: wantsLessMotion() ? 'auto' : 'smooth', block });
}
