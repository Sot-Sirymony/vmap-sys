import Box from '@mui/material/Box';
import type { MouseEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { tr } from '../../i18n/translate';
import { activeNavTo, visionMapTabs } from '../layout/nav-items';
import { ICON_SIZE } from '../../design/sizes';

/** V101 (FR-101-22): on the page of a dream, Map and Timeline are the two views of that dream. */
type DreamTabs = {
  id: number;
  /** Left out on a phone, which always shows the tree. */
  view?: 'tree' | 'timeline';
  onView: (view: 'tree' | 'timeline') => void;
};

/** Where a tab leads from the page of a dream, and the view it shows there. */
function dreamTab(to: string, dream: DreamTabs): { to: string; view?: 'tree' | 'timeline' } {
  // V128 (FR-128-03): the Roadmap and the report open on this dream.
  if (to === '/vision-map/report' || to === '/vision-map/roadmap') return { to: `${to}?dreamId=${dream.id}` };
  if (to === '/vision-map/timeline' && dream.view) return { to: `/dreams/${dream.id}?view=timeline`, view: 'timeline' };
  // From the tree, Map leads to all dreams, as on the other pages.
  if (to === '/vision-map' && dream.view === 'timeline') return { to: `/dreams/${dream.id}?view=tree`, view: 'tree' };
  return { to };
}

/**
 * V37 (D-37-3): one tab bar for the Vision Map pages: Map, Timeline,
 * Roadmap (V128), Management Report and Reports (named Saved reports before V50, FR-50-07). Each tab is a link to its own page,
 * so routes and bookmarks are unchanged. A dream tree (/dreams/{id}) and a
 * saved report (/vision-map/reports/{id}) mark the tab they belong to.
 */
export function VisionMapTabs({ dream }: Readonly<{ dream?: DreamTabs }>) {
  const { pathname } = useLocation();
  const dreamPath = dream?.view === 'timeline' ? '/vision-map/timeline' : '/vision-map';
  const path = /^\/dreams\/\d+/.test(pathname) ? dreamPath : pathname;
  const current = activeNavTo(path, visionMapTabs);
  return (
    <Box component="nav" aria-label={tr('Vision Map')} className="vision-map-tabs"
      sx={{ display: 'flex', gap: 0.5, borderBottom: 1, borderColor: 'divider', mb: 2, overflowX: 'auto', flexWrap: 'nowrap' }}>
      {visionMapTabs.map((tab) => {
        const selected = tab.to === current;
        const target = dream ? dreamTab(tab.to, dream) : { to: tab.to };
        const { view } = target;
        // A plain press changes the view in place and keeps the page's other choices; a new tab uses the link.
        const change = view && dream && ((event: MouseEvent) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          dream.onView(view);
        });
        return (
          <Box key={tab.to} component={Link} to={target.to} onClick={change} aria-current={selected ? 'page' : undefined}
            sx={{
              display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1.5, py: 1, whiteSpace: 'nowrap',
              textDecoration: 'none', fontSize: 'var(--font-body-sm)', color: selected ? 'primary.main' : 'text.secondary',
              fontWeight: selected ? 600 : 400, borderBottom: 2, borderColor: selected ? 'primary.main' : 'transparent', mb: '-1px',
              '&:hover': { color: 'primary.main' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}>
            <tab.icon size={ICON_SIZE.control} aria-hidden />
            {tr(tab.label)}
          </Box>
        );
      })}
    </Box>
  );
}
