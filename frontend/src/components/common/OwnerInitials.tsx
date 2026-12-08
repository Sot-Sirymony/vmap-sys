import { tr } from '../../i18n/translate';

/** The first letter of up to two words of a name, e.g. "Sok Mony" → "SM". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * BRD 41 §4.3 — the owner as a small circle of initials on a board card. The
 * full name is the accessible name and the tooltip, so nothing is lost.
 */
export function OwnerInitials({ owner }: { owner: string }) {
  const label = tr('Owner: {name}', { name: owner });
  return (
    <span className="owner-initials" role="img" aria-label={label} title={label}>
      {initialsOf(owner)}
    </span>
  );
}
