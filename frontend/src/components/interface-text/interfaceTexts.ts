import { km } from '../../i18n/km';
import type { Language } from '../../i18n/translate';
import type { UiTextOverride } from '../../types/vision';
import { hasKhmer, hasLetters } from '../../utils/khmerText';

export type TextFilter = 'all' | 'changed' | 'missing';

/** One line of the list, with what the search and the filters need worked out once (NFR-119-03). */
export type InterfaceTextLine = {
  source: string;
  shown: string;
  change?: UiTextOverride;
  missing: boolean;
  /** FR-119-28: "of", "· {name}": they come last while nothing is searched. */
  fragment: boolean;
  searched: string;
};

const PLACEHOLDER = /\{\w+\}/g;
const collator = new Intl.Collator('en');

/** The app's own text for a key in one language, before any admin change. */
export function defaultText(language: Language, source: string) {
  return language === 'km' ? km[source] ?? source : source;
}

function isFragment(source: string): boolean {
  const letters = source.replace(PLACEHOLDER, '').match(/\p{L}/gu)?.length ?? 0;
  return letters <= 3 || /^[^\p{L}\p{N}{]/u.test(source);
}

/** Every text with its change, in order, whole texts first. */
export function interfaceTextLines(language: Language, changes: UiTextOverride[]): InterfaceTextLine[] {
  const changed = new Map(changes.map((change) => [change.sourceText, change]));
  const lines = [...new Set([...Object.keys(km), ...changed.keys()])].sort(collator.compare).map((source) => {
    const change = changed.get(source);
    const shown = change?.text ?? defaultText(language, source);
    return {
      source, shown, change,
      missing: language === 'km' && !hasKhmer(shown) && hasLetters(source.replace(PLACEHOLDER, '')),
      fragment: isFragment(source),
      searched: `${source}\n${shown}`.toLowerCase(),
    };
  });
  return [...lines.filter((line) => !line.fragment), ...lines.filter((line) => line.fragment)];
}

/** `keep`: the text saved a moment ago stays in the list with its Undo, also when it no longer fits the filter. */
export function findLines(lines: InterfaceTextLine[], filter: TextFilter, search: string, keep?: string): InterfaceTextLine[] {
  const needle = search.trim().toLowerCase();
  const found = lines.filter((line) => line.source === keep
    || ((filter === 'all' || (filter === 'changed' ? line.change !== undefined : line.missing)) && (!needle || line.searched.includes(needle))));
  if (!needle) return found;
  // An exact match comes first, so a short word like "Today" is never hidden past the first lines.
  const exact = (line: InterfaceTextLine) => line.source.toLowerCase() === needle;
  return [...found.filter(exact), ...found.filter((line) => !exact(line)).sort((a, b) => collator.compare(a.source, b.source))];
}

export function placeholdersOf(text: string): string[] {
  return [...new Set(text.match(PLACEHOLDER) ?? [])];
}

/** FR-119-29: the same check as the server's: every placeholder of the original, and no other. */
export function placeholderFaults(source: string, text: string): { missing: string[]; unknown: string[] } {
  const wanted = placeholdersOf(source);
  const used = placeholdersOf(text);
  return { missing: wanted.filter((item) => !used.includes(item)), unknown: used.filter((item) => !wanted.includes(item)) };
}
