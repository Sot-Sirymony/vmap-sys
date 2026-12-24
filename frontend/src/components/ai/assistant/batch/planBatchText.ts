import { currentLanguage, tr } from '../../../../i18n/translate';
import type { PlanBatch, PlanBatchAction, PlanBatchPart, PlanBatchRow, PlanBatchState } from '../../../../types/planBatch';

/** The kinds of the plan as one word and as many; other kinds come from the catalogue as words with "_". */
export const KIND_WORDS: Record<string, [string, string]> = {
  AREA: ['Vision area', 'Vision areas'],
  DREAM: ['Dream', 'Dreams'],
  GOAL: ['Goal', 'Goals'],
  STEP: ['Step', 'Steps'],
  TASK: ['Task', 'Tasks'],
  OBSTACLE: ['Obstacle', 'Obstacles'],
  HELPER: ['Helper', 'Helpers'],
  PARTNER: ['Partner', 'Partners'],
  MESSAGE: ['Message', 'Messages'],
  REVIEW: ['Review', 'Reviews'],
  PROGRESS: ['Progress note', 'Progress notes'],
};

/** What a batch does with one kind; {items} is "12 steps". */
export const TITLE_WORDS: Record<PlanBatchAction, string> = {
  ADD: 'Add {items}',
  EDIT: 'Change {items}',
  MOVE: 'Move {items}',
  SHIFT: 'Shift the dates of {items}',
  ARCHIVE: 'Archive {items}',
  RESTORE: 'Restore {items}',
  OTHER: 'Change {items}',
};

/** What happens to one row. */
export const ROW_WORDS: Record<PlanBatchAction, string> = {
  ADD: 'New {kind}',
  EDIT: 'Change {kind}',
  MOVE: 'Move {kind}',
  SHIFT: 'Shift dates of {kind}',
  ARCHIVE: 'Archive {kind}',
  RESTORE: 'Restore {kind}',
  OTHER: 'Change {kind}',
};

export const STATE_WORDS: Record<PlanBatchState, string> = {
  PLANNED: 'Waiting for you',
  QUEUED: 'Waiting to start',
  RUNNING: 'Saving',
  DONE: 'All saved',
  PARTLY_DONE: 'Some were not saved',
  CANCELLED: 'Stopped',
  EXPIRED: 'Expired',
};

/** Reasons the server gives as fixed English words. */
export const REASONS = [
  'Could not save yet.',
  'This could not be saved as it is. Change it and ask again.',
  'You may not make this change.',
  'Turned off in Account → AI.',
  'Changed since you approved.',
  'This plan expired. Ask again to see it fresh.',
  'Tick at least one row, or choose Not now.',
  'This batch was undone. Ask again to see it fresh.',
  'There is nothing to retry in this batch.',
  'These items need a change first. Choose Fix with the assistant.',
  'Stop this batch first, or wait until it ends.',
  'These rows need each other, so none can be first.',
];

const PARENT_FAILED = /^Skipped: its (.+) was not added\.$/;

/** "Task" or "Tasks" in the person's language. */
export function kindLabel(kind: string, many = false): string {
  const known = KIND_WORDS[kind];
  if (known) {
    return tr(known[many ? 1 : 0]);
  }
  const words = kind.toLowerCase().replace(/_/g, ' ');
  const label = words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Item';
  return tr(label);
}

/** English puts a kind inside a sentence in small letters; Khmer has none. */
function inside(label: string): string {
  return currentLanguage() === 'en' ? label.toLowerCase() : label;
}

function joined(words: string[]): string {
  return words.length < 2 ? words.join('')
    : tr('{first} and {last}', { first: words.slice(0, -1).join(', '), last: words[words.length - 1] });
}

function many(part: PlanBatchPart): string {
  const plural = part.count !== 1;
  const known = KIND_WORDS[part.kind] !== undefined;
  // A catalogue kind has no plural of its own in the word list.
  const word = inside(kindLabel(part.kind, plural)) + (plural && !known && currentLanguage() === 'en' ? 's' : '');
  return tr('{count} {kind}', { count: part.count, kind: word });
}

