import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import AvatarGroup from '@mui/material/AvatarGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import { Bug, PanelLeft, Plus, Upload } from 'lucide-react';
import { AppearanceMenu } from './AppearanceMenu';
import { navItems, isPlanBuilderPath, navPathname } from './nav-items';
import { useSidebarState } from './sidebar-context';
import { ReportIssueModal } from '../common/ReportIssueModal';
import { useAuth } from '../../context/AuthContext';
import { useInterfaceStyle } from '../../hooks/useInterfaceStyle';
import { useI18n } from '../../i18n/I18nContext';
import { listPartners } from '../../api/partnerApi';
import type { Partner } from '../../types/vision';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

function currentPageLabel(address: string, search = '') {
  // V99 (S-2): the same name as the highlighted link.
  const pathname = isPlanBuilderPath(address) ? navPathname(address) : address;
  // V81 (FR-81-24): past reviews has no sidebar entry of its own.
  if (pathname === '/reviews/history') {
    return tr('Past reviews');
  }
  // V66 (D-66-9): /reviews?type=WEEKLY is a link to /reviews, so only the path part is compared.
  const pathOf = (to: string) => to.split('?')[0];
  const exacts = navItems.filter((item) => (item.to === '/' ? pathname === '/' : pathname === pathOf(item.to)));
  // V81: of the items that share the path, the one whose query is in the address names the page (Monthly Review).
  const query = new URLSearchParams(search).toString();
  const exact = exacts.find((item) => {
    const itemQuery = item.to.split('?')[1];
    return itemQuery !== undefined && query.includes(itemQuery);
  }) ?? exacts[0];
  if (exact) {
    return exact.label;
  }
  const closest = navItems.find((item) => item.to !== '/' && pathname.startsWith(pathOf(item.to)));
  return closest?.label ?? tr('Dashboard');
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

/**
 * FR-48.4 — the collaborator stack.
 *
 * The pattern this is modelled on shows a team roster, and this app has no
 * teams. It has Partners: the real people a user has recorded as mentors,
 * experts, and advisors on their dreams. So the stack shows those, and the `+`
 * adds one — a decoration that means something and leads somewhere, rather than
 * placeholder faces implying a collaboration feature that does not exist.
 *
 * Failures are swallowed on purpose. This is header ornament; a partner list
 * that will not load must not put an error banner above every page, and the
 * Partners page itself reports the same failure properly.
 */
function PartnerStack() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [partners, setPartners] = useState<Partner[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    listPartners(token, 0, 5, false, 'updatedAt,desc')
      .then((page) => {
        if (!cancelled) {
          setPartners(page.content);
        }
      })
      .catch(() => {
        // Ornament, not information — see above.
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5 }}>
      {partners.length > 0 && (
        <AvatarGroup
          max={4}
          onClick={() => navigate('/partners')}
          sx={{
            cursor: 'pointer',
            '& .MuiAvatar-root': {
              width: 28,
              height: 28,
              fontSize: 'var(--font-caption)',
              fontWeight: 600,
              borderColor: 'background.paper',
              bgcolor: 'var(--muted)',
              color: 'var(--foreground)',
            },
          }}
        >
          {partners.map((partner) => (
            <Tooltip key={partner.id} title={partner.name}>
              <Avatar alt={partner.name}>{initials(partner.name)}</Avatar>
            </Tooltip>
          ))}
        </AvatarGroup>
      )}
      <Tooltip title={tr('Add a partner')}>
        <IconButton
          size="small"
          aria-label={tr('Add a partner')}
          onClick={() => navigate('/partners?create=partner')}
          sx={{
            width: 28,
            height: 28,
            border: '1px dashed',
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
          }}
        >
          <Plus size={ICON_SIZE.inline} />
        </IconButton>
      </Tooltip>
    </Box>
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
      <Typography variant="subtitle1" component="p" noWrap>{t(currentPageLabel(pathname, search))}</Typography>
    </Box>
  );
}

export function Header() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const { toggle } = useSidebarState();
  // IS-FR-05: the header anatomy comes from the style's --style-header token
  // (greeting for Modern and Liquid Glass, breadcrumbs for Classic).
  const { header } = useInterfaceStyle();
  const modern = header === 'greeting';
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
      <Toolbar sx={{ gap: 1.5, minHeight: `${modern ? 64 : 56}px !important` }}>
        <IconButton onClick={toggle} aria-label={tr('Toggle sidebar')} edge="start" size="small">
          <PanelLeft size={ICON_SIZE.nav} />
        </IconButton>

        {modern ? (
          <ModernTitle pathname={location.pathname} search={location.search} />
        ) : (
          <>
            <Divider orientation="vertical" flexItem sx={{ height: 20, alignSelf: 'center' }} />
            <Breadcrumbs separator="›" sx={{ flexGrow: 1 }}>
              <Typography variant="body2" color="text.secondary">Vision Mapping</Typography>
              <Typography variant="body2" color="text.primary">{t(currentPageLabel(location.pathname, location.search))}</Typography>
            </Breadcrumbs>
          </>
        )}

        {modern && <PartnerStack />}

        {/* Modern trades the labelled button for an icon to make room for the
            action cluster; the tooltip and aria-label keep it named. */}
        {modern ? (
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
            sx={{ textTransform: 'none' }}
          >
            {t('Report an issue')}
          </Button>
        )}

        {/* The reference design's primary header action is Share. This app has
            no sharing, so the slot holds the real way work leaves the system —
            the Excel export — rather than a button that would have nothing to
            do when pressed. */}
        {modern && (
          <Button
            onClick={() => navigate('/import-export')}
            size="small"
            // V78 (FR-78-08): the page's own action is the one solid button.
            variant="outlined"
            startIcon={<Upload size={ICON_SIZE.control} />}
            sx={{ display: { xs: 'none', sm: 'inline-flex' }, flexShrink: 0 }}
          >
            Export
          </Button>
        )}

        <AppearanceMenu />
      </Toolbar>
      {reportOpen && <ReportIssueModal onClose={() => setReportOpen(false)} />}
    </AppBar>
  );
}
