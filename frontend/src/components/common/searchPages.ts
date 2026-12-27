import type { AuthUser } from '../../types/auth';
import { OTHER_PAGES, PAGE_WORDS, wordsOf, type SearchWords } from '../../config/searchWords';
import { pageFor } from '../../config/pageNames';
import { can } from '../../utils/permissions';
import type { Findable } from '../../utils/searchRank';
import { tr } from '../../i18n/translate';
import { canSeeNavItem, navItems } from '../layout/nav-items';

export type SearchPage = Findable & { to: string };

/** The name in the language that is on, and what else it is found by: the names of both languages and the words. */
export function findable({ name, ...words }: { name: string } & SearchWords, label = tr(name)): Findable {
  return { label, names: [name, words.km], words: wordsOf(words) };
}

/** V117 (FR-117-05, FR-117-09, FR-117-13): every page this person may open without a record. */
export function searchPages(user: AuthUser | null | undefined): SearchPage[] {
  return [
    ...navItems.filter((item) => canSeeNavItem(user, item)).map((item) => {
      const [path, search] = item.to.split('?');
      return { to: item.to, ...findable({ name: pageFor(path, search).name, ...PAGE_WORDS[item.to] }, tr(item.label)) };
    }),
    ...OTHER_PAGES.filter((page) => !page.permission || can(user, page.permission))
      .map((page) => ({ to: page.to, ...findable(page) })),
  ];
}

const KNOWN = new Set([...Object.keys(PAGE_WORDS), ...OTHER_PAGES.map((page) => page.to)]);

/** The page of an address as Search lists it, or null: a record is never one, and no filter is kept (FR-117-12). */
export function searchPageAt(pathname: string, search: string): string | null {
  if (pathname === '/partners' || pathname === '/helpers') return '/who-can-help';
  const type = pathname === '/reviews' ? new URLSearchParams(search).get('type') : null;
  const address = type ? `${pathname}?type=${type}` : pathname;
  return KNOWN.has(address) ? address : null;
}