/** FR-90-07: "Add 1 dream, 4 goals, 12 steps and 30 tasks", in the person's language. */
export function batchTitle(batch: Pick<PlanBatch, 'parts'>): string {
  const byWord = new Map<string, string[]>();
  batch.parts.forEach((part) => {
    const word = TITLE_WORDS[part.action] ?? TITLE_WORDS.OTHER;
    byWord.set(word, [...(byWord.get(word) ?? []), many(part)]);
  });
  const parts = [...byWord].map(([word, items]) => tr(word, { items: joined(items) }));
  if (parts.length === 0) {
    return tr('No changes');
  }
  return parts.map((part, index) => (index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1))).join('; ');
}

export function rowKind(row: PlanBatchRow): string {
  return tr(ROW_WORDS[row.action] ?? ROW_WORDS.OTHER, { kind: inside(kindLabel(row.kind)) });
}

/** The server's reason, in the person's language where it is a fixed sentence. */
export function reasonText(message: string): string {
  const parent = PARENT_FAILED.exec(message)?.[1];
  if (parent) {
    const kind = parent === 'vision area' ? 'AREA' : parent === 'progress note' ? 'PROGRESS' : parent.toUpperCase().replace(/ /g, '_');
    return tr('Skipped: its {kind} was not added.', { kind: inside(kindLabel(kind)) });
  }
  // The server names a field as Claude does, "due_date: …"; people read "due date: …".
  return tr(message).replace(/^[a-z]+(?:_[a-z]+)+(?=:)/, (name) => name.replace(/_/g, ' '));
}

/** FR-90-24: a row's state in words, once the batch was approved. */
export function rowStateText(row: PlanBatchRow, maxTries: number): string {
  switch (row.state) {
    case 'RUNNING': return tr('Saving…');
    case 'RETRYING': return tr('Retrying (try {n} of {max})', { n: Math.min(Math.max(row.tries, 1), maxTries), max: maxTries });
    case 'DONE': return tr('Saved');
    case 'SKIPPED': return row.failureKind === null ? tr('Already in your plan') : tr('Skipped');
    case 'FAILED': return tr('Not saved');
    case 'UNTICKED': return tr('Left out');
    case 'CANCELLED': return tr('Stopped');
    default: return tr('Waiting');
  }
}

/** FR-90-24: "18 of 24 done · 1 failed · 5 waiting". */
export function progressText(batch: PlanBatch): string {
  const { done, failed, open, skipped, cancelled } = batch.counts;
  const parts = [tr('{done} of {total} done', { done, total: done + failed + open + skipped + cancelled })];
  if (failed > 0) parts.push(tr('{count} failed', { count: failed }));
  if (skipped > 0) parts.push(tr('{count} skipped', { count: skipped }));
  if (cancelled > 0) parts.push(tr('{count} stopped', { count: cancelled }));
  if (open > 0) parts.push(tr('{count} waiting', { count: open }));
  return parts.join(' · ');
}

/** The rows the assistant can propose again in a corrected form (FR-90-22). */
export function fixable(batch: PlanBatch): PlanBatchRow[] {
  return batch.rows.filter((row) => row.failureKind !== null && (row.state === 'FAILED' || row.state === 'UNTICKED'));
}

/** The longest message the chat accepts is 4,000 characters; the rest of the rows stay on the card. */
const MAX_FIX = 3500;

/** FR-90-22: what Fix with the assistant sends: each row with its reason. */
export function fixMessage(rows: PlanBatchRow[]): string {
  let text = tr('These changes were not saved. Please show me a corrected version of each one:');
  for (const row of rows) {
    const what = [row.target, row.title ? `"${row.title}"` : null].filter(Boolean).join(' ');
    const values = row.fields.map((field) => `${field.name}: ${field.after ?? ''}`).join('; ');
    const line = `\n- ${rowKind(row)} ${what}${row.parent ? ` (${row.parent})` : ''}${values ? ` [${values}]` : ''}: ${row.message ?? ''}`;
    if (text.length + line.length > MAX_FIX) {
      break;
    }
    text += line;
  }
  return text;
}
