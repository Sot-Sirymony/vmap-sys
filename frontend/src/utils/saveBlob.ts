/** How long the file's temporary address stays valid after the download starts. */
const REVOKE_AFTER_MS = 60_000;

/**
 * Hands a downloaded file to the browser under the given name.
 *
 * The link is added to the page while it is clicked, and its temporary
 * address is released a minute later, not at once: Safari and Firefox drop a
 * download whose address is released before they have read it, or whose link
 * is not on the page, so the file never arrived.
 */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
  }
}
