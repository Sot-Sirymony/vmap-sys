/** V48 (R-04): above this, some email apps cut the link, so the app offers Copy instead. */
export const MAILTO_LIMIT = 1800;

/** V48 (FR-48-11): a mailto: link with To, Subject and Body filled, or null when it would be too long. */
export function mailtoLink(email: string, subject: string, body: string): string | null {
  const href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return href.length > MAILTO_LIMIT ? null : href;
}

/** V48 (FR-48-10): the message as plain text, subject first. */
export function messageText(subject: string, body: string): string {
  return [subject.trim(), body.trim()].filter(Boolean).join('\n\n');
}
