/** V91 (FR-91-24): kept apart from the offer itself, so that Sign In does not load the offer (V100, NFR-100-01). */
export const DUE_KEY = 'vmap.biometricOfferDue';

/** Called by Sign In after a password sign-in: the offer may show once on the next page. */
export function markBiometricOfferDue() {
  try {
    sessionStorage.setItem(DUE_KEY, '1');
  } catch {
    // Storage blocked: no offer, nothing else changes.
  }
}
