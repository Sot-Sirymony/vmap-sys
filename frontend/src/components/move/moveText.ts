import type { DateUndoResult, MoveKind, MovedItem } from '../../api/dateMoveApi';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';

const KIND_WORDS: Record<MoveKind, [string, string]> = {
  DREAM: ['1 dream', '{count} dreams'],
  GOAL: ['1 goal', '{count} goals'],
  STEP: ['1 step', '{count} steps'],
  TASK: ['1 task', '{count} tasks'],
};

/** "1 goal, 4 steps and 9 tasks". */
export function countsText(items: { kind: MoveKind }[]): string {
  const parts = (Object.keys(KIND_WORDS) as MoveKind[]).flatMap((kind) => {
    const count = items.filter((item) => item.kind === kind).length;
    return count ? [tr(KIND_WORDS[kind][count === 1 ? 0 : 1], { count })] : [];
  });
  if (parts.length < 2) return parts.join('');
  return tr('{list} and {last}', { list: parts.slice(0, -1).join(', '), last: parts[parts.length - 1] });
}

export const daysText = (days: number) => (days === 1 ? tr('1 day') : tr('{count} days', { count: days }));

/** FR-112-09: what a move does, in one sentence. */
export function moveSentence(items: MovedItem[], days: number): string {
  const values = { items: countsText(items), days: daysText(Math.abs(days)) };
  const one = items.length === 1;
  if (days > 0) return tr(one ? '{items} moves {days} later.' : '{items} move {days} later.', values);
  return tr(one ? '{items} moves {days} earlier.' : '{items} move {days} earlier.', values);
}

/** What an Undo had to leave, each with the date it has now. */
export function keptText(kept: DateUndoResult['kept']): string {
  const items = kept.map(({ title, endDate }) => (
    endDate ? tr('{title} (now {date})', { title, date: shortDate(endDate) }) : title)).join(', ');
  return tr('These could not be put back: {items}.', { items });
}
