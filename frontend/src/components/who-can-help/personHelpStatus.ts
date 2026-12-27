import { formatDay } from '../../utils/formatDay';
import { tr } from '../../i18n/translate';
import type { Helper } from '../../types/vision';

/**
 * V80 (FR-80-14): one status in words for a person, read from the helpers that stand for them. What needs the
 * user's move comes first: To ask, then Asked on {date}, Helping, Done; with no obstacle, it says so.
 */
export function personHelpStatus(partnerId: number, helpers: Helper[]): string {
  const theirs = helpers.filter((helper) => helper.partnerId === partnerId && !helper.archived);
  const total = (field: 'toAsk' | 'asked' | 'helping' | 'done') => theirs.reduce((sum, helper) => sum + helper[field], 0);
  if (total('toAsk') > 0) {
    return tr('To ask');
  }
  if (total('asked') > 0) {
    const last = theirs.map((helper) => helper.lastAskedOn ?? '').sort((a, b) => a.localeCompare(b)).at(-1);
    return last ? tr('Asked on {date}', { date: formatDay(last) }) : tr('Asked');
  }
  if (total('helping') > 0) {
    return tr('Helping');
  }
  if (total('done') > 0) {
    return tr('Done');
  }
  if (theirs.some((helper) => (helper.cannotHelp ?? 0) > 0)) {
    return tr('Cannot help');
  }
  return tr('Not linked to an obstacle yet');
}
