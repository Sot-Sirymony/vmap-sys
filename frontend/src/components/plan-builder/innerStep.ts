import type { ChainAssessment, ChainScoreKey, InnerBlocker, PlanDraftContent } from '../../types/vision';
import { CHAINS, chainScore } from '../../utils/chains';

/**
 * V57: the words and rules of step 2, Inner blockers. Everything here is
 * rule-based (no AI, D-34-12) and names, never diagnoses (D-31-7). All text
 * is original and goes through tr() for Khmer (FR-57-19).
 */

/** A take older than this is offered again (DC-FR-19, FR-57-04). */
export const STALE_DAYS = 90;
/** At most this many chains are named (DC-FR-20). */
export const MAX_CHAINS = 2;
/** Scores at or below this may hold the participant back (1 to 5, 5 = very like me). */
export const HOLDS_BACK = 3;

/**
 * FR-57-05: kind display titles. Chain keys and the stored labels are
 * unchanged; final wording with the design and Khmer reviewers (Q-57-4).
 */
export const KIND_TITLES: Record<ChainScoreKey, string> = {
  settlingScore: 'Aiming lower than you could',
  fearScore: 'Holding back in case it fails',
  criticismScore: 'Worrying what others will say',
  prioritiesScore: 'Time going to the loudest things',
  persistenceScore: 'Stopping when progress is slow',
  visionScore: 'Not yet sure what you want',
};

/** FR-57-07: one practice per chain that names the dream being planned (a template, no AI). */
export const PRACTICE_TEMPLATES: Record<ChainScoreKey, string> = {
  settlingScore: 'Write one bolder line for \'{dream}\': what would it look like if it went better than you expect?',
  fearScore: 'This week, do one small part of \'{dream}\' even if it might not work, and note what happened.',
  criticismScore: 'Share one part of \'{dream}\' with someone you trust this week, and keep the useful point of what they say.',
  prioritiesScore: 'Give \'{dream}\' one protected half-hour this week, before anything louder.',
  persistenceScore: 'When \'{dream}\' feels slow this week, do the smallest next action anyway, and tick it off.',
  visionScore: 'Read the success line of \'{dream}\' and make it something you could check.',
};

/** R-05 (risk R-05 of BRD 57): long titles are cut at a word, so the practice still reads well. */
export function shortDreamTitle(title: string, max = 60): string {
  const clean = title.trim();
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > 20 ? cut.slice(0, space) : cut).trim()}…`;
}

/** The latest take, or undefined. */
export function latestTake(takes: readonly ChainAssessment[] | null | undefined): ChainAssessment | undefined {
  return takes?.length ? [...takes].sort((left, right) => right.takenOn.localeCompare(left.takenOn))[0] : undefined;
}

/** Whole days from a YYYY-MM-DD date to today. */
export function daysSince(date: string, today: Date): number {
  return Math.floor((today.getTime() - new Date(`${date}T00:00:00`).getTime()) / 86_400_000);
}

/** FR-57-04: no take, or one older than 90 days, is offered again. */
export function isStale(take: ChainAssessment | undefined, today: Date): boolean {
  return take === undefined || daysSince(take.takenOn, today) > STALE_DAYS;
}

/** DC-FR-20, FR-57-06: the chains most likely to slow this dream: scores of 3 or less, lowest first, at most two. */
export function chainsToWatch(take: ChainAssessment | undefined): ChainScoreKey[] {
  if (!take) {
    return [];
  }
  return CHAINS
    .map((chain) => ({ key: chain.key, score: chainScore(take, chain.key) }))
    .filter((item): item is { key: ChainScoreKey; score: number } => item.score !== null && item.score <= HOLDS_BACK)
    .sort((left, right) => left.score - right.score)
    .slice(0, MAX_CHAINS)
    .map((item) => item.key);
}

/**
 * FR-57-14, Q-57-6: the fast path. A check under 90 days, and either a
 * blocker for this dream or a Continue in this draft, and no named chain that
 * is new: a named chain is new when it has no active blocker and the check
 * was taken after the user last looked.
 */
export function fastPath(content: PlanDraftContent, take: ChainAssessment | undefined, blockers: readonly InnerBlocker[],
  dreamId: number, today: Date): { lookedOn: string } | null {
  if (!take || isStale(take, today)) {
    return null;
  }
  const forDream = blockers.filter((item) => item.dreamId === dreamId && item.status === 'ACTIVE' && !item.archived);
  const looked = content.innerLookedOn ?? null;
  if (forDream.length === 0 && !looked) {
    return null;
  }
  const covered = new Set(blockers.filter((item) => item.status === 'ACTIVE' && !item.archived).map((item) => item.chainKey));
  const checkedSinceLook = !looked || take.takenOn > looked;
  if (checkedSinceLook && chainsToWatch(take).some((key) => !covered.has(key))) {
    return null;
  }
  const lastBlocker = forDream.map((item) => item.createdAt.slice(0, 10)).sort((a, b) => a.localeCompare(b)).at(-1) ?? null;
  const lookedOn = [looked, lastBlocker].filter((value): value is string => !!value).sort((a, b) => a.localeCompare(b)).at(-1) ?? take.takenOn;
  return { lookedOn };
}
