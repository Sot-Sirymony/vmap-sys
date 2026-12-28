import type { StageChange } from '../../types/growth';
import type { ContactLog, HelpStatus, Story } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';

/** V109 (FR-109-08): one line of Now — an open obstacle the person is on, how far the help is, and what comes next. */
export type NowLine = {
  obstacleId: number;
  title: string;
  helperId: number;
  status: HelpStatus;
  askedOn?: string | null;
  next?: { title: string; date?: string | null } | null;
};

/** What needs the person's own move comes first, as in the list of People. */
const HELP_ORDER: HelpStatus[] = ['TO_ASK', 'ASKED', 'HELPING', 'DONE', 'CANNOT_HELP'];

const byDate = (a: { date?: string | null }, b: { date?: string | null }) => (a.date ?? '9999').localeCompare(b.date ?? '9999');

/** BR-109-3: read from the same story as the drawer. */
export function nowLines(story: Story, partnerId: number): NowLine[] {
  const open = new Map(story.obstacles
    .filter((obstacle) => obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS')
    .map((obstacle) => [obstacle.id, obstacle.title]));
  const lines = new Map<number, NowLine>();
  const theirs = story.helpers
    .filter((helper) => helper.partnerId === partnerId && helper.obstacleId != null && open.has(helper.obstacleId))
    .sort((a, b) => HELP_ORDER.indexOf(a.helpStatus ?? 'TO_ASK') - HELP_ORDER.indexOf(b.helpStatus ?? 'TO_ASK'));
  for (const helper of theirs) {
    const obstacleId = helper.obstacleId as number;
    if (lines.has(obstacleId)) continue;
    const next = story.actions.filter((action) => action.open && action.obstacleId === obstacleId).sort(byDate)[0];
    lines.set(obstacleId, {
      obstacleId, title: open.get(obstacleId) as string, helperId: helper.helperId, status: helper.helpStatus ?? 'TO_ASK',
      askedOn: helper.askedOn, next: next ? { title: next.title, date: next.date } : null,
    });
  }
  return [...lines.values()].sort((a, b) => HELP_ORDER.indexOf(a.status) - HELP_ORDER.indexOf(b.status));
}

/** The person's own next action, not tied to one obstacle. */
export function ownNextAction(story: Story, partnerId: number) {
  return story.actions.filter((action) => action.open && action.sourceType === 'PARTNER' && action.sourceId === partnerId).sort(byDate)[0];
}

export type StoryMessage = Story['messages'][number];

export type HistoryEntry =
  | { kind: 'message'; key: string; date: string; time: string; message: StoryMessage }
  | { kind: 'contact'; key: string; date: string; time: string; contact: ContactLog }
  | { kind: 'stage'; key: string; date: string; time: string; change: StageChange };

export type HistoryFilter = 'all' | 'messages' | 'contacts';

/** The person's own computer's day for a moment the server stored. */
const dayOf = (instant: string | null | undefined) => (instant ? localDateIso(new Date(instant)) : '');

/**
 * V109 (FR-109-10): messages that went, contacts and changes of stage as one list, newest first. Within one day the
 * moment each was recorded decides. Drafts are not history: they stand above the list.
 */
export function historyEntries(
  messages: StoryMessage[], contacts: ContactLog[], changes: StageChange[], filter: HistoryFilter = 'all',
): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  if (filter !== 'contacts') {
    for (const message of messages) {
      if (message.status === 'DRAFT') continue;
      entries.push({
        kind: 'message', key: `m${message.id}`, date: message.sentOn ?? dayOf(message.createdAt), time: message.createdAt ?? '', message,
      });
    }
  }
  if (filter !== 'messages') {
    for (const contact of contacts) {
      entries.push({ kind: 'contact', key: `c${contact.id}`, date: contact.occurredOn, time: contact.createdAt ?? '', contact });
    }
  }
  if (filter === 'all') {
    for (const change of changes) {
      entries.push({ kind: 'stage', key: `s${change.changedAt}`, date: dayOf(change.changedAt), time: change.changedAt, change });
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
}
