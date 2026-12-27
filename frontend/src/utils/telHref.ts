/** V106 (FR-106-28): a phone number as a link for calling. Null when the text holds no number to call. */
export function telHref(phone: string): string | null {
  const digits = phone.replace(/[^+\d]/g, '');
  return digits.length >= 6 ? `tel:${digits}` : null;
}
