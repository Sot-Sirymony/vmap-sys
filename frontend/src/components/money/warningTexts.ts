import type { useI18n } from '../../i18n/I18nContext';
import { formatDate, formatMonth } from '../../i18n/formatDate';
import type { EarlyWarning } from '../../types/money';
import { formatMoney } from '../../utils/money';

type Translate = ReturnType<typeof useI18n>['t'];

const SHOWN_NAMES = 3;

export const dayOf = (iso: string) => new Date(`${iso}T00:00`);

/** V134 (6.5): what a warning says, and the reason. It never speaks of a chance or a score (BR-134-7). */
export function warningText(warning: EarlyWarning, t: Translate): { title: string; reason: string } {
  const names = warning.items.slice(0, SHOWN_NAMES).map((item) => item.title).join(', ')
    + (warning.items.length > SHOWN_NAMES ? ` ${t('and {count} more', { count: warning.items.length - SHOWN_NAMES })}` : '');
  const on = warning.on ? dayOf(warning.on) : new Date();
  switch (warning.kind) {
    case 'MONEY_SHORT': {
      const amount = formatMoney(warning.amount ?? 0, warning.currency ?? 'USD');
      return {
        title: t('Money runs short in {month}: short by {amount}', { month: formatMonth(on), amount }),
        reason: names ? t('By then these steps still need money: {names}', { names }) : t('What you paid is more than the money you set aside.'),
      };
    }
    case 'HOURS':
      return {
        title: warning.count === 1 ? t('In 1 week your plans ask for more hours than you have')
          : t('In {count} weeks your plans ask for more hours than you have', { count: warning.count }),
        reason: t('The first is the week of {date}. All your dreams count.', { date: formatDate(on) }),
      };
    case 'COSTS_MISSING':
      return {
        title: warning.count === 1 ? t('1 step has no cost yet') : t('{count} steps have no cost yet', { count: warning.count }),
        reason: t('They are not counted, so the money may run short sooner: {names}', { names }),
      };
    case 'TOP_GAP':
      return {
        title: warning.count === 1 ? t('1 of your top gaps waits') : t('{count} of your top gaps wait', { count: warning.count }),
        reason: t('No action with a date, or nobody and nothing that helps: {names}', { names }),
      };
    case 'NO_HELPER':
      return {
        title: warning.count === 1 ? t('1 open obstacle has no helper') : t('{count} open obstacles have no helper', { count: warning.count }),
        reason: names,
      };
    case 'SITUATION_OLD':
      return {
        title: t('My situation may be out of date'),
        reason: t('You last checked it on {date}, and your top gaps come from it.', { date: formatDate(on) }),
      };
  }
}

/** One way to act; without an address it opens the choices for a shortage. */
export function wayToAct(warning: EarlyWarning, dreamId: number, t: Translate): { label: string; to?: string } {
  const [first] = warning.items;
  switch (warning.kind) {
    case 'MONEY_SHORT':
      return first ? { label: t('Choose what to do') } : { label: t('Look at your steps'), to: `/dreams/${dreamId}` };
    case 'HOURS':
      return { label: t('See the timeline'), to: '/vision-map/timeline' };
    case 'COSTS_MISSING':
      return { label: t('Add the cost of {name}', { name: first.title }), to: `/steps/${first.id}` };
    case 'TOP_GAP':
      return { label: t('Open my top 3 gaps'), to: `/strengths?dreamId=${dreamId}` };
    case 'NO_HELPER':
      return { label: t('Find help for {name}', { name: first.title }), to: `/obstacles?getHelp=${first.id}` };
    case 'SITUATION_OLD':
      return { label: t('Check my situation'), to: '/my-situation' };
  }
}
