import { matchPath } from 'react-router';
import { pageFor } from '../../config/pageNames';
import { isPlanBuilderPath, navPathname } from './nav-items';
import type { useI18n } from '../../i18n/I18nContext';

type Translate = ReturnType<typeof useI18n>['t'];

/**
 * The name of the open page for the top bar (V98 FR-98-30, D-98-6), from the one list of page names
 * (V101). People and Resources are the two sections of one page, so both say what its title and the
 * menu say; the browser tab still tells them apart. The guide and the plan builder are both Build my
 * plan, the highlighted link (V99 S-2). A dream opens on the
 * Vision Map, which is what its title and the menu say (V117 FR-117-26).
 */
export function pageLabel(t: Translate, pathname: string, search = ''): string {
  const page = pageFor(isPlanBuilderPath(pathname) || matchPath('/dreams/:dreamId', pathname) ? navPathname(pathname) : pathname, search);
  return page.group === 'who-can-help' ? t('Who can help') : t(page.name, page.params);
}
