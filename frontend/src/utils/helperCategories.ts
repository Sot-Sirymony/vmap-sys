import { CircleEllipsis, Clock, Flame, HandCoins, HeartHandshake, Library, Settings2, Signpost, Wrench, type LucideIcon } from 'lucide-react';
import { tr } from '../i18n/translate';
import type { HelperKind, HelpStatus, ObstacleType } from '../types/vision';

/**
 * V38 (D-38-6, D-38-7): the nine helper categories, one per obstacle type, in
 * sidebar order. The label is both the "Who could help" text and the Helpers
 * page name, so the form, the sidebar and the pages always agree. The backend
 * keeps the same list in HelperCategories.java for reports and AI help.
 */
export type HelperCategory = {
  type: ObstacleType;
  /** The page path segment: /helpers/{slug}. */
  slug: string;
  label: string;
  /** One line under the page title, saying what kind of help this is. */
  hint: string;
  icon: LucideIcon;
};

export const HELPER_CATEGORIES: HelperCategory[] = [
  { type: 'KNOWLEDGE', slug: 'knowledge', label: tr('Mentor / Expert / Book / Course'), hint: tr('For a knowledge obstacle: someone or something that knows the answer.'), icon: Library },
  { type: 'SKILL', slug: 'skill', label: tr('Technical expert or trainer'), hint: tr('For a skill obstacle: someone who can do it, or teach you to.'), icon: Wrench },
  { type: 'TIME', slug: 'time', label: tr('Delegate / Assistant'), hint: tr('For a time obstacle: someone who can take some of the work.'), icon: Clock },
  { type: 'MONEY', slug: 'money', label: tr('Financial partner or sponsor'), hint: tr('For a money obstacle: a sponsor, grant, lender or donor.'), icon: HandCoins },
  { type: 'MOTIVATION', slug: 'motivation', label: tr('Accountability partner'), hint: tr('For a motivation obstacle: someone who checks in and keeps you going.'), icon: Flame },
  { type: 'PARTNER', slug: 'partner', label: tr('Partner'), hint: tr('For an obstacle about a partner: that partner, a mediator or a shared contact.'), icon: HeartHandshake },
  { type: 'SYSTEM', slug: 'system', label: tr('Tool / Process / Rule / Access'), hint: tr('For a system obstacle: software, a checklist, a policy, a login or a permission.'), icon: Settings2 },
  { type: 'DECISION', slug: 'decision', label: tr('Advisor'), hint: tr('For a decision obstacle: someone who can help you choose.'), icon: Signpost },
  { type: 'OTHER', slug: 'other', label: tr('Other'), hint: tr('Help that fits none of the categories above.'), icon: CircleEllipsis },
];

const BY_TYPE = new Map(HELPER_CATEGORIES.map((category) => [category.type, category]));

/** The category for an obstacle type. */
export function helperCategoryFor(type: ObstacleType): HelperCategory {
  return BY_TYPE.get(type) ?? HELPER_CATEGORIES[HELPER_CATEGORIES.length - 1];
}

/** The category for a page path segment, or null when there is none. */
export function helperCategoryBySlug(slug: string | undefined): HelperCategory | null {
  return HELPER_CATEGORIES.find((category) => category.slug === slug) ?? null;
}

/** V38 (D-38-6): "Who could help" for every obstacle type. */
export function whoCouldHelp(type: ObstacleType): string {
  return helperCategoryFor(type).label;
}

export const HELPER_KINDS: HelperKind[] = ['PERSON', 'ORGANIZATION', 'BOOK', 'COURSE', 'TOOL', 'PROCESS', 'RULE', 'ACCESS', 'FUNDING', 'OTHER'];

export const HELPER_KIND_LABELS: Record<HelperKind, string> = {
  PERSON: tr('Person'),
  ORGANIZATION: tr('Organization'),
  BOOK: tr('Book'),
  COURSE: tr('Course'),
  TOOL: tr('Tool'),
  PROCESS: tr('Process'),
  RULE: tr('Rule'),
  ACCESS: tr('Access'),
  FUNDING: tr('Funding'),
  OTHER: tr('Other'),
};

/** D-38-2: the kinds that may be linked to a partner. */
export function kindCanBePartner(kind: HelperKind): boolean {
  return kind === 'PERSON' || kind === 'ORGANIZATION';
}

/** The kinds suggested first for each category, so the form starts on a sensible one. */
export const DEFAULT_KIND: Record<ObstacleType, HelperKind> = {
  KNOWLEDGE: 'PERSON',
  SKILL: 'PERSON',
  TIME: 'PERSON',
  MONEY: 'FUNDING',
  MOTIVATION: 'PERSON',
  PARTNER: 'PERSON',
  SYSTEM: 'TOOL',
  DECISION: 'PERSON',
  OTHER: 'OTHER',
};

export const HELP_STATUSES: HelpStatus[] = ['TO_ASK', 'ASKED', 'HELPING', 'DONE'];

export const HELP_STATUS_LABELS: Record<HelpStatus, string> = {
  TO_ASK: tr('To ask'),
  ASKED: tr('Asked'),
  HELPING: tr('Helping'),
  DONE: tr('Done'),
};
