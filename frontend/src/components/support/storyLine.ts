import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { Story } from '../../types/vision';

/** A yyyy-mm-dd day as the app shows it ("Dec 9", or with the weekday "Friday, December 13"). */
export function showDay(iso: string, weekday = false): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return formatDate(new Date(year, month - 1, day), { weekday });
}

/**
 * V48 (FR-48-03, §8.1): one plain sentence for a conversation, built from its
 * records with no AI. The first rule that matches wins, read from the most
 * recent records. Names are shown to the user only (D-30-3).
 */
export function storyLine(story: Story, today: string): string {
  const closed = story.kind === 'obstacle' || story.obstacles.length === 1 ? story.obstacles[0] : undefined;
  if (closed?.status === 'RESOLVED') {
    const date = closed.closedOn ? showDay(closed.closedOn) : '';
    return closed.rootCause?.trim()
      ? tr('Resolved on {date}: {cause}.', { date, cause: closed.rootCause.trim().replace(/[.\s]+$/, '') })
      : tr('Resolved on {date}.', { date });
  }
  if (closed?.status === 'ACCEPTED') {
    return tr('Accepted on {date}: you decided to live with it.', { date: closed.closedOn ? showDay(closed.closedOn) : '' });
  }
  const helping = story.helpers.find((helper) => helper.helpStatus === 'HELPING');
  if (helping) {
    return tr('{name} is helping.', { name: helping.name });
  }
  // Messages come newest first.
  const waiting = story.messages.find((message) => message.status === 'SENT' || message.status === 'FOLLOWED_UP');
  if (waiting) {
    const name = waiting.partnerName || tr('them');
    const sent = waiting.sentOn ? showDay(waiting.sentOn) : '';
    if (waiting.followUpDate && waiting.followUpDate <= today) {
      return tr('You asked {name} on {sent}. Follow-up is due.', { name, sent });
    }
    if (waiting.followUpDate) {
      return tr('You asked {name} on {sent}. Follow up on {date}.', { name, sent, date: showDay(waiting.followUpDate, true) });
    }
    return tr('You asked {name} on {sent}.', { name, sent });
  }
  const asked = story.helpers.find((helper) => helper.helpStatus === 'ASKED');
  if (asked) {
    return asked.askedOn
      ? tr('You asked {name} on {sent}.', { name: asked.name, sent: showDay(asked.askedOn) })
      : tr('You asked {name}.', { name: asked.name });
  }
  const draft = story.messages.find((message) => message.status === 'DRAFT');
  if (draft) {
    return tr('A message to {name} is ready to send.', { name: draft.partnerName || tr('them') });
  }
  const done = story.helpers.find((helper) => helper.helpStatus === 'DONE');
  if (done) {
    return tr('{name} has helped.', { name: done.name });
  }
  const toAsk = story.helpers.filter((helper) => helper.helpStatus === 'TO_ASK').length;
  // FR-70-02: a helper's own story speaks about the helper, not about finding one.
  if (story.kind === 'helper') {
    return story.helpers.some((helper) => helper.obstacleId) ? tr('Not asked yet.') : tr('Not on any obstacle yet.');
  }
  if (toAsk > 0) {
    return toAsk === 1 ? tr('1 person or resource could help. Ask them.')
      : tr('{count} people or resources could help. Ask one.', { count: toAsk });
  }
  if (story.kind === 'partner' && story.partners[0]) {
    return tr('No message to {name} yet.', { name: story.partners[0].name });
  }
  return tr('No one is lined up to help yet. Use Get help.');
}
