import { formatDay } from '../../utils/formatDay';
import { tr } from '../../i18n/translate';
import type { HelpStatus, ObstacleHelperLink, OpenObstacle } from '../../types/vision';
import { HELP_STATUS_LABELS } from '../../utils/helperCategories';

/** V109 (FR-109-18): how far the help is, in words; an asked one says when. */
export function helpStateWords(obstacle: Pick<OpenObstacle, 'helpStatus' | 'askedOn'>): string {
  return obstacle.helpStatus === 'ASKED' && obstacle.askedOn
    ? tr('Asked on {date}', { date: formatDay(obstacle.askedOn) })
    : HELP_STATUS_LABELS[obstacle.helpStatus];
}

/** What needs the user's own move comes first. */
const HELP_ORDER: HelpStatus[] = ['TO_ASK', 'ASKED', 'HELPING', 'DONE', 'CANNOT_HELP'];

/** V109 (FR-109-23): who was asked about an obstacle and how far it is, as one line, a person before a resource. */
export function obstacleHelpLine(helpers: ObstacleHelperLink[]): string {
  const rank = (link: ObstacleHelperLink) => (link.kind === 'PERSON' || link.kind === 'ORGANIZATION' ? 0 : 10)
    + HELP_ORDER.indexOf(link.helpStatus);
  const [first, ...rest] = helpers.filter((link) => !link.archived).sort((a, b) => rank(a) - rank(b));
  if (!first) return tr('No one asked yet');
  const name = first.name;
  const words: Record<HelpStatus, string> = {
    TO_ASK: tr('To ask {name}', { name }),
    ASKED: first.askedOn ? tr('Asked {name} on {date}', { name, date: formatDay(first.askedOn) }) : tr('Asked {name}', { name }),
    HELPING: tr('{name} is helping', { name }),
    DONE: tr('{name} helped', { name }),
    CANNOT_HELP: tr('{name} cannot help', { name }),
  };
  return rest.length > 0 ? `${words[first.helpStatus]} ${tr('+{count} more', { count: rest.length })}` : words[first.helpStatus];
}
