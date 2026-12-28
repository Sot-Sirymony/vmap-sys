import { useState } from 'react';
import { useLocation } from 'react-router';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import { Bug, PanelLeft } from 'lucide-react';
import { AppearanceMenu } from './AppearanceMenu';
import { pageLabel } from './pageLabel';
import { useCommandPalette } from './command-palette-context';
import { SearchIcon } from '../common/concept-icons';
import { useSidebarState } from './sidebar-context';
import { ReportIssueModal } from '../common/ReportIssueModal';
import { useInterfaceStyle } from '../../hooks/useInterfaceStyle';
import { useI18n } from '../../i18n/I18nContext';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V117 (FR-117-21, FR-117-22, D-117-3, D-117-4): Search on every page: one press away on a phone, and the visible way
 * to it when the menu is narrow. It took the place of the partners and Export, which have pages of their own.
 */
function HeaderSearch({ compact }: Readonly<{ compact: boolean }>) {
  const { openPalette } = useCommandPalette();
  if (compact) {
    return (
      <Tooltip title={tr('Search')}>
        <IconButton size="small" aria-label={tr('Search')} aria-keyshortcuts="Control+K Meta+K" onClick={openPalette}>
          <SearchIcon size={ICON_SIZE.nav} aria-hidden />
        </IconButton>
      </Tooltip>
    );
  }
  return (
    // V78 (FR-78-08): the page's own action is the one solid button.
    <Button size="small" variant="outlined" aria-keyshortcuts="Control+K Meta+K" onClick={openPalette}
      startIcon={<SearchIcon size={ICON_SIZE.control} aria-hidden />} sx={{ flexShrink: 0 }}>
      {tr('Search')}
    </Button>
  );
}

/**
 * FR-48.4 — the Modern header's title region.
 *
 * A greeting belongs on the page you land on, not on all eleven of them, so it
 * renders on the dashboard and every other page states where you are. That is
 * still a change from Classic: one title, sized as a title, instead of a
 * two-link breadcrumb trail whose first link was never a destination.
 */
function ModernTitle({ pathname, search }: { pathname: string; search: string }) {
  // V78 (FR-78-01, D-78-1): the dashboard page already greets the user, so the
  // header names the page there too, with no second greeting and no emoji.
  const { t } = useI18n();
  return (
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography variant="subtitle1" component="p" noWrap>{pageLabel(t, pathname, search)}</Typography>
    </Box>
  );
}

export function Header() {
  const { t } = useI18n();
  const location = useLocation();
  const { toggle, open, mobileOpen, isMobile } = useSidebarState();
  // V126 (FR-126-03): the button says what a press does.
  const sidebarShown = isMobile ? mobileOpen : open;
  let sidebarAction = open ? tr('Collapse to icons') : tr('Expand sidebar');
  if (isMobile) sidebarAction = mobileOpen ? tr('Hide sidebar') : tr('Show sidebar');
  // IS-FR-05: the header anatomy comes from the style's --style-header token
  // (greeting for Modern and Liquid Glass, breadcrumbs for Classic).
  const { header } = useInterfaceStyle();
  const modern = header === 'greeting';
  // A phone has no room for the labelled button: in Classic its words stood letter under letter.
  const phone = useMediaQuery('(max-width: 599.95px)');
  // BRD 26 §4: Modern and Liquid Glass sit on the canvas at the top of the page
  // and take the floating material once content scrolls under the header.
  // Classic's rest background is already the solid floating surface.
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 4 });
  // FR-38.1: the "Report an issue" affordance lives in the header, so it's
  // reachable from every authenticated page without leaving the current one.
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <AppBar
      component="header"
      position="sticky"
      color="transparent"
      elevation={0}
      className="app-header"
      data-scrolled={scrolled ? 'true' : 'false'}
      sx={{
        borderBottom: 1,
        borderColor: scrolled ? 'divider' : 'transparent',
        // BRD 26: the sticky header is a floating layer once content scrolls
        // under it — solid in Modern, glass at the 0.88 / 0.85 floor in Liquid
        // Glass (D-26-5). The stylesheet turns it solid under the D-26-6
        // fallbacks. At the top it shows --style-header-rest-bg.
        bgcolor: scrolled ? 'var(--style-floating-bg)' : 'var(--style-header-rest-bg)',
        backdropFilter: scrolled ? 'var(--style-blur)' : 'none',
        WebkitBackdropFilter: scrolled ? 'var(--style-blur)' : 'none',
        transition: 'background-color var(--motion-base) var(--motion-ease), border-color var(--motion-base) var(--motion-ease)',
      }}
    >
      <Toolbar sx={{ gap: { xs: 0, md: 1.5 }, minHeight: `${modern ? 64 : 56}px !important` }}>
        <Tooltip title={sidebarAction}>
          <IconButton onClick={toggle} aria-label={sidebarAction} aria-expanded={sidebarShown} edge="start" size="small">
            <PanelLeft size={ICON_SIZE.nav} />
          </IconButton>
        </Tooltip>

        {modern ? (
          <ModernTitle pathname={location.pathname} search={location.search} />
        ) : (
          <>
            <Divider orientation="vertical" flexItem sx={{ height: 20, alignSelf: 'center' }} />
            <Breadcrumbs separator="›" sx={{ flexGrow: 1 }}>
              <Typography variant="body2" color="text.secondary">{t('Vision Map')}</Typography>
              <Typography variant="body2" color="text.primary">{pageLabel(t, location.pathname, location.search)}</Typography>
            </Breadcrumbs>
          </>
        )}

        {/* V105 (FR-105-17): room for the assistant's fixed button: before the others on a phone, else in the corner. */}
        {phone && <span className="assistant-slot" aria-hidden="true" />}
        <HeaderSearch compact={isMobile} />

        {/* Modern trades the labelled button for an icon to make room for the
            action cluster; the tooltip and aria-label keep it named. */}
        {modern || phone ? (
          <Tooltip title={t('Report an issue')}>
            <IconButton size="small" aria-label={t('Report an issue')} onClick={() => setReportOpen(true)}>
              <Bug size={ICON_SIZE.nav} />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            onClick={() => setReportOpen(true)}
            size="small"
            color="inherit"
            startIcon={<Bug size={ICON_SIZE.control} />}
          >
            {t('Report an issue')}
          </Button>
        )}

        <AppearanceMenu />
        {!phone && <span className="assistant-slot" aria-hidden="true" />}
      </Toolbar>
      {reportOpen && <ReportIssueModal onClose={() => setReportOpen(false)} />}
    </AppBar>
  );
}
